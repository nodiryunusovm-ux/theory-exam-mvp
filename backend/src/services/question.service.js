import { Question } from '../models/Question.model.js';
import { Topic } from '../models/Topic.model.js';
import { ApiError } from '../utils/ApiError.js';
import { storeUpload, removeStored, discardUpload } from './mediaStorage.service.js';
import { extractYoutubeId, buildEmbedUrl, buildThumbnailUrl } from '../utils/youtube.js';

// ─── Count sync ─────────────────────────────────────────────────────────────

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

// ─── List ────────────────────────────────────────────────────────────────────

export const getQuestionsByTopic = async (topicId, { publishedOnly = true, page = 1, limit = 50 } = {}) => {
  const filter = { topic: topicId };
  if (publishedOnly) filter.isPublished = true;

  const skip = (page - 1) * limit;
  const [questions, total] = await Promise.all([
    Question.find(filter)
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      // Exclude heavy fields from list view — only fetch when needed
      .select('-video.description -explanation -explanation_uz -explanation_ru'),
    Question.countDocuments(filter),
  ]);

  return { questions, total, page, totalPages: Math.ceil(total / limit) };
};

export const getQuestionById = async (id) => {
  const q = await Question.findById(id).populate('topic', 'title title_uz title_ru');
  if (!q) throw new ApiError(404, 'Question not found');
  return q;
};

// ─── Create ──────────────────────────────────────────────────────────────────

export const createQuestion = async (data) => {
  const {
    topicId, text, text_uz, text_ru,
    answers, explanation, explanation_uz, explanation_ru,
    difficulty, category, tags, points, isPremium,
    imageAlt, imageAlt_uz, imageAlt_ru,
    youtubeUrl, videoTitle, videoTitle_uz, videoTitle_ru,
    videoDescription, videoDuration,
  } = data;

  const topic = await Topic.findById(topicId);
  if (!topic) throw new ApiError(404, 'Topic not found');

  // Validate answers
  if (!answers || answers.length !== 4) {
    throw new ApiError(400, 'Exactly 4 answers required');
  }
  if (answers.filter((a) => a.isCorrect).length !== 1) {
    throw new ApiError(400, 'Exactly 1 correct answer required');
  }

  // Build video object if YouTube URL provided
  let video = {};
  if (youtubeUrl) {
    const youtubeId = extractYoutubeId(youtubeUrl);
    if (!youtubeId) throw new ApiError(400, 'Invalid YouTube URL');
    video = {
      videoType: 'youtube',
      youtubeId,
      url: buildEmbedUrl(youtubeId),
      thumbnail: buildThumbnailUrl(youtubeId),
      title: videoTitle || '',
      title_uz: videoTitle_uz || '',
      title_ru: videoTitle_ru || '',
      description: videoDescription || '',
      duration: videoDuration ? parseInt(videoDuration) : null,
    };
  }

  const question = await Question.create({
    topic: topicId,
    text, text_uz, text_ru,
    answers,
    explanation, explanation_uz, explanation_ru,
    difficulty: difficulty || 'medium',
    category: category || '',
    tags: tags || [],
    points: points || 1,
    isPremium: isPremium || false,
    image: { alt: imageAlt || '', alt_uz: imageAlt_uz || '', alt_ru: imageAlt_ru || '' },
    video,
    isPublished: true,
  });

  await syncQuestionCount(topicId);
  return question;
};

// ─── Update ──────────────────────────────────────────────────────────────────

export const updateQuestion = async (id, updates) => {
  // Handle YouTube URL update
  if (updates.youtubeUrl !== undefined) {
    if (updates.youtubeUrl) {
      const youtubeId = extractYoutubeId(updates.youtubeUrl);
      if (!youtubeId) throw new ApiError(400, 'Invalid YouTube URL');
      updates['video.videoType'] = 'youtube';
      updates['video.youtubeId'] = youtubeId;
      updates['video.url'] = buildEmbedUrl(youtubeId);
      updates['video.thumbnail'] = buildThumbnailUrl(youtubeId);
    } else {
      // Clear video if URL cleared
      updates['video.videoType'] = null;
      updates['video.youtubeId'] = null;
      updates['video.url'] = null;
      updates['video.thumbnail'] = null;
    }
    delete updates.youtubeUrl;
  }

  const question = await Question.findByIdAndUpdate(id, { $set: updates }, {
    new: true,
    runValidators: true,
  });
  if (!question) throw new ApiError(404, 'Question not found');

  if (updates.isPublished !== undefined || updates.isPremium !== undefined) {
    await syncQuestionCount(question.topic);
  }
  return question;
};

// ─── Delete ──────────────────────────────────────────────────────────────────

export const deleteQuestion = async (id) => {
  const question = await Question.findById(id);
  if (!question) throw new ApiError(404, 'Question not found');

  // Clean up uploaded files
  if (question.image?.url) await removeStored(question.image.url);
  if (question.video?.videoType === 'upload' && question.video?.url) await removeStored(question.video.url);

  const topicId = question.topic;
  await question.deleteOne();
  await syncQuestionCount(topicId);
};

// ─── Media attachment ────────────────────────────────────────────────────────

export const attachQuestionImage = async (questionId, file, altData = {}) => {
  const question = await Question.findById(questionId);
  if (!question) {
    discardUpload(file);
    throw new ApiError(404, 'Question not found');
  }

  const stored = await storeUpload(file, 'questions/images');
  const oldUrl = question.image?.url;

  question.image = {
    url: stored.url,
    publicId: stored.key,
    alt: altData.alt || '',
    alt_uz: altData.alt_uz || '',
    alt_ru: altData.alt_ru || '',
  };
  await question.save();
  // Delete the replaced image only once the new one is saved.
  if (oldUrl && oldUrl !== stored.url) await removeStored(oldUrl);
  return question;
};

export const removeQuestionImage = async (questionId) => {
  const question = await Question.findById(questionId);
  if (!question) throw new ApiError(404, 'Question not found');

  const oldUrl = question.image?.url;
  question.image = { url: null, publicId: null, alt: '', alt_uz: '', alt_ru: '' };
  await question.save();
  if (oldUrl) await removeStored(oldUrl);
  return question;
};

export const attachQuestionVideo = async (questionId, file, videoData = {}) => {
  const question = await Question.findById(questionId);
  if (!question) {
    discardUpload(file);
    throw new ApiError(404, 'Question not found');
  }

  const stored = await storeUpload(file, 'questions/videos');
  const oldUrl = question.video?.videoType === 'upload' ? question.video?.url : null;

  question.video = {
    videoType: 'upload',
    url: stored.url,
    youtubeId: null,
    thumbnail: null,
    title: videoData.title || '',
    title_uz: videoData.title_uz || '',
    title_ru: videoData.title_ru || '',
    description: videoData.description || '',
    duration: videoData.duration ? parseInt(videoData.duration) : null,
  };
  await question.save();
  if (oldUrl && oldUrl !== stored.url) await removeStored(oldUrl);
  return question;
};

export const attachYoutubeVideo = async (questionId, youtubeUrl, videoData = {}) => {
  const question = await Question.findById(questionId);
  if (!question) throw new ApiError(404, 'Question not found');

  const youtubeId = extractYoutubeId(youtubeUrl);
  if (!youtubeId) throw new ApiError(400, 'Invalid YouTube URL');

  // The uploaded video it replaces is deleted after saving.
  const oldUrl = question.video?.videoType === 'upload' ? question.video?.url : null;

  question.video = {
    videoType: 'youtube',
    youtubeId,
    url: buildEmbedUrl(youtubeId),
    thumbnail: buildThumbnailUrl(youtubeId),
    title: videoData.title || '',
    title_uz: videoData.title_uz || '',
    title_ru: videoData.title_ru || '',
    description: videoData.description || '',
    duration: videoData.duration ? parseInt(videoData.duration) : null,
  };
  await question.save();
  if (oldUrl) await removeStored(oldUrl);
  return question;
};

export const removeQuestionVideo = async (questionId) => {
  const question = await Question.findById(questionId);
  if (!question) throw new ApiError(404, 'Question not found');

  const oldUrl = question.video?.videoType === 'upload' ? question.video?.url : null;
  question.video = { videoType: null, url: null, youtubeId: null, thumbnail: null };
  await question.save();
  if (oldUrl) await removeStored(oldUrl);
  return question;
};

// ─── Random question picker (for tests/battles/exam) ─────────────────────────

export const getRandomQuestions = async (topicId, count = 20, premiumUser = false) => {
  const filter = { topic: topicId, isPublished: true };
  if (!premiumUser) filter.isPremium = false;

  const questions = await Question.find(filter).select(
    'text text_uz text_ru image answers video.videoType explanation explanation_uz explanation_ru points'
  );

  // Fisher-Yates shuffle
  for (let i = questions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }
  return questions.slice(0, count);
};

export const getRandomQuestionsAllTopics = async (count = 20, premiumUser = false) => {
  const filter = { isPublished: true };
  if (!premiumUser) filter.isPremium = false;

  const questions = await Question.aggregate([
    { $match: filter },
    { $sample: { size: count } },
    {
      $project: {
        text: 1, text_uz: 1, text_ru: 1,
        image: 1, answers: 1, topic: 1,
        'video.videoType': 1,
        points: 1,
      },
    },
  ]);
  return questions;
};
