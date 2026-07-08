import { asyncHandler } from '../utils/asyncHandler.js';
import * as referralService from '../services/referral.service.js';

// @route  GET /api/referral/my-code
// @access Private
export const getMyCode = asyncHandler(async (req, res) => {
  const code = await referralService.getOrCreateReferralCode(req.user._id);
  res.json({ success: true, data: { referralCode: code } });
});

// @route  GET /api/referral/stats
// @access Private
export const getStats = asyncHandler(async (req, res) => {
  const stats = await referralService.getReferralStats(req.user._id);
  res.json({ success: true, data: stats });
});
