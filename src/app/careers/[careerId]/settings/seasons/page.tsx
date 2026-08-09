import { CalendarRange } from 'lucide-react';
import type { Metadata } from 'next';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import {
  ArchiveCareerButton,
  BudgetForm,
  CareerDetailsForm,
  NextSeasonForm,
} from '@/features/careers/season-settings';
import { formatDateOnly } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { resolveCareerPageContext } from '@/server/queries/page-context';

export const metadata: Metadata = { title: 'Season settings' };

export default async function SeasonSettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ careerId: string }>;
  searchParams: Promise<{ season?: string | string[] }>;
}) {
  const context = await resolveCareerPageContext(params, searchParams);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Career settings"
        title="Seasons & save details"
        description="Historical seasons stay editable. Rolling forward preserves players, open tenures, contracts, formations, and competition definitions without fabricating snapshots."
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold">Career details</h2>
          </CardHeader>
          <CardContent>
            <CareerDetailsForm career={context.career} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold">Season history</h2>
            <p className="text-subtle mt-1 text-xs">
              Switch seasons from the sidebar to view or correct their records.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {context.seasons.map((season) => (
              <div
                key={season.id}
                className="border-border bg-surface-soft flex items-start gap-3 rounded-lg border p-3"
              >
                <span className="border-border bg-surface grid size-9 shrink-0 place-items-center rounded-lg border">
                  <CalendarRange className="text-muted size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{season.label}</p>
                    <Badge
                      tone={
                        season.status === 'CURRENT' ? 'positive' : 'neutral'
                      }
                    >
                      {season.status}
                    </Badge>
                  </div>
                  <p className="text-subtle mt-1 text-xs">
                    {season.startsOn
                      ? formatDateOnly(season.startsOn)
                      : season.startYear}{' '}
                    →{' '}
                    {season.endsOn
                      ? formatDateOnly(season.endsOn)
                      : season.endYear}
                  </p>
                  <p className="tabular text-muted mt-2 text-xs">
                    Budget{' '}
                    {formatMoney(
                      season.currentTransferBudget,
                      context.career.currencyCode,
                    )}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold">
            Synchronize selected-season budget
          </h2>
          <p className="text-subtle mt-1 text-xs">
            {context.selectedSeason.label} · this is an observed in-game value,
            not an accounting ledger.
          </p>
        </CardHeader>
        <CardContent className="max-w-md">
          <BudgetForm
            careerId={context.career.id}
            seasonId={context.selectedSeason.id}
            currentBudget={context.selectedSeason.currentTransferBudget}
          />
        </CardContent>
      </Card>

      <Card className="border-positive/20">
        <CardHeader>
          <h2 className="text-sm font-semibold">Start next season</h2>
          <p className="text-subtle mt-1 text-xs">
            The current season will be completed and competition associations
            copied for convenience.
          </p>
        </CardHeader>
        <CardContent>
          <NextSeasonForm
            careerId={context.career.id}
            currentSeason={context.currentSeason}
          />
        </CardContent>
      </Card>

      <Card className="border-danger/25">
        <CardHeader>
          <h2 className="text-danger text-sm font-semibold">Danger zone</h2>
          <p className="text-muted mt-1 text-xs">
            Archive hides this career without deleting historical records.
          </p>
        </CardHeader>
        <CardContent>
          <ArchiveCareerButton
            careerId={context.career.id}
            careerName={context.career.name}
          />
        </CardContent>
      </Card>
    </div>
  );
}
