// The studies recruiting for one condition anywhere, a thousand at a time, counted as they arrive.

import { COUNT_FIELDS, Tally } from './count.ts';
import type { CountedStudy, WorldCount } from './count.ts';

const PAGE = 1000;
// A word as broad as "cancer" matches 20 pages. The map then says how many it counted.
const MOST_PAGES = 10;

export interface Progress {
  world: WorldCount;
  read: number;
  total: number;
  done: boolean;
}

export async function countCondition(
  condition: string, onProgress: (progress: Progress) => void, signal: AbortSignal,
): Promise<void> {
  const tally = new Tally();
  let token: string | undefined;
  let read = 0;
  let total = 0;
  for (let page = 0; page < MOST_PAGES; page += 1) {
    const params = new URLSearchParams({
      'query.cond': condition, 'filter.overallStatus': 'RECRUITING', pageSize: String(PAGE), fields: COUNT_FIELDS,
      ...(token ? { pageToken: token } : { countTotal: 'true' }),
    });
    const response = await fetch(`https://clinicaltrials.gov/api/v2/studies?${params}`, {
      signal, referrerPolicy: 'no-referrer', credentials: 'omit',
    });
    if (!response.ok) {
      throw new Error(`ClinicalTrials.gov answered ${response.status}`);
    }
    const answer = await response.json() as { studies: CountedStudy[]; totalCount?: number; nextPageToken?: string };
    tally.add(answer.studies);
    read += answer.studies.length;
    total = answer.totalCount ?? total;
    token = answer.nextPageToken;
    const done = !token || page === MOST_PAGES - 1;
    if (signal.aborted) {
      return;
    }
    onProgress({ world: tally.result(), read, total, done });
    if (done) {
      return;
    }
  }
}
