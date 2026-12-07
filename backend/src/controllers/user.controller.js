import { asyncHandler } from '../utils/asyncHandler.js';
import { getDashboardStats } from '../services/user.service.js';
import { getProgress as buildProgress } from '../services/progress.service.js';

// @route   GET /api/users/dashboard
// @access  Private
export const getDashboard = asyncHandler(async (req, res) => {
  const dashboardData = await getDashboardStats(req.user);

  res.status(200).json({
    success: true,
    data: dashboardData,
  });
});

// @route   GET /api/users/progress
// @access  Private
// Exam readiness, weak topics and the number of mistakes to work on.
export const getProgress = asyncHandler(async (req, res) => {
  const data = await buildProgress(req.user);
  res.status(200).json({ success: true, data });
});
