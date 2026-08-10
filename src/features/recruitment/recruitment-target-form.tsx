'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { DateOnlyInput } from '@/components/ui/date-only-input';
import { Field, FormError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  POSITION_CODES,
  PRIORITIES,
  SCOUTING_STATUSES,
} from '@/domain/model/enums';
import {
  ATTRIBUTE_LABELS,
  attributeKeysForPosition,
} from '@/domain/model/attributes';
import { parseMoneyInput } from '@/lib/money';
import { createRecruitmentTargetSchema } from '@/lib/validation';
import { createRecruitmentTargetAction } from './actions';

type FormInput = z.input<typeof createRecruitmentTargetSchema>;
type FormOutput = z.output<typeof createRecruitmentTargetSchema>;

function optionalNumber(value: unknown) {
  return value === '' || value == null ? null : Number(value);
}

function friendlyMoney(value: unknown) {
  if (value === '' || value == null) return null;
  try {
    return parseMoneyInput(String(value));
  } catch {
    return Number.NaN;
  }
}

export function RecruitmentTargetForm({
  careerId,
  seasonId,
  seasons,
  players,
}: {
  careerId: string;
  seasonId: string;
  seasons: Array<{ id: string; label: string }>;
  players: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(createRecruitmentTargetSchema),
    defaultValues: {
      careerId,
      seasonId,
      playerId: null,
      name: '',
      primaryPosition: 'CM',
      secondaryPositions: [],
      currentClubName: '',
      priority: 'MEDIUM',
      scoutingStatus: 'WATCHING',
      targetSeasonId: seasonId,
      estimatedFeeLow: null,
      estimatedFeeHigh: null,
      estimatedWeeklyWage: null,
      contractExpiresOn: null,
      contractExpiryPrecision: 'UNKNOWN',
      notes: '',
      initialSnapshot: {
        recordedOn: '',
        overall: 70,
        pace: null,
        shooting: null,
        passing: null,
        dribbling: null,
        defending: null,
        physical: null,
        goalkeeperDiving: null,
        goalkeeperHandling: null,
        goalkeeperKicking: null,
        goalkeeperReflexes: null,
        goalkeeperSpeed: null,
        goalkeeperPositioning: null,
        recordedAge: null,
        marketValue: null,
      },
    },
  });

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    const result = await createRecruitmentTargetAction(values);
    if (!result.ok) {
      setServerError(result.error.message);
      return;
    }
    form.reset({
      ...form.getValues(),
      playerId: null,
      name: '',
      currentClubName: '',
      notes: '',
      initialSnapshot: {
        ...form.getValues('initialSnapshot'),
        recordedOn: '',
      },
    });
    router.refresh();
  });

  const selectedPrimary = useWatch({
    control: form.control,
    name: 'primaryPosition',
  });
  const snapshotAttributes = attributeKeysForPosition(selectedPrimary);

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <FormError message={serverError} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field
          label="Existing player"
          htmlFor="targetPlayer"
          hint="Optional continuity"
        >
          <Select id="targetPlayer" {...form.register('playerId')}>
            <option value="">Create a new player identity</option>
            {players.map((player) => (
              <option key={player.id} value={player.id}>
                {player.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Player name"
          htmlFor="targetName"
          required
          error={form.formState.errors.name?.message}
        >
          <Input
            id="targetName"
            autoComplete="off"
            {...form.register('name')}
          />
        </Field>
        <Field label="Primary position" htmlFor="targetPosition" required>
          <Select id="targetPosition" {...form.register('primaryPosition')}>
            {POSITION_CODES.map((position) => (
              <option key={position} value={position}>
                {position}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Current club" htmlFor="targetClub" hint="Optional">
          <Input
            id="targetClub"
            autoComplete="off"
            {...form.register('currentClubName')}
          />
        </Field>
        <Field label="Priority" htmlFor="targetPriority">
          <Select id="targetPriority" {...form.register('priority')}>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority[0] + priority.slice(1).toLowerCase()}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Scouting status" htmlFor="targetStatus">
          <Select id="targetStatus" {...form.register('scoutingStatus')}>
            {SCOUTING_STATUSES.filter((status) => status !== 'SIGNED').map(
              (status) => (
                <option key={status} value={status}>
                  {status.replace('_', ' ').toLowerCase()}
                </option>
              ),
            )}
          </Select>
        </Field>
        <Field label="Target season" htmlFor="targetSeason">
          <Select id="targetSeason" {...form.register('targetSeasonId')}>
            {seasons.map((season) => (
              <option key={season.id} value={season.id}>
                {season.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Contract expires"
          htmlFor="targetContract"
          hint="Optional"
        >
          <DateOnlyInput
            id="targetContract"
            {...form.register('contractExpiresOn')}
          />
        </Field>
        <Field label="Fee estimate low" htmlFor="feeLow" hint="Try 15m">
          <Input
            id="feeLow"
            inputMode="decimal"
            {...form.register('estimatedFeeLow', {
              setValueAs: friendlyMoney,
            })}
          />
        </Field>
        <Field label="Fee estimate high" htmlFor="feeHigh" hint="Try 20m">
          <Input
            id="feeHigh"
            inputMode="decimal"
            {...form.register('estimatedFeeHigh', {
              setValueAs: friendlyMoney,
            })}
          />
        </Field>
        <Field label="Wage estimate" htmlFor="wageEstimate" hint="Try 50k">
          <Input
            id="wageEstimate"
            inputMode="decimal"
            {...form.register('estimatedWeeklyWage', {
              setValueAs: friendlyMoney,
            })}
          />
        </Field>
      </div>

      <div className="border-border bg-surface-soft rounded-lg border p-4">
        <p className="mb-4 text-sm font-semibold">Initial observation</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field
            label="In-game date"
            htmlFor="targetRecordedOn"
            hint="DD.MM.YYYY · date shown in your save"
            required
            error={form.formState.errors.initialSnapshot?.recordedOn?.message}
          >
            <DateOnlyInput
              id="targetRecordedOn"
              {...form.register('initialSnapshot.recordedOn')}
            />
          </Field>
          <Field label="OVR" htmlFor="targetOverall" required>
            <Input
              id="targetOverall"
              type="number"
              min={1}
              max={99}
              {...form.register('initialSnapshot.overall', {
                valueAsNumber: true,
              })}
            />
          </Field>
          <Field label="Observed age" htmlFor="targetAge" hint="Optional">
            <Input
              id="targetAge"
              type="number"
              min={0}
              max={80}
              {...form.register('initialSnapshot.recordedAge', {
                setValueAs: optionalNumber,
              })}
            />
          </Field>
          <Field label="Market value" htmlFor="targetValue" hint="Try 18m">
            <Input
              id="targetValue"
              inputMode="decimal"
              {...form.register('initialSnapshot.marketValue', {
                setValueAs: friendlyMoney,
              })}
            />
          </Field>
          {snapshotAttributes.map((attribute) => (
            <Field
              key={attribute}
              label={ATTRIBUTE_LABELS[attribute]}
              htmlFor={`target-${attribute}`}
              hint="Optional"
            >
              <Input
                id={`target-${attribute}`}
                type="number"
                min={1}
                max={99}
                {...form.register(`initialSnapshot.${attribute}`, {
                  setValueAs: optionalNumber,
                })}
              />
            </Field>
          ))}
        </div>
      </div>

      <Field label="Notes" htmlFor="targetNotes">
        <Textarea id="targetNotes" {...form.register('notes')} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Add target
        </Button>
      </div>
    </form>
  );
}
