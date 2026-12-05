import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const playerResultSchema = new mongoose.Schema(
  {
    score: { type: Number, default: null },
    correctCount: { type: Number, default: 0 },
    timeTotal: { type: Number, default: 0 }, // ms
    answers: [
      {
        question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
        selectedOption: Number,
        isCorrect: Boolean,
        timeSpent: Number,
        _id: false,
      },
    ],
    // When this player received their questions — used to measure their
    // time on the server instead of trusting client-reported timings.
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { _id: false }
);

const battleSchema = new mongoose.Schema(
  {
    inviteCode: {
      type: String,
      unique: true,
      default: () => uuidv4().slice(0, 8).toUpperCase(), // e.g. "A3F7B2C1"
    },
    topic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: true,
    },
    // Same 20 questions for both players — fair battle
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],

    // Each player gets their own shuffle map (different random order per player)
    creatorShuffleMap: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    opponentShuffleMap: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },

    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    opponent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    creatorResult: { type: playerResultSchema, default: () => ({}) },
    opponentResult: { type: playerResultSchema, default: () => ({}) },

    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null = draw or not finished
    },

    status: {
      type: String,
      enum: ['waiting', 'active', 'completed'],
      default: 'waiting',
    },

    xpReward: {
      type: Number,
      default: 150, // XP for winner (loser gets 30)
    },
  },
  { timestamps: true }
);

battleSchema.index({ creator: 1, createdAt: -1 });
battleSchema.index({ opponent: 1, createdAt: -1 });

export const Battle = mongoose.model('Battle', battleSchema);
