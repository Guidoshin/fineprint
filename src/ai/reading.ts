// A reading: what the model said about a study, with each statement tied to the line of the record it quotes.

import { findQuote } from '../registry/verifyQuote.ts';
import type { QuotePlace } from '../registry/verifyQuote.ts';
import type { Study } from '../registry/types.ts';

export const KINDS = ['involves', 'fits', 'check', 'blocks', 'gap'] as const;
export type Kind = typeof KINDS[number];

export interface Point {
  kind: Kind;
  plain: string;
  quote: string;
}

export interface TracedPoint extends Point {
  id: string;
  place: QuotePlace | null;
}

// Reads the model's arguments, which may be anything, into points the page can draw.
export function readPoints(value: unknown): Point[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    const { kind, plain, quote } = (item ?? {}) as Record<string, unknown>;
    return typeof plain === 'string' && plain.trim() && typeof quote === 'string' && KINDS.includes(kind as Kind)
      ? [{ kind: kind as Kind, plain: plain.trim(), quote: quote.trim() }]
      : [];
  });
}

export function trace(study: Study, points: Point[]): TracedPoint[] {
  return points.map((point, index) => ({ ...point, id: `${study.id}-p${index}`, place: findQuote(study, point.quote) }));
}
