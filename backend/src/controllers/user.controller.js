import { asyncHandler } from '../utils/asyncHandler.js';
import { getDashboardStats } from '../services/user.service.js';

// @route   GET /api/users/dashboard
// @access  Private
export const getDashboard = asyncHandler(async (req, res) => {
  const dashboardData = await getDashboardStats(req.user);

  res.status(200).json({
    success: true,
    data: dashboardData,
  });
});
