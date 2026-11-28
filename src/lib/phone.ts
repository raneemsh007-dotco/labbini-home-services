// Accounts sign in with a phone number; the auth service needs an email,
// so each phone maps to a fixed internal address that never receives mail.
export function normalizePhone(input: string): string {
  return input.replace(/[^\d]/g, "");
}

export function isValidPhone(input: string): boolean {
  return /^09\d{8}$/.test(normalizePhone(input));
}

export function phoneToEmail(input: string): string {
  return `${normalizePhone(input)}@phone.labbini.app`;
}
