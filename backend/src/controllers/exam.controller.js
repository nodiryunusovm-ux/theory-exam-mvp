import { asyncHandler } from '../utils/asyncHandler.js';
import { startExam, submitExam, getExamHistory } from '../services/exam.service.js';

// @route  POST /api/exam/start
// @access Private + Premium
export const startExamController = asyncHandler(async (req, res) => {
  const data = await startExam(req.user._id);
  res.status(201).json({ success: true, data });
});

// @route  POST /api/exam/:id/submit
// @access Private + Premium
export const submitExamController = asyncHandler(async (req, res) => {
  const { answers, timedOut } = req.body;
  if (!answers || !Array.isArray(answers)) {
    return res.status(400).json({ success: false, message: 'answers array is required' });
  }
  const result = await submitExam(req.user._id, req.params.id, answers, timedOut || false);
  res.json({ success: true, data: result });
});

// @route  GET /api/exam/history
// @access Private + Premium
export const getExamHistoryController = asyncHandler(async (req, res) => {
  const history = await getExamHistory(req.user._id);
  res.json({ success: true, data: { history } });
});
