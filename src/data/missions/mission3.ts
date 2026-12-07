import type { ResourceNodeKind, TileKind } from '../../types/game';

export interface Mission3NodeSpawn {
  id: string;
  kind: ResourceNodeKind;
  tx: number;
  ty: number;
  remaining: number;
}

export const MISSION3_COLS = 24;
export const MISSION3_ROWS = 16;

/**
 * Generates Mission 3 ("1565 AD: The Great Siege of Malta"):
 * - Grand Harbour peninsulas (Birgu/Senglea on the south-center, Fort St. Elmo tip)
 * - Harbour water channel for Luzzu supply runs & eastern sea with Ottoman landing beach
 */
export function createMission3Grid(): TileKind[][] {
  const grid: TileKind[][] = [];
  for (let y = 0; y < MISSION3_ROWS; y++) {
    const row: TileKind[] = [];
    for (let x = 0; x < MISSION3_COLS; x++) {
      let tile: TileKind = 'grass';

      // Open Mediterranean Sea (north & east) and Grand Harbour channel
      if (y <= 1 || y >= 13 || x >= 19 || (x >= 9 && x <= 11 && y >= 8 && y <= 12)) {
        tile = 'water';
      } else if (x === 18 || y === 12) {
        tile = 'sand';
      }

      // Fort St. Elmo & Birgu rocky bastion plateaus
      if ((x >= 12 && x <= 15 && y >= 4 && y <= 7) || (x >= 4 && x <= 8 && y >= 6 && y <= 9)) {
        tile = 'plateau';
      }

      // Northern cliff edge
      if (y === 2 && x >= 3 && x <= 8) {
        tile = 'cliff';
      }

      row.push(tile);
    }
    grid.push(row);
  }
  return grid;
}

export const MISSION3_NODES: Mission3NodeSpawn[] = [
  { id: 'm3_quarry_1', kind: 'quarry', tx: 4, ty: 5, remaining: 420 },
  { id: 'm3_quarry_2', kind: 'quarry', tx: 11, ty: 4, remaining: 420 },
  { id: 'm3_olive_1', kind: 'olive_tree', tx: 3, ty: 9, remaining: 280 },
  { id: 'm3_olive_2', kind: 'olive_tree', tx: 7, ty: 4, remaining: 280 },
  { id: 'm3_patata_1', kind: 'patata', tx: 5, ty: 9, remaining: 240 },
  { id: 'm3_fish_1', kind: 'fish_shoal', tx: 10, ty: 11, remaining: 340 },
  { id: 'm3_fish_2', kind: 'fish_shoal', tx: 20, ty: 10, remaining: 340 },
];

export const MISSION3_CAMP_TILE = { tx: 6, ty: 7 };
export const MISSION3_ST_ELMO_TILE = { tx: 13, ty: 6 };
export const MISSION3_LUZZU_SPAWN_TILE = { tx: 10, ty: 9 };
export const MISSION3_SIEGE_SECONDS_EXPLORER = 135;
export const MISSION3_SIEGE_SECONDS_COMMANDER = 165;
