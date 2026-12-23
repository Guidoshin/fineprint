// Counts recruiting studies by country, from the few fields the map needs. The site and the script that saves the
// world's totals share it, so both count the same way.

import { cityName } from './cities.ts';

export const STAGES = ['phase1', 'phase2', 'phase3', 'phase4', 'noPhase', 'watch'] as const;
export type StageKey = typeof STAGES[number];
export const AGES = ['child', 'adult', 'older'] as const;
export type AgeKey = typeof AGES[number];

export interface Count {
  studies: number;
  stages: Record<StageKey, number>;
  ages: Record<AgeKey, number>;
}

export interface CountryCount extends Count {
  // Cities with the most studies first.
  cities: [string, number][];
}

export interface WorldCount {
  all: Count;
  countries: Record<string, CountryCount>;
}

// The fields the counting reads, asked for by these names so that a thousand studies weigh about 80 KB.
export const COUNT_FIELDS = 'NCTId|LocationCountry|LocationCity|LocationStatus|Phase|StudyType|StdAge';

export interface CountedStudy {
  protocolSection: {
    designModule?: { studyType?: string; phases?: string[] };
    eligibilityModule?: { stdAges?: string[] };
    contactsLocationsModule?: { locations?: { status?: string; city?: string; country?: string }[] };
  };
}

const empty = (): Count => ({
  studies: 0,
  stages: { phase1: 0, phase2: 0, phase3: 0, phase4: 0, noPhase: 0, watch: 0 },
  ages: { child: 0, adult: 0, older: 0 },
});

// A combined phase counts as the earlier one, so 1/2 is phase 1.
export function stageKey({ designModule }: CountedStudy['protocolSection']): StageKey {
  if (designModule?.studyType === 'OBSERVATIONAL') {
    return 'watch';
  }
  const first = (designModule?.phases ?? []).map((phase) => /[1-4]/.exec(phase)?.[0]).filter(Boolean).sort()[0];
  return first ? `phase${first}` as StageKey : 'noPhase';
}

const AGE_WORDS: Record<string, AgeKey> = { CHILD: 'child', ADULT: 'adult', OLDER_ADULT: 'older' };

function add(count: Count, stage: StageKey, ages: AgeKey[]): void {
  count.studies += 1;
  count.stages[stage] += 1;
  ages.forEach((age) => {
    count.ages[age] += 1;
  });
}

// Keeps counting as pages of studies arrive.
export class Tally {
  private readonly all = empty();
  private readonly countries = new Map<string, { count: Count; cities: Map<string, number> }>();

  add(studies: CountedStudy[]): void {
    for (const { protocolSection } of studies) {
      const stage = stageKey(protocolSection);
      const ages = (protocolSection.eligibilityModule?.stdAges ?? []).flatMap((age) => AGE_WORDS[age] ?? []);
      add(this.all, stage, ages);
      // Only sites open now. A study can recruit in one country while its sites in another are closed.
      const open = (protocolSection.contactsLocationsModule?.locations ?? []).filter(({ status }) => status === 'RECRUITING');
      const cities = new Map<string, Set<string>>();
      for (const { country, city } of open) {
        if (country) {
          const here = cities.get(country) ?? new Set();
          cities.set(country, city ? here.add(cityName(city)) : here);
        }
      }
      for (const [country, names] of cities) {
        const held = this.countries.get(country) ?? { count: empty(), cities: new Map<string, number>() };
        this.countries.set(country, held);
        add(held.count, stage, ages);
        names.forEach((name) => held.cities.set(name, (held.cities.get(name) ?? 0) + 1));
      }
    }
  }

  result(cities = 6): WorldCount {
    const list = [...this.countries].sort(([, a], [, b]) => b.count.studies - a.count.studies);
    return {
      all: structuredClone(this.all),
      countries: Object.fromEntries(list.map(([country, held]) => [country, {
        ...structuredClone(held.count),
        cities: [...held.cities].sort(([a, m], [b, n]) => n - m || a.localeCompare(b)).slice(0, cities),
      }])),
    };
  }
}
