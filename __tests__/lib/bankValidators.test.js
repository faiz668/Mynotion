const {
  validateIBAN,
  validateUSRoutingNumber,
  validateUKSortCode,
  validateAUBSB
} = require('../../lib/bankValidators');

describe('bankValidators', () => {
  describe('validateIBAN', () => {
    test('validates standard valid IBANs from multiple countries', () => {
      // Germany
      const de = validateIBAN('DE89 3704 0044 0532 0130 00');
      expect(de.valid).toBe(true);
      expect(de.error).toBeUndefined();

      // Great Britain
      const gb = validateIBAN('GB29NWBK60161331926819');
      expect(gb.valid).toBe(true);

      // France
      const fr = validateIBAN('FR14 2004 1010 0505 0001 3M02 606');
      expect(fr.valid).toBe(true);

      // Netherlands
      const nl = validateIBAN('NL91-ABNA-0417-1643-00');
      expect(nl.valid).toBe(true);
    });

    test('rejects invalid checksums', () => {
      // Tampered check digit
      const res = validateIBAN('DE88 3704 0044 0532 0130 00');
      expect(res.valid).toBe(false);
      expect(res.error).toBeDefined();
    });

    test('rejects lengths outside 15 to 34 characters', () => {
      expect(validateIBAN('DE8937040044').valid).toBe(false); // too short
      expect(
        validateIBAN('DE89370400440532013000123456789012345').valid
      ).toBe(false); // too long (38 chars)
    });

    test('rejects invalid format (non-alphanumeric, incorrect country code placement)', () => {
      expect(validateIBAN('1289370400440532013000').valid).toBe(false); // Starts with numbers
      expect(validateIBAN('DEAA370400440532013000').valid).toBe(false); // Check digits are letters
      expect(validateIBAN('DE89 3704 0044 0532 0130 00!@#').valid).toBe(false); // Special characters
    });

    test('handles empty, null, undefined, and non-string inputs', () => {
      expect(validateIBAN('').valid).toBe(false);
      expect(validateIBAN(null).valid).toBe(false);
      expect(validateIBAN(undefined).valid).toBe(false);
      expect(validateIBAN(1234567890).valid).toBe(false);
    });
  });

  describe('validateUSRoutingNumber', () => {
    test('validates valid 9-digit ABA routing transit numbers', () => {
      // JPMorgan Chase NY
      expect(validateUSRoutingNumber('021000021').valid).toBe(true);
      // Bank of America CA (with spaces and hyphens)
      expect(validateUSRoutingNumber('1210-0035-8').valid).toBe(true);
      expect(validateUSRoutingNumber(' 1210 0035 8 ').valid).toBe(true);
      // Federal Reserve Bank of Dallas
      expect(validateUSRoutingNumber('111000025').valid).toBe(true);
    });

    test('rejects invalid checksum routing numbers', () => {
      expect(validateUSRoutingNumber('021000022').valid).toBe(false);
      expect(validateUSRoutingNumber('121000359').valid).toBe(false);
    });

    test('rejects invalid length and non-digits', () => {
      expect(validateUSRoutingNumber('02100002').valid).toBe(false); // 8 digits
      expect(validateUSRoutingNumber('0210000210').valid).toBe(false); // 10 digits
      expect(validateUSRoutingNumber('02100002A').valid).toBe(false); // contains letter
      expect(validateUSRoutingNumber('021-000-02A').valid).toBe(false);
    });

    test('handles empty, null, undefined, and non-string inputs', () => {
      expect(validateUSRoutingNumber('').valid).toBe(false);
      expect(validateUSRoutingNumber(null).valid).toBe(false);
      expect(validateUSRoutingNumber(undefined).valid).toBe(false);
      expect(validateUSRoutingNumber(121000358).valid).toBe(false);
    });
  });

  describe('validateUKSortCode', () => {
    test('validates and formats 6-digit UK sort codes', () => {
      const res1 = validateUKSortCode('123456');
      expect(res1.valid).toBe(true);
      expect(res1.formatted).toBe('12-34-56');

      const res2 = validateUKSortCode('12-34-56');
      expect(res2.valid).toBe(true);
      expect(res2.formatted).toBe('12-34-56');

      const res3 = validateUKSortCode(' 12 34 56 ');
      expect(res3.valid).toBe(true);
      expect(res3.formatted).toBe('12-34-56');
    });

    test('rejects invalid UK sort codes', () => {
      const shortRes = validateUKSortCode('12345');
      expect(shortRes.valid).toBe(false);
      expect(shortRes.formatted).toBe('');
      expect(shortRes.error).toBeDefined();

      const longRes = validateUKSortCode('1234567');
      expect(longRes.valid).toBe(false);
      expect(longRes.formatted).toBe('');

      const alphaRes = validateUKSortCode('12-34-5A');
      expect(alphaRes.valid).toBe(false);
      expect(alphaRes.formatted).toBe('');
    });

    test('handles empty, null, undefined, and non-string inputs', () => {
      expect(validateUKSortCode('').valid).toBe(false);
      expect(validateUKSortCode(null).valid).toBe(false);
      expect(validateUKSortCode(undefined).valid).toBe(false);
      expect(validateUKSortCode(123456).valid).toBe(false);
    });
  });

  describe('validateAUBSB', () => {
    test('validates and formats 6-digit AU BSB numbers', () => {
      const res1 = validateAUBSB('123456');
      expect(res1.valid).toBe(true);
      expect(res1.formatted).toBe('123-456');

      const res2 = validateAUBSB('123-456');
      expect(res2.valid).toBe(true);
      expect(res2.formatted).toBe('123-456');

      const res3 = validateAUBSB(' 123 456 ');
      expect(res3.valid).toBe(true);
      expect(res3.formatted).toBe('123-456');

      const res4 = validateAUBSB('062000');
      expect(res4.valid).toBe(true);
      expect(res4.formatted).toBe('062-000');
    });

    test('rejects invalid AU BSB numbers', () => {
      const shortRes = validateAUBSB('12345');
      expect(shortRes.valid).toBe(false);
      expect(shortRes.formatted).toBe('');
      expect(shortRes.error).toBeDefined();

      const longRes = validateAUBSB('1234567');
      expect(longRes.valid).toBe(false);
      expect(longRes.formatted).toBe('');

      const alphaRes = validateAUBSB('123-45A');
      expect(alphaRes.valid).toBe(false);
      expect(alphaRes.formatted).toBe('');
    });

    test('handles empty, null, undefined, and non-string inputs', () => {
      expect(validateAUBSB('').valid).toBe(false);
      expect(validateAUBSB(null).valid).toBe(false);
      expect(validateAUBSB(undefined).valid).toBe(false);
      expect(validateAUBSB(123456).valid).toBe(false);
    });
  });
});
