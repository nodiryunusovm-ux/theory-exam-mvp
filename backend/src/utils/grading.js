/**
 * Shared grading helpers for tests, exams and battles.
 *
 * The rules that keep scores honest:
 *   - only questions that belong to the attempt are graded;
 *   - each question is graded once (the first answer for it wins);
 *   - the score is out of ALL questions in the attempt, so skipping
 *     questions (or sending only the ones you know) never raises it.
 */

const MAX_TIME_PER_QUESTION_MS = 30 * 60 * 1000;

/** Reads a shuffle-map entry from either a Mongoose Map or a plain object. */
export const getMapEntry = (shuffleMap, questionId) =>
  shuffleMap?.get ? shuffleMap.get(questionId) : shuffleMap?.[questionId];

/** Accepts only 0..optionCount-1 as a selected option; anything else is "no answer". */
const normalizeSelected = (value, optionCount) =>
  Number.isInteger(value) && value >= 0 && value < optionCount ? value : null;

const normalizeTime = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, MAX_TIME_PER_QUESTION_MS);
};

/**
 * Rebuilds the options in the order this player saw them, with the
 * index of the correct one — used to show the review after submission.
 */
export const buildReviewOptions = (question, mapEntry) => {
  const original = question.answers || [];
  let options = original;
  let correctOption = original.findIndex((a) => a.isCorrect);

  if (mapEntry?.originalToShuffled) {
    const shuffled = new Array(original.length);
    Object.entries(mapEntry.originalToShuffled).forEach(([origIdx, shuffledIdx]) => {
      shuffled[shuffledIdx] = original[Number(origIdx)];
    });
    options = shuffled.filter(Boolean);
    correctOption = mapEntry.correctIndex;
  }

  return { options, correctOption };
};

/**
 * Grades submitted answers.
 *
 * @param {object}   p
 * @param {Array}    p.questionIds  ids of the questions in this attempt
 * @param {Map}      p.questionMap  id string → full Question document
 * @param {Map|object} p.shuffleMap per-question { correctIndex, originalToShuffled }
 * @param {Array}    p.answers      [{ questionId, selectedOption, timeSpent }] from the client
 * @returns {{ graded: Array, correctCount: number, total: number, score: number, answeredIds: Set }}
 */
export const gradeAnswers = ({ questionIds, questionMap, shuffleMap, answers }) => {
  const allowed = new Set(questionIds.map((id) => id.toString()));
  const answeredIds = new Set();
  const graded = [];
  let correctCount = 0;

  for (const answer of Array.isArray(answers) ? answers : []) {
    const qId = String(answer?.questionId ?? '');
    if (!allowed.has(qId) || answeredIds.has(qId)) continue;

    const question = questionMap.get(qId);
    if (!question) continue;
    answeredIds.add(qId);

    const optionCount = (question.answers || []).length;
    const selectedOption = normalizeSelected(answer.selectedOption, optionCount);
    const mapEntry = getMapEntry(shuffleMap, qId);

    let isCorrect = false;
    if (selectedOption !== null) {
      isCorrect = mapEntry
        ? selectedOption === mapEntry.correctIndex
        : question.answers[selectedOption]?.isCorrect === true;
    }
    if (isCorrect) correctCount++;

    graded.push({
      question,
      mapEntry,
      selectedOption,
      isCorrect,
      timeSpent: normalizeTime(answer.timeSpent),
    });
  }

  // Questions deleted after the attempt started can't be graded, so the
  // denominator is the attempt's questions that still exist.
  const total = questionIds.filter((id) => questionMap.has(id.toString())).length;
  const score = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  return { graded, correctCount, total, score, answeredIds };
};
