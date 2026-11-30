/** Stable compare URL slug: alphabetical tool slugs joined with -vs-. */
export function comparePairSlug(a: string, b: string) {
  const [left, right] = [a, b].sort((x, y) => x.localeCompare(y));
  return `${left}-vs-${right}`;
}

export function comparePath(a: string, b: string) {
  return `/directory/compare/${comparePairSlug(a, b)}`;
}

export function parseCompareSlug(slug: string): { left: string; right: string } | null {
  const parts = slug.split("-vs-");
  if (parts.length !== 2) return null;
  const [left, right] = parts;
  if (!left || !right || left === right) return null;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(left) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(right)) {
    return null;
  }
  return { left, right };
}
