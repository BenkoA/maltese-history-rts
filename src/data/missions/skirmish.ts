import type { ResourceNodeKind, TileKind } from '../../types/game';

export const SKIRMISH_MISSION_ID = 99;

export interface SkirmishNodeSpawn {
  id: string;
  kind: ResourceNodeKind;
  tx: number;
  ty: number;
  remaining: number;
}

export function createSkirmishGrid(): TileKind[][] {
  const grid: TileKind[][] = [];
  for (let y = 0; y < 16; y++) {
    const row: TileKind[] = [];
    for (let x = 0; x < 24; x++) {
      let tile: TileKind = 'grass';
      if (y >= 13 || (x >= 20 && y >= 5)) {
        tile = 'water';
      } else if (y === 12 || (x === 19 && y >= 5)) {
        tile = 'sand';
      }

      if (x >= 5 && x <= 12 && y >= 4 && y <= 8) {
        tile = 'plateau';
      }

      if (y <= 1 && x <= 10) {
        tile = 'cliff';
      }
      row.push(tile);
    }
    grid.push(row);
  }
  return grid;
}

export const SKIRMISH_NODES: SkirmishNodeSpawn[] = [
  { id: 'sk_quarry_1', kind: 'quarry', tx: 5, ty: 7, remaining: 500 },
  { id: 'sk_quarry_2', kind: 'quarry', tx: 13, ty: 4, remaining: 500 },
  { id: 'sk_olive_1', kind: 'olive_tree', tx: 4, ty: 4, remaining: 320 },
  { id: 'sk_olive_2', kind: 'olive_tree', tx: 11, ty: 9, remaining: 320 },
  { id: 'sk_patata_1', kind: 'patata', tx: 6, ty: 9, remaining: 240 },
  { id: 'sk_frawli_1', kind: 'frawli', tx: 12, ty: 5, remaining: 3 },
  { id: 'sk_salini_1', kind: 'salini', tx: 14, ty: 12, remaining: 260 },
  { id: 'sk_fish_1', kind: 'fish_shoal', tx: 9, ty: 14, remaining: 400 },
  { id: 'sk_fish_2', kind: 'fish_shoal', tx: 17, ty: 14, remaining: 400 },
];

export const SKIRMISH_CAMP_TILE = { tx: 8, ty: 6 };
export const SKIRMISH_LUZZU_SPAWN_TILE = { tx: 7, ty: 14 };
