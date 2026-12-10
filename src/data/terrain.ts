import type { TileKind } from '../types/game';

export interface TerrainInfo {
  label: string;
  /** Base fill colour (also used by the minimap and procedural tile textures). */
  color: number;
  /** Land pathing cost multiplier (A*). Ignored for impassable tiles. */
  moveCost: number;
  /** Can land units walk here? */
  walkable: boolean;
  /** Can buildings be placed here? */
  buildable: boolean;
  /** Only luzzu / ships may sail here. */
  sea: boolean;
}

export const TERRAIN: Record<TileKind, TerrainInfo> = {
  plateau: { label: 'Limestone plateau', color: 0xc9b676, moveCost: 1.0, walkable: true, buildable: true, sea: false },
  globigerina: { label: 'Globigerina limestone', color: 0xd6bf82, moveCost: 1.0, walkable: true, buildable: true, sea: false },
  coralline: { label: 'Coralline limestone', color: 0xb5ab8c, moveCost: 1.15, walkable: true, buildable: true, sea: false },
  garigue: { label: 'Garigue scrub', color: 0x7f9a52, moveCost: 1.35, walkable: true, buildable: true, sea: false },
  grass: { label: 'Garigue scrub', color: 0x7f9a52, moveCost: 1.35, walkable: true, buildable: true, sea: false },
  terraced: { label: 'Terraced fields', color: 0x93a85a, moveCost: 1.2, walkable: true, buildable: true, sea: false },
  wied: { label: 'Wied (valley)', color: 0x6f8b4a, moveCost: 0.85, walkable: true, buildable: false, sea: false },
  cliff: { label: 'Cliffs', color: 0x78716c, moveCost: 99, walkable: false, buildable: false, sea: false },
  sand: { label: 'Sand bay', color: 0xeedbab, moveCost: 1.5, walkable: true, buildable: false, sea: false },
  salt_pan: { label: 'Salt pans (Salini)', color: 0xe6e8de, moveCost: 1.6, walkable: true, buildable: false, sea: false },
  water: { label: 'Sea', color: 0x166996, moveCost: 99, walkable: false, buildable: false, sea: true },
  temple_pad: { label: 'Temple pad', color: 0xd4b678, moveCost: 1.0, walkable: true, buildable: true, sea: false },
};

export const TILE_KINDS = Object.keys(TERRAIN) as TileKind[];
