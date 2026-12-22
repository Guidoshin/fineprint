// The reading: what the study means, sorted by what the visitor can do with it. Pressing a statement lights the line
// it comes from.

import type { ToolActivity } from '@tensorpass/aiconnect-react';
import { KINDS, readPoints, trace } from '../ai/reading.ts';
import type { TracedPoint } from '../ai/reading.ts';
import { setStage, useStage } from '../ai/stage.ts';
import { fill } from '../i18n/strings.ts';
import { usePage, useStudy } from './page.ts';

function Statement({ point }: { point: TracedPoint }) {
  const { t } = usePage();
  const { active } = useStage();
  if (!point.place) {
    return (
      <li>
        <p className="statement untraced" dir="auto">{point.plain}</p>
        <p className="problem">{t.notFound}</p>
      </li>
    );
  }
  const lit = active === point.id;
  return (
    <li className={lit ? 'lit' : undefined}>
      <button type="button" className="statement" data-point={point.id} aria-pressed={lit} dir="auto"
        onClick={() => setStage({ active: point.id })}>
        {point.plain}
      </button>
      {lit ? (
        <div className="source">
          <q dir="ltr" lang="en">{point.quote}</q>
          <button type="button" className="link" onClick={() => setStage({ side: 'record' })}>{t.showLine}</button>
        </div>
      ) : null}
    </li>
  );
}

export function Reading({ activity, studyId }: { activity: ToolActivity; studyId: string }) {
  const { t } = usePage();
  const { study } = useStudy(studyId);
  if (!study || study === 'failed') {
    return null;
  }
  const points = trace(study, readPoints(activity.call.arguments.points));
  const found = points.filter((point) => point.place).length;
  return (
    <div className="reading">
      {KINDS.map((kind) => {
        const own = points.filter((point) => point.kind === kind);
        return own.length === 0 ? null : (
          <section key={kind} data-kind={kind}>
            <h3>{t[kind]}</h3>
            <ul>{own.map((point) => <Statement key={point.id} point={point} />)}</ul>
          </section>
        );
      })}
      <p className="small">
        {found === points.length ? t.traced : fill(t.partly, { n: found, m: points.length })}
      </p>
    </div>
  );
}
