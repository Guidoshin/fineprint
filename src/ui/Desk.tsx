// The desk holds one conversation and the two sides that share it: plain words, and the record.

import { Suspense, lazy, useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { useAiChat, useAiConnect } from '@tensorpass/aiconnect-react';
import type { ChatTurn } from '@tensorpass/aiconnect-react';
import { SYSTEM } from '../ai/instructions.ts';
import { resetStage, setStage, useStage } from '../ai/stage.ts';
import type { Stage } from '../ai/stage.ts';
import { APPROVAL, createTools } from '../ai/tools.ts';
import { fill } from '../i18n/strings.ts';
import { EXAMPLE_ID, savedResult } from '../registry/registry.ts';
import { Home } from './Home.tsx';
import { Logo } from './Logo.tsx';
import { usePage } from './page.ts';
import { RecordSide } from './RecordSide.tsx';
import { Thread } from './Thread.tsx';
import { Voice } from './Voice.tsx';

// The map brings the world's outline and counts, so it loads when someone opens it.
const MapView = lazy(() => import('./MapView.tsx'));

// The study the conversation spoke about last, for a page that takes its conversation back after a reload.
function lastStudy(turns: ChatTurn[]): string | null {
  const call = turns.flatMap((turn) => turn.tools).filter(({ call: { name } }) => name !== 'search_studies').at(-1);
  return typeof call?.call.arguments.study_id === 'string' ? call.call.arguments.study_id : null;
}

export function Desk({ controls }: { controls: ReactNode }) {
  const { t, lang, registry, example, leaveExample } = usePage();
  const { state } = useAiConnect();
  const { stage, side } = useStage();
  const tools = useMemo(() => createTools(registry), [registry]);
  const system = example ? `${SYSTEM}\nExample ${lang}` : SYSTEM;
  const chat = useAiChat({ system, tools, approval: APPROVAL });
  const started = useRef(false);

  useEffect(() => {
    if (started.current) {
      return;
    }
    const id = lastStudy(chat.turns);
    if (example) {
      started.current = true;
      setStage({ stage: { view: 'study', id: EXAMPLE_ID }, result: savedResult(), side: 'plain' });
      if (chat.turns.length === 0) {
        void chat.send(t.exampleQuestion);
      }
    } else if (chat.restored && id) {
      started.current = true;
      setStage({ stage: { view: 'study', id }, side: 'plain' });
    }
  }, [example, chat, t]);

  const startAgain = () => {
    chat.reset();
    if (example) {
      leaveExample();
    }
    resetStage();
  };

  // Search and Map are two ways to the same studies. Going to the map and back keeps what was open.
  const before = useRef<Stage>({ view: 'home' });
  const openMap = () => {
    if (example) {
      startAgain();
      before.current = { view: 'home' };
    } else if (stage.view !== 'map') {
      before.current = stage;
    }
    setStage({ stage: { view: 'map' }, active: null });
  };
  const openSearch = () => {
    if (stage.view === 'map') {
      setStage({ stage: before.current });
    }
  };

  const home = stage.view === 'home';
  const onMap = stage.view === 'map';
  return (
    <div className={home ? 'page' : onMap ? 'page working with-map' : 'page working'}>
      <header className="bar">
        <button type="button" className="wordmark" onClick={startAgain}><Logo /></button>
        <nav className="ways">
          <button type="button" aria-current={onMap ? undefined : 'page'} onClick={openSearch}>{t.navSearch}</button>
          <button type="button" aria-current={onMap ? 'page' : undefined} onClick={openMap}>{t.navMap}</button>
        </nav>
        {!home && !onMap && !example && state.status === 'connected'
          ? <p className="answering">{fill(t.answeredBy, { name: state.providerName })}</p> : null}
        {controls}
      </header>
      {example ? (
        <p className="example-note" role="note">
          <span>{t.exampleNote}</span>
          <button type="button" className="link" onClick={startAgain}>{t.leaveExample}</button>
        </p>
      ) : null}
      {home ? <Home openMap={openMap} /> : onMap ? <Suspense fallback={null}><MapView /></Suspense> : (
        <main className="desk" data-side={side}>
          <div className="sides" role="group">
            <button type="button" aria-pressed={side === 'plain'} onClick={() => setStage({ side: 'plain' })}>
              {t.plainTab}
            </button>
            <button type="button" aria-pressed={side === 'record'} onClick={() => setStage({ side: 'record' })}>
              {t.recordTab}
            </button>
          </div>
          <Voice chat={chat} onStartAgain={startAgain} />
          <RecordSide turns={chat.turns} />
          <Thread />
        </main>
      )}
    </div>
  );
}
