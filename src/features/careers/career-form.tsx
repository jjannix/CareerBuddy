'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DateOnlyInput } from '@/components/ui/date-only-input';
import { Field, FormError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { parseMoneyInput } from '@/lib/money';
import { createCareerSchema } from '@/lib/validation';
import { createCareerAction } from './actions';

type CareerFormInput = z.input<typeof createCareerSchema>;
type CareerFormOutput = z.output<typeof createCareerSchema>;

function parseFriendlyMoney(value: unknown) {
  try {
    return parseMoneyInput(String(value)) ?? 0;
  } catch {
    return Number.NaN;
  }
}

export function CareerForm() {
  const router = useRouter();
  const currentYear = new Date().getFullYear();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<CareerFormInput, unknown, CareerFormOutput>({
    resolver: zodResolver(createCareerSchema),
    defaultValues: {
      clubName: '',
      name: '',
      managerName: '',
      currencyCode: 'EUR',
      notes: '',
      seasonLabel: `${currentYear}/${String(currentYear + 1).slice(-2)}`,
      startYear: currentYear,
      endYear: currentYear + 1,
      startsOn: null,
      endsOn: null,
      transferBudget: 0,
    },
  });

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    const result = await createCareerAction(values);
    if (!result.ok) {
      setServerError(result.error.message);
      return;
    }
    router.push(
      `/careers/${result.data.careerId}/overview?season=${result.data.seasonId}`,
    );
  });

  return (
    <Card className="p-5 sm:p-7">
      <form onSubmit={submit} className="space-y-7" noValidate>
        <FormError message={serverError} />

        <section>
          <p className="text-positive mb-4 text-xs font-semibold tracking-[0.12em] uppercase">
            Club & career
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Club name"
              htmlFor="clubName"
              required
              error={form.formState.errors.clubName?.message}
            >
              <Input
                id="clubName"
                autoFocus
                autoComplete="organization"
                placeholder="Northbridge Athletic"
                {...form.register('clubName')}
              />
            </Field>
            <Field
              label="Career display name"
              htmlFor="name"
              hint="Optional"
              error={form.formState.errors.name?.message}
            >
              <Input
                id="name"
                placeholder="Road to Europe"
                {...form.register('name')}
              />
            </Field>
            <Field
              label="Manager name"
              htmlFor="managerName"
              hint="Optional"
              error={form.formState.errors.managerName?.message}
            >
              <Input
                id="managerName"
                autoComplete="name"
                placeholder="Your manager"
                {...form.register('managerName')}
              />
            </Field>
            <Field
              label="Currency"
              htmlFor="currencyCode"
              required
              error={form.formState.errors.currencyCode?.message}
            >
              <Input
                id="currencyCode"
                maxLength={3}
                className="uppercase"
                {...form.register('currencyCode')}
              />
            </Field>
          </div>
        </section>

        <section>
          <p className="text-positive mb-4 text-xs font-semibold tracking-[0.12em] uppercase">
            Initial season
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              label="Season label"
              htmlFor="seasonLabel"
              required
              error={form.formState.errors.seasonLabel?.message}
            >
              <Input id="seasonLabel" {...form.register('seasonLabel')} />
            </Field>
            <Field
              label="Start year"
              htmlFor="startYear"
              required
              error={form.formState.errors.startYear?.message}
            >
              <Input
                id="startYear"
                type="number"
                {...form.register('startYear', { valueAsNumber: true })}
              />
            </Field>
            <Field
              label="End year"
              htmlFor="endYear"
              required
              error={form.formState.errors.endYear?.message}
            >
              <Input
                id="endYear"
                type="number"
                {...form.register('endYear', { valueAsNumber: true })}
              />
            </Field>
            <Field label="Starts on" htmlFor="startsOn" hint="Optional">
              <DateOnlyInput id="startsOn" {...form.register('startsOn')} />
            </Field>
            <Field label="Ends on" htmlFor="endsOn" hint="Optional">
              <DateOnlyInput id="endsOn" {...form.register('endsOn')} />
            </Field>
            <Field
              label="Transfer budget"
              htmlFor="transferBudget"
              hint="Try 75m"
              error={form.formState.errors.transferBudget?.message}
            >
              <Input
                id="transferBudget"
                inputMode="decimal"
                placeholder="75m"
                {...form.register('transferBudget', {
                  setValueAs: parseFriendlyMoney,
                })}
              />
            </Field>
          </div>
        </section>

        <Field label="Notes" htmlFor="notes" hint="Optional">
          <Textarea
            id="notes"
            placeholder="Save rules, objectives, or context for this career."
            {...form.register('notes')}
          />
        </Field>

        <div className="border-border flex justify-end border-t pt-5">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <ArrowRight className="size-4" aria-hidden />
            )}
            Create career
          </Button>
        </div>
      </form>
    </Card>
  );
}
