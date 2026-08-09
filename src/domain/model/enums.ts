export const POSITION_CODES = [
  'GK',
  'RB',
  'RWB',
  'CB',
  'LB',
  'LWB',
  'CDM',
  'CM',
  'CAM',
  'RM',
  'LM',
  'RW',
  'LW',
  'CF',
  'ST',
] as const;
export const SEASON_STATUSES = ['CURRENT', 'COMPLETED'] as const;
export const COMPETITION_TYPES = [
  'LEAGUE',
  'DOMESTIC_CUP',
  'CONTINENTAL',
  'OTHER',
] as const;
export const PREFERRED_FEET = ['LEFT', 'RIGHT'] as const;
export const SQUAD_ROLES = ['FIRST_TEAM', 'ROTATION', 'PROSPECT'] as const;
export const ROSTER_STATUSES = [
  'ACTIVE',
  'LOANED_OUT',
  'TRANSFER_LISTED',
  'LEAVING',
  'SOLD',
  'RETIRED',
  'RELEASED',
] as const;
export const ACQUISITION_TYPES = [
  'ACADEMY',
  'PERMANENT',
  'FREE',
  'LOAN',
  'EXISTING',
] as const;
export const CONTRACT_STATUSES = ['ACTIVE', 'EXPIRED', 'TERMINATED'] as const;
export const EXPIRY_PRECISIONS = [
  'EXACT',
  'MONTH',
  'SEASON',
  'UNKNOWN',
] as const;
export const ENTRY_SOURCES = ['MANUAL', 'IMPORT'] as const;
export const VENUES = ['HOME', 'AWAY', 'NEUTRAL'] as const;
export const TRANSFER_DIRECTIONS = ['IN', 'OUT'] as const;
export const TRANSFER_TYPES = [
  'PERMANENT',
  'FREE',
  'LOAN',
  'LOAN_RETURN',
  'RELEASE',
] as const;
export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export const SCOUTING_STATUSES = [
  'WATCHING',
  'SCOUTING',
  'SHORTLISTED',
  'NEGOTIATING',
  'SIGNED',
  'REJECTED',
  'ARCHIVED',
] as const;

export type PositionCode = (typeof POSITION_CODES)[number];
export type SeasonStatus = (typeof SEASON_STATUSES)[number];
export type CompetitionType = (typeof COMPETITION_TYPES)[number];
export type PreferredFoot = (typeof PREFERRED_FEET)[number];
export type SquadRole = (typeof SQUAD_ROLES)[number];
export type RosterStatus = (typeof ROSTER_STATUSES)[number];
export type AcquisitionType = (typeof ACQUISITION_TYPES)[number];
export type ContractStatus = (typeof CONTRACT_STATUSES)[number];
export type ExpiryPrecision = (typeof EXPIRY_PRECISIONS)[number];
export type EntrySource = (typeof ENTRY_SOURCES)[number];
export type Venue = (typeof VENUES)[number];
export type TransferDirection = (typeof TRANSFER_DIRECTIONS)[number];
export type TransferType = (typeof TRANSFER_TYPES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type ScoutingStatus = (typeof SCOUTING_STATUSES)[number];
