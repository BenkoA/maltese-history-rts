import type { ResourceNodeKind, TileKind } from '../../types/game';

export interface Mission7NodeSpawn {
  id: string;
  kind: ResourceNodeKind;
  tx: number;
  ty: number;
  remaining: number;
}

export const MISSION7_COLS = 24;
export const MISSION7_ROWS = 16;

/**
 * Generates Chapter 7 ("870 AD: Arab-Era Farming & Irrigation") in Gozo's terraced valleys:
 * - Fertile central valley with coastal sea along the south/east
 * - Limestone terraces and olive/carob groves
 */
export function createMission7Grid(): TileKind[][] {
  const grid: TileKind[][] = [];
  for (let y = 0; y < MISSION7_ROWS; y++) {
    const row: TileKind[] = [];
    for (let x = 0; x < MISSION7_COLS; x++) {
      let tile: TileKind = 'grass';
      if (y >= 13 || (x >= 20 && y >= 8)) {
        tile = 'water';
      } else if (y === 12 || (x === 19 && y >= 8)) {
        tile = 'sand';
      }
      if ((y <= 1 && x <= 8) || (x === 0 && y <= 5)) {
        tile = 'cliff';
      }
      if (x >= 6 && x <= 11 && y >= 4 && y <= 8) {
        tile = 'plateau';
      }
      row.push(tile);
    }
    grid.push(row);
  }
  return grid;
}

export const MISSION7_NODES: Mission7NodeSpawn[] = [
  { id: 'm7_quarry_1', kind: 'quarry', tx: 6, ty: 8, remaining: 350 },
  { id: 'm7_quarry_2', kind: 'quarry', tx: 14, ty: 7, remaining: 350 },
  { id: 'm7_olive_1', kind: 'olive_tree', tx: 9, ty: 4, remaining: 260 },
  { id: 'm7_olive_2', kind: 'olive_tree', tx: 13, ty: 4, remaining: 260 },
  { id: 'm7_patata_1', kind: 'patata', tx: 11, ty: 8, remaining: 240 },
  { id: 'm7_frawli_1', kind: 'frawli', tx: 5, ty: 5, remaining: 3 },
  { id: 'm7_salini_1', kind: 'salini', tx: 14, ty: 12, remaining: 240 },
  { id: 'm7_fish_1', kind: 'fish_shoal', tx: 10, ty: 14, remaining: 300 },
];

export const MISSION7_CAMP_TILE = { tx: 8, ty: 6 };
export const MISSION7_LUZZU_SPAWN_TILE = { tx: 8, ty: 14 };
export const MISSION7_PROVISIONS_GOAL = 120;
export const MISSION7_WALLS_GOAL = 4;
