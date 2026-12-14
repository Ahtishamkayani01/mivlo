import { randomInt } from "crypto";

// Short share links: /p/aZ3k9Qx2
// 62^8 ≈ 218 trillion codes, so a clash is very rare; @unique in the DB catches it anyway.
const ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
export const SHORT_CODE_LENGTH = 8;
const SHORT_CODE_REGEX = /^[A-Za-z0-9]{8}$/;

// crypto.randomInt (not Math.random) so codes can't be predicted
export function generateShortCode(): string {
  let code = "";
  for (let i = 0; i < SHORT_CODE_LENGTH; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}

// A uuid is 36 chars with dashes, a short code is exactly 8 letters/digits
export function isShortCode(value: string): boolean {
  return SHORT_CODE_REGEX.test(value);
}
