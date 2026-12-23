// What the map shows. It lives outside the page, so a visitor who opens a study finds the map as they left it.

import { useSyncExternalStore } from 'react';
import type { WorldCount } from '../world/count.ts';
import { countCondition } from '../world/worldStudies.ts';

interface MapState {
  // English words for the registry, and the visitor's own. Both empty for every condition, which is counted ahead.
  condition: string;
  asked: string;
  world: WorldCount | null;
  read: number;
  total: number;
  status: 'saved' | 'counting' | 'done' | 'failed';
  country: string | null;
}

const START: MapState = { condition: '', asked: '', world: null, read: 0, total: 0, status: 'saved', country: null };
let state = START;
let running: AbortController | null = null;
const listeners = new Set<() => void>();

function change(next: Partial<MapState>): void {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export function chooseCountry(country: string | null): void {
  change({ country });
}

export async function countOnMap(condition: string, asked: string): Promise<void> {
  running?.abort();
  if (!condition) {
    change({ ...START, country: state.country });
    return;
  }
  const controller = new AbortController();
  running = controller;
  // The last map stays up until the first page of studies arrives.
  change({ condition, asked, status: 'counting', read: 0, total: 0 });
  try {
    await countCondition(condition, ({ world, read, total, done }) => {
      change({ world, read, total, status: done ? 'done' : 'counting' });
    }, controller.signal);
  } catch {
    if (!controller.signal.aborted) {
      change({ status: 'failed' });
    }
  }
}

export function useMap(): MapState {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, () => state);
}
