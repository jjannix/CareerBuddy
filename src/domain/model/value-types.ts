import type { AttributeKey } from './attributes';

export type DateOnly = string & { readonly __dateOnly: unique symbol };

export interface Money {
  amountMinor: number;
  currencyCode: string;
}

export type AttributeSet = {
  overall: number;
} & Record<AttributeKey, number | null>;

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
