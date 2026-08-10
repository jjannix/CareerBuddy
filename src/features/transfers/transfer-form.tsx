'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, Plus, Save, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { DateOnlyInput } from '@/components/ui/date-only-input';
import { Field, FormError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { parseMoneyInput } from '@/lib/money';
import { createTransferSchema } from '@/lib/validation';
import { createTransferAction } from './actions';

type FormInput = z.input<typeof createTransferSchema>;
type FormOutput = z.output<typeof createTransferSchema>;

function friendlyMoney(value: unknown) {
  if (value === '' || value === undefined) return 0;
  try {
    return parseMoneyInput(String(value)) ?? 0;
  } catch {
    return Number.NaN;
  }
}

export function TransferForm({
  careerId,
  seasonId,
  players,
}: {
  careerId: string;
  seasonId: string;
  players: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(createTransferSchema),
    defaultValues: {
      careerId,
      seasonId,
      playerId: players[0]?.id ?? '',
      transferredOn: '',
      direction: 'IN',
      type: 'PERMANENT',
      counterpartyClubName: '',
      fee: 0,
      addOns: 0,
      notes: '',
      entrySource: 'MANUAL',
      installments: [],
    },
  });
  const installments = useFieldArray({
    control: form.control,
    name: 'installments',
  });

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    const result = await createTransferAction(values);
    if (!result.ok) {
      setServerError(result.error.message);
      return;
    }
    form.reset({
      ...form.getValues(),
      transferredOn: '',
      fee: 0,
      addOns: 0,
      notes: '',
      installments: [],
    });
    router.refresh();
  });

  if (players.length === 0) {
    return (
      <p className="text-muted text-sm leading-6">
        Add a squad player or recruitment target before recording a transfer.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <FormError message={serverError} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Player" htmlFor="transferPlayer" required>
          <Select id="transferPlayer" {...form.register('playerId')}>
            {players.map((player) => (
              <option key={player.id} value={player.id}>
                {player.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="In-game date"
          htmlFor="transferDate"
          hint="DD.MM.YYYY"
          required
        >
          <DateOnlyInput
            id="transferDate"
            {...form.register('transferredOn')}
          />
        </Field>
        <Field label="Direction" htmlFor="transferDirection" required>
          <Select id="transferDirection" {...form.register('direction')}>
            <option value="IN">Incoming</option>
            <option value="OUT">Outgoing</option>
          </Select>
        </Field>
        <Field label="Type" htmlFor="transferType" required>
          <Select id="transferType" {...form.register('type')}>
            <option value="PERMANENT">Permanent</option>
            <option value="FREE">Free</option>
            <option value="LOAN">Loan</option>
            <option value="LOAN_RETURN">Loan return</option>
            <option value="RELEASE">Release</option>
          </Select>
        </Field>
        <Field
          label="Counterparty club"
          htmlFor="counterpartyClub"
          hint="Created if new"
        >
          <Input
            id="counterpartyClub"
            autoComplete="off"
            {...form.register('counterpartyClubName')}
          />
        </Field>
        <Field label="Fee" htmlFor="transferFee" hint="Try 22m">
          <Input
            id="transferFee"
            inputMode="decimal"
            {...form.register('fee', { setValueAs: friendlyMoney })}
          />
        </Field>
        <Field label="Add-ons" htmlFor="transferAddOns" hint="Try 2.5m">
          <Input
            id="transferAddOns"
            inputMode="decimal"
            {...form.register('addOns', { setValueAs: friendlyMoney })}
          />
        </Field>
      </div>

      <div className="border-border bg-surface-soft rounded-lg border p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Installments</p>
            <p className="text-subtle mt-1 text-xs">
              Optional due date or season; budget is not altered.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              installments.append({
                amount: 0,
                dueOn: null,
                dueSeasonId: null,
                paid: false,
                notes: '',
              })
            }
          >
            <Plus className="size-3.5" aria-hidden />
            Add
          </Button>
        </div>
        {installments.fields.length ? (
          <div className="mt-4 space-y-3">
            {installments.fields.map((field, index) => (
              <div
                key={field.id}
                className="border-border grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_auto]"
              >
                <Field label="Amount" htmlFor={`installment-amount-${index}`}>
                  <Input
                    id={`installment-amount-${index}`}
                    inputMode="decimal"
                    {...form.register(`installments.${index}.amount`, {
                      setValueAs: friendlyMoney,
                    })}
                  />
                </Field>
                <Field label="Due on" htmlFor={`installment-date-${index}`}>
                  <DateOnlyInput
                    id={`installment-date-${index}`}
                    {...form.register(`installments.${index}.dueOn`)}
                  />
                </Field>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-danger self-end"
                  aria-label="Remove installment"
                  onClick={() => installments.remove(index)}
                >
                  <Trash2 className="size-4" />
                </Button>
                <label className="text-muted flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    {...form.register(`installments.${index}.paid`)}
                    className="size-4 accent-[#61d095]"
                  />
                  Already paid
                </label>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <Field label="Notes" htmlFor="transferNotes">
        <Textarea id="transferNotes" {...form.register('notes')} />
      </Field>

      <div className="flex justify-end">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Record transfer
        </Button>
      </div>
    </form>
  );
}
