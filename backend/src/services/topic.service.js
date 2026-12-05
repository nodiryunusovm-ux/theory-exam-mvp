import fs from 'fs';
import { Topic } from '../models/Topic.model.js';
import { Question } from '../models/Question.model.js';
import { ApiError } from '../utils/ApiError.js';
import { uploadPathFromUrl } from '../config/multer.js';

export const getAllTopics = async (publishedOnly = true) => {
  const filter = publishedOnly ? { isPublished: true } : {};
  return Topic.find(filter).sort({ order: 1, createdAt: 1 });
};

export const getTopicById = async (id) => {
  const topic = await Topic.findById(id);
  if (!topic) throw new ApiError(404, 'Topic not found');
  return topic;
};

export const createTopic = async (data) => {
  const { title_uz, title_ru, description_uz, description_ru, order } = data;
  return Topic.create({
    title_uz, title_ru,
    description_uz, description_ru,
    order: order ?? 0,
    isPublished: true,
  });
};

export const updateTopic = async (id, updates) => {
  const topic = await Topic.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  if (!topic) throw new ApiError(404, 'Topic not found');
  return topic;
};

export const deleteTopic = async (id) => {
  const topic = await Topic.findById(id);
  if (!topic) throw new ApiError(404, 'Topic not found');

  // Remove thumbnail
  if (topic.thumbnailFilename) {
    const p = uploadPathFromUrl(`/uploads/images/${topic.thumbnailFilename}`);
    if (p && fs.existsSync(p)) fs.unlinkSync(p);
  }

  // Cascade: delete questions and their media
  const questions = await Question.find({ topic: id });
  for (const q of questions) {
    if (q.image?.url?.startsWith('/uploads/')) {
      const p = uploadPathFromUrl(q.image.url);
      if (p && fs.existsSync(p)) fs.unlinkSync(p);
    }
    if (q.video?.videoType === 'upload' && q.video?.url?.startsWith('/uploads/')) {
      const p = uploadPathFromUrl(q.video.url);
      if (p && fs.existsSync(p)) fs.unlinkSync(p);
    }
  }
  await Question.deleteMany({ topic: id });
  await topic.deleteOne();
};

export const attachTopicThumbnail = async (topicId, file) => {
  const topic = await Topic.findById(topicId);
  if (!topic) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new ApiError(404, 'Topic not found');
  }
  if (topic.thumbnailFilename) {
    const oldPath = uploadPathFromUrl(`/uploads/images/${topic.thumbnailFilename}`);
    if (oldPath && fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }
  topic.thumbnailUrl = `/uploads/images/${file.filename}`;
  topic.thumbnailFilename = file.filename;
  await topic.save();
  return topic;
};

export const syncQuestionCount = async (topicId) => {
  const [total, premium] = await Promise.all([
    Question.countDocuments({ topic: topicId, isPublished: true }),
    Question.countDocuments({ topic: topicId, isPublished: true, isPremium: true }),
  ]);
  await Topic.findByIdAndUpdate(topicId, {
    questionCount: total,
    premiumQuestionCount: premium,
  });
};
