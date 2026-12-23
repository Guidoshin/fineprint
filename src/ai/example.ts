// The example: a client that answers with a script, so anyone can see the whole flow with no AI account. It goes
// through the same hook, tools, approval card and quote check as a real account. Only the model's words are written
// ahead, and the page says so for as long as the example runs.

import type { AiConnect, ChatRequest, ChatResponse, ConnectionState, ToolCall } from '@tensorpass/aiconnect';
import type { Lang, Strings } from '../i18n/strings.ts';
import { EXAMPLE_ID, savedResult, savedStudy } from '../registry/registry.ts';
import type { Kind } from './reading.ts';
import type { Registry } from './tools.ts';

// Exported for the first screen, which shows a few of them.
export const QUOTES: { kind: Kind; quote: string; plain: Record<Lang, string> }[] = [
  {
    kind: 'involves', quote: 'Matching placebo oral disintegrating tablets for 7 days',
    plain: {
      en: 'You might be given a placebo: tablets that look the same and contain no medicine.',
      it: 'Potresti ricevere un placebo: compresse identiche, ma senza farmaco.',
      fr: 'Vous pourriez recevoir un placebo : des comprimés identiques, sans médicament.',
      ar: 'قد تحصلين على دواء وهمي: أقراص تبدو مماثلة ولا تحتوي على دواء.',
      he: 'ייתכן שתקבלי פלצבו: טבליות שנראות זהות ואין בהן תרופה.',
      zh: '你可能会拿到安慰剂：外观相同但不含药物的药片。',
    },
  },
  {
    kind: 'fits', quote: 'IN WOMEN PARTICIPANTS 18 TO 45 YEARS OF AGE',
    plain: {
      en: 'It’s for women aged 18 to 45. You said you’re 34.',
      it: 'È per donne dai 18 ai 45 anni. Hai detto di averne 34.',
      fr: 'L’étude s’adresse aux femmes de 18 à 45 ans. Vous avez dit avoir 34 ans.',
      ar: 'الدراسة للنساء بين 18 و45 عامًا. ذكرتِ أن عمرك 34.',
      he: 'המחקר מיועד לנשים בנות 18 עד 45. אמרת שאת בת 34.',
      zh: '研究面向 18 至 45 岁女性。你说你 34 岁。',
    },
  },
  {
    kind: 'fits', quote: 'A minimum 1-year history of migraine (with or without aura)',
    plain: {
      en: 'You need at least a year of migraines. You’ve had them for about two.',
      it: 'Serve almeno un anno di emicrania. Tu ne soffri da circa due.',
      fr: 'Il faut au moins un an de migraines. Vous en avez depuis environ deux ans.',
      ar: 'يلزم سنة على الأقل من الصداع النصفي. لديك نحو عامين.',
      he: 'נדרשת לפחות שנה של מיגרנות. אצלך זה כבר כשנתיים.',
      zh: '需要至少一年的偏头痛病史。你大约有两年。',
    },
  },
  {
    kind: 'check', quote: 'the medication dose must be stable for at least 3 months prior to the Screening visit',
    plain: {
      en: 'If propranolol is a daily preventive for you, the dose has to be steady for three months first. You’re at two.',
      it: 'Se prendi il propranololo ogni giorno come prevenzione, la dose deve essere stabile da tre mesi. Tu sei a due.',
      fr: 'Si le propranolol est votre traitement de fond, la dose doit être stable depuis trois mois. Vous en êtes à deux.',
      ar: 'إذا كان البروبرانولول علاجًا وقائيًا يوميًا لك، فيجب أن تثبت الجرعة ثلاثة أشهر. مضى شهران.',
      he: 'אם הפרופרנולול הוא טיפול מונע יומי, המינון צריך להיות יציב שלושה חודשים. אצלך עברו חודשיים.',
      zh: '如果普萘洛尔是你每天的预防用药，剂量需先稳定三个月。你目前是两个月。',
    },
  },
  {
    kind: 'check', quote: 'regular menstrual cycles ≥24 days and ≤34 days',
    plain: {
      en: 'Your cycle needs to be regular, between 24 and 34 days. You didn’t mention yours.',
      it: 'Il ciclo deve essere regolare, tra 24 e 34 giorni. Non hai detto com’è il tuo.',
      fr: 'Votre cycle doit être régulier, entre 24 et 34 jours. Vous n’en avez pas parlé.',
      ar: 'يجب أن تكون دورتك منتظمة، بين 24 و34 يومًا. لم تذكري مدتها.',
      he: 'המחזור צריך להיות סדיר, בין 24 ל-34 ימים. לא ציינת את שלך.',
      zh: '月经周期需规律，在 24 至 34 天之间。你没有提到自己的周期。',
    },
  },
  {
    kind: 'blocks', quote: 'Greater than 6 migraine days per month that are outside of the perimenstrual period',
    plain: {
      en: 'More than six migraine days a month outside your period would rule you out.',
      it: 'Più di sei giorni di emicrania al mese fuori dal periodo del ciclo ti escluderebbero.',
      fr: 'Plus de six jours de migraine par mois en dehors de vos règles vous excluraient.',
      ar: 'أكثر من ستة أيام صداع نصفي شهريًا خارج فترة الدورة قد يستبعدك.',
      he: 'יותר משישה ימי מיגרנה בחודש מחוץ לתקופת המחזור יפסלו אותך.',
      zh: '经期以外每月偏头痛超过六天，就不符合条件。',
    },
  },
  {
    kind: 'gap', quote: '(including endocrine and gynecological eg, severe dysmenorrhea',
    plain: {
      en: 'The official list stops mid-sentence here. Ask the team for the full list of exclusions.',
      it: 'L’elenco ufficiale si interrompe qui, a metà frase. Chiedi all’équipe l’elenco completo delle esclusioni.',
      fr: 'La liste officielle s’arrête ici en pleine phrase. Demandez à l’équipe la liste complète.',
      ar: 'تتوقف القائمة الرسمية هنا في منتصف الجملة. اطلبي من الفريق القائمة الكاملة.',
      he: 'הרשימה הרשמית נקטעת כאן באמצע משפט. בקשי מהצוות את הרשימה המלאה.',
      zh: '官方列表在这里中断了。请向团队索取完整的排除条件。',
    },
  },
];

function messageArgs(strings: Strings) {
  return {
    study_id: EXAMPLE_ID,
    details: [
      { label: strings.labelAge, text: 'I am 34 years old.' },
      { label: strings.labelCity, text: 'I live in Bologna.' },
      { label: strings.labelHistory, text: 'I have had migraines around my period for about two years.' },
      { label: strings.labelMedicine, text: 'I started propranolol two months ago.' },
    ],
    questions: [
      'Does propranolol count as a preventive medication, and would I need to wait until the dose has been stable for three months?',
      'Can you send me the full list of exclusion criteria? The public record is cut off.',
      'How many visits would there be in Bologna?',
    ],
  };
}

export const exampleRegistry: Registry = {
  search: async () => savedResult(),
  getStudy: async (id) => {
    const study = savedStudy(id);
    if (!study) {
      throw new Error(`The example holds no study ${id}`);
    }
    return study;
  },
};

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    }, { once: true });
  });
}

async function answer(strings: Strings, lang: Lang, pace: number, request: ChatRequest): Promise<ChatResponse> {
  const last = request.messages.at(-1);
  const asked = request.messages.filter((message) => message.role === 'user').at(-1);
  const question = typeof asked?.content === 'string' ? asked.content : JSON.stringify(asked?.content ?? '');
  const call = (name: string, args: Record<string, unknown>): ToolCall => (
    { id: `example-${name}-${request.messages.length}`, name, arguments: args });
  const calling = (toolCall: ToolCall): ChatResponse => (
    { message: { role: 'assistant', content: '', toolCalls: [toolCall] }, finishReason: 'toolCalls', model: 'script' });
  const say = async (text: string): Promise<ChatResponse> => {
    for (const piece of text.match(/\S+\s*|\s+/g) ?? []) {
      await wait(pace / 14, request.signal);
      request.onText?.(piece);
    }
    return { message: { role: 'assistant', content: text }, finishReason: 'stop', model: 'script' };
  };

  await wait(pace, request.signal);
  request.onStart?.({ providerName: 'Script', model: 'script' });
  if (last?.role === 'tool') {
    if (last.name === 'read_study') {
      await wait(pace, request.signal);
      const points = QUOTES.map(({ kind, quote, plain }) => ({ kind, quote, plain: plain[lang] }));
      return calling(call('show_reading', { study_id: EXAMPLE_ID, points }));
    }
    return say(last.name === 'draft_message' ? strings.exampleDone : strings.exampleAfter);
  }
  if (question.includes(strings.exampleWrite)) {
    return calling(call('draft_message', messageArgs(strings)));
  }
  return question.includes(strings.exampleQuestion)
    ? calling(call('read_study', { study_id: EXAMPLE_ID }))
    : say(strings.exampleOther);
}

// The part of the client that the provider and the chat hook read, always connected to the script.
export function createExampleClient(strings: Strings, lang: Lang, pace = 700): AiConnect {
  const state: ConnectionState = {
    status: 'connected', providerName: 'Script', model: 'script',
    session: { providerId: 'example', model: 'script', chat: (request) => answer(strings, lang, pace, request) },
  };
  const client = {
    state, subscribe: () => () => undefined, settledState: async () => state, walletHost: null, webAccounts: [],
  };
  return client as unknown as AiConnect;
}
