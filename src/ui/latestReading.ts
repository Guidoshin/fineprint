// The reading of a study is read back from the conversation, so it survives a reload with the conversation itself.

import type { ChatTurn, ToolActivity } from '@tensorpass/aiconnect-react';
import { readPoints, trace } from '../ai/reading.ts';
import type { TracedPoint } from '../ai/reading.ts';
import type { Study } from '../registry/types.ts';

// The model may show a reading again after fixing its quotes, or after the visitor said more. The last one counts.
export function latestReading(turns: ChatTurn[], studyId: string): ToolActivity | undefined {
  return turns.flatMap((turn) => turn.tools)
    .filter(({ call, result }) => call.name === 'show_reading' && call.arguments.study_id === studyId
      && result !== null && !result.startsWith('Tool error:')).at(-1);
}

export function tracedPoints(study: Study, turns: ChatTurn[]): TracedPoint[] {
  const reading = latestReading(turns, study.id);
  return reading ? trace(study, readPoints(reading.call.arguments.points)) : [];
}
