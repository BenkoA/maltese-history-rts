import type { LanguageCode, UnitKind } from '../types/game';

export const UNIT_MALTESE_CALLOUTS: Record<Exclude<UnitKind, 'raider' | 'convoy'>, string[]> = {
  builder: ['Lest! 🔨', 'Ejja! 🪨', 'Nibnu flimkien!', 'Ġebla sabiħa!'],
  militia: ['Kuraġġ! 🛡️', 'Għal Malta! ⚔️', 'Qawwijin!', 'Fuq l-għassa!'],
  luzzu: ['Baħar sabiħ! ⛵', 'L-Għajn tħarisna!', 'Rotta tajba!', 'Ħut frisk!'],
};

export function pickMalteseCallout(kind: Exclude<UnitKind, 'raider' | 'convoy'>, indexSeed: number): string {
  const list = UNIT_MALTESE_CALLOUTS[kind];
  return list[Math.abs(indexSeed) % list.length];
}

export interface PlaceEtymologyPin {
  id: string;
  xRatio: number;
  yRatio: number;
  name: string;
  root: string;
  meaningEn: string;
  meaningMt: string;
}

export const MALTA_ETYMOLOGY_PINS: PlaceEtymologyPin[] = [
  {
    id: 'marsaxlokk',
    xRatio: 0.77,
    yRatio: 0.73,
    name: 'Marsaxlokk',
    root: 'Marsa + Xlokk',
    meaningEn: 'Marsa (Harbour) + Xlokk (Southeast Wind)',
    meaningMt: 'Marsa (Port kenni) + Xlokk (ir-riħ tax-Xlokk)',
  },
  {
    id: 'birzebbuga',
    xRatio: 0.7,
    yRatio: 0.81,
    name: 'Birżebbuġa',
    root: 'Bir + Żebbuġa',
    meaningEn: 'Bir (Water Well) + Żebbuġa (Olive Tree)',
    meaningMt: 'Bir (tal-ilma) + Żebbuġa (siġra taż-żebbuġ)',
  },
  {
    id: 'ghajntuffieha',
    xRatio: 0.44,
    yRatio: 0.56,
    name: 'Għajn Tuffieħa',
    root: 'Għajn + Tuffieħa',
    meaningEn: 'Għajn (Freshwater Spring) + Tuffieħa (Apple)',
    meaningMt: 'Għajn (nixxiegħa tal-ilma) + Tuffieħa',
  },
];

export const COLLEAGUE_PROOFREAD_ROWS: Array<{
  context: string;
  maltese: string;
  english: string;
}> = [
  { context: 'Map Title', maltese: 'Kronaki ta’ Malta', english: 'Chronicles of Malta' },
  { context: 'Silent City (feminine adj.)', maltese: 'Il-Belt is-Siekta (L-Imdina)', english: 'The Silent City (Mdina)' },
  { context: 'Prehistoric Hearth (3600 BC)', maltese: 'Kenur · Ħobż tax-Xgħir', english: 'Stone Hearth · Barley Bread' },
  { context: 'Classical Food (218 BC–60 AD)', maltese: 'Forn Antiku · Żejt u Għasel', english: 'Ancient Hearth · Olive Oil & Honey' },
  { context: 'Medieval/Knights Bakery', maltese: 'Forn tal-Ftira · Il-Ftira Maltija', english: 'Stone Bakery · Sourdough Ftira (UNESCO)' },
  { context: 'Dry-Stone Wall', maltese: 'Ħajt tas-Sejjieħ (pl. Ħitan tas-Sejjieħ)', english: 'Mortarless Limestone Rubble Wall' },
  { context: 'Water & Coast', maltese: 'Il-Bir u s-Sienja · Is-Salini tal-Melħ', english: 'Cistern & Waterwheel · Rock Salt Pans' },
  { context: '1942 Shelter', maltese: 'Ix-Xelter tal-Ġebel', english: 'Rock-Cut Air-Raid Shelter' },
  { context: 'Unit Callouts', maltese: 'Lest! · Ejja! · Kuraġġ! · L-Għajn tħarisna!', english: 'Ready! · Come on! · Courage! · The Eye protects us!' },
];

export const UI_STRINGS: Record<
  LanguageCode,
  {
    mapTitle: string;
    relicsFound: (found: number, total: number) => string;
    explorer: string;
    commander: string;
    codex: string;
    museum: string;
    schoolHub: string;
    skirmish: string;
    skirmishLocked: string;
    allBuilders: string;
    bake: string;
    mapBtn: string;
    idle: (count: number) => string;
  }
> = {
  en: {
    mapTitle: 'CHRONICLES OF MALTA',
    relicsFound: (found, total) => `${found} / ${total} Maltese Relics Found`,
    explorer: 'Explorer',
    commander: 'Commander',
    codex: 'Codex',
    museum: '🏛️ Time Museum',
    schoolHub: '📚 School Hub',
    skirmish: '⚔️ Skirmish',
    skirmishLocked: '🔒 Skirmish',
    allBuilders: 'All Builders',
    bake: '🥐 Bake',
    mapBtn: 'Map',
    idle: (c) => `💤 Idle (${c})`,
  },
  mt: {
    mapTitle: 'KRONAKI TA’ MALTA',
    relicsFound: (found, total) => `${found} / ${total} Relikwi Maltin`,
    explorer: 'Esploratur',
    commander: 'Kmandant',
    codex: 'Kodiċi',
    museum: '🏛️ Mużew',
    schoolHub: '📚 Skola u Malti',
    skirmish: '⚔️ Skirmish',
    skirmishLocked: '🔒 Skirmish',
    allBuilders: 'Bennejja Kollha',
    bake: '🥐 Aħmi',
    mapBtn: 'Mappa',
    idle: (c) => `💤 Wieqfa (${c})`,
  },
};
