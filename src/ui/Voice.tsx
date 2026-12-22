// The plain side: the conversation with the visitor's own AI. Without an account it says what connecting gives and
// what it shares, at the moment there is a study to read.

import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { ConnectButton, useAiConnect } from '@tensorpass/aiconnect-react';
import type { ChatTurn, ToolActivity, useAiChat } from '@tensorpass/aiconnect-react';
import { useStage } from '../ai/stage.ts';
import { latestReading } from './latestReading.ts';
import { Working } from './Logo.tsx';
import { MessageCard } from './MessageCard.tsx';
import { usePage } from './page.ts';
import { Reading } from './Reading.tsx';

type Chat = ReturnType<typeof useAiChat>;

// The answer's Markdown, reduced to paragraphs: the reading carries the structure.
function Answer({ text }: { text: string }) {
  const paragraphs = text.replace(/\*\*|__|^#+ /gm, '').split(/\n{2,}/).filter((part) => part.trim());
  return <div className="answer">{paragraphs.map((part, index) => <p key={index} dir="auto">{part}</p>)}</div>;
}

function Work({ activity, turns }: { activity: ToolActivity; turns: ChatTurn[] }) {
  const { t } = usePage();
  const { call, result } = activity;
  if (call.name === 'draft_message') {
    return <MessageCard activity={activity} />;
  }
  if (call.name === 'show_reading' && result !== null) {
    const id = String(call.arguments.study_id);
    return latestReading(turns, id)?.call.id === call.id ? <Reading activity={activity} studyId={id} /> : null;
  }
  if (result !== null) {
    return null;
  }
  const doing = { search_studies: t.searching, read_study: t.reading, show_reading: t.tracing }[call.name];
  return doing ? <p className="doing" role="status"><Working />{doing}</p> : null;
}

function Composer({ chat }: { chat: Chat }) {
  const { t } = usePage();
  const [text, setText] = useState('');
  const ask = (event?: FormEvent) => {
    event?.preventDefault();
    if (text.trim() && !chat.busy) {
      void chat.send(text);
      setText('');
    }
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      ask();
    }
  };
  return (
    <form className="composer" onSubmit={ask}>
      <label htmlFor="about">{t.about}</label>
      <textarea id="about" rows={2} dir="auto" value={text} placeholder={t.aboutHint}
        onChange={(event) => setText(event.target.value)} onKeyDown={onKeyDown} />
      {chat.busy
        ? <button type="button" className="main" onClick={chat.stop}>{t.stop}</button>
        : <button type="submit" className="main" disabled={!text.trim()}>{t.ask}</button>}
    </form>
  );
}

function Invite() {
  const { t, startExample } = usePage();
  const { state } = useAiConnect();
  return (
    <div className="invite">
      <h2>{t.inviteTitle}</h2>
      <p>{t.invite}</p>
      {state.status === 'checking' ? null : (
        <div className="actions">
          <ConnectButton />
          <button type="button" className="link" onClick={startExample}>{t.seeExample}</button>
        </div>
      )}
    </div>
  );
}

export function Voice({ chat, onStartAgain }: { chat: Chat; onStartAgain: () => void }) {
  const { t, example } = usePage();
  const { stage } = useStage();
  const end = useRef<HTMLDivElement>(null);
  const { turns, busy } = chat;
  const openStudy = stage.view === 'study' ? stage.id : null;
  const read = openStudy ? latestReading(turns, openStudy) : undefined;
  const wrote = turns.some((turn) => turn.tools.some(({ call }) => call.name === 'draft_message'));
  const waiting = turns.at(-1)?.tools.some(({ decide }) => decide) ?? false;

  // A new question or a card to answer comes into view. The answer itself does not drag the page while it streams.
  useEffect(() => {
    if (turns.length > 1 || waiting) {
      end.current?.scrollIntoView({ block: 'end' });
    }
  }, [turns.length, waiting]);

  return (
    <div className="pane voice" data-pane="plain">
      <div className="talk">
        <div className="voice-tools">
          <button type="button" className="link" onClick={onStartAgain}>{t.newSearch}</button>
        </div>
        {chat.answering || turns.length > 0 ? null : <Invite />}
        {turns.map((turn, index) => (
          <article key={index} className="turn">
            <h2 className="hidden">{t.you}</h2>
            <p className="question" dir="auto">{turn.question}</p>
            {turn.tools.map((activity) => <Work key={activity.call.id} activity={activity} turns={turns} />)}
            {turn.answer ? <Answer text={turn.answer} /> : null}
          </article>
        ))}
        {chat.error ? <p className="problem" role="alert">{chat.error}</p> : null}
        {chat.answering && openStudy && !busy ? (
          <div className="actions next">
            {!read ? (
              <button type="button" className="main" onClick={() => void chat.send(`${t.readThis}: ${openStudy}`)}>
                {t.readThis}
              </button>
            ) : null}
            {read && !wrote ? (
              <button type="button" className="main"
                onClick={() => void chat.send(example ? t.exampleWrite : `${t.write}: ${openStudy}`)}>
                {t.write}
              </button>
            ) : null}
          </div>
        ) : null}
        <div ref={end} />
      </div>
      {chat.answering && !waiting ? <Composer chat={chat} /> : null}
    </div>
  );
}
