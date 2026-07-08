import { TestAttempt } from '../models/TestAttempt.model.js';
import { Question } from '../models/Question.model.js';
import { User } from '../models/User.model.js';
import { Topic } from '../models/Topic.model.js';
import { ApiError } from '../utils/ApiError.js';
import { getRandomQuestions } from './question.service.js';
import { shuffleOptions } from '../utils/shuffleOptions.js';
import { completeReferralIfEligible } from './referral.service.js';

const XP_PER_CORRECT = 10;
const XP_BONUS_COMPLETE = 50;
const XP_BONUS_PERFECT = 100;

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

export const startTest = async (userId, topicId) => {
  const topic = await Topic.findById(topicId);
  if (!topic) throw new ApiError(404, 'Topic not found');
  if (!topic.isPublished) throw new ApiError(400, 'Topic is not available yet');

  const user = await User.findById(userId);
  const isPremium = user?.subscription === 'premium';

  const questions = await getRandomQuestions(topicId, 20, isPremium);
  if (questions.length === 0) throw new ApiError(400, 'This topic has no published questions yet');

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

export const submitTest = async (userId, attemptId, answers) => {
  const attempt = await TestAttempt.findById(attemptId);
  if (!attempt) throw new ApiError(404, 'Test attempt not found');
  if (attempt.user.toString() !== userId.toString()) throw new ApiError(403, 'Not your test');
  if (attempt.status !== 'in_progress') throw new ApiError(400, 'Test already submitted');

  // Fetch full questions for grading + wrong answer display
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
    const isCorrect = mapEntry
      ? answer.selectedOption === mapEntry.correctIndex
      : (question.answers || [])[answer.selectedOption]?.isCorrect === true;

    if (isCorrect) correctCount++;
    gradedAnswers.push({
      question: question._id,
      selectedOption: answer.selectedOption,
      isCorrect,
      timeSpent: answer.timeSpent ?? 0,
    });

    if (!isCorrect) {
      // Reconstruct shuffled display options
      let displayOptions = question.answers || [];
      let correctDisplayIndex = (question.answers || []).findIndex((a) => a.isCorrect);

      if (mapEntry?.originalToShuffled) {
        const shuffled = new Array(displayOptions.length);
        Object.entries(mapEntry.originalToShuffled).forEach(([origIdx, shuffledIdx]) => {
          shuffled[shuffledIdx] = displayOptions[Number(origIdx)];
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
        explanation: question.explanation,
        explanation_uz: question.explanation_uz,
        explanation_ru: question.explanation_ru,
        selectedOption: answer.selectedOption,
        correctOption: correctDisplayIndex,
      });
    }
  }

  const total = gradedAnswers.length;
  const score = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  let xpEarned = correctCount * XP_PER_CORRECT + XP_BONUS_COMPLETE;
  if (score === 100) xpEarned += XP_BONUS_PERFECT;

  attempt.answers = gradedAnswers;
  attempt.score = score;
  attempt.correctCount = correctCount;
  attempt.xpEarned = xpEarned;
  attempt.status = 'completed';
  attempt.completedAt = new Date();
  await attempt.save();

  const user = await User.findById(userId);
  user.xp += xpEarned;
  user.level = calculateLevel(user.xp);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const last = await TestAttempt.findOne({ user: userId, status: 'completed', _id: { $ne: attemptId } }).sort({ completedAt: -1 });
  const isFirstCompletedTest = !last;

  if (last?.completedAt) {
    const d = new Date(last.completedAt); d.setHours(0, 0, 0, 0);
    const diff = Math.round((today - d) / 86400000);
    if (diff === 1) user.streak += 1;
    else if (diff > 1) user.streak = 1;
  } else { user.streak = 1; }
  await user.save();

  // Referral reward is granted on the user's FIRST completed test ever
  // (across regular tests — battle/exam completions don't count, to
  // keep the "real engagement" bar consistent and simple).
  if (isFirstCompletedTest) {
    try { await completeReferralIfEligible(userId); } catch { /* non-critical, don't fail the test submission */ }
  }

  return { attemptId, score, correctCount, totalQuestions: total, xpEarned, newXp: user.xp, newLevel: user.level, newStreak: user.streak, wrongQuestions, passed: score >= 70 };
};

export const getTestHistory = async (userId, limit = 10) => {
  return TestAttempt.find({ user: userId, status: 'completed' })
    .populate('topic', 'title title_uz title_ru')
    .sort({ completedAt: -1 }).limit(limit)
    .select('score correctCount xpEarned completedAt topic');
};

export const getAttemptResult = async (attemptId, userId) => {
  const attempt = await TestAttempt.findById(attemptId)
    .populate('topic', 'title title_uz title_ru').populate('questions');
  if (!attempt) throw new ApiError(404, 'Attempt not found');
  if (attempt.user.toString() !== userId.toString()) throw new ApiError(403, 'Not your attempt');
  return attempt;
};
