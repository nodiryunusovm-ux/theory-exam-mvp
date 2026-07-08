import mongoose from 'mongoose';

const referralSchema = new mongoose.Schema(
  {
    referrer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    referee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true, // one referral record per invited user
    },
    status: {
      type: String,
      enum: ['pending', 'completed'],
      default: 'pending',
      // pending  → referee registered but hasn't completed first test yet
      // completed → first test done, rewards granted
    },
    // Referrer reward: +3 days Premium per friend
    referrerRewardDays: { type: Number, default: 3 },
    referrerRewarded: { type: Boolean, default: false },

    // Referee bonus: +3 days Premium for being invited
    refereeRewardDays: { type: Number, default: 3 },
    refereeRewarded: { type: Boolean, default: false },

    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

referralSchema.index({ referrer: 1, status: 1 });

export const Referral = mongoose.model('Referral', referralSchema);
