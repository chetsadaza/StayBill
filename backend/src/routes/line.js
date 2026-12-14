const express = require('express');
const router = express.Router();
const { handleWebhook, sendBillNotification, generateRegisterToken, sendBillImageNotification } = require('../controllers/lineController');
const { protect } = require('../middleware/auth');

// Webhook endpoint (public — verified via X-Line-Signature)
router.post('/webhook', handleWebhook);

// Protected admin LINE actions
router.post('/generate-token/:tenantId', protect, generateRegisterToken);
router.post('/send-bill/:billId', protect, sendBillNotification);
router.post('/send-bill-image/:billId', protect, sendBillImageNotification);

module.exports = router;
