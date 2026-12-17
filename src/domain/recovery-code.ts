/** `randomIndex(n)` must return a uniform integer in [0, n). */
export function generateRecoveryWords(
  wordlist: readonly string[],
  count: number,
  randomIndex: (max: number) => number,
): string[] {
  return Array.from({ length: count }, () => {
    const word = wordlist[randomIndex(wordlist.length)];
    if (word === undefined) throw new Error("Random index out of range");
    return word;
  });
}

/** People retype the code from paper, so ignore case, numbering, commas and extra spaces. */
export function normalizeRecoveryCode(input: string): string {
  return (input.toLowerCase().match(/[a-z]+/g) ?? []).join(" ");
}
