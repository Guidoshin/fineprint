// What the site keeps of a ClinicalTrials.gov study, and the shape the registry's API answers with.

export interface Site {
  facility: string;
  city: string;
  state: string;
  country: string;
  // The registry's own word for this site, such as RECRUITING. A study can recruit while one of its sites is closed.
  status: string | null;
}

export interface Contact {
  name: string;
  phone?: string;
  email?: string;
}

// One paragraph or list item of the record, word for word. `marker` is the list number the registry wrote.
export interface Block {
  id: string;
  text: string;
  marker?: string;
  heading?: boolean;
}

export interface Section {
  id: string;
  title: string;
  blocks: Block[];
}

export interface Study {
  id: string;
  title: string;
  phase: string | null;
  observational: boolean;
  sponsor: string;
  sex: 'ALL' | 'FEMALE' | 'MALE';
  minAge: string | null;
  maxAge: string | null;
  updated: string;
  sites: Site[];
  contact: Contact | null;
  conditions: string[];
  medicines: string[];
  sections: Section[];
  // The registry cuts long criteria short. True when the list ends inside an open bracket.
  criteriaCutOff: boolean;
}

export interface SearchQuery {
  // English words, since the registry is in English.
  condition: string;
  place: string;
  // The registry's own name of a country, which keeps Georgia the country apart from Georgia the state.
  country?: string;
  // A city chosen on the map, by its English name.
  city?: string;
  // What the visitor typed or chose, in their language, for the page to repeat.
  asked?: { condition: string; place: string };
}

export interface SearchResult {
  query: SearchQuery;
  total: number;
  studies: Study[];
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface RawStudy {
  protocolSection: Record<string, any>;
  derivedSection?: Record<string, any>;
}
