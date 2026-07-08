import { TestAttempt } from '../models/TestAttempt.model.js';

/**
 * Builds the dashboard payload for a given user.
 * Now pulls real test statistics from the TestAttempt collection.
 */
export const getDashboardStats = async (user) => {
  const attempts = await TestAttempt.find({
    user: user._id,
    status: 'completed',
  }).select('score');

  const completedTests = attempts.length;
  const correctAnswerRate =
    completedTests > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / completedTests)
      : 0;

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      subscription: user.subscription,
    },
    stats: {
      xp: user.xp,
      level: user.level,
      streak: user.streak,
      completedTests,
      correctAnswerRate,
    },
  };
};
