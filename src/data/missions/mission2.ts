import type { ResourceNodeKind, TileKind } from '../../types/game';

export interface Mission2NodeSpawn {
  id: string;
  kind: ResourceNodeKind;
  tx: number;
  ty: number;
  remaining: number;
}

export const MISSION2_COLS = 24;
export const MISSION2_ROWS = 16;

/**
 * Generates Mission 2 ("218 BC: The Siege of Melite") tile grid:
 * - High rocky Mdina / Rabat plateau in the northwest/center (`plateau` tiles grant +35% combat bonus)
 * - Coastal landing beaches (`sand`) and Mediterranean Sea (`water`) in the south/east
 * - Rocky cliffs guarding the northern approach
 */
export function createMission2Grid(): TileKind[][] {
  const grid: TileKind[][] = [];
  for (let y = 0; y < MISSION2_ROWS; y++) {
    const row: TileKind[] = [];
    for (let x = 0; x < MISSION2_COLS; x++) {
      let tile: TileKind = 'grass';

      // Southern & Eastern Mediterranean landing coast
      if (y >= 13 || (x >= 20 && y >= 6)) {
        tile = 'water';
      } else if (y === 12 || (x === 19 && y >= 6)) {
        tile = 'sand';
      }

      // Mdina / Melite High Plateau (elevation advantage)
      if (x >= 3 && x <= 11 && y >= 2 && y <= 8) {
        tile = 'plateau';
      }

      // Cliff walls bordering the plateau (with two strategic passes)
      if (
        (x === 12 && (y === 2 || y === 3 || y === 7 || y === 8)) ||
        (y === 9 && (x === 3 || x === 4 || x === 8 || x === 9 || x === 10))
      ) {
        tile = 'cliff';
      }

      row.push(tile);
    }
    grid.push(row);
  }
  return grid;
}

export const MISSION2_NODES: Mission2NodeSpawn[] = [
  { id: 'm2_quarry_1', kind: 'quarry', tx: 5, ty: 7, remaining: 400 },
  { id: 'm2_quarry_2', kind: 'quarry', tx: 10, ty: 4, remaining: 400 },
  { id: 'm2_olive_1', kind: 'olive_tree', tx: 4, ty: 3, remaining: 240 },
  { id: 'm2_olive_2', kind: 'olive_tree', tx: 14, ty: 6, remaining: 240 },
  { id: 'm2_fish_1', kind: 'fish_shoal', tx: 10, ty: 14, remaining: 300 },
  { id: 'm2_fish_2', kind: 'fish_shoal', tx: 21, ty: 10, remaining: 300 },
];

export const MISSION2_CITADEL_TILE = { tx: 7, ty: 5 };
export const MISSION2_LUZZU_SPAWN_TILE = { tx: 8, ty: 14 };
export const MISSION2_TRUCE_SECONDS_EXPLORER = 120;
export const MISSION2_TRUCE_SECONDS_COMMANDER = 150;
