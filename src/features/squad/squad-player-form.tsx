'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronDown, LoaderCircle, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, FormError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  ACQUISITION_TYPES,
  POSITION_CODES,
  ROSTER_STATUSES,
  SQUAD_ROLES,
} from '@/domain/model/enums';
import { todayDateOnly } from '@/lib/dates';
import { parseMoneyInput } from '@/lib/money';
import { createSquadPlayerSchema } from '@/lib/validation';
import { createSquadPlayerAction } from './actions';

type FormInput = z.input<typeof createSquadPlayerSchema>;
type FormOutput = z.output<typeof createSquadPlayerSchema>;

const labels: Record<string, string> = {
  FIRST_TEAM: 'First team',
  ROTATION: 'Rotation',
  PROSPECT: 'Prospect',
  ACTIVE: 'Active',
  LOANED_OUT: 'Loaned out',
  TRANSFER_LISTED: 'Transfer listed',
  LEAVING: 'Leaving',
  SOLD: 'Sold',
  RETIRED: 'Retired',
  RELEASED: 'Released',
  ACADEMY: 'Academy',
  PERMANENT: 'Permanent transfer',
  FREE: 'Free transfer',
  LOAN: 'Loan',
  EXISTING: 'Existing squad',
};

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

export function SquadPlayerForm({
  careerId,
  seasonId,
}: {
  careerId: string;
  seasonId: string;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showOptional, setShowOptional] = useState(false);
  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(createSquadPlayerSchema),
    defaultValues: {
      careerId,
      seasonId,
      name: '',
      nationality: '',
      birthDate: null,
      preferredFoot: null,
      notes: '',
      primaryPosition: 'CM',
      secondaryPositions: [],
      snapshot: {
        recordedOn: todayDateOnly(),
        overall: 70,
        pace: null,
        shooting: null,
        passing: null,
        dribbling: null,
        defending: null,
        physical: null,
        recordedAge: null,
        marketValue: null,
        entrySource: 'MANUAL',
      },
      squadRole: 'ROTATION',
      rosterStatus: 'ACTIVE',
      joinedOn: null,
      previousClubName: '',
      acquisitionType: 'EXISTING',
      acquisitionFee: 0,
      contract: null,
    },
  });

  const submit = form.handleSubmit(
    async (values) => {
      setServerError(null);
      const result = await createSquadPlayerAction(values);
      if (!result.ok) {
        setServerError(result.error.message);
        return;
      }
      router.push(`/careers/${careerId}/squad?season=${seasonId}`);
      router.refresh();
    },
    (errors) => {
      setShowOptional(true);
      const fields = Object.keys(errors).join(', ');
      setServerError(
        `Review the highlighted fields${fields ? `: ${fields}` : ''}.`,
      );
    },
  );

  const selectedPrimary = useWatch({
    control: form.control,
    name: 'primaryPosition',
  });

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormError message={serverError} />

      <Card className="p-5 sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="text-positive text-xs font-semibold tracking-[0.12em] uppercase">
              Quick setup
            </p>
            <h2 className="mt-1 text-lg font-semibold">Only the essentials</h2>
            <p className="text-muted mt-1 text-sm">
              Add the player now. Fill in the rest only when it is useful.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setShowOptional((value) => !value)}
            aria-expanded={showOptional}
          >
            {showOptional ? 'Hide details' : 'Optional details'}
            <ChevronDown
              className={
                showOptional
                  ? 'size-3.5 rotate-180 transition-transform duration-150'
                  : 'size-3.5 transition-transform duration-150'
              }
              aria-hidden
            />
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <Field
            label="Player name"
            htmlFor="name"
            required
            error={form.formState.errors.name?.message}
            className="sm:col-span-2 lg:col-span-2"
          >
            <Input
              id="name"
              autoFocus
              autoComplete="off"
              {...form.register('name')}
            />
          </Field>
          <Field label="Primary position" htmlFor="primaryPosition" required>
            <Select id="primaryPosition" {...form.register('primaryPosition')}>
              {POSITION_CODES.map((position) => (
                <option key={position} value={position}>
                  {position}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="OVR"
            htmlFor="overall"
            required
            error={form.formState.errors.snapshot?.overall?.message}
          >
            <Input
              id="overall"
              type="number"
              min={1}
              max={99}
              {...form.register('snapshot.overall', { valueAsNumber: true })}
            />
          </Field>
          <Field label="Squad role" htmlFor="squadRole" required>
            <Select id="squadRole" {...form.register('squadRole')}>
              {SQUAD_ROLES.map((role) => (
                <option key={role} value={role}>
                  {labels[role]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Roster status" htmlFor="rosterStatus" required>
            <Select id="rosterStatus" {...form.register('rosterStatus')}>
              {ROSTER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {labels[status]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      {showOptional ? (
        <Card className="overflow-hidden">
          <div className="border-border border-b p-5 sm:p-6">
            <p className="text-sm font-semibold">Optional player details</p>
            <p className="text-muted mt-1 text-xs">
              These fields stay editable and do not affect the quick-add path.
            </p>
          </div>

          <div className="divide-border divide-y">
            <section className="p-5 sm:p-6">
              <h3 className="mb-4 text-sm font-semibold">
                Identity & positions
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field
                  label="Nationality"
                  htmlFor="nationality"
                  hint="Optional"
                >
                  <Input id="nationality" {...form.register('nationality')} />
                </Field>
                <Field label="Birth date" htmlFor="birthDate" hint="Optional">
                  <Input
                    id="birthDate"
                    type="date"
                    {...form.register('birthDate')}
                  />
                </Field>
                <Field
                  label="Preferred foot"
                  htmlFor="preferredFoot"
                  hint="Optional"
                >
                  <Select
                    id="preferredFoot"
                    {...form.register('preferredFoot', {
                      setValueAs: (value) => value || null,
                    })}
                  >
                    <option value="">Unknown</option>
                    <option value="RIGHT">Right</option>
                    <option value="LEFT">Left</option>
                  </Select>
                </Field>
              </div>
              <fieldset className="mt-5">
                <legend className="text-muted mb-2 text-xs font-semibold">
                  Secondary positions
                </legend>
                <div className="flex flex-wrap gap-2">
                  {POSITION_CODES.filter(
                    (position) => position !== selectedPrimary,
                  ).map((position) => (
                    <label
                      key={position}
                      className="pressable border-border bg-surface-soft text-muted has-checked:border-cyan/40 has-checked:bg-cyan/10 has-checked:text-cyan flex cursor-pointer items-center rounded-lg border px-2.5 py-2 text-xs"
                    >
                      <input
                        type="checkbox"
                        value={position}
                        className="sr-only"
                        {...form.register('secondaryPositions')}
                      />
                      {position}
                    </label>
                  ))}
                </div>
              </fieldset>
            </section>

            <section className="p-5 sm:p-6">
              <h3 className="mb-4 text-sm font-semibold">
                Initial development snapshot
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field
                  label="Snapshot date"
                  htmlFor="recordedOn"
                  error={form.formState.errors.snapshot?.recordedOn?.message}
                >
                  <Input
                    id="recordedOn"
                    type="date"
                    {...form.register('snapshot.recordedOn')}
                  />
                </Field>
                <Field
                  label="Observed age"
                  htmlFor="recordedAge"
                  hint="Optional"
                >
                  <Input
                    id="recordedAge"
                    type="number"
                    min={0}
                    max={80}
                    {...form.register('snapshot.recordedAge', {
                      setValueAs: optionalNumber,
                    })}
                  />
                </Field>
                <Field
                  label="Market value"
                  htmlFor="marketValue"
                  hint="Try 8.5m"
                >
                  <Input
                    id="marketValue"
                    inputMode="decimal"
                    {...form.register('snapshot.marketValue', {
                      setValueAs: friendlyMoney,
                    })}
                  />
                </Field>
                <Field label="Pace" htmlFor="pace" hint="Optional">
                  <Input
                    id="pace"
                    type="number"
                    min={1}
                    max={99}
                    {...form.register('snapshot.pace', {
                      setValueAs: optionalNumber,
                    })}
                  />
                </Field>
                <Field label="Shooting" htmlFor="shooting" hint="Optional">
                  <Input
                    id="shooting"
                    type="number"
                    min={1}
                    max={99}
                    {...form.register('snapshot.shooting', {
                      setValueAs: optionalNumber,
                    })}
                  />
                </Field>
                <Field label="Passing" htmlFor="passing" hint="Optional">
                  <Input
                    id="passing"
                    type="number"
                    min={1}
                    max={99}
                    {...form.register('snapshot.passing', {
                      setValueAs: optionalNumber,
                    })}
                  />
                </Field>
                <Field label="Dribbling" htmlFor="dribbling" hint="Optional">
                  <Input
                    id="dribbling"
                    type="number"
                    min={1}
                    max={99}
                    {...form.register('snapshot.dribbling', {
                      setValueAs: optionalNumber,
                    })}
                  />
                </Field>
                <Field label="Defending" htmlFor="defending" hint="Optional">
                  <Input
                    id="defending"
                    type="number"
                    min={1}
                    max={99}
                    {...form.register('snapshot.defending', {
                      setValueAs: optionalNumber,
                    })}
                  />
                </Field>
                <Field label="Physical" htmlFor="physical" hint="Optional">
                  <Input
                    id="physical"
                    type="number"
                    min={1}
                    max={99}
                    {...form.register('snapshot.physical', {
                      setValueAs: optionalNumber,
                    })}
                  />
                </Field>
              </div>
            </section>

            <section className="p-5 sm:p-6">
              <h3 className="mb-4 text-sm font-semibold">
                Joining, contract & notes
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Joined on" htmlFor="joinedOn" hint="Optional">
                  <Input
                    id="joinedOn"
                    type="date"
                    {...form.register('joinedOn')}
                  />
                </Field>
                <Field label="Acquisition" htmlFor="acquisitionType">
                  <Select
                    id="acquisitionType"
                    {...form.register('acquisitionType')}
                  >
                    {ACQUISITION_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {labels[type]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  label="Previous club"
                  htmlFor="previousClubName"
                  hint="Optional"
                >
                  <Input
                    id="previousClubName"
                    list="known-clubs"
                    {...form.register('previousClubName')}
                  />
                </Field>
                <Field
                  label="Acquisition fee"
                  htmlFor="acquisitionFee"
                  hint="Try 12m"
                >
                  <Input
                    id="acquisitionFee"
                    inputMode="decimal"
                    {...form.register('acquisitionFee', {
                      setValueAs: friendlyMoney,
                    })}
                  />
                </Field>
                <Field label="Contract starts" htmlFor="contractStarts">
                  <Input
                    id="contractStarts"
                    type="date"
                    {...form.register('contract.startsOn')}
                  />
                </Field>
                <Field label="Contract expires" htmlFor="contractExpires">
                  <Input
                    id="contractExpires"
                    type="date"
                    {...form.register('contract.expiresOn')}
                  />
                </Field>
                <Field label="Weekly wage" htmlFor="weeklyWage" hint="Try 45k">
                  <Input
                    id="weeklyWage"
                    inputMode="decimal"
                    {...form.register('contract.weeklyWage', {
                      setValueAs: friendlyMoney,
                    })}
                  />
                </Field>
                <Field
                  label="Player notes"
                  htmlFor="notes"
                  className="sm:col-span-2 lg:col-span-3"
                >
                  <Textarea id="notes" {...form.register('notes')} />
                </Field>
              </div>
            </section>
          </div>
        </Card>
      ) : null}

      <div className="border-border bg-background/90 sticky bottom-20 flex items-center justify-between gap-3 rounded-xl border p-3 backdrop-blur md:bottom-4">
        <p className="text-muted text-xs">
          Five fields are enough to get started.
        </p>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Add to squad
        </Button>
      </div>
    </form>
  );
}
