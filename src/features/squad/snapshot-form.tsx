'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/field';
import { DateOnlyInput } from '@/components/ui/date-only-input';
import { Input } from '@/components/ui/input';
import {
  ATTRIBUTE_LABELS,
  attributeKeysForPosition,
} from '@/domain/model/attributes';
import { formatDateInput } from '@/lib/dates';
import { parseMoneyInput } from '@/lib/money';
import { addPlayerSnapshotSchema } from '@/lib/validation';
import { addPlayerSnapshotAction, updatePlayerSnapshotAction } from './actions';

type FormInput = z.input<typeof addPlayerSnapshotSchema>;
type FormOutput = z.output<typeof addPlayerSnapshotSchema>;

interface SnapshotDefaults {
  id?: string;
  recordedOn: string;
  overall: number;
  pace: number | null;
  shooting: number | null;
  passing: number | null;
  dribbling: number | null;
  defending: number | null;
  physical: number | null;
  goalkeeperDiving: number | null;
  goalkeeperHandling: number | null;
  goalkeeperKicking: number | null;
  goalkeeperReflexes: number | null;
  goalkeeperSpeed: number | null;
  goalkeeperPositioning: number | null;
  recordedAge: number | null;
  marketValue: number | null;
}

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

export function SnapshotForm({
  careerId,
  playerId,
  seasonId,
  primaryPosition,
  defaults,
}: {
  careerId: string;
  playerId: string;
  seasonId: string;
  primaryPosition: string | null;
  defaults: SnapshotDefaults;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const editing = Boolean(defaults.id);
  const snapshotAttributes = attributeKeysForPosition(primaryPosition);
  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(addPlayerSnapshotSchema),
    defaultValues: {
      careerId,
      playerId,
      seasonId,
      recordedOn: formatDateInput(defaults.recordedOn),
      overall: defaults.overall,
      pace: defaults.pace,
      shooting: defaults.shooting,
      passing: defaults.passing,
      dribbling: defaults.dribbling,
      defending: defaults.defending,
      physical: defaults.physical,
      goalkeeperDiving: defaults.goalkeeperDiving,
      goalkeeperHandling: defaults.goalkeeperHandling,
      goalkeeperKicking: defaults.goalkeeperKicking,
      goalkeeperReflexes: defaults.goalkeeperReflexes,
      goalkeeperSpeed: defaults.goalkeeperSpeed,
      goalkeeperPositioning: defaults.goalkeeperPositioning,
      recordedAge: defaults.recordedAge,
      marketValue: defaults.marketValue,
      entrySource: 'MANUAL',
    },
  });

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    const result =
      editing && defaults.id
        ? await updatePlayerSnapshotAction({
            ...values,
            snapshotId: defaults.id,
          })
        : await addPlayerSnapshotAction(values);
    if (!result.ok) {
      setServerError(result.error.message);
      return;
    }
    router.push(`/careers/${careerId}/squad/${playerId}?season=${seasonId}`);
    router.refresh();
  });

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormError message={serverError} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field
          label="In-game date"
          htmlFor="snapshotDate"
          hint="DD.MM.YYYY · date shown in your save"
          required
          error={form.formState.errors.recordedOn?.message}
        >
          <DateOnlyInput id="snapshotDate" {...form.register('recordedOn')} />
        </Field>
        <Field
          label="OVR"
          htmlFor="snapshotOverall"
          required
          error={form.formState.errors.overall?.message}
        >
          <Input
            id="snapshotOverall"
            type="number"
            min={1}
            max={99}
            {...form.register('overall', { valueAsNumber: true })}
          />
        </Field>
        <Field label="Observed age" htmlFor="snapshotAge" hint="Optional">
          <Input
            id="snapshotAge"
            type="number"
            min={0}
            max={80}
            {...form.register('recordedAge', {
              setValueAs: optionalNumber,
            })}
          />
        </Field>
        <Field label="Market value" htmlFor="snapshotValue" hint="Try 12m">
          <Input
            id="snapshotValue"
            inputMode="decimal"
            {...form.register('marketValue', { setValueAs: friendlyMoney })}
          />
        </Field>
        {snapshotAttributes.map((attribute) => (
          <Field
            key={attribute}
            label={ATTRIBUTE_LABELS[attribute]}
            htmlFor={`snapshot-${attribute}`}
            hint="Optional"
          >
            <Input
              id={`snapshot-${attribute}`}
              type="number"
              min={1}
              max={99}
              {...form.register(attribute, {
                setValueAs: optionalNumber,
              })}
            />
          </Field>
        ))}
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          {editing ? 'Save correction' : 'Record snapshot'}
        </Button>
      </div>
    </form>
  );
}
