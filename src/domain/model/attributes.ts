import type { PositionCode } from './enums';

export const OUTFIELD_ATTRIBUTE_KEYS = [
  'pace',
  'shooting',
  'passing',
  'dribbling',
  'defending',
  'physical',
] as const;

export const GOALKEEPER_ATTRIBUTE_KEYS = [
  'goalkeeperDiving',
  'goalkeeperHandling',
  'goalkeeperKicking',
  'goalkeeperReflexes',
  'goalkeeperSpeed',
  'goalkeeperPositioning',
] as const;

export const ATTRIBUTE_KEYS = [
  ...OUTFIELD_ATTRIBUTE_KEYS,
  ...GOALKEEPER_ATTRIBUTE_KEYS,
] as const;

export type AttributeKey = (typeof ATTRIBUTE_KEYS)[number];

export const ATTRIBUTE_LABELS: Record<AttributeKey, string> = {
  pace: 'Pace',
  shooting: 'Shooting',
  passing: 'Passing',
  dribbling: 'Dribbling',
  defending: 'Defending',
  physical: 'Physical',
  goalkeeperDiving: 'Diving',
  goalkeeperHandling: 'Handling',
  goalkeeperKicking: 'Kicking',
  goalkeeperReflexes: 'Reflexes',
  goalkeeperSpeed: 'Speed',
  goalkeeperPositioning: 'Positioning',
};

export const ATTRIBUTE_ABBREVIATIONS: Record<AttributeKey, string> = {
  pace: 'PAC',
  shooting: 'SHO',
  passing: 'PAS',
  dribbling: 'DRI',
  defending: 'DEF',
  physical: 'PHY',
  goalkeeperDiving: 'DIV',
  goalkeeperHandling: 'HAN',
  goalkeeperKicking: 'KIC',
  goalkeeperReflexes: 'REF',
  goalkeeperSpeed: 'SPD',
  goalkeeperPositioning: 'POS',
};

export function attributeKeysForPosition(
  position: PositionCode | string | null | undefined,
) {
  return position === 'GK'
    ? GOALKEEPER_ATTRIBUTE_KEYS
    : OUTFIELD_ATTRIBUTE_KEYS;
}
