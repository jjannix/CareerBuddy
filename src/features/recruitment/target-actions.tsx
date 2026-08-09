'use client';

import { Check, LoaderCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type {
  ExpiryPrecision,
  Priority,
  ScoutingStatus,
} from '@/domain/model/enums';
import { todayDateOnly } from '@/lib/dates';
import { parseMoneyInput } from '@/lib/money';
import {
  markTargetSignedAction,
  updateRecruitmentTargetAction,
} from './actions';

interface TargetValues {
  id: string;
  priority: Priority;
  scoutingStatus: ScoutingStatus;
  targetSeasonId: string | null;
  estimatedFeeLow: number | null;
  estimatedFeeHigh: number | null;
  estimatedWeeklyWage: number | null;
  contractExpiresOn: string | null;
  contractExpiryPrecision: ExpiryPrecision;
  notes: string | null;
  signedTransferId: string | null;
}

function friendlyMoney(value: string) {
  if (!value) return 0;
  try {
    return parseMoneyInput(value) ?? 0;
  } catch {
    return Number.NaN;
  }
}

export function TargetActions({
  careerId,
  seasonId,
  target,
  currentClubName,
  seasons,
}: {
  careerId: string;
  seasonId: string;
  target: TargetValues;
  currentClubName: string | null;
  seasons: Array<{ id: string; label: string }>;
}) {
  const router = useRouter();
  const [priority, setPriority] = useState(target.priority);
  const [status, setStatus] = useState(target.scoutingStatus);
  const [targetSeasonId, setTargetSeasonId] = useState(
    target.targetSeasonId ?? seasonId,
  );
  const [saving, setSaving] = useState(false);
  const [signing, setSigning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (target.signedTransferId) {
    return (
      <div className="text-positive flex items-center gap-2 text-xs font-semibold">
        <Check className="size-4" aria-hidden />
        Signed · wishlist history retained
      </div>
    );
  }

  async function saveBoardState() {
    setSaving(true);
    setError(null);
    const result = await updateRecruitmentTargetAction({
      careerId,
      targetId: target.id,
      priority,
      scoutingStatus: status,
      targetSeasonId,
      estimatedFeeLow: target.estimatedFeeLow,
      estimatedFeeHigh: target.estimatedFeeHigh,
      estimatedWeeklyWage: target.estimatedWeeklyWage,
      contractExpiresOn: target.contractExpiresOn,
      contractExpiryPrecision: target.contractExpiryPrecision,
      notes: target.notes,
    });
    setSaving(false);
    if (!result.ok) setError(result.error.message);
    else router.refresh();
  }

  async function sign(formData: FormData) {
    setSigning(true);
    setError(null);
    const result = await markTargetSignedAction({
      careerId,
      targetId: target.id,
      seasonId,
      transferredOn: String(formData.get('transferredOn')),
      type: String(formData.get('type')) as 'PERMANENT' | 'FREE' | 'LOAN',
      fee: friendlyMoney(String(formData.get('fee') ?? '')),
      addOns: friendlyMoney(String(formData.get('addOns') ?? '')),
      counterpartyClubName:
        String(formData.get('counterpartyClubName') ?? '') || null,
      squadRole: String(formData.get('squadRole')) as
        'FIRST_TEAM' | 'ROTATION' | 'PROSPECT',
    });
    setSigning(false);
    if (!result.ok) setError(result.error.message);
    else router.refresh();
  }

  return (
    <div className="space-y-3">
      <FormError message={error} />
      <div className="grid gap-2 sm:grid-cols-3">
        <Select
          value={priority}
          onChange={(event) => setPriority(event.target.value as Priority)}
          aria-label="Target priority"
          className="h-9"
        >
          <option value="HIGH">High priority</option>
          <option value="MEDIUM">Medium priority</option>
          <option value="LOW">Low priority</option>
        </Select>
        <Select
          value={status}
          onChange={(event) => setStatus(event.target.value as ScoutingStatus)}
          aria-label="Scouting status"
          className="h-9"
        >
          <option value="WATCHING">Watching</option>
          <option value="SCOUTING">Scouting</option>
          <option value="SHORTLISTED">Shortlisted</option>
          <option value="NEGOTIATING">Negotiating</option>
          <option value="REJECTED">Rejected</option>
          <option value="ARCHIVED">Archived</option>
        </Select>
        <Select
          value={targetSeasonId}
          onChange={(event) => setTargetSeasonId(event.target.value)}
          aria-label="Target season"
          className="h-9"
        >
          {seasons.map((season) => (
            <option key={season.id} value={season.id}>
              {season.label}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => void saveBoardState()}
          disabled={saving}
        >
          {saving ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
          Save board state
        </Button>
        <details className="group">
          <summary className="pressable border-positive/40 bg-positive-soft text-positive flex h-8 cursor-pointer list-none items-center rounded-lg border px-3 text-xs font-semibold">
            Mark signed
          </summary>
          <form
            action={sign}
            className="border-positive/25 bg-positive-soft mt-3 grid gap-3 rounded-lg border p-3 sm:grid-cols-2"
          >
            <Field label="Transfer date" htmlFor={`sign-date-${target.id}`}>
              <Input
                id={`sign-date-${target.id}`}
                name="transferredOn"
                type="date"
                defaultValue={todayDateOnly()}
                required
                className="h-9"
              />
            </Field>
            <Field label="Type" htmlFor={`sign-type-${target.id}`}>
              <Select id={`sign-type-${target.id}`} name="type" className="h-9">
                <option value="PERMANENT">Permanent</option>
                <option value="FREE">Free</option>
                <option value="LOAN">Loan</option>
              </Select>
            </Field>
            <Field label="Fee" htmlFor={`sign-fee-${target.id}`}>
              <Input
                id={`sign-fee-${target.id}`}
                name="fee"
                placeholder="20m"
                className="h-9"
              />
            </Field>
            <Field label="Add-ons" htmlFor={`sign-addons-${target.id}`}>
              <Input
                id={`sign-addons-${target.id}`}
                name="addOns"
                placeholder="2m"
                className="h-9"
              />
            </Field>
            <Field label="Selling club" htmlFor={`sign-club-${target.id}`}>
              <Input
                id={`sign-club-${target.id}`}
                name="counterpartyClubName"
                defaultValue={currentClubName ?? ''}
                className="h-9"
              />
            </Field>
            <Field label="Squad role" htmlFor={`sign-role-${target.id}`}>
              <Select
                id={`sign-role-${target.id}`}
                name="squadRole"
                className="h-9"
              >
                <option value="FIRST_TEAM">First team</option>
                <option value="ROTATION">Rotation</option>
                <option value="PROSPECT">Prospect</option>
              </Select>
            </Field>
            <Button
              type="submit"
              size="sm"
              disabled={signing}
              className="sm:col-span-2"
            >
              {signing ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              Confirm signing
            </Button>
          </form>
        </details>
      </div>
    </div>
  );
}
