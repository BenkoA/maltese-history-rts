import type { TileKind } from '../types/game';

export interface GridPoint {
  tx: number;
  ty: number;
}

export type PathDomain = 'land' | 'water';

interface AStarNode {
  tx: number;
  ty: number;
  g: number;
  f: number;
  parent: AStarNode | null;
}

export class GridPathfinder {
  private readonly rows: number;
  private readonly cols: number;
  private readonly grid: TileKind[][];
  private readonly blockedLandTiles = new Set<string>();

  constructor(grid: TileKind[][]) {
    this.grid = grid;
    this.rows = grid.length;
    this.cols = grid[0]?.length ?? 0;
  }

  public setBlockedTile(tx: number, ty: number, blocked: boolean): void {
    const key = `${tx},${ty}`;
    if (blocked) {
      this.blockedLandTiles.add(key);
    } else {
      this.blockedLandTiles.delete(key);
    }
  }

  public isTraversable(tx: number, ty: number, domain: PathDomain): boolean {
    if (tx < 0 || ty < 0 || tx >= this.cols || ty >= this.rows) return false;
    const tile = this.grid[ty][tx];
    if (domain === 'water') {
      return tile === 'water';
    }
    if (tile === 'water' || tile === 'cliff') return false;
    return !this.blockedLandTiles.has(`${tx},${ty}`);
  }

  public findNearestTraversable(tx: number, ty: number, domain: PathDomain): GridPoint | null {
    if (this.isTraversable(tx, ty, domain)) return { tx, ty };
    for (let radius = 1; radius <= 5; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = tx + dx;
          const ny = ty + dy;
          if (this.isTraversable(nx, ny, domain)) {
            return { tx: nx, ty: ny };
          }
        }
      }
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

    if (start.tx === target.tx && start.ty === target.ty) {
      return [];
    }

    const open: AStarNode[] = [
      {
        tx: start.tx,
        ty: start.ty,
        g: 0,
        f: this.heuristic(start.tx, start.ty, target.tx, target.ty),
        parent: null,
      },
    ];
    const bestG = new Map<string, number>();
    bestG.set(`${start.tx},${start.ty}`, 0);
    const closed = new Set<string>();

    const dirs = [
      { dx: 1, dy: 0, cost: 1 },
      { dx: -1, dy: 0, cost: 1 },
      { dx: 0, dy: 1, cost: 1 },
      { dx: 0, dy: -1, cost: 1 },
      { dx: 1, dy: 1, cost: 1.41 },
      { dx: -1, dy: 1, cost: 1.41 },
      { dx: 1, dy: -1, cost: 1.41 },
      { dx: -1, dy: -1, cost: 1.41 },
    ];

    while (open.length > 0) {
      open.sort((a, b) => a.f - b.f);
      const current = open.shift()!;
      const curKey = `${current.tx},${current.ty}`;

      if (current.tx === target.tx && current.ty === target.ty) {
        const path: GridPoint[] = [];
        let node: AStarNode | null = current;
        while (node && !(node.tx === start.tx && node.ty === start.ty)) {
          path.push({ tx: node.tx, ty: node.ty });
          node = node.parent;
        }
        path.reverse();
        return path;
      }

      closed.add(curKey);

      for (const d of dirs) {
        const nx = current.tx + d.dx;
        const ny = current.ty + d.dy;
        const nKey = `${nx},${ny}`;
        if (closed.has(nKey)) continue;
        if (!this.isTraversable(nx, ny, domain)) continue;

        // Prevent corner clipping on diagonal steps
        if (d.dx !== 0 && d.dy !== 0) {
          if (
            !this.isTraversable(current.tx + d.dx, current.ty, domain) ||
            !this.isTraversable(current.tx, current.ty + d.dy, domain)
          ) {
            continue;
          }
        }

        const tentativeG = current.g + d.cost;
        const prevBest = bestG.get(nKey);
        if (prevBest === undefined || tentativeG < prevBest) {
          bestG.set(nKey, tentativeG);
          open.push({
            tx: nx,
            ty: ny,
            g: tentativeG,
            f: tentativeG + this.heuristic(nx, ny, target.tx, target.ty),
            parent: current,
          });
        }
      }
    }

    return [];
  }

  private heuristic(x1: number, y1: number, x2: number, y2: number): number {
    return Math.hypot(x2 - x1, y2 - y1);
  }
}
