import { Router } from 'express';
import {
  listTopics, getTopic, createTopic, updateTopic, deleteTopic, uploadTopicThumbnail,
} from '../controllers/topic.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { optionalAuth } from '../middleware/optionalAuth.middleware.js';
import { adminOnly } from '../middleware/admin.middleware.js';
import { uploadTopicThumbnail as multerThumbnail } from '../config/multer.js';

const router = Router();

router.get('/', optionalAuth, listTopics);
router.get('/:id', getTopic);
router.post('/', protect, adminOnly, createTopic);
router.patch('/:id', protect, adminOnly, updateTopic);
router.delete('/:id', protect, adminOnly, deleteTopic);
router.post('/:id/thumbnail', protect, adminOnly, multerThumbnail.single('thumbnail'), uploadTopicThumbnail);

export default router;
