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
