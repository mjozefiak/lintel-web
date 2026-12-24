/** How many other comparisons a page links to (spec: three to five). */
export const relatedLimit = 5;

/** The entries that follow the current one, round to the start, so that every entry has a link from another. */
export const relatedTo = <T>(all: readonly T[], current: T, limit = relatedLimit): T[] => {
  const at = all.indexOf(current);
  return [...all.slice(at + 1), ...all.slice(0, Math.max(at, 0))].slice(0, limit);
};
