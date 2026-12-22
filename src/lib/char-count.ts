/**
 * For a schema `.refine`: the text is at most `max` characters. Counted in characters, not UTF-16
 * units, so Thai and emoji are not counted twice.
 */
export const fitsIn = (max: number) => (value: string) => [...value].length <= max;
