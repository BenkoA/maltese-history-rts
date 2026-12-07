import type { BuildingKind, DifficultyMode, ResourceBag, ResourceCost, UnitKind } from '../types/game';

export const TILE_SIZE = 48;
export const MIN_TOUCH_HITBOX = 48;

export const ATLAS_KEY = 'malta_atlas';
export const ATLAS_IMAGE_PATH = 'assets/malta_atlas.png';
export const ATLAS_JSON_PATH = 'assets/malta_atlas.json';

export const TOTAL_RELICS = 25;

export const STARTING_RESOURCES: Record<DifficultyMode, ResourceBag> = {
  explorer: { limestone: 90, provisions: 75, timber: 65 },
  commander: { limestone: 65, provisions: 55, timber: 45 },
};

export const BUILDING_COSTS: Record<BuildingKind, ResourceCost> = {
  camp: { limestone: 0, provisions: 0, timber: 0 },
  pastizzerija: { limestone: 40, provisions: 0, timber: 25 },
  rubble_wall: { limestone: 20, provisions: 0, timber: 0 },
  torri: { limestone: 65, provisions: 0, timber: 35 },
  bir: { limestone: 30, provisions: 0, timber: 15 },
  megalith_temple: { limestone: 160, provisions: 40, timber: 50 },
  melite_citadel: { limestone: 0, provisions: 0, timber: 0 },
};

export const UNIT_COSTS: Record<Exclude<UnitKind, 'raider' | 'convoy'>, ResourceCost> = {
  builder: { limestone: 0, provisions: 35, timber: 10 },
  luzzu: { limestone: 0, provisions: 20, timber: 45 },
  militia: { limestone: 15, provisions: 40, timber: 15 },
};

export const PASTIZZI_AURA_RADIUS = 220;
export const PASTIZZI_AURA_DURATION_MS = 15_000;
export const PASTIZZI_SPEED_MULTIPLIER = 1.4;
export const PASTIZZI_BATCH_PROVISIONS = 25;
export const PASTIZZI_TARGET_BATCHES = 8;
export const PASTIZZI_BAKE_COOLDOWN_MS = 10_000;

export const FRAME_KEYS = {
  builder: 'maltese_builder_01',
  luzzu: 'luzzu_boat_01',
  militia: 'knight_hospitaller_01',
  raider: 'roman_legionary_01',
  convoy: 'ss_ohio_tanker_01',
  quarry: 'limestone_quarry_01',
  olive_tree: 'olive_grove_01',
  fish_shoal: 'nodes/fish_shoal',
  survivor_raft: 'nodes/survivor_raft',
  salini: 'nodes/salini',
  frawli: 'nodes/frawli',
  patata: 'nodes/patata',
  camp: 'mdina_gate_01',
  pastizzerija: 'pastizzerija_01',
  rubble_wall: 'hajt_sejjieh_01',
  torri: 'torri_watchtower_01',
  bir: 'buildings/bir',
  megalith_temple: 'megalith_temple_01',
  melite_citadel: 'mdina_gate_01',
} as const;

export interface MissionSpriteTheme {
  militiaFrame: string;
  raiderFrame: string;
  raiderFallback?: string;
  citadelFrame: string;
  campFrame?: string;
  campFallback?: string;
  navalPropFrame?: string;
}

export function getMissionSpriteTheme(missionId: number, eraOverride?: number): MissionSpriteTheme {
  const effectiveId = eraOverride ?? missionId;
  switch (effectiveId) {
    case 1:
      return {
        militiaFrame: 'carthaginian_defender_01',
        raiderFrame: 'roman_legionary_01',
        citadelFrame: 'megalith_temple_01',
        campFrame: 'buildings/prehistoric_camp',
        campFallback: 'tex_prehistoric_camp',
      };
    case 2:
      return {
        militiaFrame: 'carthaginian_defender_01',
        raiderFrame: 'roman_legionary_01',
        citadelFrame: 'mdina_gate_01',
        navalPropFrame: 'roman_quinquereme_01',
      };
    case 3:
      return {
        militiaFrame: 'maltese_militia_1565_01',
        raiderFrame: 'ottoman_janissary_01',
        citadelFrame: 'fort_st_elmo_01',
        navalPropFrame: 'ottoman_galley_01',
      };
    case 8:
      return {
        militiaFrame: 'knight_hospitaller_01',
        raiderFrame: 'ottoman_janissary_01',
        citadelFrame: 'valletta_bastion_01',
      };
    case 4:
      return {
        militiaFrame: 'maltese_insurgent_1798_01',
        raiderFrame: 'french_grenadier_1798_01',
        citadelFrame: 'mdina_gate_01',
      };
    case 5:
      return {
        militiaFrame: 'bren_gunner_1942_01',
        raiderFrame: 'units/raider_1942',
        raiderFallback: 'tex_raider_1942',
        citadelFrame: 'valletta_bastion_01',
      };
    default:
      return {
        militiaFrame: 'carthaginian_defender_01',
        raiderFrame: 'roman_legionary_01',
        citadelFrame: 'mdina_gate_01',
      };
  }
}

export interface EraFoodConfig {
  buildingName: string;
  foodName: string;
  bakeBtnLabelEn: string;
  bakeBtnLabelMt: string;
  icon: string;
  codexId: string;
}

export function getEraFoodConfig(missionId = 1): EraFoodConfig {
  if (missionId === 1) {
    return {
      buildingName: 'Kenur',
      foodName: 'Ħobż tax-Xgħir',
      bakeBtnLabelEn: '🫓 Bake',
      bakeBtnLabelMt: '🫓 Aħmi',
      icon: '🫓',
      codexId: 'ghar_dalam_cart_ruts',
    };
  }
  if (missionId === 2 || missionId === 6) {
    return {
      buildingName: 'Forn Antiku',
      foodName: 'Żejt u Għasel',
      bakeBtnLabelEn: '🍯 Press',
      bakeBtnLabelMt: '🍯 Agħsar',
      icon: '🍯',
      codexId: 'melite_honey',
    };
  }
  if (missionId === 7 || missionId === 3 || missionId === 8) {
    return {
      buildingName: 'Forn tal-Ftira',
      foodName: 'Ftira',
      bakeBtnLabelEn: '🫓 Ftira',
      bakeBtnLabelMt: '🫓 Aħmi Ftira',
      icon: '🫓',
      codexId: 'ftira_unesco',
    };
  }
  return {
    buildingName: 'Pastizzerija',
    foodName: 'Pastizzi',
    bakeBtnLabelEn: '🥐 Bake',
    bakeBtnLabelMt: '🥐 Aħmi',
    icon: '🥐',
    codexId: 'pastizzi',
  };
}

export const MISSION_LANDMARKS: Record<number, Array<{ tx: number; ty: number; label: string }>> = {
  1: [
    { tx: 14, ty: 3.6, label: '🏛️ Mnajdra & Ħaġar Qim Equinox Pad' },
    { tx: 9.5, ty: 6.2, label: '⚪ Rombli (Stone Rollers) Path' },
    { tx: 4, ty: 5.8, label: '🔥 Skorba Kenur Hearth' },
  ],
  2: [
    { tx: 7, ty: 3.5, label: '🏰 Melite Ridge (+35% 🛡️)' },
    { tx: 16.5, ty: 10.8, label: '⚓ Roman Fleet Anchorage' },
  ],
  6: [
    { tx: 18, ty: 3.5, label: '🪨 Il-Gżejjer ta’ San Pawl (Selmunett)' },
    { tx: 7, ty: 5.6, label: '🔥 San Pawl il-Baħar Bonfire Shore' },
  ],
  7: [
    { tx: 8.5, ty: 3.2, label: '🌿 c. 1050 Sienja & Terraced Valley' },
    { tx: 14, ty: 11.1, label: '🧂 Is-Salini ta’ Xwejni (Salt Pans)' },
  ],
  3: [
    { tx: 6, ty: 5.6, label: '🏰 Il-Birgu & Sant’Anġlu' },
    { tx: 13.5, ty: 4.5, label: '🛡️ Forti Sant’Iermu' },
    { tx: 10, ty: 8.1, label: '⛓️ Grand Harbour Iron Chain & Swimmers' },
  ],
  8: [
    { tx: 9.5, ty: 5.4, label: '📐 Għolja Xebb ir-Ras (Il-Belt Valletta)' },
    { tx: 9.5, ty: 2.2, label: '🌊 Marsamxett' },
    { tx: 14, ty: 13.2, label: '⚓ Il-Port il-Kbir' },
  ],
  4: [
    { tx: 6, ty: 4.6, label: '🏰 L-Imdina National Congress' },
    { tx: 13.5, ty: 6, label: '🧱 Tas-Samra Blockade Battery' },
    { tx: 19.5, ty: 5.2, label: '🚪 Besieged Valletta Gate (French Sortie)' },
  ],
  5: [
    { tx: 19.5, ty: 5.5, label: '⚓ Il-Port il-Kbir Breakwater' },
    { tx: 11, ty: 5.2, label: '🚨 Rock-Cut Xelter & Victory Kitchen' },
    { tx: 10, ty: 10.2, label: '🚢 Santa Marija Convoy Channel' },
  ],
  99: [
    { tx: 8.5, ty: 4.5, label: '🛡️ Maltese Ridge (+35% Defense)' },
    { tx: 14, ty: 11.1, label: '🧂 Coastal Salini' },
  ],
};

export const ATLAS_PORTRAIT_RECTS: Record<string, { x: number; y: number; w: number; h: number }> = {
  maltese_builder_01: { x: 525, y: 2, w: 154, h: 256 },
  carthaginian_defender_01: { x: 2, y: 2, w: 153, h: 256 },
  luzzu_boat_01: { x: 518, y: 506, w: 256, h: 183 },
  knight_hospitaller_01: { x: 339, y: 2, w: 184, h: 256 },
  maltese_militia_1565_01: { x: 830, y: 2, w: 171, h: 256 },
  maltese_insurgent_1798_01: { x: 681, y: 2, w: 147, h: 256 },
  bren_gunner_1942_01: { x: 2, y: 506, w: 256, h: 207 },
  ss_ohio_tanker_01: { x: 776, y: 506, w: 256, h: 170 },
};
