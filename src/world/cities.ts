// Cities the registry files under two names. Study teams type the city themselves, so 488 recruiting studies say Rome
// and 710 say Roma. A search asks for every name, and the map counts them as one city.

// English first, then the city's own name, then any other the registry holds.
const CITIES: { names: string[]; it?: string }[] = [
  { names: ['Rome', 'Roma'], it: 'Roma' },
  { names: ['Milan', 'Milano'], it: 'Milano' },
  { names: ['Naples', 'Napoli'], it: 'Napoli' },
  { names: ['Florence', 'Firenze'], it: 'Firenze' },
  { names: ['Turin', 'Torino'], it: 'Torino' },
  { names: ['Genoa', 'Genova'], it: 'Genova' },
  { names: ['Padua', 'Padova'], it: 'Padova' },
  { names: ['Venice', 'Venezia'], it: 'Venezia' },
  { names: ['Mantua', 'Mantova'], it: 'Mantova' },
  { names: ['Vienna', 'Wien'], it: 'Vienna' },
  { names: ['Munich', 'München', 'Muenchen'], it: 'Monaco di Baviera' },
  { names: ['Cologne', 'Köln', 'Koeln'], it: 'Colonia' },
  { names: ['Brussels', 'Bruxelles', 'Brussel'], it: 'Bruxelles' },
  { names: ['Antwerp', 'Antwerpen'], it: 'Anversa' },
  { names: ['Geneva', 'Genève'], it: 'Ginevra' },
  { names: ['Zurich', 'Zürich'], it: 'Zurigo' },
  { names: ['Prague', 'Praha'], it: 'Praga' },
  { names: ['Warsaw', 'Warszawa'], it: 'Varsavia' },
  { names: ['Lisbon', 'Lisboa'], it: 'Lisbona' },
  { names: ['Seville', 'Sevilla'], it: 'Siviglia' },
  { names: ['Copenhagen', 'København'], it: 'Copenaghen' },
  { names: ['Gothenburg', 'Göteborg'], it: 'Göteborg' },
];

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

const byName = new Map(CITIES.flatMap((city) => (
  [...city.names, ...(city.it ? [city.it] : [])].map((name) => [fold(name), city] as const))));

// `Rome (Roma)` and `Roma` are both Rome.
export function cityName(city: string): string {
  const bare = city.replace(/\s*\(.*\)\s*$/, '').trim() || city;
  return byName.get(fold(bare))?.names[0] ?? bare;
}

// Every name the registry may hold for a city, or the words as typed when it has only one.
export function namesOf(city: string): string[] {
  return byName.get(fold(city))?.names ?? [city];
}

export function cityLabel(city: string, lang: string): string {
  const known = byName.get(fold(city));
  return (lang === 'it' ? known?.it : undefined) ?? known?.names[0] ?? city;
}
