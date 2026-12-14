const express = require('express');
const router = express.Router();
const { getSettings, updateSettings, uploadQrImage, deleteQrImage } = require('../controllers/settingController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getSettings)
  .put(updateSettings);

router.route('/upload-qr')
  .post(uploadQrImage)
  .delete(deleteQrImage);

module.exports = router;
