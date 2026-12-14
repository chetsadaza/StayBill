const express = require('express');
const router = express.Router();
const Bill = require('../models/Bill');
const Setting = require('../models/Setting');

// @desc    Get public dormitory branding (name & logo) for login / share pages
// @route   GET /api/public/branding
router.get('/branding', async (req, res, next) => {
  try {
    const settings = await Setting.findOne().select('dormitoryName dormitoryLogo');
    res.json({
      success: true,
      data: {
        dormitoryName: settings?.dormitoryName || 'StayBill',
        dormitoryLogo: settings?.dormitoryLogo || ''
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get public shareable bill details & dormitory header info (no sensitive fields)
// @route   GET /api/public/bills/:id
router.get('/bills/:id', async (req, res, next) => {
  try {
    const [bill, settings] = await Promise.all([
      Bill.findById(req.params.id)
        .populate('room', 'roomNumber floor type monthlyRent')
        .populate('tenant', 'firstName lastName phone'),
      Setting.findOne().select('dormitoryName dormitoryLogo address phone paymentQrImage bankName bankAccountName bankAccountNumber invoiceNotes')
    ]);

    if (!bill) {
      return res.status(404).json({ success: false, message: 'ไม่พบบิล' });
    }

    res.json({
      success: true,
      data: {
        bill,
        settings: settings || {
          dormitoryName: 'หอพัก StayBill',
          address: '',
          phone: ''
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
