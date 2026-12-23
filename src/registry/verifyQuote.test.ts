import { describe, expect, it } from 'vitest';
import { bodyOf, mailtoOf, questionsRevealing, readMessage } from '../ai/message.ts';
import { readPoints } from '../ai/reading.ts';
import { endsInsideBracket, openSitesIn, sitesIn, toBlocks } from './parse.ts';
import { EXAMPLE_ID, savedStudy, searchAddress } from './registry.ts';
import { findQuote } from './verifyQuote.ts';

const study = savedStudy(EXAMPLE_ID)!;
const quoted = (quote: string) => {
  const place = findQuote(study, quote);
  const block = study.sections.flatMap((section) => section.blocks).find(({ id }) => id === place?.blockId);
  return place && block ? block.text.slice(place.start, place.end) : null;
};

describe('findQuote', () => {
  it('finds a line word for word and gives back the record\'s own text', () => {
    expect(quoted('A minimum 1-year history of migraine')).toBe('A minimum 1-year history of migraine');
  });
  it('forgives case, spacing and typed dashes', () => {
    expect(quoted('a  MINIMUM 1–year history\nof migraine')).toBe('A minimum 1-year history of migraine');
  });
  it('refuses a changed number, a paraphrase and a line that joins two blocks', () => {
    expect(quoted('A minimum 2-year history of migraine')).toBeNull();
    expect(quoted('You need a year of migraine history')).toBeNull();
    expect(quoted('≤34 days A minimum 1-year history')).toBeNull();
  });
  it('refuses a quote too short to mean anything', () => {
    expect(quoted('18')).toBeNull();
  });
});

describe('parse', () => {
  it('keeps list numbers out of the words and unescapes the registry\'s Markdown', () => {
    expect(toBlocks('c', 'Inclusion Criteria:\n\n1. Age \\> 18')).toEqual([
      { id: 'c-0', text: 'Inclusion Criteria:', heading: true }, { id: 'c-1', text: 'Age > 18', marker: '1.' },
    ]);
  });
  it('sees that the saved study\'s criteria are cut off', () => {
    expect(study.criteriaCutOff).toBe(true);
    expect(endsInsideBracket('Any condition (such as asthma).')).toBe(false);
  });
  it('lists the sites of the place first, without accents', () => {
    expect(sitesIn(study, { place: 'bologna' }).map((site) => site.city)).toEqual(['Bologna']);
    expect(sitesIn(study, { place: 'Nowhere' })).toBe(study.sites);
  });
  it('leaves out a site that does not recruit yet', () => {
    const site = { facility: 'A', city: 'Bologna', state: '', country: 'Italy', status: 'NOT_YET_RECRUITING' };
    const two = { ...study, sites: [site, { ...site, city: 'Milan', status: 'RECRUITING' }] };
    expect(openSitesIn(two, { place: 'Italy' }).map(({ city }) => city)).toEqual(['Milan']);
    expect(openSitesIn(two, { place: 'Bologna' }).map(({ city }) => city)).toEqual(['Bologna']);
  });
  it('needs every part of the place to match', () => {
    expect(sitesIn(study, { place: 'Bologna, Italy' }).map(({ city }) => city)).toEqual(['Bologna']);
  });
  it('asks for a site that recruits in the place, and reads the place as words', () => {
    const asked = new URL(searchAddress({ condition: 'asthma', place: 'New York") OR (, United States' }));
    expect(asked.searchParams.get('query.locn'))
      .toBe('SEARCH[Location](AREA[LocationStatus]RECRUITING AND ("New York ) OR (" AND "United States"))');
  });
  it('asks only for studies that recruit', () => {
    const address = searchAddress({ condition: ' type 2 diabetes ', place: '' });
    expect(address).toContain('query.cond=type+2+diabetes');
    expect(address).toContain('filter.overallStatus=RECRUITING');
    expect(address).not.toContain('query.locn');
  });
});

describe('message', () => {
  const parts = readMessage({
    study_id: EXAMPLE_ID, questions: ['How many visits?', 3],
    details: [{ label: 'Age', text: 'I am 34.' }, { label: 'Medication', text: 'I take propranolol.' }, null],
  });
  it('leaves a struck detail out of the text and the email link', () => {
    const struck = { details: new Set([1]), questions: new Set<number>() };
    expect(bodyOf(parts, struck)).toContain('I am 34.');
    expect(bodyOf(parts, struck)).not.toContain('propranolol');
    expect(mailtoOf('team@example.org', parts, struck)).not.toContain('propranolol');
  });
  it('finds the questions that would give a struck detail away, and leaves the others', () => {
    const asked = { ...parts, questions: ['Does propranolol count?', 'How many visits are there?'] };
    expect([...questionsRevealing(asked, new Set([1]))]).toEqual([0]);
    expect([...questionsRevealing(asked, new Set())]).toEqual([]);
  });
  it('drops what is not a detail or a question', () => {
    expect(parts.details).toHaveLength(2);
    expect(parts.questions).toEqual(['How many visits?']);
  });
  it('drops points with an unknown kind', () => {
    expect(readPoints([{ kind: 'eligible', plain: 'You qualify', quote: 'x' }, 'text'])).toEqual([]);
  });
});
