import type { ResourceNodeKind, TileKind } from '../../types/game';

export interface Mission5NodeSpawn {
  id: string;
  kind: ResourceNodeKind;
  tx: number;
  ty: number;
  remaining: number;
}

export const MISSION5_COLS = 24;
export const MISSION5_ROWS = 16;

/**
 * Generates Mission 5 ("August 1942: Operation Pedestal"):
 * - Wide sea approach channel along the southern half leading to Grand Harbour dock on the east
 * - Fortified northern Maltese coastline for Torri spotters, Pastizzerija, and defenders
 */
export function createMission5Grid(): TileKind[][] {
  const grid: TileKind[][] = [];
  for (let y = 0; y < MISSION5_ROWS; y++) {
    const row: TileKind[] = [];
    for (let x = 0; x < MISSION5_COLS; x++) {
      let tile: TileKind = 'grass';

      // Sea convoy channel across y >= 9
      if (y >= 9) {
        tile = 'water';
      } else if (y === 8) {
        tile = 'sand';
      }

      // Grand Harbour stone quay on the eastern shore
      if (x >= 18 && x <= 21 && y >= 5 && y <= 8) {
        tile = 'plateau';
      }

      if (y <= 1 && x <= 8) {
        tile = 'cliff';
      }

      row.push(tile);
    }
    grid.push(row);
  }
  return grid;
}

export const MISSION5_NODES: Mission5NodeSpawn[] = [
  { id: 'm5_quarry_1', kind: 'quarry', tx: 5, ty: 4, remaining: 380 },
  { id: 'm5_quarry_2', kind: 'quarry', tx: 14, ty: 4, remaining: 380 },
  { id: 'm5_olive_1', kind: 'olive_tree', tx: 3, ty: 6, remaining: 240 },
  { id: 'm5_olive_2', kind: 'olive_tree', tx: 11, ty: 3, remaining: 240 },
  { id: 'm5_fish_1', kind: 'fish_shoal', tx: 7, ty: 13, remaining: 280 },
  { id: 'm5_survivor_1', kind: 'survivor_raft', tx: 9, ty: 11, remaining: 1 },
  { id: 'm5_survivor_2', kind: 'survivor_raft', tx: 15, ty: 12, remaining: 1 },
];

export const MISSION5_CAMP_TILE = { tx: 8, ty: 5 };
export const MISSION5_DOCK_TILE = { tx: 19, ty: 7 };
export const MISSION5_OHIO_START_TILE = { tx: 2, ty: 11 };
export const MISSION5_OHIO_GOAL_TILE = { tx: 19, ty: 10 };
export const MISSION5_LUZZU_SPAWN_TILE = { tx: 5, ty: 10 };
export const MISSION5_TOTAL_SURVIVORS = 2;
