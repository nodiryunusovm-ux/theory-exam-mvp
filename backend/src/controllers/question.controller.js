import { asyncHandler } from '../utils/asyncHandler.js';
import * as questionService from '../services/question.service.js';

// GET /api/questions?topicId=&page=&limit=
export const listQuestions = asyncHandler(async (req, res) => {
  const { topicId, page = 1, limit = 50 } = req.query;
  if (!topicId) return res.status(400).json({ success: false, message: 'topicId is required' });

  const isAdmin = req.user?.role === 'admin';
  const result = await questionService.getQuestionsByTopic(topicId, {
    publishedOnly: !isAdmin,
    page: parseInt(page),
    limit: parseInt(limit),
  });
  res.json({ success: true, data: result });
});

// GET /api/questions/:id
export const getQuestion = asyncHandler(async (req, res) => {
  const question = await questionService.getQuestionById(req.params.id);
  res.json({ success: true, data: { question } });
});

// POST /api/questions
export const createQuestion = asyncHandler(async (req, res) => {
  // Parse answers if sent as JSON string (multipart/form-data)
  let answers = req.body.answers;
  if (typeof answers === 'string') {
    try { answers = JSON.parse(answers); } catch { answers = []; }
  }

  const question = await questionService.createQuestion({ ...req.body, answers });
  res.status(201).json({ success: true, data: { question } });
});

// PATCH /api/questions/:id
export const updateQuestion = asyncHandler(async (req, res) => {
  let updates = { ...req.body };
  if (typeof updates.answers === 'string') {
    try { updates.answers = JSON.parse(updates.answers); } catch { delete updates.answers; }
  }
  if (typeof updates.tags === 'string') {
    try { updates.tags = JSON.parse(updates.tags); } catch { delete updates.tags; }
  }

  const question = await questionService.updateQuestion(req.params.id, updates);
  res.json({ success: true, data: { question } });
});

// DELETE /api/questions/:id
export const deleteQuestion = asyncHandler(async (req, res) => {
  await questionService.deleteQuestion(req.params.id);
  res.json({ success: true, message: 'Question deleted' });
});

// POST /api/questions/:id/image  (multipart/form-data)
export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No image file provided' });
  const altData = {
    alt: req.body.alt || '',
    alt_uz: req.body.alt_uz || '',
    alt_ru: req.body.alt_ru || '',
  };
  const question = await questionService.attachQuestionImage(req.params.id, req.file, altData);
  res.json({ success: true, data: { question } });
});

// DELETE /api/questions/:id/image
export const deleteImage = asyncHandler(async (req, res) => {
  const question = await questionService.removeQuestionImage(req.params.id);
  res.json({ success: true, data: { question } });
});

// POST /api/questions/:id/video  (multipart/form-data — file upload)
export const uploadVideo = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No video file provided' });
  const question = await questionService.attachQuestionVideo(req.params.id, req.file, req.body);
  res.json({ success: true, data: { question } });
});

// POST /api/questions/:id/video-youtube  (JSON — YouTube URL)
export const setYoutubeVideo = asyncHandler(async (req, res) => {
  const { youtubeUrl, ...videoData } = req.body;
  if (!youtubeUrl) return res.status(400).json({ success: false, message: 'youtubeUrl is required' });
  const question = await questionService.attachYoutubeVideo(req.params.id, youtubeUrl, videoData);
  res.json({ success: true, data: { question } });
});

// DELETE /api/questions/:id/video
export const deleteVideo = asyncHandler(async (req, res) => {
  const question = await questionService.removeQuestionVideo(req.params.id);
  res.json({ success: true, data: { question } });
});
