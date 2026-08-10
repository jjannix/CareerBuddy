export function normalizeWhitespace(value: string) {
  return value.normalize('NFKC').trim().replace(/\s+/g, ' ');
}

export function normalizedName(value: string) {
  return normalizeWhitespace(value).toLocaleLowerCase('en');
}

export function normalizeFormation(value: string) {
  return normalizeWhitespace(value)
    .replace(/[‐‑‒–—]/g, '-')
    .replace(/\s*-\s*/g, '-')
    .toUpperCase();
}

export function initialsFromName(value: string, limit = 2) {
  if (limit <= 0) return '';
  return normalizeWhitespace(value)
    .split(' ')
    .filter(Boolean)
    .slice(0, limit)
    .map((word) => word[0]?.toLocaleUpperCase('en'))
    .join('');
}
