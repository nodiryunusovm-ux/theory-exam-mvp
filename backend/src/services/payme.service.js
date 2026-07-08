import crypto from 'crypto';
import { Payment } from '../models/Payment.model.js';
import { User } from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

// Payme test merchant: https://test.paycom.uz
// Payme prod merchant: https://checkout.paycom.uz
const PAYME_URL = env.paymeEnv === 'production'
  ? 'https://checkout.paycom.uz'
  : 'https://test.paycom.uz';

// Price: $4.99/month → ~62,375 UZS (in tiyin: 6237500)
// Payme uses TIYIN (1 UZS = 100 tiyin)
export const PREMIUM_PRICE_TIYIN = env.premiumPriceTiyin || 6237500;
export const PREMIUM_PRICE_UZS = PREMIUM_PRICE_TIYIN / 100;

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
  };

  const encoded = Buffer.from(JSON.stringify(params)).toString('base64');
  return `${PAYME_URL}/${encoded}`;
};

/**
 * Verifies Payme webhook Basic Auth header.
 * Payme sends: Authorization: Basic base64(PAYME_ID:PAYME_KEY)
 */
export const verifyPaymeAuth = (authHeader) => {
  if (!authHeader || !authHeader.startsWith('Basic ')) return false;
  const encoded = authHeader.split(' ')[1];
  const decoded = Buffer.from(encoded, 'base64').toString('utf8');
  const [id, key] = decoded.split(':');
  return id === env.paymeId && key === env.paymeKey;
};

/**
 * Handle Payme JSONRPC methods.
 * Payme calls these methods on your server to verify and confirm payments.
 */
export const handlePaymeMethod = async (method, params) => {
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
    default:
      throw { code: -32601, message: 'Method not found' };
  }
};

// Verify the order exists and amount is correct
const checkPerformTransaction = async (params) => {
  const orderId = params.account?.order_id;
  const userId = params.account?.user_id;
  const amount = params.amount;

  if (!orderId || !userId) {
    throw { code: -31050, message: 'Invalid account' };
  }

  if (amount !== PREMIUM_PRICE_TIYIN) {
    throw { code: -31001, message: 'Wrong amount' };
  }

  const user = await User.findById(userId);
  if (!user) throw { code: -31050, message: 'User not found' };

  return { allow: true };
};

// Create a pending payment record
const createTransaction = async (params) => {
  const { id: transactionId, time, amount, account } = params;
  const orderId = account?.order_id;
  const userId = account?.user_id;

  // Check if transaction already exists
  let payment = await Payment.findOne({ transactionId });
  if (payment) {
    if (payment.status === 'cancelled') {
      throw { code: -31008, message: 'Transaction cancelled' };
    }
    return {
      create_time: payment.createdAt.getTime(),
      transaction: payment._id.toString(),
      state: 1,
    };
  }

  if (amount !== PREMIUM_PRICE_TIYIN) {
    throw { code: -31001, message: 'Wrong amount' };
  }

  const user = await User.findById(userId);
  if (!user) throw { code: -31050, message: 'User not found' };

  payment = await Payment.create({
    user: userId,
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
    state: 1,
  };
};

// Confirm and activate subscription
const performTransaction = async (params) => {
  const { id: transactionId } = params;
  const payment = await Payment.findOne({ transactionId });

  if (!payment) throw { code: -31003, message: 'Transaction not found' };
  if (payment.status === 'completed') {
    return {
      perform_time: payment.paidAt.getTime(),
      transaction: payment._id.toString(),
      state: 2,
    };
  }
  if (payment.status === 'cancelled') {
    throw { code: -31008, message: 'Transaction cancelled' };
  }

  // Activate premium subscription for 1 month
  const expiresAt = new Date();
  expiresAt.setMonth(expiresAt.getMonth() + 1);

  await User.findByIdAndUpdate(payment.user, {
    subscription: 'premium',
    subscriptionExpiresAt: expiresAt,
  });

  payment.status = 'completed';
  payment.paidAt = new Date();
  await payment.save();

  return {
    perform_time: payment.paidAt.getTime(),
    transaction: payment._id.toString(),
    state: 2,
  };
};

// Cancel transaction
const cancelTransaction = async (params) => {
  const { id: transactionId, reason } = params;
  const payment = await Payment.findOne({ transactionId });

  if (!payment) throw { code: -31003, message: 'Transaction not found' };

  if (payment.status === 'completed') {
    // Can't cancel a completed payment — would need to refund
    throw { code: -31007, message: 'Cannot cancel completed transaction' };
  }

  payment.status = 'cancelled';
  payment.rawPayload = { ...payment.rawPayload, cancelReason: reason };
  await payment.save();

  return {
    cancel_time: Date.now(),
    transaction: payment._id.toString(),
    state: -1,
  };
};

// Check transaction status
const checkTransaction = async (params) => {
  const { id: transactionId } = params;
  const payment = await Payment.findOne({ transactionId });

  if (!payment) throw { code: -31003, message: 'Transaction not found' };

  const stateMap = { pending: 1, completed: 2, cancelled: -1, refunded: -2 };
  return {
    create_time: payment.createdAt.getTime(),
    perform_time: payment.paidAt ? payment.paidAt.getTime() : 0,
    cancel_time: 0,
    transaction: payment._id.toString(),
    state: stateMap[payment.status] ?? 1,
    reason: null,
  };
};
