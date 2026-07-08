import { asyncHandler } from '../utils/asyncHandler.js';
import * as topicService from '../services/topic.service.js';

export const listTopics = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const topics = await topicService.getAllTopics(!isAdmin);
  res.json({ success: true, data: { topics } });
});

export const getTopic = asyncHandler(async (req, res) => {
  const topic = await topicService.getTopicById(req.params.id);
  res.json({ success: true, data: { topic } });
});

export const createTopic = asyncHandler(async (req, res) => {
  const topic = await topicService.createTopic(req.body);
  res.status(201).json({ success: true, data: { topic } });
});

export const updateTopic = asyncHandler(async (req, res) => {
  const topic = await topicService.updateTopic(req.params.id, req.body);
  res.json({ success: true, data: { topic } });
});

export const deleteTopic = asyncHandler(async (req, res) => {
  await topicService.deleteTopic(req.params.id);
  res.json({ success: true, message: 'Topic and all its questions deleted' });
});

export const uploadTopicThumbnail = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No image provided' });
  const topic = await topicService.attachTopicThumbnail(req.params.id, req.file);
  res.json({ success: true, data: { topic } });
});
