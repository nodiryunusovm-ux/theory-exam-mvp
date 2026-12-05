import crypto from 'crypto';
import mongoose from 'mongoose';
import { Payment } from '../models/Payment.model.js';
import { User } from '../models/User.model.js';
import { env } from '../config/env.js';
import { extendedExpiry } from '../utils/subscription.js';

// Payme test merchant: https://test.paycom.uz
// Payme prod merchant: https://checkout.paycom.uz
const PAYME_URL = env.paymeEnv === 'production'
  ? 'https://checkout.paycom.uz'
  : 'https://test.paycom.uz';

// Price: $4.99/month → ~62,375 UZS (in tiyin: 6237500)
// Payme uses TIYIN (1 UZS = 100 tiyin)
export const PREMIUM_PRICE_TIYIN = env.premiumPriceTiyin || 6237500;
export const PREMIUM_PRICE_UZS = PREMIUM_PRICE_TIYIN / 100;

// Payme cancels a created-but-unpaid transaction after 12 hours.
const TRANSACTION_TIMEOUT_MS = 12 * 60 * 60 * 1000;
// Payme cancel reason 4 = "transaction cancelled by timeout"
const CANCEL_REASON_TIMEOUT = 4;

const STATE = { CREATED: 1, PERFORMED: 2, CANCELLED: -1, CANCELLED_AFTER_PERFORM: -2 };

const paymeError = (code, message, data = null) => ({ code, message, data });

/**
 * Generate a Payme checkout URL.
 * Encodes order info in base64 as per Payme docs.
 */
export const createPaymeUrl = (user, orderId) => {
  const params = {
    m: env.paymeId,        // merchant ID
    ac: {
      order_id: orderId,   // our custom param passed back in webhook
      user_id: user._id.toString(),
    },
    a: PREMIUM_PRICE_TIYIN,
    l: 'uz',               // language
    c: `${env.clientUrl}/payment/success`, // where Payme sends the user back
  };

  const encoded = Buffer.from(JSON.stringify(params)).toString('base64');
  return `${PAYME_URL}/${encoded}`;
};

const safeEqual = (a, b) => {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
};

/**
 * Verifies Payme webhook Basic Auth header.
 * Payme sends: Authorization: Basic base64("Paycom:" + merchant key).
 * The login is always the literal "Paycom", not the merchant ID.
 */
export const verifyPaymeAuth = (authHeader) => {
  if (!env.paymeKey || !authHeader || !authHeader.startsWith('Basic ')) return false;
  const decoded = Buffer.from(authHeader.slice(6), 'base64').toString('utf8');
  const sep = decoded.indexOf(':');
  if (sep === -1) return false;
  const login = decoded.slice(0, sep);
  const key = decoded.slice(sep + 1);
  return login === 'Paycom' && safeEqual(key, env.paymeKey);
};

/**
 * Handle Payme JSONRPC methods.
 * Payme calls these methods on your server to verify and confirm payments.
 */
export const handlePaymeMethod = async (method, params = {}) => {
  switch (method) {
    case 'CheckPerformTransaction':
      return checkPerformTransaction(params);
    case 'CreateTransaction':
      return createTransaction(params);
    case 'PerformTransaction':
      return performTransaction(params);
    case 'CancelTransaction':
      return cancelTransaction(params);
    case 'CheckTransaction':
      return checkTransaction(params);
    case 'GetStatement':
      return getStatement(params);
    default:
      throw paymeError(-32601, 'Method not found');
  }
};

/** Validates the account fields and amount; returns the user. */
const validateOrder = async (params) => {
  const orderId = params.account?.order_id;
  const userId = params.account?.user_id;

  if (!orderId || !userId || !mongoose.isValidObjectId(userId)) {
    throw paymeError(-31050, 'Invalid account', 'order_id');
  }
  // Our order IDs are "<userId>_<random>" — the two must agree.
  if (!String(orderId).startsWith(`${userId}_`)) {
    throw paymeError(-31050, 'Order does not belong to this user', 'order_id');
  }
  if (params.amount !== PREMIUM_PRICE_TIYIN) {
    throw paymeError(-31001, 'Wrong amount');
  }

  const user = await User.findById(userId);
  if (!user) throw paymeError(-31050, 'User not found', 'user_id');
  return { user, orderId };
};

const stateOf = (payment) => {
  if (payment.status === 'completed') return STATE.PERFORMED;
  if (payment.status === 'refunded') return STATE.CANCELLED_AFTER_PERFORM;
  if (payment.status === 'cancelled') return STATE.CANCELLED;
  return STATE.CREATED;
};

const isExpired = (payment) =>
  payment.status === 'pending' && Date.now() - payment.createdAt.getTime() > TRANSACTION_TIMEOUT_MS;

const cancelByTimeout = async (payment) => {
  payment.status = 'cancelled';
  payment.cancelledAt = new Date();
  payment.cancelReason = CANCEL_REASON_TIMEOUT;
  await payment.save();
};

// Verify the order exists and amount is correct
const checkPerformTransaction = async (params) => {
  await validateOrder(params);
  return { allow: true };
};

// Create a pending payment record
const createTransaction = async (params) => {
  const { id: transactionId } = params;

  // Repeated call for the same Payme transaction → same answer.
  const existing = await Payment.findOne({ provider: 'payme', transactionId });
  if (existing) {
    if (existing.status !== 'pending') {
      throw paymeError(-31008, 'Transaction is not in a state to be created');
    }
    if (isExpired(existing)) {
      await cancelByTimeout(existing);
      throw paymeError(-31008, 'Transaction timed out');
    }
    return {
      create_time: existing.createdAt.getTime(),
      transaction: existing._id.toString(),
      state: STATE.CREATED,
    };
  }

  const { user, orderId } = await validateOrder(params);

  // Another Payme transaction is already open (or paid) for this order.
  const sameOrder = await Payment.findOne({ orderId });
  if (sameOrder) {
    throw paymeError(-31050, 'Order is already being paid', 'order_id');
  }

  const payment = await Payment.create({
    user: user._id,
    provider: 'payme',
    transactionId,
    orderId,
    amount: PREMIUM_PRICE_UZS,
    status: 'pending',
    rawPayload: params,
  });

  return {
    create_time: payment.createdAt.getTime(),
    transaction: payment._id.toString(),
    state: STATE.CREATED,
  };
};

// Confirm and activate subscription
const performTransaction = async (params) => {
  const { id: transactionId } = params;
  const payment = await Payment.findOne({ provider: 'payme', transactionId });

  if (!payment) throw paymeError(-31003, 'Transaction not found');
  if (payment.status === 'completed') {
    return {
      perform_time: payment.paidAt.getTime(),
      transaction: payment._id.toString(),
      state: STATE.PERFORMED,
    };
  }
  if (payment.status !== 'pending') {
    throw paymeError(-31008, 'Transaction cancelled');
  }
  if (isExpired(payment)) {
    await cancelByTimeout(payment);
    throw paymeError(-31008, 'Transaction timed out');
  }

  // Atomic pending → completed, so Premium is granted exactly once.
  const paid = await Payment.findOneAndUpdate(
    { _id: payment._id, status: 'pending' },
    { $set: { status: 'completed', paidAt: new Date() } },
    { new: true }
  );
  if (!paid) {
    const current = await Payment.findById(payment._id);
    if (current?.status === 'completed') {
      return { perform_time: current.paidAt.getTime(), transaction: current._id.toString(), state: STATE.PERFORMED };
    }
    throw paymeError(-31008, 'Transaction cancelled');
  }

  // Add the paid month on top of any time the user still has.
  const user = await User.findById(paid.user);
  if (user) {
    user.subscription = 'premium';
    user.subscriptionExpiresAt = extendedExpiry(user.subscriptionExpiresAt, { months: paid.subscriptionMonths || 1 });
    await user.save();
  }

  return {
    perform_time: paid.paidAt.getTime(),
    transaction: paid._id.toString(),
    state: STATE.PERFORMED,
  };
};

// Cancel transaction
const cancelTransaction = async (params) => {
  const { id: transactionId, reason } = params;
  const payment = await Payment.findOne({ provider: 'payme', transactionId });

  if (!payment) throw paymeError(-31003, 'Transaction not found');

  // Already cancelled → repeat the same answer.
  if (payment.status === 'cancelled' || payment.status === 'refunded') {
    return {
      cancel_time: payment.cancelledAt ? payment.cancelledAt.getTime() : 0,
      transaction: payment._id.toString(),
      state: stateOf(payment),
    };
  }

  if (payment.status === 'completed') {
    // Premium has already been delivered; refunds are handled manually.
    throw paymeError(-31007, 'Cannot cancel completed transaction');
  }

  payment.status = 'cancelled';
  payment.cancelledAt = new Date();
  payment.cancelReason = typeof reason === 'number' ? reason : null;
  await payment.save();

  return {
    cancel_time: payment.cancelledAt.getTime(),
    transaction: payment._id.toString(),
    state: STATE.CANCELLED,
  };
};

// Check transaction status
const checkTransaction = async (params) => {
  const { id: transactionId } = params;
  const payment = await Payment.findOne({ provider: 'payme', transactionId });

  if (!payment) throw paymeError(-31003, 'Transaction not found');

  return {
    create_time: payment.createdAt.getTime(),
    perform_time: payment.paidAt ? payment.paidAt.getTime() : 0,
    cancel_time: payment.cancelledAt ? payment.cancelledAt.getTime() : 0,
    transaction: payment._id.toString(),
    state: stateOf(payment),
    reason: payment.cancelReason ?? null,
  };
};

// List transactions created in a time range (used by Payme for reconciliation)
const getStatement = async (params) => {
  const from = Number(params.from) || 0;
  const to = Number(params.to) || Date.now();

  const payments = await Payment.find({
    provider: 'payme',
    createdAt: { $gte: new Date(from), $lte: new Date(to) },
  }).sort({ createdAt: 1 });

  return {
    transactions: payments.map((p) => ({
      id: p.transactionId,
      time: p.rawPayload?.time ?? p.createdAt.getTime(),
      amount: Math.round(p.amount * 100),
      account: { order_id: p.orderId, user_id: p.user.toString() },
      create_time: p.createdAt.getTime(),
      perform_time: p.paidAt ? p.paidAt.getTime() : 0,
      cancel_time: p.cancelledAt ? p.cancelledAt.getTime() : 0,
      transaction: p._id.toString(),
      state: stateOf(p),
      reason: p.cancelReason ?? null,
    })),
  };
};
