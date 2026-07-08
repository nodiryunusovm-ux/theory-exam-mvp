/**
 * Shuffles question answers for display.
 * Works with both old `options` and new `answers` field naming.
 *
 * Returns:
 *   shuffledOptions  — answers in random order, isCorrect REMOVED (safe for client)
 *   correctIndex     — index of correct answer in shuffled array
 *   originalToShuffled — map: original index → shuffled index
 */
export const shuffleOptions = (options = []) => {
  const indices = options.map((_, i) => i);

  // Fisher-Yates
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  const originalToShuffled = {};
  indices.forEach((origIdx, shuffledIdx) => {
    originalToShuffled[origIdx] = shuffledIdx;
  });

  const correctOriginalIndex = options.findIndex((o) => o.isCorrect);
  const correctIndex = originalToShuffled[correctOriginalIndex];

  const shuffledOptions = indices.map((origIdx) => {
    const o = options[origIdx];
    // Support both `text` (old) and bilingual fields (new)
    return {
      text:    o.text    || '',
      text_uz: o.text_uz || '',
      text_ru: o.text_ru || '',
      // Never include isCorrect — server holds it in shuffleMap
    };
  });

  return { shuffledOptions, correctIndex, originalToShuffled };
};
