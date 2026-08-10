import { z } from 'zod';
import {
  ACQUISITION_TYPES,
  COMPETITION_TYPES,
  ENTRY_SOURCES,
  EXPIRY_PRECISIONS,
  POSITION_CODES,
  PREFERRED_FEET,
  PRIORITIES,
  ROSTER_STATUSES,
  SCOUTING_STATUSES,
  SQUAD_ROLES,
  TRANSFER_DIRECTIONS,
  TRANSFER_TYPES,
  VENUES,
} from '@/domain/model/enums';
import { normalizeDateOnly } from '@/lib/dates';

export const idSchema = z.string().uuid();
export const dateOnlySchema = z.string().transform((value, context) => {
  const normalized = normalizeDateOnly(value);
  if (!normalized) {
    context.addIssue({
      code: 'custom',
      message: 'Use a valid date in DD.MM.YY or DD.MM.YYYY format.',
    });
    return z.NEVER;
  }
  return normalized;
});
export const optionalDateOnlySchema = z
  .union([dateOnlySchema, z.literal(''), z.null()])
  .optional()
  .transform((value) => value || null);
export const nonNegativeMoneySchema = z
  .number()
  .int()
  .min(0, 'Money cannot be negative.')
  .max(Number.MAX_SAFE_INTEGER, 'Money value is too large.');
export const optionalTextSchema = z
  .string()
  .trim()
  .max(10_000)
  .optional()
  .nullable()
  .transform((value) => value || null);
const attributeSchema = z.number().int().min(1).max(99).nullable().optional();

function validateDateRange(
  value: { startsOn?: string | null; endsOn?: string | null },
  context: z.RefinementCtx,
) {
  if (value.startsOn && value.endsOn && value.endsOn < value.startsOn) {
    context.addIssue({
      code: 'custom',
      path: ['endsOn'],
      message: 'End date must be on or after the start date.',
    });
  }
}

function validateSecondaryPositions(
  value: { primaryPosition: string; secondaryPositions: string[] },
  context: z.RefinementCtx,
) {
  if (value.secondaryPositions.includes(value.primaryPosition)) {
    context.addIssue({
      code: 'custom',
      path: ['secondaryPositions'],
      message: 'The primary position cannot also be secondary.',
    });
  }
  if (
    new Set(value.secondaryPositions).size !== value.secondaryPositions.length
  ) {
    context.addIssue({
      code: 'custom',
      path: ['secondaryPositions'],
      message: 'Secondary positions must be unique.',
    });
  }
}

function validateFeeEstimateRange(
  value: {
    estimatedFeeLow?: number | null;
    estimatedFeeHigh?: number | null;
  },
  context: z.RefinementCtx,
) {
  if (
    value.estimatedFeeLow !== null &&
    value.estimatedFeeLow !== undefined &&
    value.estimatedFeeHigh !== null &&
    value.estimatedFeeHigh !== undefined &&
    value.estimatedFeeHigh < value.estimatedFeeLow
  ) {
    context.addIssue({
      code: 'custom',
      path: ['estimatedFeeHigh'],
      message: 'High estimate must be at least the low estimate.',
    });
  }
}

export const attributeSetSchema = z.object({
  overall: z.number().int().min(1).max(99),
  pace: attributeSchema,
  shooting: attributeSchema,
  passing: attributeSchema,
  dribbling: attributeSchema,
  defending: attributeSchema,
  physical: attributeSchema,
  goalkeeperDiving: attributeSchema,
  goalkeeperHandling: attributeSchema,
  goalkeeperKicking: attributeSchema,
  goalkeeperReflexes: attributeSchema,
  goalkeeperSpeed: attributeSchema,
  goalkeeperPositioning: attributeSchema,
});

export const createCareerSchema = z
  .object({
    clubName: z.string().trim().min(1, 'Club name is required.').max(120),
    name: z.string().trim().max(120).optional().nullable(),
    managerName: z.string().trim().max(120).optional().nullable(),
    currencyCode: z
      .string()
      .trim()
      .length(3)
      .transform((value) => value.toUpperCase()),
    notes: optionalTextSchema,
    seasonLabel: z
      .string()
      .trim()
      .min(1, 'Season label is required.')
      .max(32),
    startYear: z.number().int().min(1900).max(2200),
    endYear: z.number().int().min(1900).max(2201),
    startsOn: optionalDateOnlySchema,
    endsOn: optionalDateOnlySchema,
    transferBudget: nonNegativeMoneySchema.default(0),
  })
  .refine((value) => value.endYear >= value.startYear, {
    path: ['endYear'],
    message: 'End year must be the same as or after the start year.',
  })
  .superRefine(validateDateRange);

export const updateCareerSchema = z.object({
  careerId: idSchema,
  name: z.string().trim().min(1, 'Career name is required.').max(120),
  managerName: z.string().trim().max(120).optional().nullable(),
  currencyCode: z
    .string()
    .trim()
    .length(3)
    .transform((value) => value.toUpperCase()),
  notes: optionalTextSchema,
});

export const startNextSeasonSchema = z
  .object({
    careerId: idSchema,
    previousSeasonId: idSchema,
    label: z
      .string()
      .trim()
      .min(1, 'Season label is required.')
      .max(32),
    startYear: z.number().int().min(1900).max(2200),
    endYear: z.number().int().min(1900).max(2201),
    startsOn: optionalDateOnlySchema,
    endsOn: optionalDateOnlySchema,
    transferBudget: nonNegativeMoneySchema.default(0),
  })
  .refine((value) => value.endYear >= value.startYear, {
    path: ['endYear'],
    message: 'End year must be the same as or after the start year.',
  })
  .superRefine(validateDateRange);

export const setCurrentSeasonSchema = z.object({
  careerId: idSchema,
  seasonId: idSchema,
});

export const createSquadPlayerSchema = z
  .object({
    careerId: idSchema,
    seasonId: idSchema,
    name: z.string().trim().min(1, 'Player name is required.').max(120),
    nationality: z.string().trim().max(80).optional().nullable(),
    preferredFoot: z.enum(PREFERRED_FEET).optional().nullable(),
    notes: optionalTextSchema,
    primaryPosition: z.enum(POSITION_CODES),
    secondaryPositions: z.array(z.enum(POSITION_CODES)).default([]),
    snapshot: attributeSetSchema.extend({
      recordedOn: dateOnlySchema,
      recordedAge: z.number().int().min(0).max(80).optional().nullable(),
      marketValue: nonNegativeMoneySchema.optional().nullable(),
      entrySource: z.enum(ENTRY_SOURCES).default('MANUAL'),
    }),
    squadRole: z.enum(SQUAD_ROLES),
    rosterStatus: z.enum(ROSTER_STATUSES),
    joinedOn: optionalDateOnlySchema,
    previousClubName: z.string().trim().max(120).optional().nullable(),
    acquisitionType: z.enum(ACQUISITION_TYPES).default('EXISTING'),
    acquisitionFee: nonNegativeMoneySchema.default(0),
    contract: z
      .object({
        startsOn: optionalDateOnlySchema,
        expiresOn: optionalDateOnlySchema,
        expiryPrecision: z.enum(EXPIRY_PRECISIONS).default('UNKNOWN'),
        weeklyWage: nonNegativeMoneySchema.optional().nullable(),
      })
      .superRefine(validateDateRange)
      .optional()
      .nullable(),
  })
  .superRefine(validateSecondaryPositions);

export const updatePlayerIdentitySchema = z
  .object({
    careerId: idSchema,
    playerId: idSchema,
    name: z.string().trim().min(1, 'Player name is required.').max(120),
    nationality: z.string().trim().max(80).optional().nullable(),
    preferredFoot: z.enum(PREFERRED_FEET).optional().nullable(),
    notes: optionalTextSchema,
    primaryPosition: z.enum(POSITION_CODES),
    secondaryPositions: z.array(z.enum(POSITION_CODES)).default([]),
  })
  .superRefine(validateSecondaryPositions);

export const updatePlayerTenureSchema = z.object({
  careerId: idSchema,
  tenureId: idSchema,
  squadRole: z.enum(SQUAD_ROLES),
  rosterStatus: z.enum(ROSTER_STATUSES),
  leftOn: optionalDateOnlySchema,
  leftSeasonId: idSchema.optional().nullable(),
});

export const archivePlayerSchema = z.object({
  careerId: idSchema,
  playerId: idSchema,
});

export const addPlayerSnapshotSchema = attributeSetSchema.extend({
  careerId: idSchema,
  playerId: idSchema,
  seasonId: idSchema,
  recordedOn: dateOnlySchema,
  recordedAge: z.number().int().min(0).max(80).optional().nullable(),
  marketValue: nonNegativeMoneySchema.optional().nullable(),
  entrySource: z.enum(ENTRY_SOURCES).default('MANUAL'),
});

export const correctPlayerSnapshotSchema = addPlayerSnapshotSchema.extend({
  snapshotId: idSchema,
});

export const deletePlayerSnapshotSchema = z.object({
  careerId: idSchema,
  playerId: idSchema,
  snapshotId: idSchema,
});

export const matchAppearanceSchema = z.object({
  playerId: idSchema,
  started: z.boolean(),
  minutes: z.number().int().min(0).max(240).optional().nullable(),
  positionCode: z.enum(POSITION_CODES).optional().nullable(),
  rating: z.number().min(0).max(10).optional().nullable(),
  goals: z.number().int().min(0).default(0),
  assists: z.number().int().min(0).default(0),
  yellowCards: z.number().int().min(0).default(0),
  redCards: z.number().int().min(0).default(0),
  cleanSheet: z.boolean().default(false),
  injuryNote: z.string().trim().max(500).optional().nullable(),
});

export const createMatchSchema = z
  .object({
    careerId: idSchema,
    seasonId: idSchema,
    playedOn: dateOnlySchema,
    opponentName: z
      .string()
      .trim()
      .min(1, 'Opponent is required.')
      .max(120),
    competitionName: z
      .string()
      .trim()
      .min(1, 'Competition is required.')
      .max(120),
    competitionType: z.enum(COMPETITION_TYPES).default('LEAGUE'),
    venue: z.enum(VENUES),
    goalsFor: z.number().int().min(0),
    goalsAgainst: z.number().int().min(0),
    formationLabel: z
      .string()
      .trim()
      .min(1, 'Formation is required.')
      .max(32),
    possession: z.number().min(0).max(100).optional().nullable(),
    shots: z.number().int().min(0).optional().nullable(),
    chances: z.number().int().min(0).optional().nullable(),
    expectedGoals: z.number().min(0).optional().nullable(),
    notes: optionalTextSchema,
    appearances: z.array(matchAppearanceSchema).min(11),
    entrySource: z.enum(ENTRY_SOURCES).default('MANUAL'),
  })
  .superRefine((value, context) => {
    if (
      value.appearances.filter((appearance) => appearance.started).length !== 11
    ) {
      context.addIssue({
        code: 'custom',
        path: ['appearances'],
        message: 'A submitted match requires exactly eleven starters.',
      });
    }
    const playerIds = value.appearances.map(
      (appearance) => appearance.playerId,
    );
    if (new Set(playerIds).size !== playerIds.length) {
      context.addIssue({
        code: 'custom',
        path: ['appearances'],
        message: 'A player can appear only once in a match.',
      });
    }
    const attributedGoals = value.appearances.reduce(
      (sum, appearance) => sum + appearance.goals,
      0,
    );
    if (attributedGoals > value.goalsFor) {
      context.addIssue({
        code: 'custom',
        path: ['appearances'],
        message: 'Recorded player goals cannot exceed goals for.',
      });
    }
  });

export const updateMatchSchema = createMatchSchema.extend({
  matchId: idSchema,
});

export const deleteMatchSchema = z.object({
  careerId: idSchema,
  matchId: idSchema,
});

export const installmentSchema = z.object({
  amount: nonNegativeMoneySchema,
  dueOn: optionalDateOnlySchema,
  dueSeasonId: idSchema.optional().nullable(),
  paid: z.boolean().default(false),
  notes: optionalTextSchema,
});

export const createTransferSchema = z.object({
  careerId: idSchema,
  seasonId: idSchema,
  playerId: idSchema,
  transferredOn: dateOnlySchema,
  direction: z.enum(TRANSFER_DIRECTIONS),
  type: z.enum(TRANSFER_TYPES),
  counterpartyClubName: z.string().trim().max(120).optional().nullable(),
  fee: nonNegativeMoneySchema.default(0),
  addOns: nonNegativeMoneySchema.default(0),
  notes: optionalTextSchema,
  entrySource: z.enum(ENTRY_SOURCES).default('MANUAL'),
  installments: z.array(installmentSchema).default([]),
});

export const updateTransferSchema = createTransferSchema.extend({
  transferId: idSchema,
});

export const createRecruitmentTargetSchema = z
  .object({
    careerId: idSchema,
    seasonId: idSchema,
    playerId: idSchema.optional().nullable(),
    name: z.string().trim().min(1, 'Player name is required.').max(120),
    primaryPosition: z.enum(POSITION_CODES),
    secondaryPositions: z.array(z.enum(POSITION_CODES)).default([]),
    currentClubName: z.string().trim().max(120).optional().nullable(),
    priority: z.enum(PRIORITIES).default('MEDIUM'),
    scoutingStatus: z.enum(SCOUTING_STATUSES).default('WATCHING'),
    targetSeasonId: idSchema.optional().nullable(),
    estimatedFeeLow: nonNegativeMoneySchema.optional().nullable(),
    estimatedFeeHigh: nonNegativeMoneySchema.optional().nullable(),
    estimatedWeeklyWage: nonNegativeMoneySchema.optional().nullable(),
    contractExpiresOn: optionalDateOnlySchema,
    contractExpiryPrecision: z.enum(EXPIRY_PRECISIONS).default('UNKNOWN'),
    notes: optionalTextSchema,
    initialSnapshot: attributeSetSchema.extend({
      recordedOn: dateOnlySchema,
      recordedAge: z.number().int().min(0).max(80).optional().nullable(),
      marketValue: nonNegativeMoneySchema.optional().nullable(),
    }),
  })
  .superRefine((value, context) => {
    validateSecondaryPositions(value, context);
    validateFeeEstimateRange(value, context);
  });

export const updateRecruitmentTargetSchema = z
  .object({
    careerId: idSchema,
    targetId: idSchema,
    priority: z.enum(PRIORITIES),
    scoutingStatus: z.enum(SCOUTING_STATUSES),
    targetSeasonId: idSchema.optional().nullable(),
    estimatedFeeLow: nonNegativeMoneySchema.optional().nullable(),
    estimatedFeeHigh: nonNegativeMoneySchema.optional().nullable(),
    estimatedWeeklyWage: nonNegativeMoneySchema.optional().nullable(),
    contractExpiresOn: optionalDateOnlySchema,
    contractExpiryPrecision: z.enum(EXPIRY_PRECISIONS),
    notes: optionalTextSchema,
  })
  .superRefine(validateFeeEstimateRange);

export const markTargetSignedSchema = z.object({
  careerId: idSchema,
  targetId: idSchema,
  seasonId: idSchema,
  transferredOn: dateOnlySchema,
  type: z.enum(['PERMANENT', 'FREE', 'LOAN']),
  fee: nonNegativeMoneySchema.default(0),
  addOns: nonNegativeMoneySchema.default(0),
  counterpartyClubName: z.string().trim().max(120).optional().nullable(),
  squadRole: z.enum(SQUAD_ROLES).default('ROTATION'),
});

export type CreateCareerInput = z.input<typeof createCareerSchema>;
export type UpdateCareerInput = z.input<typeof updateCareerSchema>;
export type StartNextSeasonInput = z.input<typeof startNextSeasonSchema>;
export type SetCurrentSeasonInput = z.input<typeof setCurrentSeasonSchema>;
export type CreateSquadPlayerInput = z.input<typeof createSquadPlayerSchema>;
export type UpdatePlayerIdentityInput = z.input<
  typeof updatePlayerIdentitySchema
>;
export type UpdatePlayerTenureInput = z.input<typeof updatePlayerTenureSchema>;
export type ArchivePlayerInput = z.input<typeof archivePlayerSchema>;
export type AddPlayerSnapshotInput = z.input<typeof addPlayerSnapshotSchema>;
export type CorrectPlayerSnapshotInput = z.input<
  typeof correctPlayerSnapshotSchema
>;
export type DeletePlayerSnapshotInput = z.input<
  typeof deletePlayerSnapshotSchema
>;
export type CreateMatchInput = z.input<typeof createMatchSchema>;
export type UpdateMatchInput = z.input<typeof updateMatchSchema>;
export type DeleteMatchInput = z.input<typeof deleteMatchSchema>;
export type CreateTransferInput = z.input<typeof createTransferSchema>;
export type UpdateTransferInput = z.input<typeof updateTransferSchema>;
export type CreateRecruitmentTargetInput = z.input<
  typeof createRecruitmentTargetSchema
>;
export type UpdateRecruitmentTargetInput = z.input<
  typeof updateRecruitmentTargetSchema
>;
export type MarkTargetSignedInput = z.input<typeof markTargetSignedSchema>;
