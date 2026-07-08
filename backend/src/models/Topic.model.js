import mongoose from 'mongoose';

/**
 * Topic = a learning chapter (e.g. "Road Signs", "Right of Way").
 * Videos and explanations now live on individual questions, NOT here.
 * Topics only hold metadata and a thumbnail for the topic card.
 */
const topicSchema = new mongoose.Schema(
  {
    title:    { type: String, trim: true, maxlength: 100 },
    title_uz: { type: String, trim: true, maxlength: 100 },
    title_ru: { type: String, trim: true, maxlength: 100 },

    description:    { type: String, trim: true, maxlength: 500 },
    description_uz: { type: String, trim: true, maxlength: 500 },
    description_ru: { type: String, trim: true, maxlength: 500 },

    // Thumbnail image for the topic card
    thumbnailUrl:      { type: String, default: null },
    thumbnailFilename: { type: String, default: null },

    // Display order on the topics list page
    order: { type: Number, default: 0 },

    isPublished: { type: Boolean, default: true },

    // Cached counts — updated whenever questions are added/removed/published
    questionCount:        { type: Number, default: 0 },
    premiumQuestionCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

topicSchema.index({ order: 1, isPublished: 1 });

export const Topic = mongoose.model('Topic', topicSchema);
