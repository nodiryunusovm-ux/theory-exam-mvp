import { asyncHandler } from '../utils/asyncHandler.js';
import * as testService from '../services/test.service.js';

// @route  POST /api/tests/start
// @access Private
export const startTest = asyncHandler(async (req, res) => {
  const { topicId } = req.body;
  if (!topicId) {
    return res.status(400).json({ success: false, message: 'topicId is required' });
  }
  const data = await testService.startTest(req.user._id, topicId);
  res.status(201).json({ success: true, data });
});

// @route  POST /api/tests/mistakes/start
// @access Private
export const startMistakesTest = asyncHandler(async (req, res) => {
  const data = await testService.startMistakesTest(req.user._id);
  res.status(201).json({ success: true, data });
});

// @route  POST /api/tests/:id/submit
// @access Private
export const submitTest = asyncHandler(async (req, res) => {
  const { answers } = req.body;
  if (!answers || !Array.isArray(answers)) {
    return res.status(400).json({ success: false, message: 'answers array is required' });
  }
  const result = await testService.submitTest(req.user._id, req.params.id, answers);
  res.json({ success: true, data: result });
});

// @route  GET /api/tests/history
// @access Private
export const getHistory = asyncHandler(async (req, res) => {
  const history = await testService.getTestHistory(req.user._id);
  res.json({ success: true, data: { history } });
});

// @route  GET /api/tests/:id/result
// @access Private
export const getResult = asyncHandler(async (req, res) => {
  const attempt = await testService.getAttemptResult(req.params.id, req.user._id);
  res.json({ success: true, data: { attempt } });
});
