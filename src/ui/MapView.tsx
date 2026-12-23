// Search by place: a condition, the countries where its studies recruit, and the globe beside them. Choosing a country
// ties its name to its circle with the same line that ties a statement to its source.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { chooseCountry, countOnMap, useMap } from '../ai/mapState.ts';
import { conditionInEnglish, suggestedIn } from '../i18n/conditions.ts';
import { capital, count, fill } from '../i18n/strings.ts';
import type { Lang } from '../i18n/strings.ts';
import { cityLabel } from '../world/cities.ts';
import { AGES, STAGES } from '../world/count.ts';
import type { Count, CountryCount, WorldCount } from '../world/count.ts';
import { countryLabel } from '../world/places.ts';
import saved from '../world/world.json';
import { Globe } from './Globe.tsx';
import type { Dot } from './Globe.tsx';
import { ConditionInput, runSearch } from './Home.tsx';
import { Working } from './Logo.tsx';
import { usePage } from './page.ts';

const SAVED = saved as unknown as WorldCount & { savedOn: string };
const FIRST = 12;

// Where each language's visitors are likely to look first.
const START: Record<Lang, [number, number]> = {
  en: [-28, 34], it: [12, 40], fr: [2, 42], he: [35, 30], ar: [40, 26], zh: [108, 30],
};

function Bar({ share }: { share: number }) {
  return <span className="bar-track"><span className="bar-fill" style={{ inlineSize: `${share > 0 ? Math.max(share * 100, 0.6) : 0}%` }} /></span>;
}

function Chart({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="chart">
      <h3>{title}</h3>
      <ul>{children}</ul>
      {note ? <p className="small">{note}</p> : null}
    </section>
  );
}

function Charts({ of }: { of: Count }) {
  const { t, lang } = usePage();
  const share = (number: number) => (of.studies > 0 ? number / of.studies : 0);
  return (
    <>
      <Chart title={t.chartStage} note={t.stageNote}>
        {STAGES.map((stage) => (
          <li key={stage}>
            <span className="chart-label">{t[stage]}<i>{t[`${stage}What`]}</i></span>
            <Bar share={share(of.stages[stage])} />
            <span className="chart-count">{count(of.stages[stage], lang)}</span>
          </li>
        ))}
      </Chart>
      <Chart title={t.chartAge} note={t.ageNote}>
        {AGES.map((age) => (
          <li key={age}>
            <span className="chart-label">{t[age]}</span>
            <Bar share={share(of.ages[age])} />
            <span className="chart-count">{count(of.ages[age], lang)}</span>
          </li>
        ))}
      </Chart>
    </>
  );
}

function Countries({ world }: { world: WorldCount }) {
  const { t, lang } = usePage();
  const [all, setAll] = useState(false);
  const list = Object.entries(world.countries);
  const most = list[0]?.[1].studies ?? 1;
  return (
    <>
      <ol className="countries">
        {(all ? list : list.slice(0, FIRST)).map(([country, { studies }]) => (
          <li key={country}>
            <button type="button" onClick={() => chooseCountry(country)}>
              <span className="country-name">{countryLabel(country, lang)}</span>
              <Bar share={studies / most} />
              <span className="chart-count">{count(studies, lang)}</span>
            </button>
          </li>
        ))}
      </ol>
      {!all && list.length > FIRST ? (
        <button type="button" className="link" onClick={() => setAll(true)}>{fill(t.showAll, { n: list.length })}</button>
      ) : null}
      <Charts of={world.all} />
    </>
  );
}

function Country({ country, here }: { country: string; here: CountryCount | undefined }) {
  const { t, lang, registry } = usePage();
  const { condition, asked } = useMap();
  const name = countryLabel(country, lang);
  const studies = here?.studies ?? 0;
  const see = (city?: string) => void runSearch(registry, {
    condition, place: city ?? '', country, ...(city ? { city } : {}),
    asked: { condition: asked, place: city ? `${cityLabel(city, lang)}, ${name}` : name },
  });
  return (
    <div className="country">
      <button type="button" className="link" onClick={() => chooseCountry(null)}>{t.allCountries}</button>
      <h2><span data-from>{name}</span></h2>
      <p>{fill(t.countryStudies, { n: count(studies, lang) })}</p>
      {condition && studies > 0
        ? <button type="button" className="main" onClick={() => see()}>{t.seeStudies}</button> : null}
      {condition ? null : <p className="small">{t.pickCondition}</p>}
      {here ? (
        <>
          <Chart title={t.chartCity}>
            {here.cities.map(([city, number]) => (
              <li key={city}>
                {condition
                  ? <button type="button" className="link chart-label" onClick={() => see(city)}>{cityLabel(city, lang)}</button>
                  : <span className="chart-label">{cityLabel(city, lang)}</span>}
                <Bar share={number / studies} />
                <span className="chart-count">{count(number, lang)}</span>
              </li>
            ))}
          </Chart>
          <Charts of={here} />
        </>
      ) : null}
    </div>
  );
}

export default function MapView() {
  const { t, lang } = usePage();
  const map = useMap();
  const [typed, setTyped] = useState(map.asked);
  const main = useRef<HTMLElement>(null);
  const path = useRef<SVGPathElement>(null);
  const dot = useRef<Dot | null>(null);
  const world = map.world ?? SAVED;
  const counts = Object.entries(world.countries).map(([country, { studies }]) => [country, studies] as [string, number]);

  const show = (asked: string) => {
    setTyped(asked);
    void countOnMap(conditionInEnglish(asked, lang), asked.trim());
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    // Closes a phone's keyboard, which would cover the map.
    (document.activeElement as HTMLElement | null)?.blur();
    show(typed);
  };

  const draw = useCallback(() => {
    const from = main.current?.querySelector('[data-from]')?.getBoundingClientRect();
    const pane = main.current?.querySelector('.places')?.getBoundingClientRect();
    const side = main.current?.querySelector('.globe-side')?.getBoundingClientRect();
    const frame = main.current?.getBoundingClientRect();
    const to = dot.current;
    if (!from || !pane || !side || !frame || !to || from.bottom < pane.top || from.top > pane.bottom
      || to.x < side.left || to.x > side.right || to.y < side.top || to.y > side.bottom) {
      path.current?.setAttribute('d', '');
      return;
    }
    const ahead = pane.left < side.left;
    const seam = (ahead ? side.left : pane.left) - frame.left;
    const start = (ahead ? from.right + 10 : from.left - 10) - frame.left;
    const end = (ahead ? to.x - to.r : to.x + to.r) - frame.left;
    path.current?.setAttribute('d',
      `M${start} ${from.top + from.height / 2 - frame.top}H${seam}V${to.y - frame.top}H${end}`);
  }, []);
  const onDot = useCallback((next: Dot | null) => {
    dot.current = next;
    draw();
  }, [draw]);

  useEffect(draw);
  // A new country starts at its name. On a phone the globe above it turns, so it comes into view too.
  useEffect(() => {
    if (map.country && matchMedia('(max-width: 860px)').matches) {
      main.current?.querySelector('.globe-side')?.scrollIntoView({ block: 'start' });
    } else {
      main.current?.querySelector('.places')?.scrollTo({ top: 0 });
    }
  }, [map.country]);

  const partial = map.status === 'done' && map.read < map.total;
  const note = map.status === 'saved'
    ? fill(t.mapSaved, { date: new Date(SAVED.savedOn).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' }) })
    : map.status === 'counting'
      ? (map.total > 0 ? fill(t.mapCounting, { n: count(map.read, lang), m: count(map.total, lang) }) : t.loading)
      : partial ? fill(t.mapPartial, { n: count(map.read, lang), m: count(map.total, lang) }) : t.mapLive;
  const chips = [['', t.everyCondition] as const, ...suggestedIn(lang).map((name) => [name, name] as const)];

  return (
    <main className={map.country ? 'desk atlas on-country' : 'desk atlas'} ref={main}>
      <div className="pane places" onScroll={draw}>
        <div className="places-top">
          <h1>{t.mapTitle}</h1>
          <form onSubmit={submit}>
            <label>
              {t.condition}
              <ConditionInput value={typed} onChange={setTyped} />
            </label>
            <button type="submit" className="main">{t.mapShow}</button>
          </form>
          <div className="kinds">
            {chips.map(([value, name]) => (
              <button key={name} type="button" aria-pressed={map.condition === conditionInEnglish(value, lang)}
                onClick={() => show(value)}>{name}</button>
            ))}
          </div>
        </div>
        <div className="places-list">
          {map.status === 'failed' ? (
            <div className="waiting" role="alert">
              <p>{t.failed}</p>
              <button type="button" className="main" onClick={() => show(map.asked)}>{t.retry}</button>
            </div>
          ) : (
            <>
              <p className="map-total" role="status">
                {map.status === 'counting' ? <Working /> : null}
                <span>
                  {map.status === 'counting' && map.total === 0 ? null : <strong>
                    {map.asked ? <><bdi>{capital(map.asked, lang)}</bdi>. </> : null}
                    {fill(counts.length === 1 || world.all.studies === 1 ? t.mapTotalOne : t.mapTotal, { n: count(world.all.studies, lang), m: counts.length })}
                  </strong>}
                  <span className="small">{note}</span>
                </span>
              </p>
              {map.status === 'done' && map.total === 0 ? <p>{t.none}{lang === 'en' ? '' : ` ${t.registryEnglish}`}</p>
                : map.status === 'counting' && map.total === 0 ? null
                  : map.country ? <Country country={map.country} here={world.countries[map.country]} />
                    : <Countries key={map.condition} world={world} />}
            </>
          )}
        </div>
      </div>
      <div className="pane globe-side">
        <Globe counts={counts} chosen={map.country} start={START[lang]} onChoose={chooseCountry} onDot={onDot}
          label={(country, studies) => `${countryLabel(country, lang)} ${count(studies, lang)}`}
          words={{ title: t.globe, zoomIn: t.zoomIn, zoomOut: t.zoomOut }} />
        <p className="small globe-help">{t.globeHelp}</p>
      </div>
      <svg className="thread" aria-hidden="true"><path ref={path} /></svg>
    </main>
  );
}
