import {
  ArrowDownLeft,
  ArrowUpRight,
  CircleDollarSign,
  Plus,
} from 'lucide-react';
import type { Metadata } from 'next';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { StatCard } from '@/components/ui/stat-card';
import { TransferForm } from '@/features/transfers/transfer-form';
import { formatDateOnly } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { calculateTransferSummary } from '@/domain/analytics';
import { resolveCareerPageContext } from '@/server/queries/page-context';
import { listAllCareerPlayers } from '@/server/queries/squad-queries';
import { listTransfers } from '@/server/queries/transfer-queries';

export const metadata: Metadata = { title: 'Transfers' };

export default async function TransfersPage({
  params,
  searchParams,
}: {
  params: Promise<{ careerId: string }>;
  searchParams: Promise<{ season?: string | string[] }>;
}) {
  const context = await resolveCareerPageContext(params, searchParams);
  const [rows, players] = await Promise.all([
    listTransfers(context.career.id, context.selectedSeason.id),
    listAllCareerPlayers(context.career.id),
  ]);
  const summary = calculateTransferSummary(
    rows.map((row) => row.transfer),
    rows.flatMap((row) => row.installments),
    context.selectedSeason.id,
  );
  const currency = context.career.currencyCode;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={context.selectedSeason.label}
        title="Transfers"
        description="Fees, add-ons, and installments are tracked independently. Recording a transfer never silently changes the synchronized in-game budget."
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Current budget"
          value={formatMoney(
            context.selectedSeason.currentTransferBudget,
            currency,
          )}
          detail="Manually synchronized"
          icon={CircleDollarSign}
        />
        <StatCard
          label="Spending"
          value={formatMoney(summary.spending, currency)}
          detail={summary.incoming + ' incoming records'}
          icon={ArrowDownLeft}
          tone="warning"
        />
        <StatCard
          label="Income"
          value={formatMoney(summary.income, currency)}
          detail={summary.outgoing + ' outgoing records'}
          icon={ArrowUpRight}
          tone="positive"
        />
        <StatCard
          label="Outstanding"
          value={formatMoney(summary.outstandingInstallments, currency)}
          detail="Unpaid recorded installments"
          icon={CircleDollarSign}
        />
      </section>

      <details
        open={rows.length === 0}
        className="group border-border bg-surface rounded-xl border"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between p-5">
          <div>
            <p className="text-sm font-semibold">Record transfer</p>
            <p className="text-subtle mt-1 text-xs">
              Tenure and roster status transitions save atomically.
            </p>
          </div>
          <span className="border-border bg-surface-raised grid size-8 place-items-center rounded-lg border">
            <Plus className="text-muted size-4 transition-transform duration-150 group-open:rotate-45" />
          </span>
        </summary>
        <div className="border-border border-t p-5">
          <TransferForm
            careerId={context.career.id}
            seasonId={context.selectedSeason.id}
            players={players}
          />
        </div>
      </details>

      <Card className="overflow-hidden">
        <CardHeader>
          <h2 className="text-sm font-semibold">Transfer history</h2>
          <p className="text-subtle mt-1 text-xs">
            {rows.length} record{rows.length === 1 ? '' : 's'} in this season
          </p>
        </CardHeader>
        {rows.length ? (
          <div className="divide-border divide-y">
            {rows.map((row) => (
              <div
                key={row.transfer.id}
                className="grid gap-3 p-4 sm:grid-cols-[105px_minmax(0,1fr)_auto] sm:items-center"
              >
                <div>
                  <Badge
                    tone={
                      row.transfer.direction === 'IN' ? 'positive' : 'warning'
                    }
                  >
                    {row.transfer.direction === 'IN' ? 'Incoming' : 'Outgoing'}
                  </Badge>
                  <p className="text-subtle mt-2 text-[11px]">
                    {formatDateOnly(row.transfer.transferredOn)}
                  </p>
                </div>
                <div>
                  <p className="font-semibold">{row.playerName}</p>
                  <p className="text-muted mt-1 text-xs">
                    {row.transfer.type.replace('_', ' ')}
                    {row.counterpartyName ? ' · ' + row.counterpartyName : ''}
                  </p>
                  {row.installments.length ? (
                    <p className="text-subtle mt-1 text-[11px]">
                      {row.installments.filter((item) => !item.paid).length}{' '}
                      unpaid installment
                      {row.installments.filter((item) => !item.paid).length ===
                      1
                        ? ''
                        : 's'}
                    </p>
                  ) : null}
                </div>
                <div className="text-left sm:text-right">
                  <p className="tabular text-sm font-semibold">
                    {formatMoney(row.transfer.fee, currency)}
                  </p>
                  {row.transfer.addOns > 0 ? (
                    <p className="tabular text-subtle mt-1 text-[11px]">
                      +{formatMoney(row.transfer.addOns, currency)} add-ons
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <CardContent>
            <p className="text-muted text-sm leading-6">
              No transfer activity has been recorded for this season.
            </p>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
