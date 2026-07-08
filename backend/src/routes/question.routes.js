import { Router } from 'express';
import {
  listQuestions, getQuestion, createQuestion, updateQuestion, deleteQuestion,
  uploadImage, deleteImage, uploadVideo, setYoutubeVideo, deleteVideo,
} from '../controllers/question.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { optionalAuth } from '../middleware/optionalAuth.middleware.js';
import { adminOnly } from '../middleware/admin.middleware.js';
import { uploadQuestionImage, uploadQuestionVideo } from '../config/multer.js';

const router = Router();

// Read — logged in users (admin sees unpublished)
router.get('/', optionalAuth, listQuestions);
router.get('/:id', protect, getQuestion);

// Admin — CRUD
router.post('/', protect, adminOnly, createQuestion);
router.patch('/:id', protect, adminOnly, updateQuestion);
router.delete('/:id', protect, adminOnly, deleteQuestion);

// Admin — image media
router.post('/:id/image', protect, adminOnly, uploadQuestionImage.single('image'), uploadImage);
router.delete('/:id/image', protect, adminOnly, deleteImage);

// Admin — video media (file upload OR YouTube URL)
router.post('/:id/video', protect, adminOnly, uploadQuestionVideo.single('video'), uploadVideo);
router.post('/:id/video-youtube', protect, adminOnly, setYoutubeVideo);
router.delete('/:id/video', protect, adminOnly, deleteVideo);

export default router;
