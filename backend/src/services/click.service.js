import crypto from 'crypto';
import mongoose from 'mongoose';
import { Payment } from '../models/Payment.model.js';
import { User } from '../models/User.model.js';
import { env } from '../config/env.js';
import { extendedExpiry } from '../utils/subscription.js';

export const PREMIUM_PRICE_UZS = env.premiumPriceUzs || 62375;

// Click SHOP API error codes
const ERR = {
  SIGN: -1,          // SIGN CHECK FAILED
  AMOUNT: -2,        // Incorrect parameter amount
  ACTION: -3,        // Action not found
  ALREADY_PAID: -4,  // Already paid
  USER: -5,          // User does not exist
  TRANSACTION: -6,   // Transaction does not exist
  REQUEST: -8,       // Error in request from click
  CANCELLED: -9,     // Transaction cancelled
};

/**
 * Generate Click checkout URL.
 * Click uses a redirect-based flow.
 */
export const createClickUrl = (user, orderId) => {
  const params = new URLSearchParams({
    service_id: env.clickServiceId,
    merchant_id: env.clickMerchantId,
    amount: PREMIUM_PRICE_UZS,
    transaction_param: orderId,
    return_url: `${env.clientUrl}/payment/success`,
  });

  return `https://my.click.uz/services/pay?${params.toString()}`;
};

/**
 * Verify Click webhook signature.
 *   Prepare  (action=0): MD5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + amount + action + sign_time)
 *   Complete (action=1): MD5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + merchant_prepare_id + amount + action + sign_time)
 */
export const verifyClickSign = (params) => {
  const {
    click_trans_id,
    service_id,
    merchant_trans_id,
    merchant_prepare_id,
    amount,
    action,
    sign_time,
    sign_string,
  } = params;

  if (!env.clickSecretKey || !sign_string) return false;

  const preparepart = String(action) === '1' ? `${merchant_prepare_id ?? ''}` : '';
  const raw = `${click_trans_id}${service_id}${env.clickSecretKey}${merchant_trans_id}${preparepart}${amount}${action}${sign_time}`;
  const expected = crypto.createHash('md5').update(raw).digest('hex');

  const a = Buffer.from(expected);
  const b = Buffer.from(String(sign_string).toLowerCase());
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const reply = (params, fields) => ({
  click_trans_id: params.click_trans_id,
  merchant_trans_id: params.merchant_trans_id,
  ...fields,
});

/** Order IDs are "<userId>_<random>"; returns the user ID or null. */
const userIdFromOrder = (orderId) => {
  const userId = String(orderId || '').split('_')[0];
  return mongoose.isValidObjectId(userId) ? userId : null;
};

/** Next integer prepare ID (Click requires an int). Retries on a rare collision. */
const createPendingClickPayment = async (data) => {
  for (let attempt = 0; attempt < 5; attempt++) {
    const last = await Payment.findOne({ clickPrepareId: { $ne: null } })
      .sort({ clickPrepareId: -1 })
      .select('clickPrepareId');
    try {
      return await Payment.create({ ...data, clickPrepareId: (last?.clickPrepareId || 0) + 1 });
    } catch (err) {
      if (err?.code !== 11000 || !err.keyPattern?.clickPrepareId) throw err;
    }
  }
  throw new Error('Could not allocate a Click prepare ID');
};

const prepare = async (params) => {
  const { click_trans_id, merchant_trans_id: orderId, amount } = params;

  if (Math.abs(parseFloat(amount) - PREMIUM_PRICE_UZS) > 1) {
    return reply(params, { error: ERR.AMOUNT, error_note: 'Incorrect parameter amount' });
  }

  const userId = userIdFromOrder(orderId);
  const user = userId ? await User.findById(userId) : null;
  if (!user) return reply(params, { error: ERR.USER, error_note: 'User does not exist' });

  let payment = await Payment.findOne({ orderId });
  if (payment?.status === 'completed') {
    return reply(params, { error: ERR.ALREADY_PAID, error_note: 'Already paid' });
  }
  if (payment?.status === 'cancelled') {
    return reply(params, { error: ERR.CANCELLED, error_note: 'Transaction cancelled' });
  }

  if (!payment) {
    payment = await createPendingClickPayment({
      user: user._id,
      provider: 'click',
      transactionId: String(click_trans_id),
      orderId,
      amount: PREMIUM_PRICE_UZS,
      status: 'pending',
      rawPayload: params,
    });
  }

  return reply(params, {
    merchant_prepare_id: payment.clickPrepareId,
    error: 0,
    error_note: 'Success',
  });
};

const complete = async (params) => {
  const { merchant_trans_id: orderId, merchant_prepare_id, amount, error } = params;

  const payment = await Payment.findOne({
    provider: 'click',
    orderId,
    clickPrepareId: Number(merchant_prepare_id),
  });
  if (!payment) {
    return reply(params, { error: ERR.TRANSACTION, error_note: 'Transaction does not exist' });
  }

  if (payment.status === 'completed') {
    return reply(params, { merchant_confirm_id: payment.clickPrepareId, error: ERR.ALREADY_PAID, error_note: 'Already paid' });
  }
  if (payment.status === 'cancelled') {
    return reply(params, { error: ERR.CANCELLED, error_note: 'Transaction cancelled' });
  }

  // Click reports a failed / cancelled payment with a negative error.
  if (parseInt(error, 10) < 0) {
    payment.status = 'cancelled';
    payment.cancelledAt = new Date();
    await payment.save();
    return reply(params, { error: ERR.CANCELLED, error_note: 'Transaction cancelled' });
  }

  if (Math.abs(parseFloat(amount) - PREMIUM_PRICE_UZS) > 1) {
    return reply(params, { error: ERR.AMOUNT, error_note: 'Incorrect parameter amount' });
  }

  // Atomic pending → completed, so Premium is granted exactly once.
  const paid = await Payment.findOneAndUpdate(
    { _id: payment._id, status: 'pending' },
    { $set: { status: 'completed', paidAt: new Date(), rawPayload: params } },
    { new: true }
  );
  if (!paid) {
    return reply(params, { merchant_confirm_id: payment.clickPrepareId, error: ERR.ALREADY_PAID, error_note: 'Already paid' });
  }

  // Add the paid month on top of any time the user still has.
  const user = await User.findById(paid.user);
  if (user) {
    user.subscription = 'premium';
    user.subscriptionExpiresAt = extendedExpiry(user.subscriptionExpiresAt, { months: paid.subscriptionMonths || 1 });
    await user.save();
  }

  return reply(params, {
    merchant_confirm_id: paid.clickPrepareId,
    error: 0,
    error_note: 'Success',
  });
};

/**
 * Click sends two requests:
 * action=0 → Prepare (verify order, reserve it)
 * action=1 → Complete (confirm payment)
 */
export const handleClickWebhook = async (params = {}) => {
  if (!verifyClickSign(params)) {
    return reply(params, { error: ERR.SIGN, error_note: 'SIGN CHECK FAILED' });
  }

  const action = String(params.action);
  if (action === '0') return prepare(params);
  if (action === '1') return complete(params);

  return reply(params, { error: ERR.ACTION, error_note: 'Action not found' });
};
