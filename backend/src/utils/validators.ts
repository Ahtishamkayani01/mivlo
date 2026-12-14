import { MESSAGES, PASSWORD_MAX, PASSWORD_MIN } from "../constants/message";

export function validatePassword(password: unknown): string[] {
  if (typeof password !== "string") {
    return [MESSAGES.PASSWORD.NOT_TEXT];
  }

  const errors: string[] = [];

  if (password.length < PASSWORD_MIN) errors.push(MESSAGES.PASSWORD.MIN_LENGTH);
  if (password.length > PASSWORD_MAX) errors.push(MESSAGES.PASSWORD.MAX_LENGTH);
  if (!/[a-z]/.test(password)) errors.push(MESSAGES.PASSWORD.LOWERCASE);
  if (!/[A-Z]/.test(password)) errors.push(MESSAGES.PASSWORD.UPPERCASE);
  if (!/[0-9]/.test(password)) errors.push(MESSAGES.PASSWORD.NUMBER);
  if (!/[^A-Za-z0-9]/.test(password)) errors.push(MESSAGES.PASSWORD.SPECIAL);

  return errors;
}
