// The page's frame: its language and theme, and the client that answers, which is the visitor's own account or the
// scripted example.

import { useEffect, useMemo, useState } from 'react';
import { AiConnect } from '@tensorpass/aiconnect';
import { AiConnectProvider } from '@tensorpass/aiconnect-react';
import { createExampleClient, exampleRegistry } from '../ai/example.ts';
import { resetStage } from '../ai/stage.ts';
import { AI_CONNECT_IT } from '../i18n/aiConnectIt.ts';
import { LANGS, STRINGS } from '../i18n/strings.ts';
import type { Lang } from '../i18n/strings.ts';
import { getStudy, search } from '../registry/registry.ts';
import { Desk } from './Desk.tsx';
import { PageContext } from './page.ts';

// No free answers here: they go to free models whose providers may train on them, and people type about their health.
const live = new AiConnect({ siteKey: import.meta.env.VITE_TENSORPASS_SITE_KEY, freeAnswers: false });
// A preview page cannot reach the registry, so it reads the saved studies and says so.
const PREVIEW = import.meta.env.VITE_PREVIEW === 'yes';
const liveRegistry = PREVIEW ? exampleRegistry : { search, getStudy };

function firstLang(): Lang {
  const asked = new URLSearchParams(location.search).get('lang') ?? navigator.language;
  return LANGS.find(({ code }) => asked.toLowerCase().startsWith(code))?.code ?? 'en';
}

export function App() {
  const params = new URLSearchParams(location.search);
  const [lang, setLang] = useState<Lang>(firstLang);
  const [example, setExample] = useState(params.has('example'));
  const [dark, setDark] = useState(() => (params.get('theme') ?? '') === 'dark'
    || (!params.has('theme') && matchMedia('(prefers-color-scheme: dark)').matches));
  const t = STRINGS[lang];
  const dir = LANGS.find(({ code }) => code === lang)?.dir ?? 'ltr';

  useEffect(() => {
    Object.assign(document.documentElement, { lang, dir });
    document.documentElement.dataset.aicTheme = dark ? 'dark' : 'light';
  }, [lang, dir, dark]);

  const client = useMemo(() => (example ? createExampleClient(t, lang) : live), [example, t, lang]);
  const page = useMemo(() => ({
    t, lang, example, registry: example ? exampleRegistry : liveRegistry,
    startExample: () => setExample(true),
    leaveExample: () => {
      resetStage();
      setExample(false);
    },
  }), [t, lang, example]);

  const controls = (
    <div className="controls">
      <label className="language">
        <span className="hidden">{t.language}</span>
        <span className="language-code" aria-hidden="true">{lang.toUpperCase()}</span>
        <select value={lang} onChange={(event) => setLang(event.target.value as Lang)}>
          {LANGS.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
        </select>
      </label>
      <button type="button" className="quiet" onClick={() => setDark(!dark)}>{dark ? t.light : t.dark}</button>
    </div>
  );

  return (
    <PageContext.Provider value={page}>
      <AiConnectProvider key={example ? `example-${lang}` : 'live'} client={client}
        {...(lang === 'it' ? AI_CONNECT_IT : { locale: lang })}>
        {PREVIEW ? (
          <p className="preview-note">
            Preview: every search shows the saved results for migraine in Italy. The real site searches live.
          </p>
        ) : null}
        <Desk controls={controls} />
      </AiConnectProvider>
    </PageContext.Provider>
  );
}
