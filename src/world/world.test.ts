import { expect, test } from 'vitest';
import { conditionInEnglish, offeredIn } from '../i18n/conditions.ts';
import { queryFrom } from '../i18n/query.ts';
import { LANGS, STRINGS } from '../i18n/strings.ts';
import { openSitesIn, parseStudy } from '../registry/parse.ts';
import { searchAddress } from '../registry/registry.ts';
import { cityLabel, cityName } from './cities.ts';
import { Tally } from './count.ts';
import type { CountedStudy } from './count.ts';
import { countryFrom, countryLabel, pointOf } from './places.ts';
import world from './world.json' with { type: 'json' };

const site = (city: string, country: string, status = 'RECRUITING') => ({ city, country, status });
const study = (locations: object[], design: object = {}, stdAges = ['ADULT']) => ({
  protocolSection: { designModule: design, eligibilityModule: { stdAges }, contactsLocationsModule: { locations } },
}) as CountedStudy;
const place = (query: Parameters<typeof searchAddress>[0]) => new URL(searchAddress(query)).searchParams.get('query.locn');

test('a study counts once in each country with an open site, and a city under two names is one city', () => {
  const tally = new Tally();
  tally.add([
    study([site('Rome', 'Italy'), site('Roma', 'Italy'), site('Paris', 'France'), site('Berlin', 'Germany', 'COMPLETED')]),
    study([site('Rome (Roma)', 'Italy'), site('Milano', 'Italy')]),
  ]);
  const { all, countries } = tally.result();
  expect(all.studies).toBe(2);
  expect(Object.keys(countries)).toEqual(['Italy', 'France']);
  expect(countries.Italy).toMatchObject({ studies: 2, cities: [['Rome', 2], ['Milan', 1]] });
});

test('stages and ages are counted, with a combined phase as the earlier one', () => {
  const tally = new Tally();
  tally.add([
    study([], { studyType: 'INTERVENTIONAL', phases: ['PHASE1', 'PHASE2'] }, ['CHILD', 'ADULT', 'OLDER_ADULT']),
    study([], { studyType: 'INTERVENTIONAL', phases: ['EARLY_PHASE1'] }),
    study([], { studyType: 'INTERVENTIONAL', phases: ['NA'] }), study([], { studyType: 'OBSERVATIONAL' }),
  ]);
  expect(tally.result().all.stages).toEqual({ phase1: 2, phase2: 0, phase3: 0, phase4: 0, noPhase: 1, watch: 1 });
  expect(tally.result().all.ages).toEqual({ child: 1, adult: 4, older: 1 });
});

test('an Italian search reaches the registry in English', () => {
  const query = queryFrom('tumore al seno', 'Roma, Italia', 'it');
  expect(query).toMatchObject({ condition: 'Breast cancer', place: 'Roma', country: 'Italy' });
  expect(query.asked).toEqual({ condition: 'tumore al seno', place: 'Roma, Italia' });
  expect(place(query)).toBe('SEARCH[Location](AREA[LocationStatus]RECRUITING AND (("Rome" OR "Roma") AND AREA[LocationCountry]"Italy"))');
  expect(conditionInEnglish('Obesita', 'it')).toBe('Obesity');
  expect(conditionInEnglish('Sindrome rara', 'it')).toBe('Sindrome rara');
});

test('a city typed in English is asked for under both its names', () => {
  expect(place({ condition: 'x', place: 'Rome' })).toContain('("Rome" OR "Roma")');
  expect(place({ condition: 'x', place: 'New York' })).toBe('SEARCH[Location](AREA[LocationStatus]RECRUITING AND ("New York"))');
});

test('Georgia the country, chosen on the map, leaves out Georgia the state', () => {
  const two = parseStudy({ protocolSection: {
    identificationModule: { nctId: 'NCT00000001' },
    contactsLocationsModule: { locations: [{ ...site('Atlanta', 'United States'), state: 'Georgia' }, site('Tbilisi', 'Georgia')] },
  } });
  expect(openSitesIn(two, { place: '', country: 'Georgia' }).map(({ city }) => city)).toEqual(['Tbilisi']);
  expect(place({ condition: 'x', place: '', country: 'Georgia' })).toContain('AREA[LocationCountry]"Georgia"');
  expect(countryFrom('Georgia', 'it')).toBeNull();
});

test('a study\'s medicine is named by the words its team and the index share', () => {
  const tested = (type: string, name: string, mesh: string[]) => parseStudy({
    protocolSection: { identificationModule: { nctId: 'NCT00000002' }, armsInterventionsModule: { interventions: [{ type, name }] } },
    derivedSection: { interventionBrowseModule: { meshes: mesh.map((term) => ({ term })) } },
  }).medicines;
  expect(tested('DRUG', 'Rimegepant 75 mg ODT', ['Standard of Care', 'rimegepant sulfate'])).toEqual(['rimegepant']);
  expect(tested('DRUG', 'Matching placebo', [])).toEqual([]);
  expect(tested('BEHAVIORAL', 'Walking breaks', [])).toEqual([]);
});

test('every country with a recruiting study has a place on the globe and a name in every language', () => {
  for (const country of Object.keys(world.countries)) {
    expect(pointOf(country), country).not.toBeNull();
    LANGS.forEach(({ code }) => expect(countryLabel(country, code)).toBeTruthy());
  }
  expect([countryLabel('Italy', 'it'), cityLabel('Rome', 'it'), cityLabel('Rome', 'fr')]).toEqual(['Italia', 'Roma', 'Rome']);
  expect(cityName('Tricase')).toBe('Tricase');
});

test('every language has every word, with the same blanks to fill', () => {
  const blanks = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const { code } of LANGS) {
    for (const [key, text] of Object.entries(STRINGS.en)) {
      const own = STRINGS[code][key as keyof typeof STRINGS.en];
      expect(own, `${code} ${key}`).toBeTruthy();
      expect(blanks(own), `${code} ${key}`).toEqual(blanks(text));
    }
  }
  expect(new Set(offeredIn('it')).size).toBe(offeredIn('it').length);
});
