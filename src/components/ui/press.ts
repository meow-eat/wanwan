/**
 * The press motion of a quiet, clickable row or line of words. Each adds its own `active:scale-*`,
 * as a wide row needs less of it than a few words. No `enabled:` here: a link never matches it.
 */
export const pressMotion =
  "transition duration-150 motion-reduce:transition-none motion-reduce:active:scale-100";
