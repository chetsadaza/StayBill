const crypto = require('crypto');
const { getJwtSecret } = require('../middleware/auth');

const PREFIX = 'enc:v1:';

function getEncryptionKey() {
  return crypto.createHash('sha256').update(getJwtSecret()).digest();
}

/**
 * Encrypt sensitive integration credentials before saving to MongoDB (AES-256-GCM).
 */
exports.encryptSecret = (plaintext) => {
  if (!plaintext || typeof plaintext !== 'string' || !plaintext.trim()) {
    return '';
  }
  const value = plaintext.trim();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
};

/**
 * Decrypt credentials read from MongoDB. Supports legacy plaintext values gracefully.
 */
exports.decryptSecret = (stored) => {
  if (!stored || typeof stored !== 'string') {
    return '';
  }
  if (!stored.startsWith(PREFIX)) {
    return stored;
  }
  try {
    const payload = stored.slice(PREFIX.length);
    const [ivHex, tagHex, dataHex] = payload.split(':');
    if (!ivHex || !tagHex || !dataHex) return '';
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getEncryptionKey(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final()
    ]);
    return decrypted.toString('utf8');
  } catch (err) {
    console.error('Failed to decrypt integration secret:', err.message);
    return '';
  }
};

/**
 * Mask a secret string for safe admin UI display (never exposes full value).
 */
exports.maskSecret = (value) => {
  if (!value || typeof value !== 'string' || !value.trim()) {
    return '';
  }
  const trimmed = value.trim();
  if (trimmed.length <= 6) {
    return '••••••';
  }
  const suffix = trimmed.slice(-4);
  return `••••••••${suffix}`;
};
