// The registry's countries: their names in the visitor's language, where they are on the globe, and the way back from
// a name the visitor types.

import places from './places.json' with { type: 'json' };

const PLACES = places as unknown as Record<string, [iso: string, longitude: number, latitude: number]>;

export function pointOf(country: string): [number, number] | null {
  const place = PLACES[country];
  return place ? [place[1], place[2]] : null;
}

export function countryLabel(country: string, lang: string): string {
  const iso = PLACES[country]?.[0];
  if (!iso) {
    return country;
  }
  try {
    // The full names of these run long, as in "Hong Kong SAR China".
    const style = ['HK', 'MO', 'PS'].includes(iso) ? 'short' : 'long';
    return new Intl.DisplayNames([lang], { type: 'region', style }).of(iso) ?? country;
  } catch {
    return country;
  }
}

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

const SHORT: Record<string, string> = {
  usa: 'United States', us: 'United States', uk: 'United Kingdom', 'gran bretagna': 'United Kingdom',
  inghilterra: 'United Kingdom', olanda: 'Netherlands', "stati uniti d'america": 'United States', turkey: 'Turkey (Türkiye)',
};

const maps = new Map<string, Map<string, string>>();

// The registry's name for a country typed in English or in the visitor's language. Georgia stays as typed: it is a
// state as well, and only the map can tell which one is meant.
export function countryFrom(text: string, lang: string): string | null {
  let names = maps.get(lang);
  if (!names) {
    names = new Map(Object.keys(PLACES).flatMap((country) => [
      [fold(country), country] as const, [fold(countryLabel(country, lang)), country] as const]));
    maps.set(lang, names);
  }
  const word = fold(text);
  return word === 'georgia' ? null : names.get(word) ?? SHORT[word] ?? null;
}
