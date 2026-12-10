import type {
  MapDef,
  MapNodeSpawn,
  ResourceNodeKind,
  ResourceTier,
  TileKind,
  TilePoint,
} from '../../types/game';
import { RAW_MAPS } from './mapData.generated';

const CHAR_TO_TILE: Record<string, TileKind> = {
  w: 'water',
  p: 'plateau',
  g: 'globigerina',
  c: 'coralline',
  s: 'garigue',
  t: 'terraced',
  v: 'wied',
  k: 'cliff',
  a: 'sand',
  l: 'salt_pan',
  e: 'temple_pad',
};

const cache = new Map<number, MapDef>();

/** Returns the (cached) MapDef for a mission id (1-8) or the skirmish id (99). */
export function getMapDef(missionId: number): MapDef {
  const hit = cache.get(missionId);
  if (hit) return hit;
  const raw = RAW_MAPS[missionId] ?? RAW_MAPS[1];
  const tiles: TileKind[][] = raw.tiles.map((row) =>
    Array.from(row).map((ch) => CHAR_TO_TILE[ch] ?? 'garigue'),
  );
  const spawns: Record<string, TilePoint> = {};
  for (const [k, v] of Object.entries(raw.spawns)) {
    spawns[k] = { tx: v[0], ty: v[1] };
  }
  const def: MapDef = {
    id: raw.id,
    name: raw.name,
    cols: raw.cols,
    rows: raw.rows,
    tiles,
    resourceNodes: raw.nodes.map(
      ([id, kind, tx, ty, remaining, tier]): MapNodeSpawn => ({
        id,
        kind: kind as ResourceNodeKind,
        tx,
        ty,
        remaining,
        tier: tier as ResourceTier,
      }),
    ),
    spawns,
    landmarks: raw.landmarks.map(([tx, ty, label]) => ({ tx, ty, label })),
    decor: raw.decor.map(([kind, tx, ty]) => ({ kind, tx, ty })),
  };
  cache.set(missionId, def);
  return def;
}

/** Looks up a named spawn anchor, throwing a clear error for authoring mistakes. */
export function mapSpawn(map: MapDef, name: string): TilePoint {
  const p = map.spawns[name];
  if (!p) throw new Error(`Map ${map.id} has no spawn named "${name}"`);
  return p;
}
