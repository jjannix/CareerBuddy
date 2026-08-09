export type DateOnly = string & { readonly __dateOnly: unique symbol };

export interface Money {
  amountMinor: number;
  currencyCode: string;
}

export interface AttributeSet {
  overall: number;
  pace: number | null;
  shooting: number | null;
  passing: number | null;
  dribbling: number | null;
  defending: number | null;
  physical: number | null;
}

export interface SampledMetric {
  value: number | null;
  numerator?: number;
  denominator?: number;
  sampleSize: number;
}

export interface InsightCaution {
  caution: string | null;
}

export type FieldErrors = Record<string, string[]>;

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code: string;
        message: string;
        fieldErrors?: FieldErrors;
      };
    };
