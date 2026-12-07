// Small helpers shared by Server Actions.

export const readField = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "").trim();

export const collapseWhitespace = (value: string) =>
  value.replace(/\s+/g, " ").trim();

// Logs only the error type, never its message, which may contain user data.
export function logActionFailure(scope: string, what: string, error: unknown) {
  console.error(`[${scope}] ${what} failed`, {
    type: error instanceof Error ? error.name : "UnknownError",
  });
}
