import type { ResourceNodeKind, TileKind } from '../../types/game';

export interface Mission8NodeSpawn {
  id: string;
  kind: ResourceNodeKind;
  tx: number;
  ty: number;
  remaining: number;
}

export const MISSION8_COLS = 24;
export const MISSION8_ROWS = 16;

/**
 * Generates Chapter 8 ("1566 AD: Founding Valletta") on Mount Sciberras Peninsula:
 * - Peninsula surrounded by Marsamxett (north) and Grand Harbour (south/east)
 * - Limestone plateau for building Valletta's bastions, Torri watchtowers, and Pastizzerija
 */
export function createMission8Grid(): TileKind[][] {
  const grid: TileKind[][] = [];
  for (let y = 0; y < MISSION8_ROWS; y++) {
    const row: TileKind[] = [];
    for (let x = 0; x < MISSION8_COLS; x++) {
      let tile: TileKind = 'grass';
      if (y <= 2 || y >= 13 || x >= 19) {
        tile = 'water';
      } else if (y === 3 || y === 12 || x === 18) {
        tile = 'sand';
      }
      if (x >= 5 && x <= 14 && y >= 5 && y <= 10) {
        tile = 'plateau';
      }
      row.push(tile);
    }
    grid.push(row);
  }
  return grid;
}

export const MISSION8_NODES: Mission8NodeSpawn[] = [
  { id: 'm8_quarry_1', kind: 'quarry', tx: 7, ty: 9, remaining: 420 },
  { id: 'm8_quarry_2', kind: 'quarry', tx: 13, ty: 8, remaining: 420 },
  { id: 'm8_olive_1', kind: 'olive_tree', tx: 6, ty: 6, remaining: 280 },
  { id: 'm8_olive_2', kind: 'olive_tree', tx: 12, ty: 6, remaining: 280 },
  { id: 'm8_patata_1', kind: 'patata', tx: 10, ty: 10, remaining: 240 },
  { id: 'm8_fish_1', kind: 'fish_shoal', tx: 15, ty: 14, remaining: 300 },
];

export const MISSION8_CAMP_TILE = { tx: 9, ty: 7 };
export const MISSION8_LUZZU_SPAWN_TILE = { tx: 12, ty: 14 };
export const MISSION8_WALLS_GOAL = 4;
export const MISSION8_TORRI_GOAL = 2;
