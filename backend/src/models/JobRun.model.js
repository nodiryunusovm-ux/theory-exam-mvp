import mongoose from 'mongoose';

/**
 * One record per scheduled job and day, so a daily job (e.g. streak
 * reminders) runs once even if several triggers fire or the server restarts.
 */
const jobRunSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    day: { type: String, required: true }, // YYYY-MM-DD (Tashkent)
    finishedAt: { type: Date, default: null },
    result: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

jobRunSchema.index({ name: 1, day: 1 }, { unique: true });

export const JobRun = mongoose.model('JobRun', jobRunSchema);
