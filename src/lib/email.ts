export const MAX_EMAIL_LENGTH = 254;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

// Expects a normalized address.
export function isValidEmail(email: string) {
  return (
    email.length <= MAX_EMAIL_LENGTH &&
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
  );
}
