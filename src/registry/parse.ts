// Turns a registry study into the record the page prints. The words are never changed, only split into blocks, so a
// quote can be checked against exactly what the visitor reads.

import { cityName, namesOf } from '../world/cities.ts';
import type { Block, RawStudy, SearchQuery, Section, Study } from './types.ts';

const LIST_ITEM = /^\s*(?:(\d+[.)])|[*•-])\s+/;
const HEADING = /^[^.]{3,60}:$/;

// The registry escapes Markdown characters, as in `\>6 days`.
function unescape(text: string): string {
  return text.replace(/\\([\\`*_{}[\]()#+\-.!<>~|=])/g, '$1');
}

export function toBlocks(sectionId: string, text: string): Block[] {
  return unescape(text).split(/\n+/).map((line) => line.trimEnd()).filter((line) => line.trim() !== '')
    .map((line, index) => {
      const item = LIST_ITEM.exec(line);
      const words = (item ? line.slice(item[0].length) : line).trim();
      return {
        id: `${sectionId}-${index}`,
        text: words,
        ...(item ? { marker: item[1] ?? '•' } : {}),
        ...(!item && HEADING.test(words) ? { heading: true } : {}),
      };
    });
}

export function endsInsideBracket(text: string): boolean {
  let open = 0;
  for (const character of text) {
    if (character === '(') {
      open += 1;
    } else if (character === ')') {
      open = Math.max(0, open - 1);
    }
  }
  return open > 0 && !/[.)]\s*$/.test(text);
}

function phaseOf(design: RawStudy['protocolSection']): string | null {
  const phases: string[] = (design?.phases ?? []).filter((phase: string) => phase !== 'NA');
  return phases.length === 0
    ? null
    : phases.map((phase) => phase.replace('EARLY_PHASE1', 'Early 1').replace('PHASE', '')).join('/');
}

const words = (text: string): string[] => [...(text.toLowerCase().match(/\p{L}[\p{L}\p{N}-]{3,}/gu) ?? [])];

// The medicines a study tests, for a search of published papers. A team may write "Rimegepant 75 mg ODT" where the
// registry's index says "rimegepant sulfate", so the words both share name the medicine. Other kinds of treatment are
// left out: their names are too general to find papers about them.
function medicinesOf({ protocolSection, derivedSection }: RawStudy): string[] {
  const terms: string[] = (derivedSection?.interventionBrowseModule?.meshes ?? [])
    .map(({ term }: { term?: string }) => term ?? '');
  const given: string[] = (protocolSection.armsInterventionsModule?.interventions ?? [])
    .filter(({ type }: { type?: string }) => type === 'DRUG' || type === 'BIOLOGICAL')
    .map(({ name }: { name?: string }) => name ?? '')
    .filter((name: string) => name && !/placebo|standard|usual care|sham|control|vehicle|saline/i.test(name));
  return [...new Set(given.flatMap((name) => {
    const own = words(name);
    const shared = terms.map((term) => words(term).filter((word) => own.includes(word))).find((found) => found.length > 0);
    const found = shared ?? (own.length <= 2 ? own : []);
    return found.length > 0 ? [found.join(' ')] : [];
  }))];
}

export function parseStudy(raw: RawStudy): Study {
  const p = raw.protocolSection;
  const id: string = p.identificationModule.nctId;
  const eligibility = p.eligibilityModule ?? {};
  const locations = p.contactsLocationsModule ?? {};
  const criteria: string = eligibility.eligibilityCriteria ?? '';
  const central = (locations.centralContacts ?? [])[0];
  const sites = (locations.locations ?? []).map((site: Record<string, string>) => ({
    facility: site.facility ?? '', city: site.city ?? '', state: site.state ?? '', country: site.country ?? '',
    status: site.status ?? null,
  }));

  const arms: string[] = (p.armsInterventionsModule?.interventions ?? [])
    .map((item: Record<string, string>) => [item.name, item.description].filter(Boolean).join(': '));
  const outcomes: string[] = (p.outcomesModule?.primaryOutcomes ?? [])
    .map((item: Record<string, string>) => item.measure ?? '');
  const ages = [eligibility.minimumAge && `Minimum age: ${eligibility.minimumAge}`,
    eligibility.maximumAge && `Maximum age: ${eligibility.maximumAge}`,
    eligibility.sex && `Sex: ${String(eligibility.sex).toLowerCase()}`].filter(Boolean).join('\n');

  const sections: Section[] = [
    { id: 'title', title: 'Official title', blocks: toBlocks('title', p.identificationModule.officialTitle ?? '') },
    { id: 'purpose', title: 'Purpose', blocks: toBlocks('purpose', p.descriptionModule?.briefSummary ?? '') },
    { id: 'treatment', title: 'Treatments compared', blocks: toBlocks('treatment', arms.join('\n')) },
    { id: 'measure', title: 'What is measured', blocks: toBlocks('measure', outcomes.join('\n')) },
    { id: 'criteria', title: 'Who can join', blocks: toBlocks('criteria', `${ages}\n${criteria}`) },
  ].filter((section) => section.blocks.length > 0);

  return {
    id,
    title: p.identificationModule.briefTitle ?? id,
    phase: phaseOf(p.designModule),
    observational: p.designModule?.studyType === 'OBSERVATIONAL',
    sponsor: p.sponsorCollaboratorsModule?.leadSponsor?.name ?? '',
    sex: eligibility.sex ?? 'ALL',
    minAge: eligibility.minimumAge ?? null,
    maxAge: eligibility.maximumAge ?? null,
    updated: p.statusModule?.lastUpdatePostDateStruct?.date ?? '',
    sites,
    conditions: p.conditionsModule?.conditions ?? [],
    medicines: medicinesOf(raw),
    contact: central ? { name: central.name, phone: central.phone, email: central.email } : null,
    sections,
    criteriaCutOff: endsInsideBracket(criteria),
  };
}

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Where a search looked. Either part may be missing.
export type Area = Pick<SearchQuery, 'place' | 'country' | 'city'>;

// The study's sites in the place the visitor named, or all of them when none matches the words.
export function sitesIn(study: Study, { place, country, city }: Area): Study['sites'] {
  const asked = place.split(',').map((word) => word.trim()).filter(Boolean).map((word) => namesOf(word).map(fold));
  const near = study.sites.filter((site) => {
    if (city) {
      return cityName(site.city) === city && site.country === country;
    }
    const address = fold(`${site.city} ${site.state} ${site.country}`);
    return (asked.length > 0 || country) && (!country || site.country === country)
      && asked.every((names) => names.some((name) => address.includes(name)));
  });
  return near.length > 0 ? near : study.sites;
}

// Of those, the sites a person can join now. A site with no status follows its study, which recruits. When none is
// open, all of them come back, and the record says each one's status.
export function openSitesIn(study: Study, area: Area): Study['sites'] {
  const sites = sitesIn(study, area);
  const open = sites.filter(({ status }) => status === null || status === 'RECRUITING');
  return open.length > 0 ? open : sites;
}
