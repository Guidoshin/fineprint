// Reads ClinicalTrials.gov from the visitor's browser. No server of this site sits in between, so nobody here learns
// which condition a visitor searched for. The saved study backs the example, which works offline.

import saved from './saved.json';
import { parseStudy } from './parse.ts';
import { namesOf } from '../world/cities.ts';
import type { RawStudy, SearchQuery, SearchResult, Study } from './types.ts';

const API = 'https://clinicaltrials.gov/api/v2/studies';
const PAGE_SIZE = 20;

export const SAVED_ON = saved.savedOn;
export const EXAMPLE_ID = 'NCT06641466';
export const EXAMPLE_QUERY: SearchQuery = saved.query;

const known = new Map<string, Study>();

export function savedResult(): SearchResult {
  const studies = (saved.studies as unknown as RawStudy[]).map(parseStudy);
  return { query: saved.query, total: saved.total, studies };
}

export function savedStudy(id: string): Study | undefined {
  return savedResult().studies.find((study) => study.id === id);
}

// The place as quoted phrases, one for each part between commas. Without the quotes the registry finds 5 studies for
// New York where 51 recruit. The quotes also keep a visitor's words from being read as operators. A city filed under
// two names is asked for by both: breast cancer in Rome finds 27 studies, and 65 with Roma.
function placePhrases(place: string): string[] {
  return place.replace(/["\\]/g, ' ').split(',').map((part) => part.replace(/\s+/g, ' ').trim()).filter(Boolean)
    .map((part) => namesOf(part).map((name) => `"${name}"`))
    .map((names) => (names.length > 1 ? `(${names.join(' OR ')})` : names.join('')));
}

// A place asks for a site that recruits there. Asking only for the place and a recruiting study also lists studies
// that recruit in other countries while their site here has not opened or has closed.
export function searchAddress({ condition, place, country, city }: SearchQuery): string {
  const params = new URLSearchParams({
    'query.cond': condition.trim(), 'filter.overallStatus': 'RECRUITING', pageSize: String(PAGE_SIZE), countTotal: 'true',
  });
  const phrases = city
    ? [`AREA[LocationCity](${namesOf(city).map((name) => `"${name.replace(/["\\]/g, ' ')}"`).join(' OR ')})`] : placePhrases(place);
  if (country) {
    phrases.push(`AREA[LocationCountry]"${country.replace(/["\\]/g, ' ')}"`);
  }
  if (phrases.length > 0) {
    params.set('query.locn', `SEARCH[Location](AREA[LocationStatus]RECRUITING AND (${phrases.join(' AND ')}))`);
  }
  return `${API}?${params}`;
}

async function ask(address: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(address, { signal, referrerPolicy: 'no-referrer', credentials: 'omit' });
  if (!response.ok) {
    throw new Error(`ClinicalTrials.gov answered ${response.status}`);
  }
  return response.json();
}

export async function search(query: SearchQuery, signal?: AbortSignal): Promise<SearchResult> {
  const answer = await ask(searchAddress(query), signal) as { totalCount?: number; studies: RawStudy[] };
  const studies = answer.studies.map(parseStudy);
  studies.forEach((study) => known.set(study.id, study));
  return { query, total: answer.totalCount ?? studies.length, studies };
}

export async function getStudy(id: string, signal?: AbortSignal): Promise<Study> {
  if (!/^NCT\d{8}$/.test(id)) {
    throw new Error(`${id} is not a study number. They look like NCT01234567.`);
  }
  const held = known.get(id);
  if (held) {
    return held;
  }
  const study = parseStudy(await ask(`${API}/${id}`, signal) as RawStudy);
  known.set(id, study);
  return study;
}
