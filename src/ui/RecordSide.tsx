// The record's side: the list of studies, or one study's record word for word with the quoted lines marked. The record
// stays in English and left to right in every language, because it is the source.

import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import type { ChatTurn } from '@tensorpass/aiconnect-react';
import { setStage, useStage } from '../ai/stage.ts';
import { capital, count, fill } from '../i18n/strings.ts';
import type { Lang, Strings } from '../i18n/strings.ts';
import { openSitesIn, sitesIn } from '../registry/parse.ts';
import type { Area } from '../registry/parse.ts';
import type { Block, SearchResult, Study } from '../registry/types.ts';
import type { TracedPoint } from '../ai/reading.ts';
import { cityLabel, cityName } from '../world/cities.ts';
import { Papers } from './Papers.tsx';
import { runSearch } from './Home.tsx';
import { Working } from './Logo.tsx';
import { tracedPoints } from './latestReading.ts';
import { usePage, useStudy } from './page.ts';

// An age as the page writes it. The registry gives years, and months or less for small children.
function age(value: string, lang: Lang): string {
  const [, number, unit] = /^(\d+) (Year|Month|Week|Day)s?$/.exec(value) ?? [];
  if (!number || !unit || unit === 'Year') {
    return number ?? value;
  }
  return new Intl.NumberFormat(`${lang}-u-nu-latn`, { style: 'unit', unit: unit.toLowerCase(), unitDisplay: 'long' })
    .format(Number(number));
}

function whoOf(study: Study, t: Strings, lang: Lang): string {
  const sex = { FEMALE: t.women, MALE: t.men, ALL: t.everyone }[study.sex];
  const { minAge, maxAge } = study;
  const ages = minAge && maxAge ? fill(t.years, { a: age(minAge, lang), b: age(maxAge, lang) })
    : minAge ? fill(t.from, { a: age(minAge, lang) }) : maxAge ? fill(t.upTo, { a: age(maxAge, lang) }) : t.anyAge;
  return `${sex}, ${ages}`;
}

function stageOf(study: Study, t: Strings): string {
  if (study.observational) {
    return t.observational;
  }
  return study.phase ? fill(t.phase, { n: study.phase }) : t.trial;
}

function citiesOf(study: Study, area: Area, lang: Lang): string {
  const cities = [...new Set(openSitesIn(study, area).map((site) => cityLabel(cityName(site.city), lang)))];
  return cities.length > 3 ? `${cities.slice(0, 3).join(', ')} +${cities.length - 3}` : cities.join(', ') || '?';
}

function Results({ result }: { result: SearchResult }) {
  const { t, lang } = usePage();
  const { condition, place } = result.query.asked ?? result.query;
  const date = (value: string) => (value
    ? new Date(value).toLocaleDateString(lang, { month: 'short', year: 'numeric' }) : '?');
  return (
    <section className="results">
      <h2>
        {result.total === 1 ? t.recruitingOne : fill(t.recruiting, { n: count(result.total, lang) })}
        <span dir="auto">{capital(place ? fill(t.inPlace, { condition, place }) : condition, lang)}</span>
      </h2>
      {result.total === 0 ? <p>{t.none}{lang === 'en' ? '' : ` ${t.registryEnglish}`}</p> : null}
      {result.total > result.studies.length
        ? <p className="small">{fill(t.showing, { n: result.studies.length })}</p> : null}
      <ol>
        {result.studies.map((study) => (
          <li key={study.id}>
            <button type="button" onClick={() => setStage({ stage: { view: 'study', id: study.id }, active: null })}>
              <span className="study-title" dir="ltr" lang="en">{study.title}</span>
              <span className="facts">
                <span><i>{t.who}</i>{whoOf(study, t, lang)}</span>
                <span><i>{t.where}</i><bdi>{citiesOf(study, result.query, lang)}</bdi></span>
                <span><i>{t.stage}</i>{stageOf(study, t)}</span>
                <span><i>{t.updated}</i>{date(study.updated)}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

// A block of the record with each quoted stretch marked.
function Words({ block, points, active }: { block: Block; points: TracedPoint[]; active: string | null }) {
  const here = points.filter((point) => point.place?.blockId === block.id)
    .sort((a, b) => a.place!.start - b.place!.start);
  const out: ReactNode[] = [];
  let at = 0;
  for (const point of here) {
    const { start, end } = point.place!;
    if (start < at) {
      continue;
    }
    out.push(block.text.slice(at, start), (
      <mark key={point.id} data-mark={point.id} className={point.id === active ? 'lit' : undefined}
        onClick={() => setStage({ active: point.id })}>
        {block.text.slice(start, end)}
      </mark>
    ));
    at = end;
  }
  return <>{out}{block.text.slice(at)}</>;
}

// Said in the record's English, since it is the registry's own status.
function closedNote(status: string | null): string {
  return status === null || status === 'RECRUITING' ? '' : ` (${status.toLowerCase().replaceAll('_', ' ')})`;
}

function RecordOf({ study, turns }: { study: Study; turns: ChatTurn[] }) {
  const { t } = usePage();
  const { result, active } = useStage();
  const points = tracedPoints(study, turns);
  const sites = sitesIn(study, result?.query ?? { place: '' });
  return (
    <article className="record">
      <div className="record-tools">
        {result
          ? <button type="button" className="link" onClick={() => setStage({ stage: { view: 'results' }, active: null })}>
            {t.back}
          </button> : null}
        <a href={`https://clinicaltrials.gov/study/${study.id}`} target="_blank" rel="noreferrer">{t.openRegistry}</a>
      </div>
      <div dir="ltr" lang="en">
        <h2>{study.title}</h2>
        <p className="record-id">{study.id}, {study.sponsor}, updated {study.updated}</p>
        {study.sections.map((section) => (
          <section key={section.id}>
            <h3>{section.title}</h3>
            <div>
              {section.blocks.map((block) => (
                <p key={block.id} data-block className={block.heading ? 'block-heading' : block.marker ? 'item' : undefined}>
                  {block.marker ? <span className="marker">{block.marker}</span> : null}
                  <span><Words block={block} points={points} active={active} /></span>
                </p>
              ))}
            </div>
          </section>
        ))}
        <section>
          <h3>Where</h3>
          <div>
            {sites.slice(0, 12).map((site, index) => <p key={index}>{site.city}, {site.facility}{closedNote(site.status)}</p>)}
            {study.sites.length > Math.min(12, sites.length)
              ? <p>and {study.sites.length - Math.min(12, sites.length)} more sites</p> : null}
          </div>
        </section>
        {study.contact ? (
          <section>
            <h3>Contact</h3>
            <div>
              <p>{[study.contact.name, study.contact.phone, study.contact.email].filter(Boolean).join(', ')}</p>
            </div>
          </section>
        ) : null}
      </div>
      <Papers key={study.id} study={study} query={result?.query} />
    </article>
  );
}

function StudyRecord({ id, turns }: { id: string; turns: ChatTurn[] }) {
  const { t } = usePage();
  const { study, retry } = useStudy(id);
  if (study === 'failed') {
    return <Failed onRetry={retry} />;
  }
  return study ? <RecordOf study={study} turns={turns} /> : <p className="waiting" role="status"><Working />{t.loadingStudy}</p>;
}

function Failed({ onRetry }: { onRetry: () => void }) {
  const { t } = usePage();
  return (
    <div className="waiting" role="alert">
      <p>{t.failed}</p>
      <button type="button" className="main" onClick={onRetry}>{t.retry}</button>
    </div>
  );
}

export function RecordSide({ turns }: { turns: ChatTurn[] }) {
  const { t, registry } = usePage();
  const { stage, result, active, side } = useStage();
  const pane = useRef<HTMLDivElement>(null);
  const shown = stage.view === 'study' ? stage.id : stage.view;

  useEffect(() => {
    pane.current?.scrollTo({ top: 0 });
  }, [shown]);

  // Brings the active line to the middle of the pane.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const mark = active ? pane.current?.querySelector(`[data-mark="${active}"]`) : null;
      if (!mark || !pane.current) {
        return;
      }
      const box = pane.current.getBoundingClientRect();
      const top = pane.current.scrollTop + mark.getBoundingClientRect().top - box.top - box.height * 0.4;
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      pane.current.scrollTo({ top, behavior: calm ? 'auto' : 'smooth' });
    });
    return () => cancelAnimationFrame(frame);
  }, [active, side, shown]);

  return (
    <div className="pane record-side" ref={pane} data-pane="record">
      {stage.view === 'searching' ? <p className="waiting" role="status"><Working />{t.loading}</p> : null}
      {stage.view === 'failed' ? <Failed onRetry={() => void runSearch(registry, stage.query)} /> : null}
      {stage.view === 'results' && result ? <Results result={result} /> : null}
      {stage.view === 'study' ? <StudyRecord id={stage.id} turns={turns} /> : null}
    </div>
  );
}
