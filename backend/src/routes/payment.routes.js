import { Router } from 'express';
import {
  getPaymentInfo,
  getPaymentProviders,
  paymeCheckout,
  paymeWebhook,
  clickCheckout,
  clickWebhook,
} from '../controllers/payment.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

// Info
router.get('/providers', getPaymentProviders); // public
router.get('/info', protect, getPaymentInfo);

// Payme
router.post('/payme/checkout', protect, paymeCheckout);
router.post('/payme/webhook', paymeWebhook); // public — called by Payme servers

// Click
router.post('/click/checkout', protect, clickCheckout);
router.post('/click/webhook', clickWebhook); // public — called by Click servers

export default router;
