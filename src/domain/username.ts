/** Candidates offered when a username is taken. All stay within the allowed length. */
export function usernameCandidates(username: string, maxLength: number): string[] {
  const suffixes = ["_", "2", "3", "_th", "99"];
  return suffixes.map((s) => username.slice(0, maxLength - s.length) + s);
}
