import { asyncHandler } from '../utils/asyncHandler.js';
import { v4 as uuidv4 } from 'uuid';
import {
  createPaymeUrl,
  verifyPaymeAuth,
  handlePaymeMethod,
  PREMIUM_PRICE_TIYIN,
} from '../services/payme.service.js';
import {
  createClickUrl,
  handleClickWebhook,
  PREMIUM_PRICE_UZS,
} from '../services/click.service.js';
import { Payment } from '../models/Payment.model.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const paymentsDisabled = () =>
  new ApiError(503, 'Online payment is not available yet', [], 'PAYMENTS_DISABLED');

// @route  GET /api/payment/info
// @access Private
export const getPaymentInfo = asyncHandler(async (req, res) => {
  const user = req.user;
  const lastPayment = await Payment.findOne({
    user: user._id,
    status: 'completed',
  }).sort({ paidAt: -1 });

  res.json({
    success: true,
    data: {
      subscription: user.subscription,
      subscriptionExpiresAt: user.subscriptionExpiresAt,
      premiumPriceUzs: PREMIUM_PRICE_UZS,
      premiumPriceTiyin: PREMIUM_PRICE_TIYIN,
      // Which payment buttons the site should show
      providers: { payme: env.paymeEnabled, click: env.clickEnabled },
      lastPayment: lastPayment
        ? { provider: lastPayment.provider, paidAt: lastPayment.paidAt }
        : null,
    },
  });
});

// @route  GET /api/payment/providers
// @access Public — lets the pricing page show only the payment buttons that work
export const getPaymentProviders = (req, res) => {
  res.json({
    success: true,
    data: {
      providers: { payme: env.paymeEnabled, click: env.clickEnabled },
      premiumPriceUzs: PREMIUM_PRICE_UZS,
    },
  });
};

// @route  POST /api/payment/payme/checkout
// @access Private
export const paymeCheckout = asyncHandler(async (req, res) => {
  if (!env.paymeEnabled) throw paymentsDisabled();
  const orderId = `${req.user._id}_${uuidv4().slice(0, 8)}`;
  const url = createPaymeUrl(req.user, orderId);
  res.json({ success: true, data: { url, orderId } });
});

// @route  POST /api/payment/payme/webhook
// @access Public (called by Payme servers)
export const paymeWebhook = asyncHandler(async (req, res) => {
  const { method, params, id } = req.body || {};

  // Payme expects JSON-RPC errors with HTTP 200, including auth failures.
  if (!verifyPaymeAuth(req.headers.authorization)) {
    return res.json({
      id,
      error: { code: -32504, message: 'Insufficient privilege', data: null },
    });
  }

  try {
    const result = await handlePaymeMethod(method, params);
    res.json({ id, result });
  } catch (err) {
    // Our own Payme errors carry a negative JSON-RPC code; anything else
    // (e.g. a database error) is reported as a generic internal error.
    const isPaymeError = typeof err?.code === 'number' && err.code < 0;
    if (!isPaymeError) {
      // eslint-disable-next-line no-console
      console.error('Payme webhook error:', err);
    }
    res.json({
      id,
      error: {
        code: isPaymeError ? err.code : -32400,
        message: isPaymeError ? err.message : 'Internal error',
        data: isPaymeError ? err.data ?? null : null,
      },
    });
  }
});

// @route  POST /api/payment/click/checkout
// @access Private
export const clickCheckout = asyncHandler(async (req, res) => {
  if (!env.clickEnabled) throw paymentsDisabled();
  const orderId = `${req.user._id}_${uuidv4().slice(0, 8)}`;
  const url = createClickUrl(req.user, orderId);
  res.json({ success: true, data: { url, orderId } });
});

// @route  POST /api/payment/click/webhook
// @access Public (called by Click servers)
export const clickWebhook = asyncHandler(async (req, res) => {
  try {
    const result = await handleClickWebhook(req.body);
    res.json(result);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Click webhook error:', err);
    res.json({
      click_trans_id: req.body?.click_trans_id,
      merchant_trans_id: req.body?.merchant_trans_id,
      error: -7,
      error_note: 'Failed to update user',
    });
  }
});
