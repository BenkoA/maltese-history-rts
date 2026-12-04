import type { ResourceNodeKind, TileKind } from '../../types/game';

export interface Mission4NodeSpawn {
  id: string;
  kind: ResourceNodeKind;
  tx: number;
  ty: number;
  remaining: number;
}

export const MISSION4_COLS = 24;
export const MISSION4_ROWS = 16;

/**
 * Generates Mission 4 ("1798–1800: The Maltese Insurrection"):
 * - Countryside Battaglioni plateau & terraced hills surrounding the eastern perimeter
 * - Coastal cliffs & sea where Torri signal towers watch the horizon
 */
export function createMission4Grid(): TileKind[][] {
  const grid: TileKind[][] = [];
  for (let y = 0; y < MISSION4_ROWS; y++) {
    const row: TileKind[] = [];
    for (let x = 0; x < MISSION4_COLS; x++) {
      let tile: TileKind = 'grass';

      if (y >= 13 || (x >= 21 && y >= 4)) {
        tile = 'water';
      } else if (y === 12 || (x === 20 && y >= 4)) {
        tile = 'sand';
      }

      // Countryside Battaglioni ridge
      if (x >= 4 && x <= 10 && y >= 4 && y <= 8) {
        tile = 'plateau';
      }

      if ((x === 14 && (y === 2 || y === 3 || y === 9 || y === 10)) || (y === 1 && x <= 9)) {
        tile = 'cliff';
      }

      row.push(tile);
    }
    grid.push(row);
  }
  return grid;
}

export const MISSION4_NODES: Mission4NodeSpawn[] = [
  { id: 'm4_quarry_1', kind: 'quarry', tx: 4, ty: 6, remaining: 420 },
  { id: 'm4_quarry_2', kind: 'quarry', tx: 11, ty: 3, remaining: 420 },
  { id: 'm4_olive_1', kind: 'olive_tree', tx: 3, ty: 3, remaining: 260 },
  { id: 'm4_olive_2', kind: 'olive_tree', tx: 9, ty: 9, remaining: 260 },
  { id: 'm4_salini_1', kind: 'salini', tx: 12, ty: 12, remaining: 220 },
  { id: 'm4_fish_1', kind: 'fish_shoal', tx: 8, ty: 14, remaining: 300 },
  { id: 'm4_fish_2', kind: 'fish_shoal', tx: 16, ty: 14, remaining: 300 },
];

export const MISSION4_CAMP_TILE = { tx: 6, ty: 6 };
export const MISSION4_LUZZU_SPAWN_TILE = { tx: 6, ty: 14 };
export const MISSION4_TORRI_GOAL = 3;
export const MISSION4_BATTAGLIONI_GOAL = 6;
