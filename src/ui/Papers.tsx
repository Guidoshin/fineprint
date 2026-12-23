// Published papers, under the record. Nothing goes to PubMed until the visitor asks.

import { useState } from 'react';
import { count, fill } from '../i18n/strings.ts';
import { published, term } from '../registry/papers.ts';
import type { PaperList, Published } from '../registry/papers.ts';
import type { SearchQuery, Study } from '../registry/types.ts';
import { Working } from './Logo.tsx';
import { usePage } from './page.ts';

function List({ list }: { list: PaperList }) {
  const { t, lang } = usePage();
  return (
    <>
      <ul className="papers-list">
        {list.papers.map((paper) => (
          <li key={paper.id} dir="ltr" lang="en">
            <a href={`https://pubmed.ncbi.nlm.nih.gov/${paper.id}/`} target="_blank" rel="noreferrer">{paper.title}</a>
            <span>{paper.journal}, {paper.year}</span>
          </li>
        ))}
      </ul>
      {list.total > list.papers.length
        ? <a className="small" href={list.link} target="_blank" rel="noreferrer">{fill(t.papersMore, { n: count(list.total, lang) })}</a>
        : null}
    </>
  );
}

export function Papers({ study, query }: { study: Study; query: SearchQuery | undefined }) {
  const { t } = usePage();
  const [found, setFound] = useState<Published | 'idle' | 'searching' | 'failed'>('idle');
  // The condition as the visitor typed it, when it is the one the papers were found with.
  const inTheirWords = (condition: string) => (
    query?.asked && condition === term(query.condition) ? query.asked.condition : condition);
  const look = async () => {
    setFound('searching');
    try {
      setFound(await published(study, query?.condition ?? ''));
    } catch {
      setFound('failed');
    }
  };
  return (
    <section className="papers" aria-live="polite">
      <h2>{t.papers}</h2>
      {found === 'searching' ? <p className="waiting" role="status"><Working />{t.papersSearching}</p>
        : typeof found === 'string' ? (
          <>
            <p className="small">{found === 'failed' ? t.papersFailed : t.papersWhat}</p>
            <button type="button" className="main" onClick={() => void look()}>{t.papersAsk}</button>
          </>
        ) : (
          <>
            <h3>{t.papersAbout}</h3>
            {found.about.total > 0 ? <List list={found.about} /> : <p className="small">{t.papersNone}</p>}
            {found.reviews ? (
              <>
                <h3>{fill(t.papersReviews, { treatment: found.reviews.treatment, condition: inTheirWords(found.reviews.condition) })}</h3>
                <List list={found.reviews} />
              </>
            ) : study.medicines.length > 0 ? <p className="small">{t.papersNoReviews}</p> : null}
            <p className="small">{t.papersNote}</p>
          </>
        )}
    </section>
  );
}
