import Phaser from 'phaser';
import {
  BUILDING_COSTS,
  getEraFoodConfig,
  PASTIZZI_TARGET_BATCHES,
  UNIT_COSTS,
} from '../config/gameConfig';
import { UI_STRINGS } from '../data/malteseLanguage';
import { TERRAIN } from '../data/terrain';
import { SaveManager } from '../services/SaveManager';
import { FeedbackManager } from '../systems/FeedbackManager';
import type { DifficultyMode, ResourceBag, TileKind, UnitKind } from '../types/game';

export interface MinimapEntityDot {
  nx: number;
  ny: number;
  color: number;
  radius: number;
}

export interface SelectedUnitChip {
  id: string;
  kind: UnitKind;
}

export interface OffscreenTarget {
  label: string;
  worldX: number;
  worldY: number;
  screenX: number;
  screenY: number;
  isThreat: boolean;
}

export interface HudStatePayload {
  missionId?: number;
  resources: ResourceBag;
  templeProgress: number;
  pastizziBaked: number;
  bakeCooldownSec?: number;
  wallsBuilt?: number;
  torriBuilt?: number;
  truceRemainingSeconds?: number;
  survivorsRescued?: number;
  hasShelter?: boolean;
  stElmoHpPct?: number;
  ohioHpPct?: number;
  militiaCount?: number;
  luzzuCount?: number;
  auraActive: boolean;
  difficulty: DifficultyMode;
  elapsedSeconds: number;
  statusBanner?: string;
  paused?: boolean;
  slowMo?: boolean;
  idleBuilderCount?: number;
  selectedUnits?: SelectedUnitChip[];
  minimap?: {
    grid: TileKind[][];
    dots: MinimapEntityDot[];
    camRect: { nx: number; ny: number; nw: number; nh: number };
  };
  offscreenTargets?: OffscreenTarget[];
}

export interface HudButtonSpec {
  id: string;
  label: string;
  color: number;
  action: string;
}

export interface HudButtonBound {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export class HudScene extends Phaser.Scene {
  private resourceText!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text;
  private bannerText!: Phaser.GameObjects.Text;
  private muteLabel!: Phaser.GameObjects.Text;
  private pauseLabel!: Phaser.GameObjects.Text;
  private idlePillBg!: Phaser.GameObjects.Rectangle;
  private idlePillText!: Phaser.GameObjects.Text;
  private minimapGraphics!: Phaser.GameObjects.Graphics;
  private minimapImage: Phaser.GameObjects.Image | null = null;
  private minimapGridRef: TileKind[][] | null = null;
  private minimapBounds = { x: 0, y: 0, w: 84, h: 56 };
  private selectionTrayContainer!: Phaser.GameObjects.Container;
  private lastSelectedSignature = '';
  private edgeArrowContainer!: Phaser.GameObjects.Container;
  private bakeButtonText: Phaser.GameObjects.Text | null = null;
  private buildFoodButtonText: Phaser.GameObjects.Text | null = null;
  private bottomButtonBounds: HudButtonBound[] = [];
  private missionInfoBtnBounds = { x: 0, y: 0, w: 44, h: 44 };
  private kitchenBtnBounds = { x: 0, y: 0, w: 44, h: 44 };
  private lastHudState: HudStatePayload | null = null;

  constructor() {
    super({ key: 'HudScene' });
  }

  public create(): void {
    this.buildLayout();

    this.game.events.on('hud:update', this.handleHudUpdate, this);
    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('hud:update', this.handleHudUpdate, this);
      this.scale.off('resize', this.handleResize, this);
    });
  }

  private handleResize(): void {
    this.children.removeAll(true);
    this.lastSelectedSignature = '';
    this.buildLayout();
    if (this.lastHudState) {
      this.handleHudUpdate(this.lastHudState);
    }
  }

  private buildLayout(): void {
    const { width, height } = this.scale;
    this.bottomButtonBounds = [];
    this.minimapImage = null;
    this.minimapGridRef = null;
    const isNarrow = width < 660;

    // Top Resource & Objective Bar (56px high)
    this.add.rectangle(width / 2, 28, width, 56, 0x0d2538, 0.92).setDepth(10);

    this.resourceText = this.add
      .text(10, 10, '🪨 90   🥐 75   🪵 65', {
        fontSize: isNarrow ? '12px' : '14px',
        fontStyle: 'bold',
        color: '#fff8e7',
      })
      .setDepth(11);

    this.objectiveText = this.add
      .text(10, 32, '🏛️ Temple: 0%   🥐 Pastizzi: 0/8', {
        fontSize: isNarrow ? '11px' : '12px',
        fontStyle: 'bold',
        color: '#e6b84c',
      })
      .setDepth(11);

    this.bannerText = this.add
      .text(width / 2, 64, '', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fff8e7',
        backgroundColor: 'rgba(21,128,61,0.90)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5, 0)
      .setDepth(14)
      .setVisible(false);

    // Top-right Pause, Map, and Mute buttons (>= 44px touch targets)
    const pauseBg = this.add
      .rectangle(width - 148, 28, 44, 44, 0x334155, 1)
      .setStrokeStyle(2, 0x94a3b8)
      .setInteractive({ useHandCursor: true })
      .setDepth(11);
    this.pauseLabel = this.add
      .text(width - 148, 28, '⏸', { fontSize: '15px' })
      .setOrigin(0.5)
      .setDepth(12);
    pauseBg.on('pointerdown', () => {
      FeedbackManager.play('tap');
      this.game.events.emit('hud:action', 'togglePause');
    });

    this.createTopButton(width - 92, 28, 56, 44, UI_STRINGS[SaveManager.getLanguage()].mapBtn, 0x244b68, () => {
      this.game.events.emit('hud:action', 'returnToMap');
    });

    const muteBtn = this.add
      .rectangle(width - 30, 28, 46, 44, 0x1e293b, 1)
      .setStrokeStyle(2, 0x94a3b8)
      .setInteractive({ useHandCursor: true })
      .setDepth(11);
    this.muteLabel = this.add
      .text(width - 30, 28, FeedbackManager.isMuted() ? '🔇' : '🔊', { fontSize: '16px' })
      .setOrigin(0.5)
      .setDepth(12);
    muteBtn.on('pointerdown', () => {
      const muted = FeedbackManager.toggleMute();
      this.muteLabel.setText(muted ? '🔇' : '🔊');
    });

    // Idle Builder Alert Pill (top-left below header)
    this.idlePillBg = this.add
      .rectangle(66, 80, 114, 34, 0xb45309, 0.94)
      .setStrokeStyle(2, 0xe6b84c)
      .setInteractive({ useHandCursor: true })
      .setDepth(13)
      .setVisible(false);
    this.idlePillText = this.add
      .text(66, 80, '💤 Idle (0)', {
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fff8e7',
      })
      .setOrigin(0.5)
      .setDepth(14)
      .setVisible(false);
    this.idlePillBg.on('pointerdown', () => {
      FeedbackManager.play('tap');
      this.game.events.emit('hud:action', 'focusIdleBuilder');
    });

    // Compact Interactive Minimap (top-right below header)
    const mmW = isNarrow ? 72 : 90;
    const mmH = isNarrow ? 48 : 60;
    const mmX = width - mmW - 8;
    const mmY = 62;
    this.minimapBounds = { x: mmX, y: mmY, w: mmW, h: mmH };

    // Tiny Mission Info icon button (so kids can re-check mission goals anytime)
    const infoX = isNarrow ? mmX - 28 : width - 196;
    const infoY = isNarrow ? 84 : 28;
    const infoSize = isNarrow ? 40 : 44;
    if (!isNarrow) {
      const lang = SaveManager.getLanguage();
      this.createTopButton(width - 246, 28, 46, 44, lang === 'mt' ? 'MT' : 'EN', 0x7c2d12, () => {
        SaveManager.toggleLanguage();
        this.handleResize();
      });
    }
    this.missionInfoBtnBounds = {
      x: infoX - infoSize / 2,
      y: infoY - infoSize / 2,
      w: infoSize,
      h: infoSize,
    };
    const infoBg = this.add
      .rectangle(infoX, infoY, infoSize, infoSize, 0x1e3a5f, 0.96)
      .setStrokeStyle(2, 0xe6b84c)
      .setInteractive({ useHandCursor: true })
      .setDepth(13);
    this.add
      .text(infoX, infoY, '🎯', { fontSize: '16px' })
      .setOrigin(0.5)
      .setDepth(14);
    infoBg.on('pointerdown', () => {
      FeedbackManager.play('tap');
      this.game.events.emit('hud:action', 'showMissionInfo');
    });

    // Grandma's Kitchen / Il-Kċina crafting button
    const kitchenX = isNarrow ? mmX - 74 : width - 296;
    const kitchenY = isNarrow ? 84 : 28;
    this.kitchenBtnBounds = {
      x: kitchenX - infoSize / 2,
      y: kitchenY - infoSize / 2,
      w: infoSize,
      h: infoSize,
    };
    const kitchenBg = this.add
      .rectangle(kitchenX, kitchenY, infoSize, infoSize, 0x9a3412, 0.96)
      .setStrokeStyle(2, 0xe6b84c)
      .setInteractive({ useHandCursor: true })
      .setDepth(13);
    this.add
      .text(kitchenX, kitchenY, '🍲', { fontSize: '16px' })
      .setOrigin(0.5)
      .setDepth(14);
    kitchenBg.on('pointerdown', () => {
      FeedbackManager.play('tap');
      this.game.events.emit('hud:action', 'openKitchen');
    });

    const mmHit = this.add
      .rectangle(mmX + mmW / 2, mmY + mmH / 2, mmW, mmH, 0x071724, 0.85)
      .setStrokeStyle(2, 0xe6b84c)
      .setInteractive({ useHandCursor: true })
      .setDepth(12);
    this.minimapGraphics = this.add.graphics().setDepth(13);

    const emitJump = (pointer: Phaser.Input.Pointer) => {
      const nx = Phaser.Math.Clamp((pointer.x - mmX) / mmW, 0, 1);
      const ny = Phaser.Math.Clamp((pointer.y - mmY) / mmH, 0, 1);
      this.game.events.emit('hud:minimapJump', { nx, ny });
    };
    mmHit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      FeedbackManager.play('tap');
      emitJump(pointer);
    });
    mmHit.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown) emitJump(pointer);
    });

    // Smart Selection Tray & Off-Screen Edge Arrows containers
    this.selectionTrayContainer = this.add.container(0, 0).setDepth(15);
    this.edgeArrowContainer = this.add.container(0, 0).setDepth(16);

    const lang = SaveManager.getLanguage();
    const st = UI_STRINGS[lang];
    const foodCfg = getEraFoodConfig(this.lastHudState?.missionId ?? 1);
    const bakeLabel = lang === 'mt' ? foodCfg.bakeBtnLabelMt : foodCfg.bakeBtnLabelEn;
    const specs: HudButtonSpec[] = [
      {
        id: 'selectAllBuilders',
        label: st.allBuilders,
        color: 0x1d4ed8,
        action: 'selectAllBuilders',
      },
      {
        id: 'buildPastizzerija',
        label: `${foodCfg.buildingName}\n${BUILDING_COSTS.pastizzerija.limestone}🪨 ${BUILDING_COSTS.pastizzerija.timber}🪵`,
        color: 0xb45309,
        action: 'buildPastizzerija',
      },
      {
        id: 'buildRubbleWall',
        label: `Ħajt tas-Sejjieħ\n${BUILDING_COSTS.rubble_wall.limestone}🪨`,
        color: 0x575309,
        action: 'buildRubbleWall',
      },
      {
        id: 'trainLuzzu',
        label: `+Luzzu\n${UNIT_COSTS.luzzu.provisions}🥐 ${UNIT_COSTS.luzzu.timber}🪵`,
        color: 0x0369a1,
        action: 'trainLuzzu',
      },
      {
        id: 'bakePastizzi',
        label: bakeLabel,
        color: 0x15803d,
        action: 'bakePastizzi',
      },
    ];

    const padX = 8;
    const gap = 8;

    if (!isNarrow) {
      const barHeight = 64;
      this.add.rectangle(width / 2, height - barHeight / 2, width, barHeight, 0x0d2538, 0.92).setDepth(10);

      const btnW = Math.floor((width - padX * 2 - gap * (specs.length - 1)) / specs.length);
      const btnH = 48;
      const btnY = height - barHeight / 2;

      specs.forEach((spec, idx) => {
        const cx = padX + btnW / 2 + idx * (btnW + gap);
        this.createBottomButton(spec.id, cx, btnY, btnW, btnH, spec.label, spec.color, () => {
          this.game.events.emit('hud:action', spec.action);
        });
      });
    } else {
      const barHeight = 114;
      this.add.rectangle(width / 2, height - barHeight / 2, width, barHeight, 0x0d2538, 0.92).setDepth(10);

      const row1 = specs.slice(0, 3);
      const row2 = specs.slice(3);
      const btnH = 46;
      const row1Y = height - barHeight + 28;
      const row2Y = height - 28;

      const row1W = Math.floor((width - padX * 2 - gap * (row1.length - 1)) / row1.length);
      row1.forEach((spec, idx) => {
        const cx = padX + row1W / 2 + idx * (row1W + gap);
        this.createBottomButton(spec.id, cx, row1Y, row1W, btnH, spec.label, spec.color, () => {
          this.game.events.emit('hud:action', spec.action);
        });
      });

      const row2W = Math.floor((width - padX * 2 - gap * (row2.length - 1)) / row2.length);
      row2.forEach((spec, idx) => {
        const cx = padX + row2W / 2 + idx * (row2W + gap);
        this.createBottomButton(spec.id, cx, row2Y, row2W, btnH, spec.label, spec.color, () => {
          this.game.events.emit('hud:action', spec.action);
        });
      });
    }
  }

  public getBottomButtonBounds(): HudButtonBound[] {
    return this.bottomButtonBounds;
  }

  public getMinimapBounds(): { x: number; y: number; w: number; h: number } {
    return this.minimapBounds;
  }

  public getMissionInfoButtonBounds(): { x: number; y: number; w: number; h: number } {
    return this.missionInfoBtnBounds;
  }

  public getKitchenButtonBounds(): { x: number; y: number; w: number; h: number } {
    return this.kitchenBtnBounds;
  }

  private createTopButton(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    color: number,
    onTap: () => void,
  ): void {
    const bg = this.add
      .rectangle(x, y, w, h, color, 1)
      .setStrokeStyle(2, 0xe6b84c)
      .setInteractive({ useHandCursor: true })
      .setDepth(11);
    this.add
      .text(x, y, label, { fontSize: '13px', fontStyle: 'bold', color: '#fff8e7' })
      .setOrigin(0.5)
      .setDepth(12);
    bg.on('pointerdown', () => {
      FeedbackManager.play('tap');
      onTap();
    });
  }

  private createBottomButton(
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    color: number,
    onTap: () => void,
  ): void {
    const bg = this.add
      .rectangle(x, y, w, h, color, 1)
      .setStrokeStyle(2, 0xfff8e7, 0.85)
      .setInteractive({ useHandCursor: true })
      .setDepth(11);
    const txt = this.add
      .text(x, y, label, {
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: Math.max(40, w - 8) },
      })
      .setOrigin(0.5)
      .setDepth(12);
    if (id === 'bakePastizzi') {
      this.bakeButtonText = txt;
    } else if (id === 'buildPastizzerija') {
      this.buildFoodButtonText = txt;
    }

    this.bottomButtonBounds.push({
      id,
      label,
      x: x - w / 2,
      y: y - h / 2,
      width: w,
      height: h,
    });

    bg.on('pointerdown', () => {
      FeedbackManager.play('tap');
      onTap();
    });
  }

  private handleHudUpdate(state: HudStatePayload): void {
    this.lastHudState = state;
    const { limestone, provisions, timber } = state.resources;
    this.resourceText.setText(`🪨 ${limestone}   🥐 ${provisions}   🪵 ${timber}`);
    const auraTag = state.auraActive ? ' ⚡+40%' : '';
    const paceTag = state.paused ? ' ⏸ PAUSED' : state.slowMo ? ' 🐢 0.25x' : '';
    if (state.missionId === 2) {
      const left = Math.max(0, Math.ceil(state.truceRemainingSeconds ?? 0));
      const walls = state.wallsBuilt ?? 0;
      this.objectiveText.setText(
        `🏰 Hold Melite: ${left}s   🧱 Ħajt tas-Sejjieħ: ${walls}/6${auraTag}${paceTag}`,
      );
    } else if (state.missionId === 3) {
      const left = Math.max(0, Math.ceil(state.truceRemainingSeconds ?? 0));
      const hpPct = state.stElmoHpPct ?? 100;
      const luzzus = state.luzzuCount ?? 1;
      this.objectiveText.setText(
        `🛡️ St. Elmo: ${hpPct}% (${left}s)   ⛵ Luzzu: ${luzzus}/3${auraTag}${paceTag}`,
      );
    } else if (state.missionId === 4) {
      const torri = state.torriBuilt ?? 0;
      const guards = state.militiaCount ?? 0;
      this.objectiveText.setText(
        `🗼 Torri: ${torri}/3   ⚔️ Battaglioni: ${guards}/4${auraTag}${paceTag}`,
      );
    } else if (state.missionId === 5) {
      const ohioPct = state.ohioHpPct ?? 100;
      const rescued = state.survivorsRescued ?? 0;
      this.objectiveText.setText(
        `🚢 SS Ohio Hull: ${ohioPct}%   ⛵ Rafts: ${rescued}/2${auraTag}${paceTag}`,
      );
    } else if (state.missionId === 6) {
      const rescued = state.survivorsRescued ?? 0;
      const shelter = state.hasShelter ? '✅' : '⏳';
      this.objectiveText.setText(
        `⛵ Rescued: ${rescued}/3   🥐 Shelter: ${shelter}${auraTag}${paceTag}`,
      );
    } else if (state.missionId === 7) {
      const walls = state.wallsBuilt ?? 0;
      this.objectiveText.setText(
        `🌾 Food: ${provisions}/120   🧱 Ħajt tas-Sejjieħ: ${walls}/4${auraTag}${paceTag}`,
      );
    } else if (state.missionId === 8 || state.missionId === 99) {
      const walls = state.wallsBuilt ?? 0;
      const torri = state.torriBuilt ?? 0;
      const shelter = state.hasShelter ? '✅' : '⏳';
      this.objectiveText.setText(
        `🧱 Ħajt tas-Sejjieħ: ${walls}/4   🗼 Torri: ${torri}/2   ${getEraFoodConfig(state.missionId).icon} ${shelter}${auraTag}${paceTag}`,
      );
    } else {
      const foodCfg = getEraFoodConfig(1);
      this.objectiveText.setText(
        `🏛️ Temple: ${Math.round(state.templeProgress)}%   ${foodCfg.icon} ${foodCfg.foodName}: ${state.pastizziBaked}/${PASTIZZI_TARGET_BATCHES}${auraTag}${paceTag}`,
      );
    }

    this.pauseLabel.setText(state.paused ? '▶' : '⏸');

    const lang = SaveManager.getLanguage();
    const st = UI_STRINGS[lang];
    const foodCfg = getEraFoodConfig(state.missionId ?? 1);
    const bakeBase = lang === 'mt' ? foodCfg.bakeBtnLabelMt : foodCfg.bakeBtnLabelEn;
    const foodBuildLabel = `${foodCfg.buildingName}\n${BUILDING_COSTS.pastizzerija.limestone}🪨 ${BUILDING_COSTS.pastizzerija.timber}🪵`;
    if (this.buildFoodButtonText) {
      this.buildFoodButtonText.setText(foodBuildLabel);
      const bound = this.bottomButtonBounds.find((b) => b.id === 'buildPastizzerija');
      if (bound) bound.label = foodBuildLabel;
    }
    const cd = state.bakeCooldownSec ?? 0;
    if (this.bakeButtonText) {
      this.bakeButtonText.setText(cd > 0 ? `${bakeBase}\n(${cd}s)` : bakeBase);
    }

    if (state.statusBanner) {
      this.bannerText.setText(state.statusBanner).setVisible(true);
    } else {
      this.bannerText.setVisible(false);
    }

    // Idle Builder Pill
    const idleCount = state.idleBuilderCount ?? 0;
    const showIdle = idleCount > 0;
    this.idlePillBg.setVisible(showIdle);
    this.idlePillText.setVisible(showIdle).setText(st.idle(idleCount));

    // Minimap Rendering
    if (state.minimap) {
      this.renderMinimap(state.minimap);
    }

    // Smart Selection Tray (only when >1 unit selected)
    this.renderSelectionTray(state.selectedUnits ?? []);

    // Off-Screen Edge Arrows
    this.renderEdgeArrows(state.offscreenTargets ?? []);
  }

  /** Bakes the terrain into one small texture the first time a map is seen (not every frame). */
  private bakeMinimapTerrain(grid: TileKind[][]): void {
    const { x, y, w, h } = this.minimapBounds;
    const rows = grid.length;
    const cols = grid[0]?.length ?? 1;
    const cw = w / cols;
    const ch = h / rows;
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    for (let ty = 0; ty < rows; ty++) {
      for (let tx = 0; tx < cols; tx++) {
        g.fillStyle(TERRAIN[grid[ty][tx]].color, 1);
        g.fillRect(tx * cw, ty * ch, cw + 0.5, ch + 0.5);
      }
    }
    if (this.textures.exists('minimap_terrain')) this.textures.remove('minimap_terrain');
    g.generateTexture('minimap_terrain', Math.ceil(w), Math.ceil(h));
    g.destroy();
    this.minimapImage?.destroy();
    this.minimapImage = this.add
      .image(x, y, 'minimap_terrain')
      .setOrigin(0, 0)
      .setDisplaySize(w, h)
      .setDepth(12.5);
    this.minimapGridRef = grid;
  }

  private renderMinimap(mm: NonNullable<HudStatePayload['minimap']>): void {
    const g = this.minimapGraphics;
    const { x, y, w, h } = this.minimapBounds;
    if (this.minimapGridRef !== mm.grid) this.bakeMinimapTerrain(mm.grid);

    g.clear();
    for (const dot of mm.dots) {
      g.fillStyle(dot.color, 1);
      g.fillCircle(x + dot.nx * w, y + dot.ny * h, dot.radius);
    }

    g.lineStyle(1.5, 0xffffff, 0.9);
    g.strokeRect(
      x + mm.camRect.nx * w,
      y + mm.camRect.ny * h,
      Math.max(6, mm.camRect.nw * w),
      Math.max(6, mm.camRect.nh * h),
    );
  }

  private renderSelectionTray(units: SelectedUnitChip[]): void {
    const sig = units.map((u) => u.id).join(',');
    if (sig === this.lastSelectedSignature) return;
    this.lastSelectedSignature = sig;
    this.selectionTrayContainer.removeAll(true);

    if (units.length <= 1) return;

    const { width, height } = this.scale;
    const bottomHudHeight = width < 660 ? 114 : 64;
    const trayY = height - bottomHudHeight - 24;
    const chipW = 54;
    const gap = 6;
    const maxShow = Math.min(units.length, Math.floor((width - 20) / (chipW + gap)));
    const totalW = maxShow * chipW + (maxShow - 1) * gap;
    let startX = width / 2 - totalW / 2 + chipW / 2;

    for (let i = 0; i < maxShow; i++) {
      const u = units[i];
      const icon = u.kind === 'builder' ? '🔨' : u.kind === 'luzzu' ? '⛵' : '🛡️';
      const chip = this.add
        .rectangle(startX, trayY, chipW, 34, 0x1e3a5f, 0.94)
        .setStrokeStyle(2, 0xe6b84c)
        .setInteractive({ useHandCursor: true });
      const txt = this.add
        .text(startX, trayY, `${icon} ${i + 1}`, {
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fff8e7',
        })
        .setOrigin(0.5);

      chip.on('pointerdown', () => {
        FeedbackManager.play('tap');
        this.game.events.emit('hud:selectUnit', u.id);
      });
      this.selectionTrayContainer.add([chip, txt]);
      startX += chipW + gap;
    }
  }

  private renderEdgeArrows(targets: OffscreenTarget[]): void {
    this.edgeArrowContainer.removeAll(true);
    if (targets.length === 0) return;

    const { width, height } = this.scale;
    const bottomLimit = height - (width < 660 ? 136 : 88);
    const topLimit = 110;

    for (const t of targets.slice(0, 2)) {
      const sx = Phaser.Math.Clamp(t.screenX, 46, width - 46);
      const sy = Phaser.Math.Clamp(t.screenY, topLimit, bottomLimit);
      const bg = this.add
        .rectangle(sx, sy, 82, 32, t.isThreat ? 0xb91c1c : 0x15803d, 0.92)
        .setStrokeStyle(2, 0xfff8e7)
        .setInteractive({ useHandCursor: true });
      const txt = this.add
        .text(sx, sy, t.label, {
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#ffffff',
        })
        .setOrigin(0.5);

      bg.on('pointerdown', () => {
        FeedbackManager.play('tap');
        this.game.events.emit('hud:focusWorld', { x: t.worldX, y: t.worldY });
      });
      this.edgeArrowContainer.add([bg, txt]);
    }
  }
}
