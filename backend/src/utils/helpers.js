/**
 * Helper Utilities
 */

// Format month string: "2026-06"
exports.getCurrentMonth = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

// Format currency
exports.formatCurrency = (amount) => {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB'
  }).format(amount);
};

// Get month name in Thai
exports.getThaiMonth = (monthStr) => {
  const months = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน',
    'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม',
    'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  const [year, month] = monthStr.split('-');
  return `${months[parseInt(month) - 1]} ${parseInt(year) + 543}`;
};

const { getSlipOkConfig } = require('./integrationConfig');

// Verify bank transfer slip via SlipOK API
exports.verifySlipWithSlipOk = async (imageBuffer) => {
  const { branchId, apiKey } = await getSlipOkConfig();

  if (!branchId || !apiKey) {
    throw new Error('ระบบตรวจสอบสลิปไม่ได้ระบุ SlipOK Branch ID หรือ API Key');
  }

  const formData = new FormData();
  formData.append('files', new Blob([imageBuffer], { type: 'image/jpeg' }), 'slip.jpg');
  formData.append('log', 'true');

  const res = await fetch(`https://api.slipok.com/api/line/apikey/${branchId}`, {
    method: 'POST',
    headers: {
      'x-authorization': apiKey
    },
    body: formData
  });

  if (!res.ok) {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      try {
        const errJson = await res.json();
        return {
          success: false,
          code: errJson.code,
          message: errJson.message || 'ข้อมูลสลิปไม่ถูกต้อง',
          data: errJson.data
        };
      } catch (e) {
        // fallback to text error if JSON parsing fails
      }
    }
    const errText = await res.text();
    console.error('SlipOK API failed response:', errText);
    throw new Error(`ไม่สามารถเชื่อมต่อบริการตรวจสอบสลิปได้ (HTTP ${res.status}): ${errText}`);
  }

  return res.json();
};

// Parse date/time from SlipOK response into a valid JavaScript Date
exports.parseSlipDate = (slipData) => {
  if (!slipData) return null;
  
  // 1. Try transTimestamp first as it's the recommended ISO 8601 field
  if (slipData.transTimestamp) {
    const d = new Date(slipData.transTimestamp);
    if (!isNaN(d.getTime())) return d;
  }
  
  // 2. Try parsing transDate (yyyyMMdd) and transTime (HH:mm:ss)
  if (slipData.transDate && typeof slipData.transDate === 'string' && slipData.transDate.length === 8) {
    const y = slipData.transDate.substring(0, 4);
    const m = slipData.transDate.substring(4, 6);
    const d = slipData.transDate.substring(6, 8);
    const time = slipData.transTime || '00:00:00';
    const dateStr = `${y}-${m}-${d}T${time}`;
    const parsedDate = new Date(dateStr);
    if (!isNaN(parsedDate.getTime())) return parsedDate;
  }

  return null;
};

// Normalize Thai phone PromptPay prefix (+66 / 66XXXXXXXXX -> 0XXXXXXXXX)
function normalizePromptPayPrefix(str) {
  const cleaned = str.replace(/[-\s.+]/g, '');
  if (/^66[0-9xX*_•●]{9}$/.test(cleaned)) {
    return `0${cleaned.slice(2)}`;
  }
  return cleaned;
}

// Check if an actual (possibly masked) account number matches the expected account number
// Supports 3 matching modes:
// 1. Exact match (case-insensitive)
// 2. Positional wildcard matching for equal-length strings (x, X, *, _, •, ●)
// 3. Substring/partial matching for short ENV/setting values (e.g. "3177")
exports.matchMaskedAccount = (actual, expected) => {
  if (!actual || !expected) return false;

  // Remove formatting chars (dashes, spaces, dots, plus) and normalize +66 PromptPay prefix
  const cleanActual = normalizePromptPayPrefix(actual);
  const cleanExpected = normalizePromptPayPrefix(expected);

  // Mode 1: Exact match (case-insensitive)
  if (cleanActual.toLowerCase() === cleanExpected.toLowerCase()) return true;

  const wildcardChars = new Set(['x', 'X', '*', '_', '•', '●']);

  // Mode 2: Positional wildcard matching (same length)
  if (cleanActual.length === cleanExpected.length) {
    let matchedDigits = 0;
    let mismatch = false;

    for (let i = 0; i < cleanActual.length; i++) {
      const actChar = cleanActual[i];
      const expChar = cleanExpected[i];

      if (wildcardChars.has(actChar) || wildcardChars.has(expChar)) {
        continue; // one or both masked — skip
      }

      if (actChar !== expChar) {
        mismatch = true;
        break;
      }
      matchedDigits++;
    }

    if (!mismatch && matchedDigits >= 3) return true;
  }

  // Mode 3: Substring/partial matching (different lengths)
  // Extract only real (non-masked) digits from each side
  const actualDigits = [...cleanActual].filter(c => !wildcardChars.has(c)).join('');
  const expectedDigits = [...cleanExpected].filter(c => !wildcardChars.has(c)).join('');

  // Need at least 3 matching digits for security
  if (actualDigits.length >= 3 && expectedDigits.length >= 3) {
    if (actualDigits.includes(expectedDigits) || expectedDigits.includes(actualDigits)) {
      return true;
    }
  }

  return false;
};

/**
 * Standard SlipOK receiver verification — verifies ONLY by receiver bank account / PromptPay proxy
 * (ignores displayName to avoid Thai/English/abbreviation mismatches across Thai banks).
 */
exports.verifySlipReceiver = (slipData, expectedAccountsStr) => {
  const actualAccounts = [
    slipData?.receiver?.account?.value,
    slipData?.receiver?.proxy?.value
  ]
    .map(v => (typeof v === 'string' ? v.trim() : ''))
    .filter(Boolean);

  const primaryActualAccount = actualAccounts[0] || '';
  const expectedAccounts = (expectedAccountsStr || '')
    .split(',')
    .map(a => a.trim())
    .filter(Boolean);

  // If no expected accounts configured, skip receiver check
  if (expectedAccounts.length === 0) {
    return { valid: true, actualAccount: primaryActualAccount, reason: '' };
  }

  if (actualAccounts.length === 0) {
    return {
      valid: false,
      actualAccount: '',
      reason: 'ไม่พบข้อมูลเลขบัญชี/PromptPay ผู้รับเงินบนสลิป'
    };
  }

  const matched = actualAccounts.some(actual =>
    expectedAccounts.some(expected => exports.matchMaskedAccount(actual, expected))
  );

  if (!matched) {
    return {
      valid: false,
      actualAccount: primaryActualAccount,
      reason: `เลขบัญชี/PromptPay ปลายทางไม่ตรงกับหอพัก (โอนไปที่: ${primaryActualAccount})`
    };
  }

  return { valid: true, actualAccount: primaryActualAccount, reason: '' };
};



