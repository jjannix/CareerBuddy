'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Archive, LoaderCircle, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DateOnlyInput } from '@/components/ui/date-only-input';
import { Field, FormError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { parseMoneyInput } from '@/lib/money';
import { startNextSeasonSchema } from '@/lib/validation';
import {
  archiveCareerAction,
  startNextSeasonAction,
  updateCareerAction,
  updateSeasonBudgetAction,
} from './actions';

type NextInput = z.input<typeof startNextSeasonSchema>;
type NextOutput = z.output<typeof startNextSeasonSchema>;

function friendlyMoney(value: unknown) {
  if (value === '' || value === undefined) return 0;
  try {
    return parseMoneyInput(String(value)) ?? 0;
  } catch {
    return Number.NaN;
  }
}

export function NextSeasonForm({
  careerId,
  currentSeason,
}: {
  careerId: string;
  currentSeason: {
    id: string;
    startYear: number;
    endYear: number;
  };
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const nextStart = currentSeason.endYear;
  const nextEnd = nextStart + 1;
  const form = useForm<NextInput, unknown, NextOutput>({
    resolver: zodResolver(startNextSeasonSchema),
    defaultValues: {
      careerId,
      previousSeasonId: currentSeason.id,
      label: `${nextStart}/${String(nextEnd).slice(-2)}`,
      startYear: nextStart,
      endYear: nextEnd,
      startsOn: null,
      endsOn: null,
      transferBudget: 0,
    },
  });

  const submit = form.handleSubmit(async (values) => {
    setError(null);
    const result = await startNextSeasonAction(values);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    router.push(`/careers/${careerId}/overview?season=${result.data.seasonId}`);
    router.refresh();
  });

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormError message={error} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Season label" htmlFor="nextLabel" required>
          <Input id="nextLabel" {...form.register('label')} />
        </Field>
        <Field label="Start year" htmlFor="nextStart" required>
          <Input
            id="nextStart"
            type="number"
            {...form.register('startYear', { valueAsNumber: true })}
          />
        </Field>
        <Field label="End year" htmlFor="nextEnd" required>
          <Input
            id="nextEnd"
            type="number"
            {...form.register('endYear', { valueAsNumber: true })}
          />
        </Field>
        <Field label="Starts on" htmlFor="nextStartsOn" hint="Optional">
          <DateOnlyInput id="nextStartsOn" {...form.register('startsOn')} />
        </Field>
        <Field label="Ends on" htmlFor="nextEndsOn" hint="Optional">
          <DateOnlyInput id="nextEndsOn" {...form.register('endsOn')} />
        </Field>
        <Field label="Opening budget" htmlFor="nextBudget" hint="Try 75m">
          <Input
            id="nextBudget"
            {...form.register('transferBudget', {
              setValueAs: friendlyMoney,
            })}
          />
        </Field>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : null}
          Start next season
        </Button>
      </div>
    </form>
  );
}

export function BudgetForm({
  careerId,
  seasonId,
  currentBudget,
}: {
  careerId: string;
  seasonId: string;
  currentBudget: number;
}) {
  const router = useRouter();
  const [value, setValue] = useState(String(currentBudget / 100));
  const [status, setStatus] = useState<string | null>(null);

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setStatus(null);
        const currentTransferBudget = friendlyMoney(value);
        if (!Number.isFinite(currentTransferBudget)) {
          setStatus('Use a value such as 75m, 450k, or a full amount.');
          return;
        }
        const result = await updateSeasonBudgetAction({
          careerId,
          seasonId,
          currentTransferBudget,
        });
        setStatus(result.ok ? 'Budget synchronized.' : result.error.message);
        if (result.ok) router.refresh();
      }}
      className="space-y-3"
    >
      <Field label="Current in-game budget" htmlFor="currentBudget">
        <Input
          id="currentBudget"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          inputMode="decimal"
        />
      </Field>
      {status ? <p className="text-muted text-xs">{status}</p> : null}
      <Button type="submit" variant="secondary" size="sm">
        <Save className="size-3.5" />
        Synchronize budget
      </Button>
    </form>
  );
}

export function CareerDetailsForm({
  career,
}: {
  career: {
    id: string;
    name: string;
    managerName: string | null;
    currencyCode: string;
    notes: string | null;
  };
}) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);

  return (
    <form
      action={async (formData) => {
        setStatus(null);
        const result = await updateCareerAction({
          careerId: career.id,
          name: String(formData.get('name')),
          managerName: String(formData.get('managerName') ?? '') || null,
          currencyCode: String(formData.get('currencyCode')),
          notes: String(formData.get('notes') ?? '') || null,
        });
        setStatus(result.ok ? 'Career details saved.' : result.error.message);
        if (result.ok) router.refresh();
      }}
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Display name" htmlFor="careerName">
          <Input id="careerName" name="name" defaultValue={career.name} />
        </Field>
        <Field label="Manager name" htmlFor="careerManager">
          <Input
            id="careerManager"
            name="managerName"
            defaultValue={career.managerName ?? ''}
          />
        </Field>
        <Field label="Currency code" htmlFor="careerCurrency">
          <Input
            id="careerCurrency"
            name="currencyCode"
            maxLength={3}
            defaultValue={career.currencyCode}
          />
        </Field>
      </div>
      <Field label="Notes" htmlFor="careerNotes">
        <Textarea
          id="careerNotes"
          name="notes"
          defaultValue={career.notes ?? ''}
        />
      </Field>
      {status ? <p className="text-muted text-xs">{status}</p> : null}
      <Button type="submit" variant="secondary" size="sm">
        <Save className="size-3.5" />
        Save details
      </Button>
    </form>
  );
}

export function ArchiveCareerButton({
  careerId,
  careerName,
}: {
  careerId: string;
  careerName: string;
}) {
  const router = useRouter();
  return (
    <ConfirmDialog
      trigger={
        <Button variant="danger" size="sm">
          <Archive className="size-3.5" />
          Archive career
        </Button>
      }
      title={`Archive ${careerName}?`}
      description="The career will leave the selector but its database records remain intact. Direct routes will no longer open it."
      confirmLabel="Archive career"
      danger
      onConfirm={async () => {
        const result = await archiveCareerAction(careerId);
        if (!result.ok) throw new Error(result.error.message);
        router.push('/');
        router.refresh();
      }}
    />
  );
}
