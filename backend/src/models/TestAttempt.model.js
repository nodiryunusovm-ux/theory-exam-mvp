import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    selectedOption: {
      type: Number, // index 0-3 of the chosen option
      required: true,
      min: 0,
      max: 3,
    },
    isCorrect: {
      type: Boolean,
      required: true,
    },
    timeSpent: {
      type: Number, // milliseconds spent on this question
      default: 0,
    },
  },
  { _id: false }
);

const testAttemptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // 'topic' — a test on one topic; 'mistakes' — questions the user got
    // wrong last time, from any topic (no single topic).
    mode: {
      type: String,
      enum: ['topic', 'mistakes'],
      default: 'topic',
    },
    topic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: function requireTopic() { return this.mode !== 'mistakes'; },
      default: null,
    },
    // The 20 questions selected for this attempt (random subset)
    questions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question',
      },
    ],
    // Stores the shuffled option order for each question so we can
    // grade answers correctly even though options were displayed randomly.
    // Format: { questionId: { originalToShuffled: {0:2, 1:0, 2:3, 3:1}, correctIndex: 2 } }
    shuffleMap: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
    answers: [answerSchema],
    // Score as percentage 0-100
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: null, // null until test is submitted
    },
    correctCount: {
      type: Number,
      default: 0,
    },
    xpEarned: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed', 'abandoned'],
      default: 'in_progress',
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

testAttemptSchema.index({ user: 1, createdAt: -1 });
testAttemptSchema.index({ user: 1, topic: 1 });

export const TestAttempt = mongoose.model('TestAttempt', testAttemptSchema);
