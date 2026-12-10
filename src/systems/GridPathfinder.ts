import { TERRAIN } from '../data/terrain';
import type { TileKind } from '../types/game';

export interface GridPoint {
  tx: number;
  ty: number;
}

export type PathDomain = 'land' | 'water';

const DIRS = [
  { dx: 1, dy: 0, cost: 1 },
  { dx: -1, dy: 0, cost: 1 },
  { dx: 0, dy: 1, cost: 1 },
  { dx: 0, dy: -1, cost: 1 },
  { dx: 1, dy: 1, cost: 1.41 },
  { dx: -1, dy: 1, cost: 1.41 },
  { dx: 1, dy: -1, cost: 1.41 },
  { dx: -1, dy: -1, cost: 1.41 },
];

/** Binary min-heap of (priority, node index) pairs; duplicates allowed (lazy deletion). */
class MinHeap {
  private keys: number[] = [];
  private vals: number[] = [];

  get size(): number {
    return this.keys.length;
  }

  push(key: number, val: number): void {
    const k = this.keys;
    const v = this.vals;
    k.push(key);
    v.push(val);
    let i = k.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= k[i]) break;
      [k[p], k[i]] = [k[i], k[p]];
      [v[p], v[i]] = [v[i], v[p]];
      i = p;
    }
  }

  pop(): number {
    const k = this.keys;
    const v = this.vals;
    const top = v[0];
    const lastK = k.pop()!;
    const lastV = v.pop()!;
    if (k.length > 0) {
      k[0] = lastK;
      v[0] = lastV;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < k.length && k[l] < k[m]) m = l;
        if (r < k.length && k[r] < k[m]) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]];
        [v[m], v[i]] = [v[i], v[m]];
        i = m;
      }
    }
    return top;
  }
}

/**
 * Weighted A* over a per-mission tile grid. Land movement cost depends on terrain
 * (see src/data/terrain.ts): wied valleys are fast, garigue/sand/salt pans are slow,
 * cliffs and sea are impassable for land units; only open sea is passable for luzzu.
 */
export class GridPathfinder {
  public readonly rows: number;
  public readonly cols: number;
  private readonly grid: TileKind[][];
  private readonly blocked: Uint8Array;
  private readonly g: Float32Array;
  private readonly parent: Int32Array;
  private readonly seen: Uint32Array; // search-id stamp: g/parent valid this search
  private readonly closed: Uint32Array;
  private searchId = 0;

  constructor(grid: TileKind[][]) {
    this.grid = grid;
    this.rows = grid.length;
    this.cols = grid[0]?.length ?? 0;
    const n = this.rows * this.cols;
    this.blocked = new Uint8Array(n);
    this.g = new Float32Array(n);
    this.parent = new Int32Array(n);
    this.seen = new Uint32Array(n);
    this.closed = new Uint32Array(n);
  }

  public setBlockedTile(tx: number, ty: number, blocked: boolean): void {
    if (!this.inBounds(tx, ty)) return;
    this.blocked[ty * this.cols + tx] = blocked ? 1 : 0;
  }

  public inBounds(tx: number, ty: number): boolean {
    return tx >= 0 && ty >= 0 && tx < this.cols && ty < this.rows;
  }

  public getTile(tx: number, ty: number): TileKind | null {
    return this.inBounds(tx, ty) ? this.grid[ty][tx] : null;
  }

  /** Per-terrain land movement cost multiplier (1 = baseline). */
  public getMoveCost(tx: number, ty: number): number {
    const tile = this.getTile(tx, ty);
    return tile ? TERRAIN[tile].moveCost : 99;
  }

  /** Can a building go here? (land, buildable terrain, not blocked) */
  public isBuildable(tx: number, ty: number): boolean {
    const tile = this.getTile(tx, ty);
    if (!tile) return false;
    return TERRAIN[tile].buildable && this.blocked[ty * this.cols + tx] === 0;
  }

  public isTraversable(tx: number, ty: number, domain: PathDomain): boolean {
    if (!this.inBounds(tx, ty)) return false;
    const tile = this.grid[ty][tx];
    if (domain === 'water') {
      return tile === 'water';
    }
    if (!TERRAIN[tile].walkable) return false;
    return this.blocked[ty * this.cols + tx] === 0;
  }

  public findNearestTraversable(
    tx: number,
    ty: number,
    domain: PathDomain,
    maxRadius = 8,
  ): GridPoint | null {
    if (this.isTraversable(tx, ty, domain)) return { tx, ty };
    for (let radius = 1; radius <= maxRadius; radius++) {
      let best: GridPoint | null = null;
      let bestD = Infinity;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
          const nx = tx + dx;
          const ny = ty + dy;
          if (this.isTraversable(nx, ny, domain)) {
            const d = dx * dx + dy * dy;
            if (d < bestD) {
              bestD = d;
              best = { tx: nx, ty: ny };
            }
          }
        }
      }
      if (best) return best;
    }
    return null;
  }

  public findPath(
    start: GridPoint,
    goal: GridPoint,
    domain: PathDomain,
    allowAdjacentGoal = true,
  ): GridPoint[] {
    let target = goal;
    if (!this.isTraversable(goal.tx, goal.ty, domain)) {
      if (!allowAdjacentGoal) return [];
      const nearest = this.findNearestTraversable(goal.tx, goal.ty, domain);
      if (!nearest) return [];
      target = nearest;
    }
    if (!this.inBounds(start.tx, start.ty)) return [];
    if (start.tx === target.tx && start.ty === target.ty) return [];

    const cols = this.cols;
    this.searchId++;
    const sid = this.searchId;
    const startIdx = start.ty * cols + start.tx;
    const goalIdx = target.ty * cols + target.tx;
    const heap = new MinHeap();

    this.g[startIdx] = 0;
    this.parent[startIdx] = -1;
    this.seen[startIdx] = sid;
    heap.push(this.heuristic(start.tx, start.ty, target.tx, target.ty), startIdx);

    while (heap.size > 0) {
      const cur = heap.pop();
      if (this.closed[cur] === sid) continue;
      this.closed[cur] = sid;

      if (cur === goalIdx) {
        const path: GridPoint[] = [];
        let n = cur;
        while (n !== -1 && n !== startIdx) {
          path.push({ tx: n % cols, ty: Math.floor(n / cols) });
          n = this.parent[n];
        }
        path.reverse();
        return path;
      }

      const cx = cur % cols;
      const cy = (cur - cx) / cols;
      for (const d of DIRS) {
        const nx = cx + d.dx;
        const ny = cy + d.dy;
        if (!this.isTraversable(nx, ny, domain)) continue;
        const nIdx = ny * cols + nx;
        if (this.closed[nIdx] === sid) continue;

        // Prevent corner clipping on diagonal steps
        if (d.dx !== 0 && d.dy !== 0) {
          if (
            !this.isTraversable(cx + d.dx, cy, domain) ||
            !this.isTraversable(cx, cy + d.dy, domain)
          ) {
            continue;
          }
        }

        const terrainCost = domain === 'land' ? this.getMoveCost(nx, ny) : 1;
        const tentativeG = this.g[cur] + d.cost * terrainCost;
        if (this.seen[nIdx] !== sid || tentativeG < this.g[nIdx]) {
          this.seen[nIdx] = sid;
          this.g[nIdx] = tentativeG;
          this.parent[nIdx] = cur;
          heap.push(tentativeG + this.heuristic(nx, ny, target.tx, target.ty), nIdx);
        }
      }
    }

    return [];
  }

  private heuristic(x1: number, y1: number, x2: number, y2: number): number {
    // Admissible: the cheapest terrain (wied) costs 0.85 per step.
    return Math.hypot(x2 - x1, y2 - y1) * 0.85;
  }
}
