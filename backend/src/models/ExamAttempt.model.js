import mongoose from 'mongoose';

const examAnswerSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    selectedOption: {
      type: Number, // null if skipped/unanswered
      default: null,
    },
    isCorrect: {
      type: Boolean,
      default: false,
    },
    timeSpent: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const examAttemptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // 20 questions randomly picked from ALL published topics
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],

    // Shuffle map: { questionId: { correctIndex, originalToShuffled } }
    shuffleMap: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },

    answers: [examAnswerSchema],

    score: { type: Number, min: 0, max: 100, default: null },
    correctCount: { type: Number, default: 0 },
    xpEarned: { type: Number, default: 0 },

    // Timer: 30 minutes = 1800 seconds
    timeLimitSeconds: { type: Number, default: 1800 },
    timeUsedSeconds: { type: Number, default: 0 },
    timedOut: { type: Boolean, default: false },

    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress',
    },

    passed: { type: Boolean, default: false }, // score >= 70

    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

examAttemptSchema.index({ user: 1, createdAt: -1 });

export const ExamAttempt = mongoose.model('ExamAttempt', examAttemptSchema);
