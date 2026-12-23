// The site's tools, run in the visitor's page. Each one also moves the record's side of the page, so the visitor
// watches the source change as their AI works.

import type { ApprovalPolicy, ToolCallOptions, ToolDefinition, ToolSource } from '@tensorpass/aiconnect';
import { openSitesIn } from '../registry/parse.ts';
import type { Area } from '../registry/parse.ts';
import type { SearchQuery, SearchResult, Study } from '../registry/types.ts';
import { cityName } from '../world/cities.ts';
import { KINDS, readPoints, trace } from './reading.ts';
import { readMessage } from './message.ts';
import { setStage } from './stage.ts';

export interface Registry {
  search(query: SearchQuery, signal?: AbortSignal): Promise<SearchResult>;
  getStudy(id: string, signal?: AbortSignal): Promise<Study>;
}

const text = (description: string) => ({ type: 'string', description });
const readOnly = { readOnlyHint: true };

const DEFINITIONS: ToolDefinition[] = [
  {
    name: 'search_studies',
    title: 'Search the registry',
    description: 'Finds studies recruiting now on ClinicalTrials.gov and lists them on the page.',
    annotations: readOnly,
    inputSchema: {
      type: 'object',
      properties: {
        condition: text('The condition in English medical words, such as "chronic migraine"'),
        place: text('A country, region or city in English. Empty for anywhere'),
      },
      required: ['condition'],
    },
  },
  {
    name: 'read_study',
    title: 'Read a study',
    description: 'Returns one study\'s full record in numbered blocks and opens it on the page.',
    annotations: readOnly,
    inputSchema: {
      type: 'object', properties: { study_id: text('The study number, such as NCT01234567') }, required: ['study_id'],
    },
  },
  {
    name: 'show_reading',
    title: 'Show the reading',
    description: 'Draws the plain reading beside the record. Every quote is checked against the record word for word.',
    annotations: readOnly,
    inputSchema: {
      type: 'object',
      properties: {
        study_id: text('The study number'),
        points: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              kind: { type: 'string', enum: [...KINDS] },
              plain: text('One or two short sentences in the person\'s language'),
              quote: text('The exact words of one block of the record, in English'),
            },
            required: ['kind', 'plain', 'quote'],
          },
        },
      },
      required: ['study_id', 'points'],
    },
  },
  {
    name: 'draft_message',
    title: 'Write to the study team',
    description: 'Prepares a message to the study\'s contact. The person strikes out what they will not share, then '
      + 'sends it from their own email. It is never sent from here.',
    inputSchema: {
      type: 'object',
      properties: {
        study_id: text('The study number'),
        details: {
          type: 'array',
          description: 'One personal fact each',
          items: {
            type: 'object',
            properties: {
              label: text('What the fact is, such as Age, in the person\'s language'),
              text: text('The fact as the study team reads it, in English'),
            },
            required: ['label', 'text'],
          },
        },
        questions: { type: 'array', items: { type: 'string' }, description: 'Questions for the team, in English' },
      },
      required: ['study_id', 'details', 'questions'],
    },
  },
];

// Reading runs freely. Writing to someone always waits for the visitor, with no time limit: deciding what to share
// about your health is not something to hurry.
export const APPROVAL: ApprovalPolicy = {
  mode: 'trust', rules: [{ tool: 'draft_message', effect: 'ask' }], timeoutMs: Infinity,
};

function brief(study: Study, area: Area) {
  const near = openSitesIn(study, area);
  return {
    study_id: study.id, title: study.title, phase: study.phase, observational: study.observational,
    ages: [study.minAge, study.maxAge], sex: study.sex, cities_recruiting: [...new Set(near.map((site) => cityName(site.city)))].slice(0, 8),
  };
}

export function createTools(registry: Registry): ToolSource {
  const run: Record<string, (args: Record<string, unknown>, signal?: AbortSignal) => Promise<unknown>> = {
    async search_studies(args, signal) {
      const query = { condition: String(args.condition ?? ''), place: String(args.place ?? '') };
      setStage({ stage: { view: 'searching', query } });
      try {
        const result = await registry.search(query, signal);
        setStage({ stage: { view: 'results' }, result, active: null });
        return { total: result.total, shown: result.studies.map((study) => brief(study, query)) };
      } catch (error) {
        setStage({ stage: { view: 'failed', query } });
        throw error;
      }
    },
    async read_study(args, signal) {
      const study = await registry.getStudy(String(args.study_id), signal);
      setStage({ stage: { view: 'study', id: study.id }, active: null });
      return {
        ...brief(study, { place: '' }),
        record: study.sections.map((section) => ({
          section: section.title, blocks: section.blocks.map((block) => block.text),
        })),
        criteria_cut_off: study.criteriaCutOff,
        has_email_contact: Boolean(study.contact?.email),
      };
    },
    async show_reading(args, signal) {
      const study = await registry.getStudy(String(args.study_id), signal);
      const points = trace(study, readPoints(args.points));
      if (points.length === 0) {
        throw new Error('No point could be read. Give each one a kind, plain and quote.');
      }
      setStage({
        stage: { view: 'study', id: study.id }, active: points.find((point) => point.place)?.id ?? null, side: 'plain',
      });
      const refused = points.filter((point) => !point.place).map((point) => point.quote);
      return refused.length === 0
        ? { shown: points.length }
        : { shown: points.length, quotes_not_in_record: refused, next: 'Copy these again word for word from one block.' };
    },
    async draft_message(args, signal) {
      const parts = readMessage(args);
      const study = await registry.getStudy(parts.studyId, signal);
      return study.contact?.email
        ? 'The person approved the message, perhaps without some details. They will send it from their own email.'
        : 'The person approved the message. The record gives no email, so they will use the phone number or the registry.';
    },
  };
  return {
    listTools: async () => DEFINITIONS,
    callTool: async (name: string, args: Record<string, unknown>, options?: ToolCallOptions) => {
      const tool = run[name];
      if (!tool) {
        throw new Error(`Unknown tool ${name}`);
      }
      const answer = await tool(args, options?.signal);
      return typeof answer === 'string' ? answer : JSON.stringify(answer);
    },
  };
}
