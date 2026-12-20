/** Password rules shared by every "set a new password" form. */
export const PASSWORD_RULES: { id: string; label: string; test: (value: string) => boolean }[] = [
  { id: "length", label: "At least 8 characters", test: (v) => v.length >= 8 },
  { id: "upper", label: "One uppercase letter", test: (v) => /[A-Z]/.test(v) },
  { id: "lower", label: "One lowercase letter", test: (v) => /[a-z]/.test(v) },
  { id: "number", label: "One number", test: (v) => /\d/.test(v) },
  { id: "special", label: "One special character (e.g. !@#$%)", test: (v) => /[\W_]/.test(v) },
];

/** The first rule the password breaks, or null when it passes them all. */
export function passwordError(value: string): string | null {
  const failed = PASSWORD_RULES.find((rule) => !rule.test(value));
  return failed ? `Password needs ${failed.label.toLowerCase()}.` : null;
}
