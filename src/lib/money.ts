const MONEY_PATTERN = /^([0-9]+(?:[.,][0-9]+)?)\s*([km])?$/i;

export function parseMoneyInput(input: string | number | null | undefined) {
  if (input === null || input === undefined || input === '') return null;
  if (typeof input === 'number') {
    if (!Number.isSafeInteger(input) || input < 0)
      throw new Error('Invalid money value.');
    return input;
  }
  const normalized = input.trim().replace(/[$£€\s]/g, '');
  const match = MONEY_PATTERN.exec(normalized);
  if (!match)
    throw new Error('Use values such as 450k, 75m, or a full amount.');
  const major = Number(match[1].replace(',', '.'));
  const multiplier =
    match[2]?.toLowerCase() === 'm' ? 1_000_000 : match[2] ? 1_000 : 1;
  const amountMinor = Math.round(major * multiplier * 100);
  if (!Number.isSafeInteger(amountMinor)) {
    throw new Error('Money value is too large.');
  }
  return amountMinor;
}

export function formatMoney(
  amountMinor: number | null | undefined,
  currencyCode: string,
  compact = true,
) {
  if (amountMinor === null || amountMinor === undefined) return 'Unknown';
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: currencyCode,
    maximumFractionDigits: compact ? 1 : 2,
    notation: compact ? 'compact' : 'standard',
  }).format(amountMinor / 100);
}
