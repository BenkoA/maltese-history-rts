import type { LanguageCode, UnitKind } from '../types/game';

export const UNIT_MALTESE_CALLOUTS: Record<Exclude<UnitKind, 'raider' | 'convoy'>, string[]> = {
  builder: ['Lest! 🔨', 'Ejja! 🪨', 'Nibnu flimkien!', 'Ġebla sabiħa!'],
  militia: ['Kuraġġ! 🛡️', 'Għal Malta! ⚔️', 'Qawwijin!', 'Fuq l-għassa!'],
  luzzu: ['Baħar sabiħ! ⛵', 'Il-Għajn tħarisna!', 'Rotta tajba!', 'Ħut frisk!'],
};

export function pickMalteseCallout(kind: Exclude<UnitKind, 'raider' | 'convoy'>, indexSeed: number): string {
  const list = UNIT_MALTESE_CALLOUTS[kind];
  return list[Math.abs(indexSeed) % list.length];
}

export const UI_STRINGS: Record<
  LanguageCode,
  {
    mapTitle: string;
    relicsFound: (found: number, total: number) => string;
    explorer: string;
    commander: string;
    codex: string;
    museum: string;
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
    skirmish: '⚔️ Skirmish',
    skirmishLocked: '🔒 Skirmish',
    allBuilders: 'Bennejja Kollha',
    bake: '🥐 Aħmi',
    mapBtn: 'Mappa',
    idle: (c) => `💤 Wieqfa (${c})`,
  },
};
