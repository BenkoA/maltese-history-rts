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

export const FRAME_KEYS = {
  builder: 'units/builder',
  luzzu: 'units/luzzu',
  militia: 'units/militia',
  raider: 'units/raider',
  quarry: 'nodes/quarry',
  olive_tree: 'nodes/olive_tree',
  fish_shoal: 'nodes/fish_shoal',
  camp: 'buildings/camp',
  pastizzerija: 'buildings/pastizzerija',
  rubble_wall: 'buildings/rubble_wall',
  torri: 'buildings/torri',
  megalith_temple: 'buildings/megalith_temple',
} as const;
