const Setting = require('../models/Setting');
const { decryptSecret } = require('./secretCrypto');

const CACHE_TTL_MS = 15 * 1000;
let cachedDoc = null;
let cachedAt = 0;

async function loadSettingDoc() {
  const now = Date.now();
  if (cachedDoc && now - cachedAt < CACHE_TTL_MS) {
    return cachedDoc;
  }
  const doc = await Setting.findOne().select(
    '+lineChannelSecret +lineChannelAccessToken +slipokApiKey'
  );
  cachedDoc = doc;
  cachedAt = now;
  return doc;
}

exports.invalidateIntegrationCache = () => {
  cachedDoc = null;
  cachedAt = 0;
};

/**
 * Resolve active LINE OA credentials (DB setting overrides .env fallback).
 */
exports.getLineConfig = async () => {
  const doc = await loadSettingDoc();
  const dbSecret = decryptSecret(doc?.lineChannelSecret || '');
  const dbToken = decryptSecret(doc?.lineChannelAccessToken || '');
  const envSecret = (process.env.LINE_CHANNEL_SECRET || '').trim();
  const envToken = (process.env.LINE_CHANNEL_ACCESS_TOKEN || '').trim();

  return {
    channelSecret: dbSecret || envSecret,
    channelAccessToken: dbToken || envToken,
    sources: {
      channelSecret: dbSecret ? 'db' : envSecret ? 'env' : 'none',
      channelAccessToken: dbToken ? 'db' : envToken ? 'env' : 'none'
    }
  };
};

/**
 * Resolve active SlipOK credentials & receiver checks (DB setting overrides .env fallback).
 */
exports.getSlipOkConfig = async () => {
  const doc = await loadSettingDoc();
  const dbBranchId = (doc?.slipokBranchId || '').trim();
  const dbApiKey = decryptSecret(doc?.slipokApiKey || '');
  const dbReceiverName = (doc?.slipokReceiverName || '').trim();
  const dbReceiverAccount = (doc?.slipokReceiverAccount || '').trim();

  const envBranchId = (process.env.SLIPOK_BRANCH_ID || '').trim();
  const envApiKey = (process.env.SLIPOK_API_KEY || '').trim();
  const envReceiverName = (process.env.SLIPOK_RECEIVER_NAME || '').trim();
  const envReceiverAccount = (process.env.SLIPOK_RECEIVER_ACCOUNT || '').trim();

  return {
    branchId: dbBranchId || envBranchId,
    apiKey: dbApiKey || envApiKey,
    receiverName: dbReceiverName || envReceiverName,
    receiverAccount: dbReceiverAccount || envReceiverAccount,
    sources: {
      branchId: dbBranchId ? 'db' : envBranchId ? 'env' : 'none',
      apiKey: dbApiKey ? 'db' : envApiKey ? 'env' : 'none',
      receiverName: dbReceiverName ? 'db' : envReceiverName ? 'env' : 'none',
      receiverAccount: dbReceiverAccount ? 'db' : envReceiverAccount ? 'env' : 'none'
    }
  };
};
