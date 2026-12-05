import mongoose from 'mongoose';

/**
 * Answer option — bilingual text + correctness flag.
 * _id: false because options are embedded and indexed by position,
 * not by ObjectId.
 */
const answerSchema = new mongoose.Schema(
  {
    text:    { type: String, trim: true },
    text_uz: { type: String, trim: true },
    text_ru: { type: String, trim: true },
    isCorrect: { type: Boolean, required: true, default: false },
  },
  { _id: false }
);

/**
 * Image metadata — stored either as an uploaded file path
 * or a remote URL (Cloudinary, S3, etc. in future).
 */
const imageSchema = new mongoose.Schema(
  {
    url:      { type: String, default: null }, // /uploads/questions/images/uuid.jpg
    publicId: { type: String, default: null }, // for future Cloudinary integration
    alt:      { type: String, default: '' },   // accessibility alt text
    alt_uz:   { type: String, default: '' },
    alt_ru:   { type: String, default: '' },
  },
  { _id: false }
);

/**
 * Video metadata — supports both uploaded files and YouTube embeds.
 * Discriminated by videoType field.
 */
const videoSchema = new mongoose.Schema(
  {
    videoType:   { type: String, enum: ['upload', 'youtube'], default: null },
    url:         { type: String, default: null }, // file path OR YouTube embed URL
    youtubeId:   { type: String, default: null }, // extracted YouTube video ID
    title:       { type: String, default: '' },
    title_uz:    { type: String, default: '' },
    title_ru:    { type: String, default: '' },
    description: { type: String, default: '' },
    duration:    { type: Number, default: null }, // seconds
    thumbnail:   { type: String, default: null }, // auto-generated for YouTube
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    topic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: true,
      index: true,
    },

    // Category for cross-topic grouping (e.g. "road-signs", "right-of-way")
    category: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },

    // Bilingual question text
    text:    { type: String, trim: true, maxlength: 1000 },
    text_uz: { type: String, trim: true, maxlength: 1000 },
    text_ru: { type: String, trim: true, maxlength: 1000 },

    // Every question has its own image (road sign, situation diagram, etc.)
    image: { type: imageSchema, default: () => ({}) },

    // Every question has its own explanation video
    video: { type: videoSchema, default: () => ({}) },

    // Always exactly 4 answers, exactly 1 correct
    answers: {
      type: [answerSchema],
      validate: [
        {
          validator: (a) => a.length === 4,
          message: 'Each question must have exactly 4 answers',
        },
        {
          validator: (a) => a.filter((o) => o.isCorrect).length === 1,
          message: 'Each question must have exactly 1 correct answer',
        },
      ],
    },

    // Bilingual explanation shown after wrong answer
    explanation:    { type: String, trim: true, maxlength: 3000 },
    explanation_uz: { type: String, trim: true, maxlength: 3000 },
    explanation_ru: { type: String, trim: true, maxlength: 3000 },

    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
      index: true,
    },

    // Points awarded for correct answer (default 1, premium Qs worth more)
    points: { type: Number, default: 1, min: 1, max: 5 },

    // Gating — premium questions only available to premium users
    isPremium: { type: Boolean, default: false, index: true },

    // Tags for filtering (e.g. ["intersection", "priority", "signs"])
    tags: [{ type: String, trim: true }],

    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

// Compound indexes for common query patterns. (Mongoose has no `indexes`
// schema option — they must be declared with schema.index() to be created.)
questionSchema.index({ topic: 1, isPublished: 1 });
questionSchema.index({ category: 1, difficulty: 1 });
questionSchema.index({ isPremium: 1, isPublished: 1 });
questionSchema.index({ tags: 1 });

// Text search index for admin search
questionSchema.index(
  { text_uz: 'text', text_ru: 'text', explanation_uz: 'text', explanation_ru: 'text' },
  { name: 'question_text_search' }
);

export const Question = mongoose.model('Question', questionSchema);
