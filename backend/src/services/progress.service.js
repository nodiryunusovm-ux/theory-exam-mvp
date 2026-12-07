import { TestAttempt } from '../models/TestAttempt.model.js';
import { ExamAttempt } from '../models/ExamAttempt.model.js';
import { Question } from '../models/Question.model.js';
import { Topic } from '../models/Topic.model.js';
import { isPremiumActive } from '../utils/subscription.js';

/**
 * Exam readiness, weak topics and the "work on mistakes" list, all built
 * from the answers a user gave in completed tests and exams.
 */

const HISTORY_TESTS = 200;
const HISTORY_EXAMS = 50;
const RECENT_ANSWERS = 100;
// Accuracy over fewer answers than this says little, so it counts in part.
const CONFIDENT_ANSWERS = 30;
const WEAK_TOPIC_MIN_ANSWERS = 5;
const WEAK_TOPIC_MAX_ACCURACY = 80;

/** Questions this user can get in tests: premium ones only with Premium. */
const bankFilter = (user) =>
  isPremiumActive(user) ? { isPublished: true } : { isPublished: true, isPremium: false };

/**
 * Every answered question from the user's completed tests and exams,
 * newest first. Unanswered exam questions are left out.
 */
export const getAnswerHistory = async (userId) => {
  const [tests, exams] = await Promise.all([
    TestAttempt.find({ user: userId, status: 'completed' })
      .sort({ completedAt: -1 }).limit(HISTORY_TESTS)
      .select('answers completedAt').lean(),
    ExamAttempt.find({ user: userId, status: 'completed' })
      .sort({ completedAt: -1 }).limit(HISTORY_EXAMS)
      .select('answers completedAt score').lean(),
  ]);

  const answers = [];
  for (const attempt of [...tests, ...exams]) {
    const at = new Date(attempt.completedAt || 0).getTime();
    for (const a of attempt.answers || []) {
      if (!a?.question || a.selectedOption === null || a.selectedOption === undefined) continue;
      answers.push({ questionId: a.question.toString(), isCorrect: a.isCorrect === true, at });
    }
  }
  answers.sort((x, y) => y.at - x.at);
  return { answers, exams };
};

/** questionId → was the latest answer correct (Map keeps newest first). */
const latestResults = (answers) => {
  const latest = new Map();
  for (const a of answers) {
    if (!latest.has(a.questionId)) latest.set(a.questionId, a.isCorrect);
  }
  return latest;
};

/**
 * Questions whose latest answer was wrong and that the user can still get,
 * most recent mistakes first.
 */
export const getMistakeQuestionIds = async (user, limit = 20) => {
  const { answers } = await getAnswerHistory(user._id);
  const wrongIds = [...latestResults(answers)].filter(([, ok]) => !ok).map(([id]) => id);
  if (wrongIds.length === 0) return [];

  const available = await Question.find({ _id: { $in: wrongIds }, ...bankFilter(user) }).select('_id').lean();
  const availableIds = new Set(available.map((q) => q._id.toString()));
  return wrongIds.filter((id) => availableIds.has(id)).slice(0, limit);
};

export const readinessLevel = (readiness) => {
  if (readiness >= 85) return 'ready';
  if (readiness >= 70) return 'almost';
  if (readiness >= 40) return 'progress';
  return 'early';
};

/**
 * Readiness (0–100) mixes three signals:
 *   - accuracy of the latest answers (counted in part until there are enough),
 *   - mastery: share of the question bank whose latest answer is correct,
 *   - average of the last 3 exam simulations, when there are any.
 */
export const computeReadiness = ({ recentAccuracy, recentCount, masteryPct, examAvg }) => {
  const accuracy = recentAccuracy * Math.min(1, recentCount / CONFIDENT_ANSWERS);
  const value = examAvg === null
    ? 0.5 * accuracy + 0.5 * masteryPct
    : 0.4 * accuracy + 0.35 * masteryPct + 0.25 * examAvg;
  return Math.max(0, Math.min(100, Math.round(value)));
};

export const getProgress = async (user) => {
  const filter = bankFilter(user);
  const [{ answers, exams }, bankSize] = await Promise.all([
    getAnswerHistory(user._id),
    Question.countDocuments(filter),
  ]);

  const latest = latestResults(answers);
  const answeredIds = [...latest.keys()];
  const inBank = answeredIds.length
    ? await Question.find({ _id: { $in: answeredIds }, ...filter }).select('_id topic').lean()
    : [];
  const topicOf = new Map(inBank.map((q) => [q._id.toString(), q.topic?.toString()]));

  let mastered = 0;
  let mistakes = 0;
  for (const [id, ok] of latest) {
    if (!topicOf.has(id)) continue;
    if (ok) mastered++; else mistakes++;
  }

  const recent = answers.slice(0, RECENT_ANSWERS);
  const recentAccuracy = recent.length
    ? Math.round((recent.filter((a) => a.isCorrect).length / recent.length) * 100)
    : 0;
  const masteryPct = bankSize ? Math.round((mastered / bankSize) * 100) : 0;
  const lastExams = exams.slice(0, 3);
  const examAvg = lastExams.length
    ? Math.round(lastExams.reduce((sum, e) => sum + (e.score || 0), 0) / lastExams.length)
    : null;

  const readiness = computeReadiness({ recentAccuracy, recentCount: recent.length, masteryPct, examAvg });

  // Weak topics: lowest accuracy among topics with enough answers.
  const perTopic = new Map();
  for (const a of answers) {
    const topicId = topicOf.get(a.questionId);
    if (!topicId) continue;
    const s = perTopic.get(topicId) || { total: 0, correct: 0 };
    s.total++;
    if (a.isCorrect) s.correct++;
    perTopic.set(topicId, s);
  }
  const weakCandidates = [...perTopic]
    .filter(([, s]) => s.total >= WEAK_TOPIC_MIN_ANSWERS)
    .map(([topicId, s]) => ({ topicId, answers: s.total, accuracy: Math.round((s.correct / s.total) * 100) }))
    .filter((t) => t.accuracy < WEAK_TOPIC_MAX_ACCURACY)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3);
  const topics = weakCandidates.length
    ? await Topic.find({ _id: { $in: weakCandidates.map((t) => t.topicId) } }).select('title title_uz title_ru').lean()
    : [];
  const topicById = new Map(topics.map((t) => [t._id.toString(), t]));
  const weakTopics = weakCandidates
    .filter((t) => topicById.has(t.topicId))
    .map((t) => {
      const topic = topicById.get(t.topicId);
      return { ...t, title: topic.title, title_uz: topic.title_uz, title_ru: topic.title_ru };
    });

  return {
    readiness,
    level: readinessLevel(readiness),
    answeredTotal: answers.length,
    recentAccuracy,
    mastered,
    mistakes,
    seen: mastered + mistakes,
    bankSize,
    masteryPct,
    examAvg,
    examCount: exams.length,
    canTakeExam: isPremiumActive(user),
    weakTopics,
  };
};
