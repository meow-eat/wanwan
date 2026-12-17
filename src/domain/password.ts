/** Rules shown while typing. The server enforces the same limit through Zod. */
export function passwordChecks(password: string, rules: { min: number }) {
  return { length: password.length >= rules.min };
}
