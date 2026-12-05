import { ExamAttempt } from '../models/ExamAttempt.model.js';
import { Question } from '../models/Question.model.js';
import { User } from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateLevel } from './test.service.js';
import { shuffleOptions } from '../utils/shuffleOptions.js';
import { gradeAnswers, buildReviewOptions, getMapEntry } from '../utils/grading.js';
import { isPremiumActive } from '../utils/subscription.js';

const EXAM_QUESTION_COUNT = 20;
const EXAM_TIME_SECONDS   = 1800; // 30 min
// Extra time allowed for network delay on the client's automatic submit.
const SUBMIT_GRACE_SECONDS = 60;
const PASS_SCORE          = 70;
const XP_PASS             = 200;
const XP_FAIL             = 50;
const XP_PERFECT          = 300;

const getExamQuestions = async (premiumUser = false) => {
  const match = { isPublished: true };
  if (!premiumUser) match.isPremium = false;

  const questions = await Question.aggregate([
    { $match: match },
    { $sample: { size: EXAM_QUESTION_COUNT } },
    {
      $project: {
        text: 1, text_uz: 1, text_ru: 1,
        image: 1, answers: 1, topic: 1, points: 1,
      },
    },
  ]);

  if (questions.length < 10) {
    throw new ApiError(400, 'Not enough published questions to start an exam');
  }
  return questions;
};

const toSafeQuestion = (q, options) => ({
  _id: q._id,
  text: q.text, text_uz: q.text_uz, text_ru: q.text_ru,
  image: q.image || null,
  options,
});

const buildShuffledExam = (questions) => {
  const shuffleMap = {};
  const safeQuestions = questions.map((q) => {
    const { shuffledOptions, correctIndex, originalToShuffled } = shuffleOptions(q.answers || []);
    shuffleMap[q._id.toString()] = { correctIndex, originalToShuffled };
    return toSafeQuestion(q, shuffledOptions);
  });
  return { safeQuestions, shuffleMap };
};

/** Same questions, same option order the user saw before (used when resuming). */
const rebuildSafeQuestions = async (attempt) => {
  const fullQuestions = await Question.find({ _id: { $in: attempt.questions } });
  const byId = new Map(fullQuestions.map((q) => [q._id.toString(), q]));

  return attempt.questions
    .map((id) => byId.get(id.toString()))
    .filter(Boolean)
    .map((q) => {
      const strip = (a) => ({ text: a?.text || '', text_uz: a?.text_uz || '', text_ru: a?.text_ru || '' });
      const mapEntry = getMapEntry(attempt.shuffleMap, q._id.toString());
      if (!mapEntry) return toSafeQuestion(q, (q.answers || []).map(strip));

      const shuffled = new Array((q.answers || []).length);
      Object.entries(mapEntry.originalToShuffled).forEach(([orig, shuf]) => {
        shuffled[shuf] = strip((q.answers || [])[Number(orig)]);
      });
      return toSafeQuestion(q, shuffled.filter(Boolean));
    });
};

const secondsSince = (date) => Math.floor((Date.now() - new Date(date).getTime()) / 1000);

export const startExam = async (userId) => {
  const user = await User.findById(userId);
  const isPremium = isPremiumActive(user);

  // Resume in-progress exam if not expired
  const existing = await ExamAttempt.findOne({ user: userId, status: 'in_progress' });
  if (existing) {
    const elapsed = secondsSince(existing.startedAt);
    if (elapsed > EXAM_TIME_SECONDS + SUBMIT_GRACE_SECONDS) {
      // Auto-expire
      existing.status = 'completed'; existing.timedOut = true;
      existing.score = 0; existing.passed = false;
      existing.timeUsedSeconds = EXAM_TIME_SECONDS;
      existing.completedAt = new Date();
      await existing.save();
    } else {
      const safeQuestions = await rebuildSafeQuestions(existing);
      return {
        attemptId: existing._id,
        questions: safeQuestions,
        timeRemaining: Math.max(0, EXAM_TIME_SECONDS - elapsed),
        resumed: true,
      };
    }
  }

  const rawQuestions = await getExamQuestions(isPremium);
  const { safeQuestions, shuffleMap } = buildShuffledExam(rawQuestions);

  const attempt = await ExamAttempt.create({
    user: userId,
    questions: rawQuestions.map((q) => q._id),
    shuffleMap,
    timeLimitSeconds: EXAM_TIME_SECONDS,
    status: 'in_progress',
  });

  return { attemptId: attempt._id, questions: safeQuestions, timeRemaining: EXAM_TIME_SECONDS, resumed: false };
};

export const submitExam = async (userId, attemptId, answers, clientTimedOut = false) => {
  const attempt = await ExamAttempt.findById(attemptId);
  if (!attempt) throw new ApiError(404, 'Exam attempt not found');
  if (attempt.user.toString() !== userId.toString()) throw new ApiError(403, 'Not your exam');
  if (attempt.status === 'completed') throw new ApiError(400, 'Exam already submitted');

  // The timer is enforced here, not trusted from the client.
  const timeUsed = secondsSince(attempt.startedAt);
  const tooLate = timeUsed > EXAM_TIME_SECONDS + SUBMIT_GRACE_SECONDS;
  const timedOut = Boolean(clientTimedOut) || timeUsed >= EXAM_TIME_SECONDS;

  const questions = await Question.find({ _id: { $in: attempt.questions } });
  const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));

  // A submission long after the deadline is treated like an expired exam
  // (the same outcome startExam gives an abandoned one): nothing is graded.
  const { graded, correctCount, total, score } = gradeAnswers({
    questionIds: attempt.questions,
    questionMap,
    shuffleMap: attempt.shuffleMap,
    answers: tooLate ? [] : answers,
  });

  const gradedAnswers = graded.map((g) => ({
    question: g.question._id,
    selectedOption: g.selectedOption,
    isCorrect: g.isCorrect,
    timeSpent: g.timeSpent,
  }));

  // Review list: wrong answers plus questions that were never answered,
  // in the order the exam was shown.
  const gradedById = new Map(graded.map((g) => [g.question._id.toString(), g]));
  const wrongQuestions = attempt.questions
    .map((id) => id.toString())
    .filter((id) => questionMap.has(id) && !gradedById.get(id)?.isCorrect)
    .map((id) => {
      const question = questionMap.get(id);
      const g = gradedById.get(id);
      const { options, correctOption } = buildReviewOptions(question, getMapEntry(attempt.shuffleMap, id));
      return {
        _id: question._id,
        text: question.text, text_uz: question.text_uz, text_ru: question.text_ru,
        image: question.image || null,
        video: question.video || null,
        options,
        explanation: question.explanation, explanation_uz: question.explanation_uz, explanation_ru: question.explanation_ru,
        selectedOption: g?.selectedOption ?? null,
        correctOption,
        topicId: question.topic,
      };
    });

  const passed = score >= PASS_SCORE;
  let xpEarned = passed ? XP_PASS : XP_FAIL;
  if (score === 100) xpEarned = XP_PERFECT;
  const timeUsedSeconds = Math.min(timeUsed, EXAM_TIME_SECONDS);

  // Atomic "in_progress → completed" so a double submit can't award XP twice.
  const completed = await ExamAttempt.findOneAndUpdate(
    { _id: attempt._id, status: 'in_progress' },
    {
      $set: {
        answers: gradedAnswers,
        score, correctCount, xpEarned, timedOut, passed,
        timeUsedSeconds,
        status: 'completed',
        completedAt: new Date(),
      },
    },
    { new: true }
  );
  if (!completed) throw new ApiError(400, 'Exam already submitted');

  const user = await User.findById(userId);
  user.xp += xpEarned;
  user.level = calculateLevel(user.xp);
  await user.save();

  return {
    attemptId: attempt._id,
    score,
    correctCount,
    totalQuestions: total,
    passed,
    xpEarned,
    newXp: user.xp,
    newLevel: user.level,
    timeUsedSeconds,
    timedOut,
    wrongQuestions,
  };
};

export const getExamHistory = async (userId, limit = 10) => {
  return ExamAttempt.find({ user: userId, status: 'completed' })
    .sort({ completedAt: -1 }).limit(limit)
    .select('score correctCount passed xpEarned timeUsedSeconds timedOut completedAt');
};
