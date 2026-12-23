// Turns what a visitor types, in their language, into the English search the registry understands.

import type { SearchQuery } from '../registry/types.ts';
import { countryFrom } from '../world/places.ts';
import { conditionInEnglish } from './conditions.ts';
import type { Lang } from './strings.ts';

export function queryFrom(condition: string, place: string, lang: Lang): SearchQuery {
  const parts = place.split(',').map((part) => part.trim()).filter(Boolean);
  const country = parts.length > 0 ? countryFrom(parts.at(-1)!, lang) : null;
  return {
    condition: conditionInEnglish(condition, lang),
    place: (country ? parts.slice(0, -1) : parts).join(', '),
    ...(country ? { country } : {}),
    asked: { condition: condition.trim(), place: place.trim() },
  };
}
