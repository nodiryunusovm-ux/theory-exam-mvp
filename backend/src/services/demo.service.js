import { Question } from '../models/Question.model.js';
import { ApiError } from '../utils/ApiError.js';
import { shuffleOptions } from '../utils/shuffleOptions.js';
import { seal, unseal } from '../utils/sealedToken.js';

/**
 * Demo test for visitors without an account: a few random free questions,
 * answered one by one with instant feedback. Nothing is stored — the
 * correct answers travel in an encrypted token the visitor can't read.
 */

export const DEMO_QUESTION_COUNT = 10;
export const DEMO_MIN_QUESTIONS = 5;
const DEMO_TTL_SECONDS = 2 * 60 * 60;

const DEMO_MATCH = { isPublished: true, isPremium: false };

/** Whether the demo can run, plus real numbers for the landing page. */
export const getDemoInfo = async () => {
  const [freeCount, totalQuestions] = await Promise.all([
    Question.countDocuments(DEMO_MATCH),
    Question.countDocuments({ isPublished: true }),
  ]);
  return {
    available: freeCount >= DEMO_MIN_QUESTIONS,
    questionCount: Math.min(freeCount, DEMO_QUESTION_COUNT),
    totalQuestions,
  };
};

export const startDemo = async () => {
  const questions = await Question.aggregate([
    { $match: DEMO_MATCH },
    { $sample: { size: DEMO_QUESTION_COUNT } },
    { $project: { text: 1, text_uz: 1, text_ru: 1, image: 1, answers: 1 } },
  ]);

  if (questions.length < DEMO_MIN_QUESTIONS) {
    throw new ApiError(404, 'The demo test is not available yet', [], 'DEMO_UNAVAILABLE');
  }

  const correct = {};
  const safeQuestions = questions.map((q) => {
    const { shuffledOptions, correctIndex } = shuffleOptions(q.answers || []);
    correct[q._id.toString()] = correctIndex;
    return {
      _id: q._id,
      text: q.text, text_uz: q.text_uz, text_ru: q.text_ru,
      image: q.image || null,
      options: shuffledOptions,
    };
  });

  return {
    token: seal({ c: correct }, DEMO_TTL_SECONDS),
    questions: safeQuestions,
  };
};

/** Checks one answer and reveals the correct option with its explanation. */
export const checkDemoAnswer = async (token, questionId, selectedOption) => {
  const data = unseal(token);
  if (!data?.c) {
    throw new ApiError(400, 'The demo test has expired. Please start a new one.', [], 'DEMO_EXPIRED');
  }

  const qId = String(questionId ?? '');
  if (!Object.prototype.hasOwnProperty.call(data.c, qId)) {
    throw new ApiError(400, 'This question is not part of the demo test');
  }

  const question = await Question.findById(qId)
    .select('explanation explanation_uz explanation_ru video')
    .lean();
  if (!question) throw new ApiError(404, 'Question not found');

  const correctOption = data.c[qId];
  const selected = Number.isInteger(selectedOption) && selectedOption >= 0 && selectedOption < 4
    ? selectedOption
    : null;

  return {
    questionId: qId,
    isCorrect: selected !== null && selected === correctOption,
    correctOption,
    explanation: question.explanation || '',
    explanation_uz: question.explanation_uz || '',
    explanation_ru: question.explanation_ru || '',
    video: question.video?.url ? question.video : null,
  };
};
