# Task 1 Brief: [Backend/Lib] 跨国银行清算算法工具函数 (lib/bankValidators.js)

## Target Codebase
Repository: `/home/morav/myblog/NotionNext`

## Files to touch
- Create: `/home/morav/myblog/NotionNext/lib/bankValidators.js`
- Test: `/home/morav/myblog/NotionNext/__tests__/lib/bankValidators.test.js`

## Global Constraints
- Node.js environment, CommonJS (`module.exports = { ... }`).
- Zero external npm dependencies (use pure mathematical algorithms and string manipulation).
- Strict TDD: Write failing tests in `__tests__/lib/bankValidators.test.js` first, verify RED with `npm test __tests__/lib/bankValidators.test.js`, implement in `lib/bankValidators.js`, verify GREEN, commit.

## Detailed Requirements & Algorithms
1. `validateIBAN(input: string): { valid: boolean, error?: string }`
   - Strips spaces and hyphens, converts to uppercase.
   - Length check: 15 to 34 chars.
   - Format: First 2 letters country code, next 2 digits check digits, followed by alphanumeric bban.
   - Move first 4 chars to the end.
   - Convert letters to numbers (A=10, B=11, ... Z=35).
   - Large number modulo 97 arithmetic (chunked by 7 chars to prevent IEEE-754 float overflow).
   - Valid if remainder === 1.
2. `validateUSRoutingNumber(input: string): { valid: boolean, error?: string }`
   - Strips spaces and hyphens.
   - Length check: exactly 9 digits (`/^\d{9}$/`).
   - Federal Reserve Fedwire / ABA 9-digit weighted algorithm:
     `(3*(d1+d4+d7) + 7*(d2+d5+d8) + 1*(d3+d6+d9)) % 10 === 0`.
   - Valid if checksum modulo 10 === 0.
3. `validateUKSortCode(input: string): { valid: boolean, formatted: string, error?: string }`
   - 6 digits, formats as `XX-XX-XX`.
4. `validateAUBSB(input: string): { valid: boolean, formatted: string, error?: string }`
   - 6 digits, formats as `XXX-XXX`.

## Testing Command
`npm test __tests__/lib/bankValidators.test.js` in `/home/morav/myblog/NotionNext`

## Git Commit
`git add lib/bankValidators.js __tests__/lib/bankValidators.test.js`
`git commit -m "feat(affiliate): add bank validators for IBAN, US routing, UK sort code, and AU BSB"`
