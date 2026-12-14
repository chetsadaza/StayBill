const Setting = require('../models/Setting');
const Tenant = require('../models/Tenant');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { encryptSecret, maskSecret } = require('../utils/secretCrypto');
const { getLineConfig, getSlipOkConfig, invalidateIntegrationCache } = require('../utils/integrationConfig');

// @desc    Get settings
// @route   GET /api/settings
exports.getSettings = async (req, res, next) => {
  try {
    let settings = await Setting.findOne();

    // Create default settings if none exist
    if (!settings) {
      settings = await Setting.create({
        dormitoryName: 'หอพัก StayBill',
        address: '',
        phone: '',
        defaultWaterRate: 18,
        defaultElectricityRate: 8
      });
    }

    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

// @desc    Update settings
// @route   PUT /api/settings
exports.updateSettings = async (req, res, next) => {
  try {
    const allowedFields = [
      'dormitoryName',
      'dormitoryLogo',
      'address',
      'phone',
      'defaultWaterRate',
      'defaultElectricityRate',
      'paymentQrImage',
      'bankName',
      'bankAccountName',
      'bankAccountNumber',
      'invoiceNotes'
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === 'invoiceNotes' && Array.isArray(req.body[field])) {
          updates[field] = req.body[field]
            .map(item => (typeof item === 'string' ? item.trim() : ''))
            .filter(Boolean);
        } else {
          updates[field] = req.body[field];
        }
      }
    }

    let settings = await Setting.findOne();

    if (!settings) {
      settings = await Setting.create(updates);
    } else {
      settings = await Setting.findByIdAndUpdate(settings._id, updates, {
        new: true,
        runValidators: true
      });
    }

    invalidateIntegrationCache();

    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload payment QR code image
// @route   POST /api/settings/upload-qr
exports.uploadQrImage = async (req, res, next) => {
  try {
    const { imageBase64 } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ success: false, message: 'กรุณาส่งไฟล์รูปภาพ QR Code' });
    }

    // Convert base64 to buffer
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const imageBuffer = Buffer.from(base64Data, 'base64');

    // Ensure upload directory exists
    const uploadDir = path.join(__dirname, '../../public/uploads/qr');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Delete old QR image if exists
    const settings = await Setting.findOne();
    if (settings && settings.paymentQrImage) {
      const oldFilename = settings.paymentQrImage.split('/').pop();
      const oldPath = path.join(uploadDir, oldFilename);
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    // Save new image (allow only safe raster image extensions)
    const allowedExts = new Set(['png', 'jpg', 'jpeg', 'webp']);
    const rawExt = imageBase64.match(/^data:image\/([a-zA-Z0-9]+);/)?.[1]?.toLowerCase() || 'png';
    const ext = allowedExts.has(rawExt) ? rawExt : 'png';
    const filename = `qr-payment-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const filePath = path.join(uploadDir, filename);
    fs.writeFileSync(filePath, imageBuffer);

    // Build public URL
    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    const backendUrl = `${protocol}://${req.get('host')}`;
    const qrImageUrl = `${backendUrl}/uploads/qr/${filename}`;

    // Update setting
    let updatedSettings;
    if (!settings) {
      updatedSettings = await Setting.create({ paymentQrImage: qrImageUrl });
    } else {
      updatedSettings = await Setting.findByIdAndUpdate(
        settings._id,
        { paymentQrImage: qrImageUrl },
        { new: true }
      );
    }

    res.json({ success: true, data: updatedSettings });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete payment QR code image
// @route   DELETE /api/settings/upload-qr
exports.deleteQrImage = async (req, res, next) => {
  try {
    const settings = await Setting.findOne();
    if (!settings || !settings.paymentQrImage) {
      return res.status(404).json({ success: false, message: 'ไม่พบรูป QR Code ในระบบ' });
    }

    // Delete file from disk
    const uploadDir = path.join(__dirname, '../../public/uploads/qr');
    const oldFilename = settings.paymentQrImage.split('/').pop();
    const oldPath = path.join(uploadDir, oldFilename);
    if (fs.existsSync(oldPath)) {
      fs.unlinkSync(oldPath);
    }

    // Clear from setting
    settings.paymentQrImage = '';
    await settings.save();

    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload dormitory logo (stored as lightweight Base64 Data URL in MongoDB for persistence)
// @route   POST /api/settings/upload-logo
exports.uploadLogo = async (req, res, next) => {
  try {
    const { imageBase64 } = req.body;
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ success: false, message: 'กรุณาเลือกรูปภาพโลโก้' });
    }

    const validRasterDataUrl = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;
    if (!validRasterDataUrl.test(imageBase64.trim())) {
      return res.status(400).json({ success: false, message: 'รองรับเฉพาะไฟล์รูปภาพ PNG, JPG หรือ WebP เท่านั้น' });
    }

    // Limit to ~1MB base64 (~750KB image) to keep MongoDB document light
    if (imageBase64.length > 1024 * 1024) {
      return res.status(400).json({ success: false, message: 'ขนาดไฟล์โลโก้ใหญ่เกินไป กรุณาใช้รูปขนาดไม่เกิน 700 KB' });
    }

    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create({ dormitoryLogo: imageBase64.trim() });
    } else {
      settings = await Setting.findByIdAndUpdate(
        settings._id,
        { dormitoryLogo: imageBase64.trim() },
        { new: true }
      );
    }

    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete dormitory logo (revert to default SB badge)
// @route   DELETE /api/settings/upload-logo
exports.deleteLogo = async (req, res, next) => {
  try {
    let settings = await Setting.findOne();
    if (!settings) {
      return res.status(404).json({ success: false, message: 'ไม่พบข้อมูลการตั้งค่า' });
    }

    settings.dormitoryLogo = '';
    await settings.save();

    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

// Build masked integration payload for Admin UI (never sends raw secrets)
async function buildIntegrationsPayload(req) {
  const [lineCfg, slipokCfg, linkedTenantsCount] = await Promise.all([
    getLineConfig(),
    getSlipOkConfig(),
    Tenant.countDocuments({ lineUserId: { $ne: null } })
  ]);

  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const backendUrl = `${protocol}://${req.get('host')}`;
  const webhookUrl = `${backendUrl}/api/line/webhook`;

  return {
    webhookUrl,
    line: {
      hasChannelSecret: Boolean(lineCfg.channelSecret),
      channelSecretMasked: maskSecret(lineCfg.channelSecret),
      channelSecretSource: lineCfg.sources.channelSecret,
      hasChannelAccessToken: Boolean(lineCfg.channelAccessToken),
      channelAccessTokenMasked: maskSecret(lineCfg.channelAccessToken),
      channelAccessTokenSource: lineCfg.sources.channelAccessToken,
      linkedTenantsCount
    },
    slipok: {
      branchId: slipokCfg.branchId,
      branchIdSource: slipokCfg.sources.branchId,
      hasApiKey: Boolean(slipokCfg.apiKey),
      apiKeyMasked: maskSecret(slipokCfg.apiKey),
      apiKeySource: slipokCfg.sources.apiKey,
      receiverAccount: slipokCfg.receiverAccount,
      receiverAccountSource: slipokCfg.sources.receiverAccount
    }
  };
}

// @desc    Get LINE OA & SlipOK integration settings (masked secrets)
// @route   GET /api/settings/integrations
exports.getIntegrations = async (req, res, next) => {
  try {
    const data = await buildIntegrationsPayload(req);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

// @desc    Update LINE OA & SlipOK integration settings
// @route   PUT /api/settings/integrations
exports.updateIntegrations = async (req, res, next) => {
  try {
    const {
      lineChannelSecret,
      lineChannelAccessToken,
      clearLineChannelSecret,
      clearLineChannelAccessToken,
      slipokBranchId,
      slipokApiKey,
      clearSlipokApiKey,
      slipokReceiverAccount
    } = req.body;

    const updates = {};

    // Secret fields: update only when explicitly provided (non-empty) or explicitly cleared
    if (clearLineChannelSecret === true) {
      updates.lineChannelSecret = '';
    } else if (typeof lineChannelSecret === 'string' && lineChannelSecret.trim() !== '') {
      updates.lineChannelSecret = encryptSecret(lineChannelSecret);
    }

    if (clearLineChannelAccessToken === true) {
      updates.lineChannelAccessToken = '';
    } else if (typeof lineChannelAccessToken === 'string' && lineChannelAccessToken.trim() !== '') {
      updates.lineChannelAccessToken = encryptSecret(lineChannelAccessToken);
    }

    if (clearSlipokApiKey === true) {
      updates.slipokApiKey = '';
    } else if (typeof slipokApiKey === 'string' && slipokApiKey.trim() !== '') {
      updates.slipokApiKey = encryptSecret(slipokApiKey);
    }

    // Non-secret fields
    if (typeof slipokBranchId === 'string') {
      updates.slipokBranchId = slipokBranchId.trim();
    }
    if (typeof slipokReceiverAccount === 'string') {
      updates.slipokReceiverAccount = slipokReceiverAccount.trim();
    }

    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create(updates);
    } else {
      await Setting.findByIdAndUpdate(settings._id, updates, { runValidators: true });
    }

    invalidateIntegrationCache();

    const data = await buildIntegrationsPayload(req);
    res.json({
      success: true,
      message: 'บันทึกการตั้งค่าการเชื่อมต่อเรียบร้อยแล้ว',
      data
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Test LINE OA Channel Access Token by calling LINE Bot Info API
// @route   POST /api/settings/integrations/test-line
exports.testLineConnection = async (req, res, next) => {
  try {
    const providedToken = typeof req.body?.lineChannelAccessToken === 'string'
      ? req.body.lineChannelAccessToken.trim()
      : '';
    const lineCfg = await getLineConfig();
    const token = providedToken || lineCfg.channelAccessToken;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'ยังไม่ได้ระบุ LINE Channel Access Token'
      });
    }

    const response = await fetch('https://api.line.me/v2/bot/info', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      return res.status(400).json({
        success: false,
        message: errBody.message || `เชื่อมต่อ LINE OA ไม่สำเร็จ (HTTP ${response.status}) กรุณาตรวจสอบ Channel Access Token`
      });
    }

    const botInfo = await response.json();
    res.json({
      success: true,
      message: `เชื่อมต่อ LINE OA "${botInfo.displayName}" สำเร็จ`,
      data: {
        displayName: botInfo.displayName || '',
        basicId: botInfo.basicId || '',
        userId: botInfo.userId || '',
        pictureUrl: botInfo.pictureUrl || '',
        chatMode: botInfo.chatMode || ''
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Test SlipOK Branch ID & API Key by checking quota endpoint
// @route   POST /api/settings/integrations/test-slipok
exports.testSlipOkConnection = async (req, res, next) => {
  try {
    const slipokCfg = await getSlipOkConfig();
    const branchId = (typeof req.body?.slipokBranchId === 'string' && req.body.slipokBranchId.trim())
      ? req.body.slipokBranchId.trim()
      : slipokCfg.branchId;
    const apiKey = (typeof req.body?.slipokApiKey === 'string' && req.body.slipokApiKey.trim())
      ? req.body.slipokApiKey.trim()
      : slipokCfg.apiKey;

    if (!branchId || !apiKey) {
      return res.status(400).json({
        success: false,
        message: 'กรุณาระบุ SlipOK Branch ID และ API Key ให้ครบถ้วน'
      });
    }

    const response = await fetch(`https://api.slipok.com/api/line/apikey/${encodeURIComponent(branchId)}/quota`, {
      method: 'GET',
      headers: {
        'x-authorization': apiKey
      }
    });

    const json = await response.json().catch(() => null);

    if (!response.ok || (json && json.success === false)) {
      return res.status(400).json({
        success: false,
        message: json?.message || `เชื่อมต่อ SlipOK ไม่สำเร็จ (HTTP ${response.status}) กรุณาตรวจสอบ Branch ID และ API Key`
      });
    }

    const quota = json?.data?.quota;
    const specialQuota = json?.data?.specialQuota;
    res.json({
      success: true,
      message: quota !== undefined
        ? `เชื่อมต่อ SlipOK สำเร็จ (โควต้าคงเหลือ ${quota} ครั้ง)`
        : 'เชื่อมต่อ SlipOK สำเร็จ',
      data: {
        quota: quota ?? null,
        specialQuota: specialQuota ?? null,
        overQuota: json?.data?.overQuota ?? null
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Unlink LINE User ID from all tenants (useful when migrating to a new LINE OA)
// @route   POST /api/settings/integrations/unlink-all-line
exports.unlinkAllLineTenants = async (req, res, next) => {
  try {
    const result = await Tenant.updateMany(
      { $or: [{ lineUserId: { $ne: null } }, { lineRegisterToken: { $ne: null } }] },
      {
        $set: {
          lineUserId: null,
          lineRegisterToken: null,
          lineRegisterTokenExpires: null
        }
      }
    );

    res.json({
      success: true,
      message: `ล้างการผูก LINE ของผู้เช่าเรียบร้อยแล้ว (${result.modifiedCount} รายการ)`,
      data: {
        unlinkedCount: result.modifiedCount
      }
    });
  } catch (error) {
    next(error);
  }
};
