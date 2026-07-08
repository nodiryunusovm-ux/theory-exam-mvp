import crypto from 'crypto';
import { Payment } from '../models/Payment.model.js';
import { User } from '../models/User.model.js';
import { env } from '../config/env.js';

export const PREMIUM_PRICE_UZS = env.premiumPriceUzs || 62375;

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
 * Click sends: sign_time, sign_string = MD5(click_trans_id + service_id + secret_key + merchant_trans_id + amount + action + sign_time)
 */
export const verifyClickSign = (params) => {
  const {
    click_trans_id,
    service_id,
    merchant_trans_id,
    amount,
    action,
    sign_time,
    sign_string,
  } = params;

  const raw = `${click_trans_id}${service_id}${env.clickSecretKey}${merchant_trans_id}${amount}${action}${sign_time}`;
  const expected = crypto.createHash('md5').update(raw).digest('hex');
  return expected === sign_string;
};

/**
 * Click sends two requests:
 * action=0 → Prepare (verify order)
 * action=1 → Complete (confirm payment)
 */
export const handleClickWebhook = async (params) => {
  const {
    click_trans_id,
    merchant_trans_id: orderId,
    amount,
    action,
    error,
  } = params;

  if (!verifyClickSign(params)) {
    return { error: -1, error_note: 'Invalid sign' };
  }

  // action 0: Prepare — verify the order
  if (action === '0' || action === 0) {
    const amountNum = parseFloat(amount);
    if (Math.abs(amountNum - PREMIUM_PRICE_UZS) > 1) {
      return { error: -2, error_note: 'Incorrect parameter amount' };
    }

    // Extract userId from orderId (format: "userId_timestamp")
    const userId = orderId.split('_')[0];
    const user = await User.findById(userId);
    if (!user) return { error: -5, error_note: 'User not found' };

    return {
      click_trans_id,
      merchant_trans_id: orderId,
      merchant_prepare_id: orderId,
      error: 0,
      error_note: 'Success',
    };
  }

  // action 1: Complete — activate subscription
  if (action === '1' || action === 1) {
    if (parseInt(error) < 0) {
      // Payment was cancelled by user
      await Payment.findOneAndUpdate(
        { orderId },
        { status: 'cancelled' }
      );
      return { error: 0, error_note: 'Success' };
    }

    const userId = orderId.split('_')[0];

    // Create or update payment record
    let payment = await Payment.findOne({ orderId });
    if (!payment) {
      payment = await Payment.create({
        user: userId,
        provider: 'click',
        transactionId: click_trans_id.toString(),
        orderId,
        amount: PREMIUM_PRICE_UZS,
        status: 'pending',
        rawPayload: params,
      });
    }

    if (payment.status === 'completed') {
      return { error: 0, error_note: 'Already completed' };
    }

    // Activate premium for 1 month
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 1);

    await User.findByIdAndUpdate(userId, {
      subscription: 'premium',
      subscriptionExpiresAt: expiresAt,
    });

    payment.status = 'completed';
    payment.paidAt = new Date();
    await payment.save();

    return {
      click_trans_id,
      merchant_trans_id: orderId,
      merchant_confirm_id: orderId,
      error: 0,
      error_note: 'Success',
    };
  }

  return { error: -3, error_note: 'Action not found' };
};
