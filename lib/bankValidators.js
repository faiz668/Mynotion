/**
 * 跨国银行清算算法工具函数 (Cross-Border Bank Clearing Validators)
 * Zero external npm dependencies. Pure mathematical algorithms & string operations.
 */

/**
 * Validates an International Bank Account Number (IBAN).
 * Algorithm:
 * 1. Clean spaces/hyphens and convert to uppercase.
 * 2. Length check: 15-34 characters.
 * 3. Structure check: 2 letter country code + 2 digits + alphanumeric BBAN.
 * 4. Move first 4 characters to the end.
 * 5. Convert letters to numbers (A=10 ... Z=35).
 * 6. Compute large number modulo 97 (chunked to avoid float overflow).
 * 7. Valid if remainder === 1.
 *
 * @param {string} input
 * @returns {{ valid: boolean, error?: string }}
 */
function validateIBAN(input) {
  if (typeof input !== 'string') {
    return { valid: false, error: 'IBAN must be a string' };
  }

  const cleaned = input.replace(/[\s-]+/g, '').toUpperCase();

  if (cleaned.length < 15 || cleaned.length > 34) {
    return { valid: false, error: 'IBAN length must be between 15 and 34 characters' };
  }

  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(cleaned)) {
    return { valid: false, error: 'IBAN contains invalid characters or structure' };
  }

  // Move first 4 characters to the end
  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4);

  // Convert letters to numbers (A=10, B=11, ..., Z=35)
  let digits = '';
  for (let i = 0; i < rearranged.length; i++) {
    const code = rearranged.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      digits += (code - 55).toString();
    } else {
      digits += rearranged[i];
    }
  }

  // Chunked mod 97 arithmetic (chunk size 7 prevents float precision issues)
  let remainder = '';
  for (let i = 0; i < digits.length; i += 7) {
    const chunk = remainder + digits.slice(i, i + 7);
    remainder = String(parseInt(chunk, 10) % 97);
  }

  if (parseInt(remainder, 10) === 1) {
    return { valid: true };
  }

  return { valid: false, error: 'Invalid IBAN checksum' };
}

/**
 * Validates a US Fedwire / ABA 9-digit routing transit number.
 * Algorithm:
 * Weighted checksum: (3*(d1+d4+d7) + 7*(d2+d5+d8) + 1*(d3+d6+d9)) % 10 === 0
 *
 * @param {string} input
 * @returns {{ valid: boolean, error?: string }}
 */
function validateUSRoutingNumber(input) {
  if (typeof input !== 'string') {
    return { valid: false, error: 'Routing number must be a string' };
  }

  const cleaned = input.replace(/[\s-]+/g, '');

  if (!/^\d{9}$/.test(cleaned)) {
    return { valid: false, error: 'US routing number must be exactly 9 digits' };
  }

  const d = cleaned.split('').map(Number);
  const checksum = (3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + 1 * (d[2] + d[5] + d[8])) % 10;

  if (checksum === 0) {
    return { valid: true };
  }

  return { valid: false, error: 'Invalid US routing number checksum' };
}

/**
 * Validates and formats a UK Sort Code (6 digits, formatted as XX-XX-XX).
 *
 * @param {string} input
 * @returns {{ valid: boolean, formatted: string, error?: string }}
 */
function validateUKSortCode(input) {
  if (typeof input !== 'string') {
    return { valid: false, formatted: '', error: 'Sort code must be a string' };
  }

  const cleaned = input.replace(/[\s-]+/g, '');

  if (!/^\d{6}$/.test(cleaned)) {
    return { valid: false, formatted: '', error: 'UK sort code must be exactly 6 digits' };
  }

  const formatted = `${cleaned.slice(0, 2)}-${cleaned.slice(2, 4)}-${cleaned.slice(4, 6)}`;
  return { valid: true, formatted };
}

/**
 * Validates and formats an Australian BSB number (6 digits, formatted as XXX-XXX).
 *
 * @param {string} input
 * @returns {{ valid: boolean, formatted: string, error?: string }}
 */
function validateAUBSB(input) {
  if (typeof input !== 'string') {
    return { valid: false, formatted: '', error: 'AU BSB must be a string' };
  }

  const cleaned = input.replace(/[\s-]+/g, '');

  if (!/^\d{6}$/.test(cleaned)) {
    return { valid: false, formatted: '', error: 'AU BSB must be exactly 6 digits' };
  }

  const formatted = `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}`;
  return { valid: true, formatted };
}

module.exports = {
  validateIBAN,
  validateUSRoutingNumber,
  validateUKSortCode,
  validateAUBSB
};
