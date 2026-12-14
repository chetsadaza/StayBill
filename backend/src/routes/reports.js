const express = require('express');
const router = express.Router();
const { getSummary, getRevenueReport } = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/summary', getSummary);
router.get('/revenue', getRevenueReport);

module.exports = router;
