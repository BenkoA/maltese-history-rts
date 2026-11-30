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
  megalith_temple: { limestone: 160, provisions: 40, timber: 50 },
  melite_citadel: { limestone: 0, provisions: 0, timber: 0 },
};

export const UNIT_COSTS: Record<Exclude<UnitKind, 'raider'>, ResourceCost> = {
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
  raider: 'units/raider',
  quarry: 'limestone_quarry_01',
  olive_tree: 'olive_grove_01',
  fish_shoal: 'nodes/fish_shoal',
  survivor_raft: 'nodes/survivor_raft',
  camp: 'mdina_gate_01',
  pastizzerija: 'pastizzerija_01',
  rubble_wall: 'hajt_sejjieh_01',
  torri: 'torri_watchtower_01',
  megalith_temple: 'megalith_temple_01',
  melite_citadel: 'mdina_gate_01',
} as const;
