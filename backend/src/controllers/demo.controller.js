import { asyncHandler } from '../utils/asyncHandler.js';
import * as demoService from '../services/demo.service.js';

// @route  GET /api/demo/info
// @access Public
export const getDemoInfo = asyncHandler(async (req, res) => {
  const data = await demoService.getDemoInfo();
  res.json({ success: true, data });
});

// @route  POST /api/demo/start
// @access Public
export const startDemo = asyncHandler(async (req, res) => {
  const data = await demoService.startDemo();
  res.status(201).json({ success: true, data });
});

// @route  POST /api/demo/check
// @access Public
export const checkDemoAnswer = asyncHandler(async (req, res) => {
  const { token, questionId, selectedOption } = req.body || {};
  if (typeof token !== 'string' || !questionId) {
    return res.status(400).json({ success: false, message: 'token and questionId are required' });
  }
  const data = await demoService.checkDemoAnswer(token, questionId, selectedOption);
  res.json({ success: true, data });
});
