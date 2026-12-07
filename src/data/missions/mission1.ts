import type { ResourceNodeKind, TileKind } from '../../types/game';

export interface Mission1NodeSpawn {
  id: string;
  kind: ResourceNodeKind;
  tx: number;
  ty: number;
  remaining: number;
}

export const MISSION1_COLS = 24;
export const MISSION1_ROWS = 16;

/**
 * Generates the Mission 1 ("3600 BC: The Megalith Builders") tile grid:
 * - Southern/eastern coastline with turquoise Mediterranean water for the Luzzu
 * - Rocky cliffs along the northwest ridge
 * - Sunlit Megalithic Temple pad at the center-east plateau
 */
export function createMission1Grid(): TileKind[][] {
  const grid: TileKind[][] = [];
  for (let y = 0; y < MISSION1_ROWS; y++) {
    const row: TileKind[] = [];
    for (let x = 0; x < MISSION1_COLS; x++) {
      let tile: TileKind = 'grass';

      // Southern & Eastern Mediterranean Sea
      if (y >= 12 || (x >= 20 && y >= 7)) {
        tile = 'water';
      } else if (y === 11 || (x === 19 && y >= 7)) {
        tile = 'sand';
      }

      // Northwest limestone cliff ridge (impassable)
      if ((y <= 1 && x <= 10) || (x === 0 && y <= 6) || (x === 8 && y >= 2 && y <= 4)) {
        tile = 'cliff';
      }

      // Megalithic Temple sacred terrace pad (center-right)
      if (x >= 13 && x <= 15 && y >= 4 && y <= 6) {
        tile = 'temple_pad';
      }

      row.push(tile);
    }
    grid.push(row);
  }
  return grid;
}

export const MISSION1_NODES: Mission1NodeSpawn[] = [
  // Accessible Globigerina limestone quarries near starting camp
  { id: 'quarry_1', kind: 'quarry', tx: 6, ty: 7, remaining: 350 },
  { id: 'quarry_2', kind: 'quarry', tx: 10, ty: 8, remaining: 350 },
  { id: 'quarry_3', kind: 'quarry', tx: 16, ty: 8, remaining: 350 },

  // Scarce carob & olive trees for timber
  { id: 'olive_1', kind: 'olive_tree', tx: 4, ty: 4, remaining: 220 },
  { id: 'olive_2', kind: 'olive_tree', tx: 11, ty: 3, remaining: 220 },
  { id: 'olive_3', kind: 'olive_tree', tx: 17, ty: 3, remaining: 220 },
  { id: 'frawli_1', kind: 'frawli', tx: 7, ty: 9, remaining: 3 },

  // Coastal fish shoals for the Luzzu boat
  { id: 'fish_1', kind: 'fish_shoal', tx: 8, ty: 13, remaining: 300 },
  { id: 'fish_2', kind: 'fish_shoal', tx: 16, ty: 13, remaining: 300 },
  { id: 'fish_3', kind: 'fish_shoal', tx: 21, ty: 10, remaining: 300 },
];

export const MISSION1_CAMP_TILE = { tx: 4, ty: 7 };
export const MISSION1_TEMPLE_TILE = { tx: 14, ty: 5 };
export const MISSION1_LUZZU_SPAWN_TILE = { tx: 6, ty: 13 };
