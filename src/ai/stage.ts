// What the record's side of the page shows. The visitor's clicks and the model's tools both move it, so the two sides
// always speak about the same study. Nothing here reaches the address bar: a condition in a URL ends up in histories
// and logs.

import { useSyncExternalStore } from 'react';
import type { SearchQuery, SearchResult } from '../registry/types.ts';

export type Stage =
  | { view: 'home' }
  | { view: 'map' }
  | { view: 'searching'; query: SearchQuery }
  | { view: 'failed'; query: SearchQuery }
  | { view: 'results' }
  | { view: 'study'; id: string };

interface State {
  stage: Stage;
  result: SearchResult | null;
  // The point whose line is lit in the record.
  active: string | null;
  // On a phone one side shows at a time.
  side: 'plain' | 'record';
}

const START: State = { stage: { view: 'home' }, result: null, active: null, side: 'record' };
let state = START;
const listeners = new Set<() => void>();

export function setStage(change: Partial<State>): void {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

export function resetStage(): void {
  setStage(START);
}

export function useStage(): State {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, () => state);
}
