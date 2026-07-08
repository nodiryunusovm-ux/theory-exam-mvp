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
      lastPayment: lastPayment
        ? { provider: lastPayment.provider, paidAt: lastPayment.paidAt }
        : null,
    },
  });
});

// @route  POST /api/payment/payme/checkout
// @access Private
export const paymeCheckout = asyncHandler(async (req, res) => {
  const orderId = `${req.user._id}_${uuidv4().slice(0, 8)}`;
  const url = createPaymeUrl(req.user, orderId);
  res.json({ success: true, data: { url, orderId } });
});

// @route  POST /api/payment/payme/webhook
// @access Public (called by Payme servers)
export const paymeWebhook = asyncHandler(async (req, res) => {
  // Verify Basic Auth from Payme
  if (!verifyPaymeAuth(req.headers.authorization)) {
    return res.status(401).json({
      error: { id: req.body.id, code: -32504, message: 'Insufficient privilege' },
    });
  }

  const { method, params, id } = req.body;

  try {
    const result = await handlePaymeMethod(method, params);
    res.json({ id, result });
  } catch (err) {
    res.json({
      id,
      error: {
        code: err.code || -32400,
        message: err.message || 'Internal error',
        data: null,
      },
    });
  }
});

// @route  POST /api/payment/click/checkout
// @access Private
export const clickCheckout = asyncHandler(async (req, res) => {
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
    res.json({ error: -1, error_note: err.message || 'Internal error' });
  }
});
