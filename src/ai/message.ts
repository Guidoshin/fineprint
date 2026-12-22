// The message to a study team. The page writes it from separate parts, so a detail the visitor struck out cannot come
// back through a sentence the model wrote, and what the card shows is exactly what the message holds.

export interface Detail {
  label: string;
  text: string;
}

export interface MessageParts {
  studyId: string;
  details: Detail[];
  questions: string[];
}

export function readMessage(args: Record<string, unknown>): MessageParts {
  const details = Array.isArray(args.details) ? args.details : [];
  const questions = Array.isArray(args.questions) ? args.questions : [];
  return {
    studyId: String(args.study_id ?? ''),
    details: details.flatMap((item) => {
      const { label, text } = (item ?? {}) as Record<string, unknown>;
      return typeof label === 'string' && typeof text === 'string' && text.trim() ? [{ label, text: text.trim() }] : [];
    }),
    questions: questions.filter((item): item is string => typeof item === 'string' && item.trim() !== ''),
  };
}

// What the visitor keeps to themselves, by position.
export interface Struck {
  details: ReadonlySet<number>;
  questions: ReadonlySet<number>;
}

export const NOTHING_STRUCK: Struck = { details: new Set(), questions: new Set() };

// Words that say nothing about a person on their own.
const COMMON = new Set(['about', 'after', 'around', 'before', 'could', 'currently', 'every', 'have', 'month', 'months',
  'since', 'started', 'taking', 'there', 'these', 'three', 'weeks', 'which', 'would', 'years', 'live', 'with', 'been',
  'study', 'diagnosed', 'from', 'that', 'this', 'take', 'time', 'times', 'week', 'year', 'days', 'daily', 'some']);

function tellingWords(text: string): Set<string> {
  const words = text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/\p{L}{4,}|\d{2,}/gu) ?? [];
  return new Set(words.map((word) => word.replace(/s$/, '')).filter((word) => !COMMON.has(word)));
}

// The questions that would give away a struck detail, such as one that names the medicine the visitor just struck out.
// Striking a detail strikes them too. It would rather hide a harmless question than let a private one through, and the
// visitor can put any of them back.
export function questionsRevealing(parts: MessageParts, details: ReadonlySet<number>): Set<number> {
  const hidden = new Set([...details].flatMap((index) => [...tellingWords(parts.details[index]?.text ?? '')]));
  return new Set(parts.questions.flatMap((question, index) => (
    [...tellingWords(question)].some((word) => hidden.has(word)) ? [index] : [])));
}

export function subjectOf(parts: MessageParts): string {
  return `Question about study ${parts.studyId}`;
}

export function bodyOf(parts: MessageParts, struck: Struck): string {
  const shared = parts.details.filter((_, index) => !struck.details.has(index)).map((detail) => `- ${detail.text}`);
  const asked = parts.questions.filter((_, index) => !struck.questions.has(index)).map((question) => `- ${question}`);
  return [
    'Hello,',
    `I read about study ${parts.studyId} on ClinicalTrials.gov and would like to know more before I decide anything.`,
    ...(shared.length > 0 ? [`About me:\n${shared.join('\n')}`] : []),
    ...(asked.length > 0 ? [`My questions:\n${asked.join('\n')}`] : []),
    'Thank you.',
  ].join('\n\n');
}

export function mailtoOf(email: string, parts: MessageParts, struck: Struck): string {
  return `mailto:${email}?subject=${encodeURIComponent(subjectOf(parts))}&body=${encodeURIComponent(bodyOf(parts, struck))}`;
}
