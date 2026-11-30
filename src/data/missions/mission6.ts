import type { ResourceNodeKind, TileKind } from '../../types/game';

export interface Mission6NodeSpawn {
  id: string;
  kind: ResourceNodeKind;
  tx: number;
  ty: number;
  remaining: number;
}

export const MISSION6_COLS = 24;
export const MISSION6_ROWS = 16;

/**
 * Generates Bonus Chapter ("60 AD: St. Paul's Shipwreck") in St. Paul's Bay:
 * - Northern/eastern bay with St. Paul's Island reef
 * - Warm sandy beach & coastal grass for hospitality shelter
 * - 3 Stranded Survivor Rafts to rescue peacefully with the Luzzu
 */
export function createMission6Grid(): TileKind[][] {
  const grid: TileKind[][] = [];
  for (let y = 0; y < MISSION6_ROWS; y++) {
    const row: TileKind[] = [];
    for (let x = 0; x < MISSION6_COLS; x++) {
      let tile: TileKind = 'grass';

      // St. Paul's Bay water in the east & south
      if (y >= 10 || x >= 13) {
        tile = 'water';
      } else if (y === 9 || x === 12) {
        tile = 'sand';
      }

      // St. Paul's Island (small rocky reef in the bay)
      if (x >= 17 && x <= 19 && y >= 4 && y <= 6) {
        tile = 'cliff';
      }

      // Coastal cliff ridge to the northwest
      if (y <= 1 && x <= 7) {
        tile = 'cliff';
      }

      row.push(tile);
    }
    grid.push(row);
  }
  return grid;
}

export const MISSION6_NODES: Mission6NodeSpawn[] = [
  { id: 'm6_quarry_1', kind: 'quarry', tx: 5, ty: 5, remaining: 300 },
  { id: 'm6_olive_1', kind: 'olive_tree', tx: 8, ty: 4, remaining: 240 },
  { id: 'm6_olive_2', kind: 'olive_tree', tx: 4, ty: 7, remaining: 240 },
  { id: 'm6_fish_1', kind: 'fish_shoal', tx: 14, ty: 11, remaining: 250 },
  { id: 'survivor_1', kind: 'survivor_raft', tx: 15, ty: 6, remaining: 1 },
  { id: 'survivor_2', kind: 'survivor_raft', tx: 19, ty: 9, remaining: 1 },
  { id: 'survivor_3', kind: 'survivor_raft', tx: 10, ty: 13, remaining: 1 },
];

export const MISSION6_CAMP_TILE = { tx: 7, ty: 7 };
export const MISSION6_LUZZU_SPAWN_TILE = { tx: 14, ty: 8 };
export const MISSION6_TOTAL_SURVIVORS = 3;
