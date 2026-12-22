// The first screen. The search works with no account. The leaflet beside it is a real record, with one line lit and
// put into plain words, which is all the site does.

import { useState } from 'react';
import type { FormEvent } from 'react';
import { QUOTES } from '../ai/example.ts';
import { KINDS } from '../ai/reading.ts';
import { setStage } from '../ai/stage.ts';
import { EXAMPLE_ID, savedResult, savedStudy } from '../registry/registry.ts';
import type { SearchQuery } from '../registry/types.ts';
import { Logo } from './Logo.tsx';
import { usePage } from './page.ts';
import type { Page } from './page.ts';

const LIT = 'the medication dose must be stable for at least 3 months prior to the Screening visit';

export async function runSearch(registry: Page['registry'], query: SearchQuery): Promise<void> {
  setStage({ stage: { view: 'searching', query }, active: null, side: 'record' });
  try {
    setStage({ result: await registry.search(query), stage: { view: 'results' } });
  } catch {
    setStage({ stage: { view: 'failed', query } });
  }
}

function Leaflet() {
  const { t } = usePage();
  const study = savedStudy(EXAMPLE_ID);
  const blocks = study?.sections.flatMap((section) => section.blocks) ?? [];
  const at = blocks.findIndex((block) => block.text.includes(LIT));
  const [before, after] = (blocks[at]?.text ?? '').split(LIT);
  // The leaflet runs on into the next records, as the registry does.
  const more = savedResult().studies.filter(({ id, observational }) => id !== EXAMPLE_ID && !observational)
    .flatMap((next) => next.sections.map((section) => ({ ...section, key: next.id })))
    .flatMap((section) => section.blocks.map((block) => ({ ...block, id: `${section.key}-${block.id}` })));
  const print = (list: typeof blocks) => list.map((block) => (
    <p key={block.id}>{block.marker ? `${block.marker} ` : ''}{block.text}</p>
  ));
  return (
    <figure className="leaflet">
      <div className="fine" dir="ltr" lang="en" aria-hidden="true">{print(blocks.slice(0, at))}</div>
      <div className="lit">
        <p className="fine-line" dir="ltr" lang="en">{before}<mark>{LIT}</mark>{after}</p>
        <figcaption>{t.heroPlain}</figcaption>
      </div>
      <div className="fine rest" dir="ltr" lang="en" aria-hidden="true">{print([...blocks.slice(at + 1), ...more])}</div>
    </figure>
  );
}

// One line of the record for each thing a reading can say, and what it means.
function InOut() {
  const { t, lang } = usePage();
  const [kind, setKind] = useState<typeof KINDS[number]>('check');
  const point = QUOTES.find((item) => item.kind === kind)!;
  const block = savedStudy(EXAMPLE_ID)?.sections.flatMap((section) => section.blocks)
    .find(({ text }) => text.includes(point.quote))?.text ?? point.quote;
  const [before, after] = block.split(point.quote);
  return (
    <section className="in-out">
      <h2>{t.inOut}</h2>
      <div className="kinds">
        {KINDS.map((name) => (
          <button key={name} type="button" aria-pressed={name === kind} onClick={() => setKind(name)}>{t[name]}</button>
        ))}
      </div>
      <div className="pair" key={kind} aria-live="polite">
        <p className="fine-line" dir="ltr" lang="en">{before}<mark>{point.quote}</mark>{after}</p>
        <p className="plain-line">{point.plain[lang]}</p>
      </div>
      <p className="note">{t.exampleNote}</p>
    </section>
  );
}

export function Home() {
  const { t, lang, registry, startExample } = usePage();
  const [condition, setCondition] = useState('');
  const [place, setPlace] = useState('');
  const find = (event: FormEvent) => {
    event.preventDefault();
    void runSearch(registry, { condition, place });
  };
  const rows = [
    [t.toRegistry, t.toRegistryWhat], [t.toAi, t.toAiWhat], [t.toTeam, t.toTeamWhat],
  ];
  return (
    <main>
      <section className="opening">
        <div className="pitch">
          <h1>{t.headline}</h1>
          <p className="intro">{t.intro}</p>
          <form className="search" onSubmit={find}>
            <label>
              {t.condition}
              <input value={condition} onChange={(event) => setCondition(event.target.value)} required
                placeholder={t.conditionHint} autoComplete="off" dir="auto" />
            </label>
            <label>
              {t.place}
              <input value={place} onChange={(event) => setPlace(event.target.value)} placeholder={t.placeHint}
                autoComplete="off" dir="auto" />
            </label>
            {lang === 'en' ? null : <p className="small">{t.registryEnglish}</p>}
            <div className="actions">
              <button type="submit" className="main">{t.find}</button>
              <button type="button" className="link" onClick={startExample}>{t.seeExample}</button>
            </div>
          </form>
        </div>
        <Leaflet />
      </section>
      <InOut />
      <section className="leaves">
        <h2>{t.leaves}</h2>
        <dl>
          {rows.map(([to, what]) => <div key={to}><dt>{to}</dt><dd>{what}</dd></div>)}
        </dl>
      </section>
      <footer className="end">
        <Logo />
        <p>{t.notAdvice}</p>
      </footer>
    </main>
  );
}
