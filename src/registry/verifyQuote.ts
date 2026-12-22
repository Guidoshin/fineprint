// Finds a quote in the record. This is what lets the page say "from the record" next to a sentence a model wrote:
// the quote must be there word for word, inside one block. Only case, spacing and the shape of quotes and dashes are
// forgiven, since models retype those.

import type { Study } from './types.ts';

export interface QuotePlace {
  blockId: string;
  start: number;
  end: number;
}

// Shorter quotes, such as "18 Years", match by accident.
const SHORTEST = 8;

const SAME: Record<string, string> = {
  '‘': '\'', '’': '\'', '“': '"', '”': '"', '–': '-', '—': '-', '−': '-', '\u00a0': ' ',
};

// The text in its comparable form, with the original index of each kept character.
function comparable(text: string): { text: string; at: number[] } {
  let out = '';
  const at: number[] = [];
  for (let index = 0; index < text.length; index += 1) {
    const raw = text[index] ?? '';
    const character = /\s/.test(raw) ? ' ' : (SAME[raw] ?? raw);
    if (character === ' ' && (out === '' || out.endsWith(' '))) {
      continue;
    }
    const lower = character.toLowerCase();
    out += lower.length === 1 ? lower : character;
    at.push(index);
  }
  return { text: out, at };
}

export function findQuote(study: Study, quote: string): QuotePlace | null {
  const wanted = comparable(quote.trim().replace(/^["“]|["”]$/g, '').replace(/(\.{3}|…)$/, '')).text.trim();
  if (wanted.length < SHORTEST) {
    return null;
  }
  for (const section of study.sections) {
    for (const block of section.blocks) {
      const { text, at } = comparable(block.text);
      const found = text.indexOf(wanted);
      if (found >= 0) {
        return { blockId: block.id, start: at[found] ?? 0, end: (at[found + wanted.length - 1] ?? 0) + 1 };
      }
    }
  }
  return null;
}
