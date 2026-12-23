// Published papers from PubMed, asked from the visitor's browser and only when they press the button. The answer is a
// list of titles that link to PubMed. The page does not summarise them.

const API = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';

export interface Paper {
  id: string;
  title: string;
  journal: string;
  year: string;
}

export interface PaperList {
  total: number;
  papers: Paper[];
  // The same search on PubMed's own site.
  link: string;
}

export interface Published {
  about: PaperList;
  reviews: (PaperList & { treatment: string; condition: string }) | null;
}

const NONE: PaperList = { total: 0, papers: [], link: '' };

// PubMed takes three requests a second and refuses the next without a readable answer, so they go out spaced, and a
// refused one is asked once more.
const SPACING = 450;
let free = 0;

async function turn(): Promise<void> {
  const now = Date.now();
  const at = Math.max(now, free);
  free = at + SPACING;
  await new Promise((resolve) => {
    setTimeout(resolve, at - now);
  });
}

async function ask(path: string, params: Record<string, string>, tries = 3): Promise<any> {
  await turn();
  const query = new URLSearchParams({ db: 'pubmed', retmode: 'json', tool: 'fine-print', ...params });
  try {
    const response = await fetch(`${API}/${path}.fcgi?${query}`, { referrerPolicy: 'no-referrer', credentials: 'omit' });
    if (!response.ok) {
      throw new Error(`PubMed answered ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    if (tries <= 1) {
      throw error;
    }
    free = Date.now() + 1200;
    return ask(path, params, tries - 1);
  }
}

// PubMed writes titles with character codes and a few tags.
function plain(text: string): string {
  return new DOMParser().parseFromString(text, 'text/html').body.textContent?.replace(/\.$/, '').trim() ?? text;
}

async function find(term: string): Promise<PaperList> {
  const { esearchresult: found } = await ask('esearch', { term, retmax: '5', sort: 'relevance' });
  const ids: string[] = found?.idlist ?? [];
  if (ids.length === 0) {
    return NONE;
  }
  const { result } = await ask('esummary', { id: ids.join(',') });
  const papers = ids.flatMap((id) => (result?.[id]?.title ? [{
    id, title: plain(result[id].title), journal: result[id].source ?? '', year: String(result[id].pubdate ?? '').slice(0, 4),
  }] : []));
  return { total: Number(found.count), papers, link: `https://pubmed.ncbi.nlm.nih.gov/?${new URLSearchParams({ term })}` };
}

// Words only, so a name from the registry cannot act as an operator.
export function term(name: string): string {
  return name.replace(/\([^)]*\)/g, ' ')
    .replace(/\b(and|or|not)\b/gi, ' ').replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
}

// The medicine has to be in the title. Without that, a study on sitting less brings papers on proteins.
const REVIEWS = '(systematic review[pt] OR meta-analysis[pt] OR review[pt]) AND humans[mh]';

export async function published(
  study: { id: string; medicines: string[]; conditions: string[] }, searched: string,
): Promise<Published> {
  const about = await find(`${study.id}[si]`);
  const treatment = study.medicines[0] ?? '';
  const named = treatment.split(' ').map((word) => `${word}[ti]`).join(' AND ');
  for (const condition of [...new Set([searched, study.conditions[0] ?? ''].map(term))].filter(Boolean)) {
    const list = treatment ? await find(`${named} AND (${condition}) AND ${REVIEWS}`) : NONE;
    if (list.total > 0) {
      return { about, reviews: { ...list, treatment, condition } };
    }
  }
  return { about, reviews: null };
}
