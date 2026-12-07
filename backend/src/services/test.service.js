import { TestAttempt } from '../models/TestAttempt.model.js';
import { Question } from '../models/Question.model.js';
import { User } from '../models/User.model.js';
import { Topic } from '../models/Topic.model.js';
import { ApiError } from '../utils/ApiError.js';
import { getRandomQuestions } from './question.service.js';
import { shuffleOptions } from '../utils/shuffleOptions.js';
import { gradeAnswers, buildReviewOptions } from '../utils/grading.js';
import { isPremiumActive } from '../utils/subscription.js';
import { completeReferralIfEligible } from './referral.service.js';
import { getMistakeQuestionIds } from './progress.service.js';

const XP_PER_CORRECT = 10;
const XP_BONUS_COMPLETE = 50;
const XP_BONUS_PERFECT = 100;

export const FREE_DAILY_TEST_LIMIT = 3;

export const calculateLevel = (xp) => {
  let level = 1, threshold = 0;
  while (xp >= threshold + level * 100) { threshold += level * 100; level++; }
  return level;
};

/** Build safe (no isCorrect) shuffled question list and shuffle map */
const buildSafeQuestions = (questions) => {
  const shuffleMap = {};
  const safeQuestions = questions.map((q) => {
    const options = q.answers || q.options || [];
    const { shuffledOptions, correctIndex, originalToShuffled } = shuffleOptions(options);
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

/**
 * Uses up one of today's free tests. Atomic, so parallel requests can't
 * slip past the limit. The day boundary follows the server's clock.
 */
const consumeFreeDailyTest = async (userId) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  // New day → reset the counter.
  await User.updateOne(
    { _id: userId, $or: [{ dailyTestDate: null }, { dailyTestDate: { $lt: startOfToday } }] },
    { $set: { dailyTestCount: 0, dailyTestDate: new Date() } }
  );

  const updated = await User.findOneAndUpdate(
    { _id: userId, dailyTestCount: { $lt: FREE_DAILY_TEST_LIMIT } },
    { $inc: { dailyTestCount: 1 }, $set: { dailyTestDate: new Date() } },
    { new: true }
  );

  if (!updated) {
    throw new ApiError(
      403,
      `Free plan allows ${FREE_DAILY_TEST_LIMIT} tests per day. Upgrade to Premium for unlimited access.`,
      [],
      'DAILY_LIMIT'
    );
  }
};

export const startTest = async (userId, topicId) => {
  const topic = await Topic.findById(topicId);
  if (!topic) throw new ApiError(404, 'Topic not found');
  if (!topic.isPublished) throw new ApiError(400, 'Topic is not available yet');

  const user = await User.findById(userId);
  const isPremium = isPremiumActive(user);

  const questions = await getRandomQuestions(topicId, 20, isPremium);
  if (questions.length === 0) throw new ApiError(400, 'This topic has no published questions yet');

  // Count against the free limit only once we know the test can start.
  if (!isPremium) await consumeFreeDailyTest(userId);

  const { safeQuestions, shuffleMap } = buildSafeQuestions(questions);

  const attempt = await TestAttempt.create({
    user: userId, topic: topicId,
    questions: questions.map((q) => q._id),
    shuffleMap,
    status: 'in_progress',
  });

  const title = topic.title_uz || topic.title_ru || '';
  return { attemptId: attempt._id, questions: safeQuestions, topicTitle: title };
};

export const MISTAKES_TEST_SIZE = 20;

/**
 * A test made of questions the user answered wrong last time (any topic).
 * Counts against the free daily limit like any other test.
 */
export const startMistakesTest = async (userId) => {
  const user = await User.findById(userId);
  const isPremium = isPremiumActive(user);

  const ids = await getMistakeQuestionIds(user, MISTAKES_TEST_SIZE);
  if (ids.length === 0) {
    throw new ApiError(400, 'There are no mistakes to work on yet', [], 'NO_MISTAKES');
  }

  const questions = await Question.find({ _id: { $in: ids } });
  for (let i = questions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }

  if (!isPremium) await consumeFreeDailyTest(userId);

  const { safeQuestions, shuffleMap } = buildSafeQuestions(questions);
  const attempt = await TestAttempt.create({
    user: userId,
    mode: 'mistakes',
    questions: questions.map((q) => q._id),
    shuffleMap,
    status: 'in_progress',
  });

  return { attemptId: attempt._id, questions: safeQuestions, topicTitle: '', mode: 'mistakes' };
};

export const submitTest = async (userId, attemptId, answers) => {
  const attempt = await TestAttempt.findById(attemptId);
  if (!attempt) throw new ApiError(404, 'Test attempt not found');
  if (attempt.user.toString() !== userId.toString()) throw new ApiError(403, 'Not your test');
  if (attempt.status !== 'in_progress') throw new ApiError(400, 'Test already submitted');

  // Fetch full questions for grading + wrong answer display
  const questions = await Question.find({ _id: { $in: attempt.questions } });
  const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));

  const { graded, correctCount, total, score } = gradeAnswers({
    questionIds: attempt.questions,
    questionMap,
    shuffleMap: attempt.shuffleMap,
    answers,
  });

  // TestAttempt requires a selected option, so only real answers are stored.
  const gradedAnswers = graded
    .filter((g) => g.selectedOption !== null)
    .map((g) => ({
      question: g.question._id,
      selectedOption: g.selectedOption,
      isCorrect: g.isCorrect,
      timeSpent: g.timeSpent,
    }));

  const wrongQuestions = graded
    .filter((g) => !g.isCorrect)
    .map(({ question, mapEntry, selectedOption }) => {
      const { options, correctOption } = buildReviewOptions(question, mapEntry);
      return {
        _id: question._id,
        text: question.text, text_uz: question.text_uz, text_ru: question.text_ru,
        image: question.image || null,
        video: question.video || null,
        options,
        explanation: question.explanation,
        explanation_uz: question.explanation_uz,
        explanation_ru: question.explanation_ru,
        selectedOption,
        correctOption,
      };
    });

  // Completion bonus only when every question was actually answered,
  // so starting a test and submitting it empty earns nothing.
  const answeredAll = total > 0 && gradedAnswers.length === total;
  let xpEarned = correctCount * XP_PER_CORRECT;
  if (answeredAll) xpEarned += XP_BONUS_COMPLETE;
  if (answeredAll && score === 100) xpEarned += XP_BONUS_PERFECT;

  // Atomic "in_progress → completed" so a double submit can't award XP twice.
  const completed = await TestAttempt.findOneAndUpdate(
    { _id: attempt._id, status: 'in_progress' },
    {
      $set: {
        answers: gradedAnswers,
        score,
        correctCount,
        xpEarned,
        status: 'completed',
        completedAt: new Date(),
      },
    },
    { new: true }
  );
  if (!completed) throw new ApiError(400, 'Test already submitted');

  const user = await User.findById(userId);
  user.xp += xpEarned;
  user.level = calculateLevel(user.xp);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const last = await TestAttempt.findOne({ user: userId, status: 'completed', _id: { $ne: attempt._id } }).sort({ completedAt: -1 });
  const isFirstCompletedTest = !last;

  if (last?.completedAt) {
    const d = new Date(last.completedAt); d.setHours(0, 0, 0, 0);
    const diff = Math.round((today - d) / 86400000);
    if (diff === 1) user.streak += 1;
    else if (diff > 1) user.streak = 1;
    else if (user.streak === 0) user.streak = 1;
  } else { user.streak = 1; }
  await user.save();

  // Referral reward is granted on the user's FIRST completed test ever
  // (across regular tests — battle/exam completions don't count, to
  // keep the "real engagement" bar consistent and simple).
  if (isFirstCompletedTest) {
    try { await completeReferralIfEligible(userId); } catch { /* non-critical, don't fail the test submission */ }
  }

  return {
    attemptId: attempt._id,
    score,
    correctCount,
    totalQuestions: total,
    xpEarned,
    newXp: user.xp,
    newLevel: user.level,
    newStreak: user.streak,
    wrongQuestions,
    passed: score >= 70,
  };
};

export const getTestHistory = async (userId, limit = 10) => {
  return TestAttempt.find({ user: userId, status: 'completed' })
    .populate('topic', 'title title_uz title_ru')
    .sort({ completedAt: -1 }).limit(limit)
    .select('score correctCount xpEarned completedAt topic mode');
};

export const getAttemptResult = async (attemptId, userId) => {
  const attempt = await TestAttempt.findById(attemptId)
    .populate('topic', 'title title_uz title_ru').populate('questions');
  if (!attempt) throw new ApiError(404, 'Attempt not found');
  if (attempt.user.toString() !== userId.toString()) throw new ApiError(403, 'Not your attempt');
  // The populated questions include the correct answers — never hand them
  // out while the test is still being taken.
  if (attempt.status !== 'completed') throw new ApiError(400, 'Results are available after the test is submitted');
  return attempt;
};
