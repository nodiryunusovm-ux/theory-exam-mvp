import { ExamAttempt } from '../models/ExamAttempt.model.js';
import { Question } from '../models/Question.model.js';
import { User } from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateLevel } from './test.service.js';
import { shuffleOptions } from '../utils/shuffleOptions.js';

const EXAM_QUESTION_COUNT = 20;
const EXAM_TIME_SECONDS   = 1800; // 30 min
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

const buildShuffledExam = (questions) => {
  const shuffleMap = {};
  const safeQuestions = questions.map((q) => {
    const answers = q.answers || [];
    const { shuffledOptions, correctIndex, originalToShuffled } = shuffleOptions(answers);
    shuffleMap[q._id.toString()] = { correctIndex, originalToShuffled };
    return {
      _id: q._id,
      text: q.text, text_uz: q.text_uz, text_ru: q.text_ru,
      image: q.image || null,
      options: shuffledOptions,
    };
  });
  return { safeQuestions, shuffleMap };
};

export const startExam = async (userId) => {
  const user = await User.findById(userId);
  const isPremium = user?.subscription === 'premium';

  // Resume in-progress exam if not expired
  const existing = await ExamAttempt.findOne({ user: userId, status: 'in_progress' });
  if (existing) {
    const elapsed = (Date.now() - existing.startedAt.getTime()) / 1000;
    if (elapsed > EXAM_TIME_SECONDS + 60) {
      // Auto-expire
      existing.status = 'completed'; existing.timedOut = true;
      existing.score = 0; existing.passed = false;
      existing.completedAt = new Date();
      await existing.save();
    } else {
      // Rebuild safe questions from shuffleMap
      const fullQuestions = await Question.find({ _id: { $in: existing.questions } });
      const safeQuestions = fullQuestions.map((q) => {
        const qId = q._id.toString();
        const mapEntry = existing.shuffleMap?.get ? existing.shuffleMap.get(qId) : existing.shuffleMap?.[qId];
        if (!mapEntry) {
          return {
            _id: q._id, text: q.text, text_uz: q.text_uz, text_ru: q.text_ru,
            image: q.image || null,
            options: (q.answers || []).map((a) => ({ text: a.text, text_uz: a.text_uz, text_ru: a.text_ru })),
          };
        }
        const shuffled = new Array((q.answers || []).length);
        Object.entries(mapEntry.originalToShuffled).forEach(([orig, shuf]) => {
          const a = (q.answers || [])[Number(orig)];
          shuffled[shuf] = { text: a?.text || '', text_uz: a?.text_uz || '', text_ru: a?.text_ru || '' };
        });
        return { _id: q._id, text: q.text, text_uz: q.text_uz, text_ru: q.text_ru, image: q.image || null, options: shuffled.filter(Boolean) };
      });

      const timeUsed = Math.floor((Date.now() - existing.startedAt.getTime()) / 1000);
      return { attemptId: existing._id, questions: safeQuestions, timeRemaining: Math.max(0, EXAM_TIME_SECONDS - timeUsed), resumed: true };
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

export const submitExam = async (userId, attemptId, answers, timedOut = false) => {
  const attempt = await ExamAttempt.findById(attemptId);
  if (!attempt) throw new ApiError(404, 'Exam attempt not found');
  if (attempt.user.toString() !== userId.toString()) throw new ApiError(403, 'Not your exam');
  if (attempt.status === 'completed') throw new ApiError(400, 'Exam already submitted');

  const timeUsed = Math.floor((Date.now() - attempt.startedAt.getTime()) / 1000);
  const questions = await Question.find({ _id: { $in: attempt.questions } });
  const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));

  let correctCount = 0;
  const gradedAnswers = [];
  const wrongQuestions = [];

  for (const answer of answers) {
    const qId = answer.questionId;
    const question = questionMap.get(qId);
    if (!question) continue;

    const mapEntry = attempt.shuffleMap?.get ? attempt.shuffleMap.get(qId) : attempt.shuffleMap?.[qId];
    let isCorrect = false;
    if (answer.selectedOption !== null && answer.selectedOption !== undefined) {
      isCorrect = mapEntry
        ? answer.selectedOption === mapEntry.correctIndex
        : (question.answers || [])[answer.selectedOption]?.isCorrect === true;
    }
    if (isCorrect) correctCount++;

    gradedAnswers.push({ question: question._id, selectedOption: answer.selectedOption ?? null, isCorrect, timeSpent: answer.timeSpent || 0 });

    if (!isCorrect) {
      let displayOptions = question.answers || [];
      let correctDisplayIndex = displayOptions.findIndex((a) => a.isCorrect);
      if (mapEntry?.originalToShuffled) {
        const shuffled = new Array(displayOptions.length);
        Object.entries(mapEntry.originalToShuffled).forEach(([orig, shuf]) => {
          shuffled[shuf] = displayOptions[Number(orig)];
        });
        displayOptions = shuffled.filter(Boolean);
        correctDisplayIndex = mapEntry.correctIndex;
      }
      wrongQuestions.push({
        _id: question._id,
        text: question.text, text_uz: question.text_uz, text_ru: question.text_ru,
        image: question.image || null,
        video: question.video || null,
        options: displayOptions,
        explanation: question.explanation, explanation_uz: question.explanation_uz, explanation_ru: question.explanation_ru,
        selectedOption: answer.selectedOption ?? null,
        correctOption: correctDisplayIndex,
        topicId: question.topic,
      });
    }
  }

  const totalQuestions = attempt.questions.length;
  const score = Math.round((correctCount / totalQuestions) * 100);
  const passed = score >= PASS_SCORE;
  let xpEarned = passed ? XP_PASS : XP_FAIL;
  if (score === 100) xpEarned = XP_PERFECT;

  attempt.answers = gradedAnswers;
  attempt.score = score; attempt.correctCount = correctCount;
  attempt.xpEarned = xpEarned; attempt.timedOut = timedOut;
  attempt.timeUsedSeconds = Math.min(timeUsed, EXAM_TIME_SECONDS);
  attempt.status = 'completed'; attempt.passed = passed;
  attempt.completedAt = new Date();
  await attempt.save();

  const user = await User.findById(userId);
  user.xp += xpEarned;
  user.level = calculateLevel(user.xp);
  await user.save();

  return { attemptId, score, correctCount, totalQuestions, passed, xpEarned, newXp: user.xp, newLevel: user.level, timeUsedSeconds: attempt.timeUsedSeconds, timedOut, wrongQuestions };
};

export const getExamHistory = async (userId, limit = 10) => {
  return ExamAttempt.find({ user: userId, status: 'completed' })
    .sort({ completedAt: -1 }).limit(limit)
    .select('score correctCount passed xpEarned timeUsedSeconds timedOut completedAt');
};
