// Counts every recruiting study in the registry for the map's first view: node scripts/save-world.mjs
// It reads about 66 pages of a thousand studies and takes a minute.
import { writeFile } from 'node:fs/promises';
import { COUNT_FIELDS, Tally } from '../src/world/count.ts';

const tally = new Tally();
let token = null;
do {
  const params = new URLSearchParams({
    'filter.overallStatus': 'RECRUITING', pageSize: '1000', fields: COUNT_FIELDS, ...(token ? { pageToken: token } : {}),
  });
  const response = await fetch(`https://clinicaltrials.gov/api/v2/studies?${params}`);
  if (!response.ok) {
    throw new Error(`ClinicalTrials.gov answered ${response.status}`);
  }
  const { studies, nextPageToken } = await response.json();
  tally.add(studies);
  token = nextPageToken;
} while (token);

const world = { savedOn: new Date().toISOString().slice(0, 10), ...tally.result() };
const totals = { savedOn: world.savedOn, studies: world.all.studies, countries: Object.keys(world.countries).length };
await writeFile(new URL('../src/world/world.json', import.meta.url), `${JSON.stringify(world)}\n`);
await writeFile(new URL('../src/world/totals.json', import.meta.url), `${JSON.stringify(totals)}\n`);
console.log(totals);
