// The page's settings, shared by every part: the words, the registry the page reads and whether the example runs.

import { createContext, useContext, useEffect, useState } from 'react';
import type { Registry } from '../ai/tools.ts';
import type { Lang, Strings } from '../i18n/strings.ts';
import type { Study } from '../registry/types.ts';

export interface Page {
  t: Strings;
  lang: Lang;
  registry: Registry;
  example: boolean;
  startExample: () => void;
  leaveExample: () => void;
}

export const PageContext = createContext<Page | null>(null);

export function usePage(): Page {
  const page = useContext(PageContext);
  if (!page) {
    throw new Error('usePage needs PageContext');
  }
  return page;
}

// The study, null while it loads, or 'failed'. `retry` asks again.
export function useStudy(id: string): { study: Study | null | 'failed'; retry: () => void } {
  const { registry } = usePage();
  const [held, setHeld] = useState<{ id: string; study: Study | 'failed' } | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    registry.getStudy(id, controller.signal).then(
      (study) => !controller.signal.aborted && setHeld({ id, study }),
      () => !controller.signal.aborted && setHeld({ id, study: 'failed' }),
    );
    return () => controller.abort();
  }, [id, registry, tries]);
  return {
    study: held?.id === id ? held.study : null,
    retry: () => {
      setHeld(null);
      setTries((count) => count + 1);
    },
  };
}
