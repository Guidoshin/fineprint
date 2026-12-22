// The approval of a message to a study team. The visitor strikes out what they will not share before they approve,
// and the message leaves from their own email, never from here.

import { useState } from 'react';
import type { ToolActivity } from '@tensorpass/aiconnect-react';
import { bodyOf, mailtoOf, questionsRevealing, readMessage } from '../ai/message.ts';
import { fill } from '../i18n/strings.ts';
import { usePage, useStudy } from './page.ts';

// Words under a bar of ink. A screen reader hears that they are struck out, and not what they were.
function Ink({ text, struck }: { text: string; struck: boolean }) {
  return struck ? <del aria-hidden="true"><span>{text}</span></del> : <>{text}</>;
}

function StrikeButton({ of, struck, onPress }: { of: string; struck: boolean; onPress: () => void }) {
  const { t } = usePage();
  const word = struck ? t.putBack : t.strike;
  return <button type="button" className="link" aria-label={`${word}: ${of}`} onClick={onPress}>{word}</button>;
}

export function MessageCard({ activity }: { activity: ToolActivity }) {
  const { t } = usePage();
  const [details, setDetails] = useState<ReadonlySet<number>>(new Set());
  // The visitor's own word on a question, which wins over what striking a detail did to it.
  const [chosen, setChosen] = useState<ReadonlyMap<number, boolean>>(new Map());
  const [copied, setCopied] = useState(false);
  const parts = readMessage(activity.call.arguments);
  const { study } = useStudy(parts.studyId);
  const contact = study && study !== 'failed' ? study.contact : null;
  const status = activity.approval?.status;
  const revealing = questionsRevealing(parts, details);
  const questions = new Set(parts.questions.flatMap((_, index) => (
    chosen.get(index) ?? revealing.has(index) ? [index] : [])));
  const struck = { details, questions };

  if (status === 'declined' || status === 'expired') {
    return <p className="small">{t.notWritten}</p>;
  }
  if (status === 'approved') {
    const copy = async () => {
      await navigator.clipboard.writeText(bodyOf(parts, struck));
      setCopied(true);
    };
    return (
      <section className="message ready">
        <h3>{t.ready}</h3>
        <pre dir="ltr" lang="en">{bodyOf(parts, struck)}</pre>
        {details.size > 0 ? <p className="small">{fill(t.kept, { n: details.size })}</p> : null}
        <div className="actions">
          {contact?.email
            ? <a className="main" href={mailtoOf(contact.email, parts, struck)}>{t.openMail}</a> : null}
          <button type="button" className={contact?.email ? 'link' : 'main'} onClick={() => void copy()}>
            {copied ? t.copied : t.copy}
          </button>
        </div>
        {!contact?.email && contact?.phone ? <p className="small">{fill(t.call, { phone: contact.phone })}</p> : null}
      </section>
    );
  }
  const toggleDetail = (index: number) => {
    const next = new Set(details);
    if (!next.delete(index)) {
      next.add(index);
    }
    setDetails(next);
    // A new strike is read against every question again, so an earlier "Put back" cannot leak it.
    setChosen(new Map([...chosen].filter(([, isStruck]) => isStruck)));
  };
  return (
    <section className="message" aria-label={t.message}>
      <h3>{t.message}</h3>
      <p className="small">{t.messageHelp}</p>
      <ul className="details">
        {parts.details.map((detail, index) => (
          <li key={index}>
            <span className="label" dir="auto">{detail.label}</span>
            <span className="value" dir="ltr" lang="en"><Ink text={detail.text} struck={details.has(index)} /></span>
            <StrikeButton of={detail.label} struck={details.has(index)} onPress={() => toggleDetail(index)} />
          </li>
        ))}
      </ul>
      <h4>{t.questions}</h4>
      <ul className="details asks">
        {parts.questions.map((question, index) => (
          <li key={index}>
            <span className="value" dir="ltr" lang="en"><Ink text={question} struck={questions.has(index)} /></span>
            <StrikeButton of={`${t.questions} ${index + 1}`} struck={questions.has(index)}
              onPress={() => setChosen(new Map(chosen).set(index, !questions.has(index)))} />
            {revealing.has(index) && questions.has(index) ? <span className="small">{t.mentions}</span> : null}
          </li>
        ))}
      </ul>
      <div className="actions">
        <button type="button" className="main" onClick={() => activity.decide?.('approve')}>{t.useMessage}</button>
        <button type="button" className="link" onClick={() => activity.decide?.('decline')}>{t.dontWrite}</button>
      </div>
    </section>
  );
}
