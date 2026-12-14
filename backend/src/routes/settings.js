const express = require('express');
const router = express.Router();
const {
  getSettings,
  updateSettings,
  uploadQrImage,
  deleteQrImage,
  uploadLogo,
  deleteLogo,
  getIntegrations,
  updateIntegrations,
  testLineConnection,
  testSlipOkConnection,
  unlinkAllLineTenants
} = require('../controllers/settingController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getSettings)
  .put(updateSettings);

router.route('/upload-qr')
  .post(uploadQrImage)
  .delete(deleteQrImage);

router.route('/upload-logo')
  .post(uploadLogo)
  .delete(deleteLogo);

router.route('/integrations')
  .get(getIntegrations)
  .put(updateIntegrations);

router.post('/integrations/test-line', testLineConnection);
router.post('/integrations/test-slipok', testSlipOkConnection);
router.post('/integrations/unlink-all-line', unlinkAllLineTenants);

module.exports = router;
