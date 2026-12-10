import Phaser from 'phaser';
import { ATLAS_IMAGE_PATH, ATLAS_JSON_PATH, ATLAS_KEY, FRAME_KEYS, TILE_SIZE } from '../config/gameConfig';
import { TERRAIN } from '../data/terrain';
import type { TileKind } from '../types/game';

export const TILE_VARIANTS = 3;

/** Texture key of the procedural fallback tile (kind, variant). */
export function tileTextureKey(kind: TileKind, variant: number): string {
  return `tex_tile_${kind === 'grass' ? 'garigue' : kind}_${variant % TILE_VARIANTS}`;
}

/** Resolves a terrain tile to the atlas frame (`tiles/<kind>`) when packed, else the procedural fallback. */
export function resolveTileTexture(
  scene: Phaser.Scene,
  kind: TileKind,
  variant: number,
): { key: string; frame?: string } {
  return resolveSpriteTexture(scene, `tiles/${kind}`, tileTextureKey(kind, variant));
}

export function resolveSpriteTexture(
  scene: Phaser.Scene,
  frameKey: string,
  fallbackKey: string,
): { key: string; frame?: string } {
  if (scene.textures.exists(ATLAS_KEY)) {
    const atlas = scene.textures.get(ATLAS_KEY);
    if (atlas.has(frameKey)) {
      return { key: ATLAS_KEY, frame: frameKey };
    }
  }
  return { key: fallbackKey };
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public preload(): void {
    // Procedural fallbacks are always ready; atlas is loaded in create() only if present
  }

  public async create(): Promise<void> {
    this.createProceduralFallbacks();
    await this.tryLoadOptionalAtlas();
    this.scene.start('ArchipelagoMapScene');
  }

  private async tryLoadOptionalAtlas(): Promise<void> {
    try {
      const res = await fetch(ATLAS_JSON_PATH);
      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok || !contentType.includes('application/json')) {
        return;
      }
      const json = (await res.json()) as { frames?: Record<string, unknown> };
      if (!json || typeof json !== 'object' || !json.frames) {
        return;
      }
      await new Promise<void>((resolve) => {
        this.load.once(Phaser.Loader.Events.COMPLETE, () => resolve());
        this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, () => resolve());
        this.load.atlas(ATLAS_KEY, ATLAS_IMAGE_PATH, json);
        this.load.start();
      });
    } catch {
      // No packed atlas yet; procedural textures remain active
    }
  }

  private createProceduralFallbacks(): void {
    this.makeTerrainTextures();
    this.makeBuilderTexture();
    this.makeLuzzuTexture();
    this.makeMilitiaTexture();
    this.makeRaiderTexture();
    this.makeConvoyTexture();
    this.makeQuarryTexture();
    this.makeOliveTreeTexture();
    this.makeFishShoalTexture();
    this.makeSurvivorRaftTexture();
    this.makeCampTexture();
    this.makePastizzerijaTexture();
    this.makeRubbleWallTexture();
    this.makeTorriTexture();
    this.makeBirTexture();
    this.makeSaliniTexture();
    this.makeFrawliTexture();
    this.makePatataTexture();
    this.makePrehistoricCampTexture();
    this.makeRaider1942Texture();
    this.makeTempleTexture();
    this.makeMeliteCitadelTexture();
    this.makePointerTexture();
  }

  /** Procedural terrain tiles (3 variants each) — used whenever the atlas lacks `tiles/<kind>` frames. */
  private makeTerrainTextures(): void {
    const kinds: TileKind[] = [
      'plateau', 'globigerina', 'coralline', 'garigue', 'terraced', 'wied',
      'cliff', 'sand', 'salt_pan', 'water', 'temple_pad',
    ];
    const S = TILE_SIZE;
    const rnd = (seed: number): (() => number) => {
      let a = seed * 2654435761 + 1013904223;
      return () => {
        a = (a * 1664525 + 1013904223) >>> 0;
        return a / 4294967296;
      };
    };
    for (const kind of kinds) {
      for (let v = 0; v < TILE_VARIANTS; v++) {
        const key = tileTextureKey(kind, v);
        if (this.textures.exists(key)) continue;
        const r = rnd(kind.length * 977 + v * 131 + kind.charCodeAt(0));
        const g = this.add.graphics();
        const base = TERRAIN[kind].color;
        g.fillStyle(base, 1);
        g.fillRect(0, 0, S, S);
        switch (kind) {
          case 'plateau':
            // ashlar-cut Globigerina blocks
            g.lineStyle(1, 0x9a8a52, 0.35);
            g.lineBetween(0, 16, S, 16);
            g.lineBetween(0, 32, S, 32);
            g.lineBetween(12 + v * 6, 0, 12 + v * 6, 16);
            g.lineBetween(30 - v * 5, 16, 30 - v * 5, 32);
            g.lineBetween(18 + v * 4, 32, 18 + v * 4, S);
            g.fillStyle(0xe4d49a, 0.35);
            for (let i = 0; i < 5; i++) g.fillCircle(r() * S, r() * S, 1.5);
            break;
          case 'globigerina':
            g.fillStyle(0xe6d29a, 0.5);
            for (let i = 0; i < 9; i++) g.fillCircle(r() * S, r() * S, 1 + r() * 2);
            g.fillStyle(0xb99d5a, 0.28);
            for (let i = 0; i < 6; i++) g.fillCircle(r() * S, r() * S, 1 + r() * 1.5);
            break;
          case 'coralline':
            g.fillStyle(0x8f866a, 0.35);
            for (let i = 0; i < 7; i++) g.fillEllipse(r() * S, r() * S, 3 + r() * 5, 2 + r() * 3);
            g.lineStyle(1, 0x7a7158, 0.35);
            g.lineBetween(r() * S, r() * S, r() * S, r() * S);
            break;
          case 'garigue':
            g.fillStyle(0x5f7d3a, 0.75);
            for (let i = 0; i < 6; i++) g.fillCircle(4 + r() * (S - 8), 4 + r() * (S - 8), 3 + r() * 4);
            g.fillStyle(0xc9b6d8, 0.9);
            for (let i = 0; i < 3; i++) g.fillCircle(r() * S, r() * S, 1.4);
            g.fillStyle(0xe8d46a, 0.9);
            g.fillCircle(r() * S, r() * S, 1.2);
            break;
          case 'terraced':
            for (let i = 0; i < 3; i++) {
              const y = 4 + i * 16 + v * 2;
              g.fillStyle(0x6a6a52, 0.7);
              g.fillRect(0, y, S, 3);
              g.fillStyle(0xb7a56a, 0.4);
              g.fillRect(0, y + 3, S, 2);
              g.fillStyle(0x7e9a45, 0.5);
              for (let j = 0; j < 5; j++) g.fillRect(2 + j * 9 + r() * 3, y + 7 + r() * 4, 3, 2);
            }
            break;
          case 'wied':
            g.fillStyle(0x547238, 0.75);
            g.fillRect(0, 12 + v * 3, S, 22);
            g.fillStyle(0xcdbb8c, 0.5);
            for (let i = 0; i < 6; i++) g.fillCircle(r() * S, 18 + r() * 14, 1.4);
            g.fillStyle(0xd68fb3, 0.9);
            g.fillCircle(r() * S, 14 + r() * 18, 1.5);
            break;
          case 'cliff':
            g.fillStyle(0x57534e, 0.55);
            g.fillRect(4, S - 12, S - 8, 8);
            g.fillStyle(0xa8a29e, 0.4);
            g.fillRect(6, 6, S - 16, 6);
            g.lineStyle(1.5, 0x44403c, 0.55);
            for (let i = 0; i < 4; i++) {
              const x = 6 + i * 11 + r() * 4;
              g.lineBetween(x, 4, x + r() * 4 - 2, S - 4);
            }
            break;
          case 'sand':
            g.fillStyle(0xf7ecc6, 0.55);
            for (let i = 0; i < 8; i++) g.fillCircle(r() * S, r() * S, 1 + r() * 2);
            g.lineStyle(1, 0xd2bb86, 0.4);
            g.lineBetween(4, 14 + v * 6, S - 4, 12 + v * 6);
            break;
          case 'salt_pan':
            g.lineStyle(2, 0xa59f8a, 0.85);
            g.strokeRect(3, 3, S - 6, S - 6);
            g.lineBetween(3, S / 2, S - 3, S / 2);
            g.lineBetween(S / 2 + v * 4 - 4, 3, S / 2 + v * 4 - 4, S - 3);
            g.fillStyle(0xf7f4ee, 0.8);
            g.fillRect(6, 6, 14, 14);
            g.fillStyle(0xe8c9c9, 0.6);
            g.fillRect(S / 2 + 4, S / 2 + 4, 14, 14);
            break;
          case 'water':
            g.lineStyle(1.5, 0x38bdf8, 0.32);
            g.lineBetween(6 + v * 3, 14, 30 + v * 3, 14);
            g.lineBetween(14, 32 + v * 2, 40, 32 + v * 2);
            g.fillStyle(0x0e5a82, 0.25);
            g.fillCircle(r() * S, r() * S, 6);
            break;
          case 'temple_pad':
            g.fillStyle(0xe6cf94, 0.7);
            g.fillCircle(S / 2, S / 2, 17);
            g.lineStyle(2, 0x92773d, 0.6);
            g.strokeCircle(S / 2, S / 2, 17);
            break;
          default:
            break;
        }
        g.generateTexture(key, S, S);
        g.destroy();
      }
    }
  }

  private makeBuilderTexture(): void {
    if (this.textures.exists(FRAME_KEYS.builder)) return;
    const g = this.add.graphics();
    // Tunic & limestone dust apron
    g.fillStyle(0xd97706, 1);
    g.fillRoundedRect(14, 18, 20, 22, 6);
    // Head
    g.fillStyle(0xf3c69f, 1);
    g.fillCircle(24, 13, 8);
    // Sun hat
    g.fillStyle(0xf2dfb3, 1);
    g.fillEllipse(24, 8, 22, 7);
    // Chisel tool
    g.fillStyle(0x94a3b8, 1);
    g.fillRect(34, 18, 4, 16);
    g.generateTexture('tex_builder', 48, 48);
    g.destroy();
  }

  private makeLuzzuTexture(): void {
    const g = this.add.graphics();
    // Bright Maltese Luzzu hull (yellow, blue, red stripes)
    g.fillStyle(0xe6b84c, 1);
    g.fillRoundedRect(4, 18, 40, 18, 8);
    g.fillStyle(0x1d4ed8, 1);
    g.fillRect(8, 22, 32, 6);
    g.fillStyle(0xd64045, 1);
    g.fillRect(10, 28, 28, 5);
    // Eye of Horus (Għajn) on bow
    g.fillStyle(0xfff8e7, 1);
    g.fillCircle(37, 24, 4);
    g.fillStyle(0x0d2538, 1);
    g.fillCircle(37, 24, 2);
    // Lateen sail
    g.fillStyle(0xfff8e7, 1);
    g.fillTriangle(22, 6, 22, 20, 36, 18);
    g.generateTexture('tex_luzzu', 48, 48);
    g.destroy();
  }

  private makeMilitiaTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0xb91c1c, 1);
    g.fillRoundedRect(14, 18, 20, 22, 5);
    g.fillStyle(0xf3c69f, 1);
    g.fillCircle(24, 13, 7);
    g.fillStyle(0xe2e8f0, 1);
    g.fillCircle(12, 27, 7);
    g.fillRect(34, 10, 3, 28);
    g.generateTexture('tex_militia', 48, 48);
    g.destroy();
  }

  private makeRaiderTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0x4c1d95, 1);
    g.fillRoundedRect(14, 18, 20, 22, 5);
    g.fillStyle(0xe2b89b, 1);
    g.fillCircle(24, 13, 7);
    g.fillStyle(0xf43f5e, 1);
    g.fillTriangle(17, 9, 24, 2, 31, 9);
    g.generateTexture('tex_raider', 48, 48);
    g.destroy();
  }

  private makeConvoyTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0x475569, 1);
    g.fillRoundedRect(2, 16, 60, 26, 8);
    g.fillStyle(0x94a3b8, 1);
    g.fillRect(14, 10, 26, 10);
    g.fillStyle(0xd64045, 1);
    g.fillRect(24, 4, 6, 8);
    g.generateTexture('tex_convoy', 64, 48);
    g.destroy();
  }

  private makeQuarryTexture(): void {
    const g = this.add.graphics();
    // Honey-gold Globigerina limestone stepped blocks
    g.fillStyle(0xd4a343, 1);
    g.fillRoundedRect(4, 14, 40, 28, 6);
    g.fillStyle(0xf2dfb3, 1);
    g.fillRoundedRect(8, 10, 24, 18, 4);
    g.fillStyle(0xe6b84c, 1);
    g.fillRect(22, 20, 18, 14);
    g.lineStyle(2, 0x92671d, 1);
    g.strokeRect(8, 10, 24, 18);
    g.generateTexture('tex_quarry', 48, 48);
    g.destroy();
  }

  private makeOliveTreeTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0x6b4423, 1);
    g.fillRect(20, 24, 8, 18);
    g.fillStyle(0x4d7c0f, 1);
    g.fillCircle(24, 18, 14);
    g.fillStyle(0x84cc16, 0.85);
    g.fillCircle(18, 15, 8);
    g.fillCircle(30, 16, 7);
    g.generateTexture('tex_olive_tree', 48, 48);
    g.destroy();
  }

  private makeFishShoalTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0x38bdf8, 0.45);
    g.fillCircle(24, 24, 18);
    g.fillStyle(0xe0f2fe, 1);
    g.fillEllipse(18, 20, 10, 5);
    g.fillEllipse(29, 26, 10, 5);
    g.fillEllipse(22, 31, 8, 4);
    g.generateTexture('tex_fish_shoal', 48, 48);
    g.destroy();
  }

  private makeSurvivorRaftTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0x92400e, 1);
    g.fillRoundedRect(8, 16, 32, 20, 5);
    g.fillStyle(0xfef08a, 1);
    g.fillRect(22, 6, 3, 18);
    g.fillStyle(0xef4444, 1);
    g.fillTriangle(25, 6, 37, 11, 25, 16);
    g.generateTexture('tex_survivor_raft', 48, 48);
    g.destroy();
  }

  private makeCampTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0x92400e, 1);
    g.fillTriangle(8, 40, 24, 10, 40, 40);
    g.fillStyle(0xf2dfb3, 1);
    g.fillTriangle(14, 40, 24, 18, 34, 40);
    g.fillStyle(0xd64045, 1);
    g.fillRect(23, 4, 2, 10);
    g.fillTriangle(25, 4, 35, 8, 25, 12);
    g.generateTexture('tex_camp', 48, 48);
    g.destroy();
  }

  private makePastizzerijaTexture(): void {
    const g = this.add.graphics();
    // Warm limestone shop with terracotta awning & golden pastry sign
    g.fillStyle(0xf2dfb3, 1);
    g.fillRoundedRect(6, 14, 36, 28, 4);
    g.fillStyle(0xc93b3b, 1);
    g.fillRect(4, 10, 40, 10);
    g.fillStyle(0xe6b84c, 1);
    g.fillEllipse(24, 28, 16, 10);
    g.fillStyle(0x78350f, 1);
    g.fillRect(19, 32, 10, 10);
    g.generateTexture('tex_pastizzerija', 48, 48);
    g.destroy();
  }

  private makeRubbleWallTexture(): void {
    const g = this.add.graphics();
    // Dry-stone Ħajt tas-Sejjieħ stacked boulders
    g.fillStyle(0xa89f91, 1);
    g.fillRoundedRect(4, 18, 40, 20, 5);
    g.fillStyle(0xd6cfc2, 1);
    g.fillCircle(12, 24, 6);
    g.fillCircle(24, 22, 7);
    g.fillCircle(35, 25, 6);
    g.fillStyle(0x78716c, 1);
    g.fillCircle(18, 32, 5);
    g.fillCircle(30, 32, 5);
    g.generateTexture('tex_rubble_wall', 48, 48);
    g.destroy();
  }

  private makeTorriTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0xe7d2a2, 1);
    g.fillRect(14, 12, 20, 32);
    g.fillStyle(0xc9a86a, 1);
    g.fillRect(11, 8, 26, 6);
    g.fillStyle(0xf97316, 1);
    g.fillCircle(24, 5, 5);
    g.generateTexture('tex_torri', 48, 48);
    g.destroy();
  }

  private makeBirTexture(): void {
    const g = this.add.graphics();
    // Maltese limestone well-head (ħorża tal-bir) + sparkling rainwater & wooden sienja arch
    g.fillStyle(0xd8be82, 1);
    g.fillCircle(24, 28, 17);
    g.fillStyle(0x0ea5e9, 1);
    g.fillCircle(24, 28, 11);
    g.fillStyle(0x7dd3fc, 0.85);
    g.fillCircle(21, 25, 4);
    g.lineStyle(3, 0x9b7e46, 1);
    g.strokeCircle(24, 28, 17);
    // Wooden arch crossbeam
    g.fillStyle(0x78350f, 1);
    g.fillRect(10, 10, 4, 20);
    g.fillRect(34, 10, 4, 20);
    g.fillRect(8, 8, 32, 4);
    g.generateTexture('tex_bir', 48, 48);
    g.destroy();
  }

  private makeSaliniTexture(): void {
    const g = this.add.graphics();
    // Coastal rock-cut checkerboard salt pans (Is-Salini)
    g.fillStyle(0xc2a872, 1);
    g.fillRoundedRect(4, 10, 40, 30, 4);
    const cells = [
      { x: 7, y: 13, c: 0xf8fafc },
      { x: 25, y: 13, c: 0xbae6fd },
      { x: 7, y: 26, c: 0xe0f2fe },
      { x: 25, y: 26, c: 0xffffff },
    ];
    for (const cell of cells) {
      g.fillStyle(cell.c, 0.95);
      g.fillRect(cell.x, cell.y, 16, 10);
    }
    g.lineStyle(2, 0x9b7e46, 1);
    g.strokeRoundedRect(4, 10, 40, 30, 4);
    g.generateTexture('tex_salini', 48, 48);
    g.destroy();
  }

  private makeFrawliTexture(): void {
    const g = this.add.graphics();
    // Mġarr Strawberries (Frawli) green leafy patch with bright ruby berries
    g.fillStyle(0x15803d, 0.9);
    g.fillCircle(24, 26, 15);
    const berries = [
      { x: 18, y: 21 },
      { x: 30, y: 22 },
      { x: 24, y: 31 },
    ];
    for (const b of berries) {
      g.fillStyle(0xe11d48, 1);
      g.fillCircle(b.x, b.y, 5.5);
      g.fillStyle(0xfef08a, 0.9);
      g.fillCircle(b.x - 1, b.y - 1, 1);
      g.fillStyle(0x4ade80, 1);
      g.fillTriangle(b.x - 3, b.y - 5, b.x + 3, b.y - 5, b.x, b.y - 2);
    }
    g.generateTexture('tex_frawli', 48, 48);
    g.destroy();
  }

  private makePatataTexture(): void {
    const g = this.add.graphics();
    // Maltese Terra Rossa red-earth potato plot with golden potatoes
    g.fillStyle(0x9a3412, 1);
    g.fillRoundedRect(5, 14, 38, 26, 6);
    g.fillStyle(0x65a30d, 1);
    g.fillCircle(16, 15, 7);
    g.fillCircle(31, 15, 7);
    g.fillStyle(0xd9a05b, 1);
    g.fillEllipse(17, 29, 12, 8);
    g.fillEllipse(30, 31, 12, 8);
    g.fillEllipse(24, 24, 10, 7);
    g.generateTexture('tex_patata', 48, 48);
    g.destroy();
  }

  private makePrehistoricCampTexture(): void {
    const g = this.add.graphics();
    // 3600 BC Skorba / Ħaġar Qim corbelled oval stone hut + stone rollers (rombli)
    g.fillStyle(0xc8a45c, 1);
    g.fillEllipse(24, 28, 38, 26);
    g.fillStyle(0xe6cf9c, 1);
    g.fillEllipse(24, 22, 30, 18);
    // Warm hearth doorway
    g.fillStyle(0x451a03, 1);
    g.fillRoundedRect(19, 25, 10, 13, 3);
    g.fillStyle(0xf97316, 0.9);
    g.fillCircle(24, 33, 3);
    // Round stone sphere rollers (rombli)
    g.fillStyle(0xfef3c7, 1);
    g.fillCircle(9, 39, 4);
    g.fillCircle(39, 39, 4);
    g.generateTexture('tex_prehistoric_camp', 48, 48);
    g.destroy();
  }

  private makeRaider1942Texture(): void {
    const g = this.add.graphics();
    // 1942 Axis coastal saboteur with steel helmet (replaces 1798 tricorne anachronism)
    g.fillStyle(0x334155, 1);
    g.fillRoundedRect(14, 18, 20, 22, 5);
    g.fillStyle(0xe2b89b, 1);
    g.fillCircle(24, 14, 7);
    // Steel helmet dome
    g.fillStyle(0x475569, 1);
    g.fillEllipse(24, 9, 18, 9);
    g.generateTexture('tex_raider_1942', 48, 48);
    g.destroy();
  }

  private makeTempleTexture(): void {
    const g = this.add.graphics();
    // Monumental Megalithic trilithon stones
    g.fillStyle(0xc8a45c, 1);
    g.fillRoundedRect(6, 18, 12, 36, 3);
    g.fillRoundedRect(46, 18, 12, 36, 3);
    g.fillStyle(0xf2dfb3, 1);
    g.fillRoundedRect(2, 10, 60, 14, 4);
    g.fillStyle(0xe6b84c, 1);
    g.fillCircle(32, 38, 8);
    g.generateTexture('tex_megalith_temple', 64, 64);
    g.destroy();
  }

  private makeMeliteCitadelTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0xd8be82, 1);
    g.fillRoundedRect(4, 14, 56, 42, 4);
    g.fillStyle(0x9b7e46, 1);
    g.fillRect(22, 32, 20, 24);
    g.fillStyle(0xe6b84c, 1);
    g.fillRect(4, 8, 12, 10);
    g.fillRect(26, 8, 12, 10);
    g.fillRect(48, 8, 12, 10);
    g.generateTexture('tex_melite_citadel', 64, 64);
    g.destroy();
  }

  private makePointerTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0xfff8e7, 1);
    g.lineStyle(3, 0x0d2538, 1);
    g.fillCircle(20, 20, 14);
    g.strokeCircle(20, 20, 14);
    g.fillStyle(0xe6b84c, 1);
    g.fillTriangle(20, 6, 28, 22, 12, 22);
    g.generateTexture('tex_pointer', 40, 40);
    g.destroy();
  }
}
