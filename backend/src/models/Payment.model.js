import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    provider: {
      type: String,
      enum: ['payme', 'click'],
      required: true,
    },
    // Provider's transaction ID
    transactionId: {
      type: String,
      required: true,
      unique: true,
    },
    // Our internal order ID sent to the provider
    orderId: {
      type: String,
      required: true,
      unique: true,
    },
    amount: {
      type: Number, // in UZS (tiyin = amount * 100 for Payme)
      required: true,
    },
    currency: {
      type: String,
      default: 'UZS',
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'cancelled', 'refunded'],
      default: 'pending',
    },
    // Subscription period granted
    subscriptionMonths: {
      type: Number,
      default: 1,
    },
    // Raw webhook payload for debugging
    rawPayload: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    // Provider's cancel reason code (Payme sends a number)
    cancelReason: {
      type: Number,
      default: null,
    },
    // Click needs an integer "merchant_prepare_id" from us at the Prepare
    // step and sends it back on Complete.
    clickPrepareId: {
      type: Number,
      default: undefined,
    },
  },
  { timestamps: true }
);

paymentSchema.index({ clickPrepareId: 1 }, { unique: true, sparse: true });
paymentSchema.index({ provider: 1, createdAt: 1 });

export const Payment = mongoose.model('Payment', paymentSchema);
