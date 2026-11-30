import Phaser from 'phaser';
import {
  BUILDING_COSTS,
  FRAME_KEYS,
  MIN_TOUCH_HITBOX,
  PASTIZZI_AURA_RADIUS,
  PASTIZZI_TARGET_BATCHES,
  TILE_SIZE,
  UNIT_COSTS,
} from '../config/gameConfig';
import { CAMPAIGN_MISSIONS, HERITAGE_CODEX } from '../data/codex';
import type { DoctrineId } from '../data/progression';
import {
  createMission1Grid,
  MISSION1_CAMP_TILE,
  MISSION1_COLS,
  MISSION1_LUZZU_SPAWN_TILE,
  MISSION1_NODES,
  MISSION1_ROWS,
  MISSION1_TEMPLE_TILE,
} from '../data/missions/mission1';
import {
  createMission2Grid,
  MISSION2_CITADEL_TILE,
  MISSION2_LUZZU_SPAWN_TILE,
  MISSION2_NODES,
  MISSION2_TRUCE_SECONDS_COMMANDER,
  MISSION2_TRUCE_SECONDS_EXPLORER,
} from '../data/missions/mission2';
import {
  createMission6Grid,
  MISSION6_CAMP_TILE,
  MISSION6_LUZZU_SPAWN_TILE,
  MISSION6_NODES,
  MISSION6_TOTAL_SURVIVORS,
} from '../data/missions/mission6';
import {
  createMission7Grid,
  MISSION7_CAMP_TILE,
  MISSION7_LUZZU_SPAWN_TILE,
  MISSION7_NODES,
  MISSION7_PROVISIONS_GOAL,
  MISSION7_WALLS_GOAL,
} from '../data/missions/mission7';
import {
  createMission8Grid,
  MISSION8_CAMP_TILE,
  MISSION8_LUZZU_SPAWN_TILE,
  MISSION8_NODES,
  MISSION8_TORRI_GOAL,
  MISSION8_WALLS_GOAL,
} from '../data/missions/mission8';
import { SaveManager } from '../services/SaveManager';
import { EconomySystem } from '../systems/EconomySystem';
import { FeedbackManager } from '../systems/FeedbackManager';
import { GridPathfinder, type GridPoint } from '../systems/GridPathfinder';
import { TouchInputController } from '../systems/TouchInputController';
import type {
  ActiveMissionSnapshot,
  BuildingKind,
  DifficultyMode,
  ResourceNodeKind,
  TileKind,
  UnitKind,
} from '../types/game';
import { ModalOverlay } from '../ui/ModalOverlay';
import { resolveSpriteTexture } from './BootScene';

interface UnitEntity {
  id: string;
  kind: UnitKind;
  sprite: Phaser.GameObjects.Image;
  selectionRing: Phaser.GameObjects.Arc;
  hp: number;
  maxHp: number;
  path: GridPoint[];
  targetNodeId: string | null;
  targetBuildingId: string | null;
  targetUnitId: string | null;
  gatherTimerMs: number;
  attackTimerMs: number;
}

interface BuildingEntity {
  id: string;
  kind: BuildingKind;
  tx: number;
  ty: number;
  sprite: Phaser.GameObjects.Image;
  hp: number;
  maxHp: number;
  progress: number;
  label?: Phaser.GameObjects.Text;
}

interface NodeEntity {
  id: string;
  kind: ResourceNodeKind;
  tx: number;
  ty: number;
  sprite: Phaser.GameObjects.Image;
  remaining: number;
  maxRemaining: number;
  remainingLabel: Phaser.GameObjects.Text;
}

export class BattleScene extends Phaser.Scene {
  private grid: TileKind[][] = [];
  private pathfinder!: GridPathfinder;
  private economy!: EconomySystem;
  private touchController!: TouchInputController;

  private difficulty: DifficultyMode = 'explorer';
  private doctrine: DoctrineId = 'master_masons';
  private grandMaster = false;
  private missionId = 1;
  private elapsedSeconds = 0;
  private luzzuDamaged = false;
  private templeMilestoneShown = false;
  private allTasksCompleted = false;
  private adaptiveAidGranted = false;
  private economyBuildingLost = false;
  private torriAttackTimerMs = 0;
  private choiceShown = false;
  private survivorsRescued = 0;
  private stats = {
    limestoneGathered: 0,
    timberGathered: 0,
    provisionsGathered: 0,
    structuresBuilt: 0,
  };

  private units: UnitEntity[] = [];
  private buildings: BuildingEntity[] = [];
  private nodes: NodeEntity[] = [];
  private selectedUnitIds = new Set<string>();

  private onboardingStep: 'select_builder' | 'tap_quarry' | 'done' = 'select_builder';
  private onboardingPointer: Phaser.GameObjects.Image | null = null;
  private fogGraphics!: Phaser.GameObjects.Graphics;
  private pathGraphics!: Phaser.GameObjects.Graphics;
  private rallyGraphics!: Phaser.GameObjects.Graphics;
  private revealedTiles = new Set<string>();
  private statusBanner = '';
  private bannerTimerMs = 0;

  private pendingPlacement: Exclude<BuildingKind, 'camp' | 'megalith_temple'> | null = null;
  private pendingRallyPoint = false;
  private rallyTarget: { tx: number; ty: number; nodeId?: string; buildingId?: string } | null = null;
  private placementOverlay: Phaser.GameObjects.Graphics | null = null;
  private placementGhost: Phaser.GameObjects.Image | null = null;
  private placementPointer: Phaser.GameObjects.Image | null = null;
  private placementSampleTile: { tx: number; ty: number } | null = null;
  private raiderSpawnTimerMs = 0;
  private autoBakeTimerMs = 0;
  private paused = false;
  private lastTappedUnitId = '';
  private lastTappedAt = 0;
  private pathFadeTimerMs = 0;

  constructor() {
    super({ key: 'BattleScene' });
  }

  public create(data?: {
    missionId?: number;
    resume?: boolean;
    doctrine?: DoctrineId;
    grandMaster?: boolean;
  }): void {
    this.missionId = data?.missionId ?? 1;
    const resumeSnapshot = data?.resume ? SaveManager.getActiveMission() : null;

    this.difficulty = resumeSnapshot?.difficulty ?? SaveManager.getDifficulty();
    this.doctrine = resumeSnapshot?.doctrine ?? data?.doctrine ?? 'master_masons';
    this.grandMaster = resumeSnapshot?.grandMaster ?? Boolean(data?.grandMaster);
    this.elapsedSeconds = resumeSnapshot?.elapsedSeconds ?? 0;
    this.luzzuDamaged = resumeSnapshot?.luzzuDamaged ?? false;
    this.templeMilestoneShown = false;
    this.allTasksCompleted = false;
    this.adaptiveAidGranted = false;
    this.economyBuildingLost = false;
    this.torriAttackTimerMs = 0;
    this.choiceShown = false;
    this.survivorsRescued = 0;
    this.stats = resumeSnapshot?.stats
      ? { ...resumeSnapshot.stats }
      : {
          limestoneGathered: 0,
          timberGathered: 0,
          provisionsGathered: 0,
          structuresBuilt: 0,
        };
    this.units = [];
    this.buildings = [];
    this.nodes = [];
    this.selectedUnitIds.clear();
    this.revealedTiles.clear();
    this.pendingPlacement = null;
    this.pendingRallyPoint = false;
    this.rallyTarget = null;
    this.paused = false;
    this.lastTappedUnitId = '';
    this.lastTappedAt = 0;
    this.pathFadeTimerMs = 0;

    this.grid =
      this.missionId === 2
        ? createMission2Grid()
        : this.missionId === 6
          ? createMission6Grid()
          : this.missionId === 7
            ? createMission7Grid()
            : this.missionId === 8
              ? createMission8Grid()
              : createMission1Grid();
    this.pathfinder = new GridPathfinder(this.grid);
    this.economy = new EconomySystem(
      this.difficulty,
      resumeSnapshot?.resources,
      resumeSnapshot?.pastizziBaked ?? 0,
    );

    const worldWidth = MISSION1_COLS * TILE_SIZE;
    const worldHeight = MISSION1_ROWS * TILE_SIZE;

    this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);
    this.renderTerrain();

    // Path trails, rally line & Fog of war overlay
    this.pathGraphics = this.add.graphics().setDepth(28);
    this.rallyGraphics = this.add.graphics().setDepth(29);
    this.fogGraphics = this.add.graphics().setDepth(90);

    // Spawn nodes, buildings, and units (either fresh or restored)
    if (resumeSnapshot) {
      this.restoreFromSnapshot(resumeSnapshot);
      this.onboardingStep = resumeSnapshot.onboardingCompleted ? 'done' : 'select_builder';
    } else if (this.missionId === 2) {
      this.spawnInitialMission2Entities();
      this.onboardingStep = 'done';
    } else if (this.missionId === 6) {
      this.spawnInitialMission6Entities();
      this.onboardingStep = 'done';
    } else if (this.missionId === 7) {
      this.spawnInitialMission7Entities();
      this.onboardingStep = 'done';
    } else if (this.missionId === 8) {
      this.spawnInitialMission8Entities();
      this.onboardingStep = 'done';
    } else if (this.missionId === 7) {
      this.spawnInitialMission7Entities();
      this.onboardingStep = 'done';
    } else if (this.missionId === 8) {
      this.spawnInitialMission8Entities();
      this.onboardingStep = 'done';
    } else if (this.missionId === 7) {
      ModalOverlay.showChoiceModal({
        title: 'Water & Language Exchange',
        prompt: 'Villagers are building stone irrigation channels. How should they organize?',
        optionA: {
          label: 'Dig shared garden channels (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            SaveManager.unlockCodexCard('maltese_language');
            this.paused = false;
            this.showBanner('Gardens flourishing! +30🥐');
          },
        },
        optionB: {
          label: 'Quarry extra terrace stones (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Terrace stones ready! +35🪨');
          },
        },
      });
    } else if (this.missionId === 8) {
      ModalOverlay.showChoiceModal({
        title: 'Valletta City Charter',
        prompt: 'While laying out Valletta’s grid streets, what civic project comes first?',
        optionA: {
          label: 'Fund the Sacra Infermeria Hospital (+25🥐 & +20🪨)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('orders_hospitals');
            this.paused = false;
            this.showBanner('Sacra Infermeria blessed! +25🥐 +20🪨');
          },
        },
        optionB: {
          label: 'Train stone-mason craft guilds (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            SaveManager.unlockCodexCard('maltese_crafts_guilds');
            this.paused = false;
            this.showBanner('Craft guilds organized! +40🪨');
          },
        },
      });
    } else {
      this.spawnInitialMission1Entities();
      this.onboardingStep = 'select_builder';
    }

    this.touchController = new TouchInputController(this, {
      onTapWorld: (wx, wy) => this.handleWorldTap(wx, wy),
      canStartDragAssign: (wx, wy) => this.findFriendlyUnitNear(wx, wy) !== null,
      onDragAssign: (sx, sy, ex, ey) => this.handleDragAssign(sx, sy, ex, ey),
      getWorldBounds: () => ({ width: worldWidth, height: worldHeight }),
    });

    // Launch HUD overlay scene
    this.scene.launch('HudScene');
    this.game.events.on('hud:action', this.handleHudAction, this);
    this.game.events.on('hud:minimapJump', this.handleMinimapJump, this);
    this.game.events.on('hud:selectUnit', this.handleHudSelectUnit, this);
    this.game.events.on('hud:focusWorld', this.handleFocusWorld, this);

    // Register auto-save snapshot provider
    SaveManager.registerSnapshotProvider(() => this.createSnapshot());

    if (this.onboardingStep !== 'done') {
      this.createOnboardingPointer();
    }

    this.updateFogOfWar();
    this.emitHudState();

    // Center camera around starting camp / citadel
    const focusTile =
      this.missionId === 2
        ? MISSION2_CITADEL_TILE
        : this.missionId === 6
          ? MISSION6_CAMP_TILE
          : this.missionId === 7
            ? MISSION7_CAMP_TILE
            : this.missionId === 8
              ? MISSION8_CAMP_TILE
              : MISSION1_CAMP_TILE;
    const campPos = this.tileToWorld(focusTile.tx + 2, focusTile.ty);
    this.cameras.main.centerOn(campPos.x, campPos.y);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('hud:action', this.handleHudAction, this);
      this.game.events.off('hud:minimapJump', this.handleMinimapJump, this);
      this.game.events.off('hud:selectUnit', this.handleHudSelectUnit, this);
      this.game.events.off('hud:focusWorld', this.handleFocusWorld, this);
      SaveManager.registerSnapshotProvider(null);
      this.touchController.destroy();
      this.scene.stop('HudScene');
    });
  }

  private renderTerrain(): void {
    const g = this.add.graphics();
    for (let ty = 0; ty < MISSION1_ROWS; ty++) {
      for (let tx = 0; tx < MISSION1_COLS; tx++) {
        const tile = this.grid[ty][tx];
        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;
        let color = 0x7a9a48; // Mediterranean garrigue grass
        if (tile === 'sand') color = 0xe9d39b;
        else if (tile === 'water') color = 0x166996;
        else if (tile === 'cliff') color = 0x78716c;
        else if (tile === 'temple_pad') color = 0xd4b678;
        else if (tile === 'plateau') color = 0xa89b62;

        g.fillStyle(color, 1);
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        g.lineStyle(1, 0x000000, 0.08);
        g.strokeRect(px, py, TILE_SIZE, TILE_SIZE);

        if (tile === 'water') {
          g.lineStyle(1, 0x38bdf8, 0.28);
          g.lineBetween(px + 8, py + 24, px + 36, py + 24);
        }
      }
    }
  }

  private spawnInitialMission1Entities(): void {
    for (const n of MISSION1_NODES) {
      this.spawnNode(n.id, n.kind, n.tx, n.ty, n.remaining, n.remaining);
    }

    this.spawnBuilding('camp_1', 'camp', MISSION1_CAMP_TILE.tx, MISSION1_CAMP_TILE.ty, 100);
    this.spawnBuilding(
      'temple_1',
      'megalith_temple',
      MISSION1_TEMPLE_TILE.tx,
      MISSION1_TEMPLE_TILE.ty,
      10,
    );

    this.spawnUnit('builder_1', 'builder', MISSION1_CAMP_TILE.tx + 1, MISSION1_CAMP_TILE.ty);
    this.spawnUnit('builder_2', 'builder', MISSION1_CAMP_TILE.tx, MISSION1_CAMP_TILE.ty + 1);
    this.spawnUnit(
      'luzzu_1',
      'luzzu',
      MISSION1_LUZZU_SPAWN_TILE.tx,
      MISSION1_LUZZU_SPAWN_TILE.ty,
    );
  }

  private spawnInitialMission2Entities(): void {
    for (const n of MISSION2_NODES) {
      this.spawnNode(n.id, n.kind, n.tx, n.ty, n.remaining, n.remaining);
    }

    this.spawnBuilding(
      'citadel_1',
      'melite_citadel',
      MISSION2_CITADEL_TILE.tx,
      MISSION2_CITADEL_TILE.ty,
      100,
      250,
    );
    this.spawnBuilding('m2_wall_1', 'rubble_wall', 12, 4, 100);
    this.spawnBuilding('m2_wall_2', 'rubble_wall', 12, 5, 100);

    this.spawnUnit('builder_1', 'builder', MISSION2_CITADEL_TILE.tx + 1, MISSION2_CITADEL_TILE.ty);
    this.spawnUnit('builder_2', 'builder', MISSION2_CITADEL_TILE.tx - 1, MISSION2_CITADEL_TILE.ty);
    this.spawnUnit('guard_1', 'militia', MISSION2_CITADEL_TILE.tx + 3, MISSION2_CITADEL_TILE.ty);
    this.spawnUnit('guard_2', 'militia', MISSION2_CITADEL_TILE.tx + 2, MISSION2_CITADEL_TILE.ty + 2);
    this.spawnUnit(
      'luzzu_1',
      'luzzu',
      MISSION2_LUZZU_SPAWN_TILE.tx,
      MISSION2_LUZZU_SPAWN_TILE.ty,
    );
  }

  private spawnInitialMission6Entities(): void {
    for (const n of MISSION6_NODES) {
      this.spawnNode(n.id, n.kind, n.tx, n.ty, n.remaining, n.remaining);
    }

    this.spawnBuilding('camp_1', 'camp', MISSION6_CAMP_TILE.tx, MISSION6_CAMP_TILE.ty, 100);
    this.spawnUnit('builder_1', 'builder', MISSION6_CAMP_TILE.tx + 1, MISSION6_CAMP_TILE.ty);
    this.spawnUnit('builder_2', 'builder', MISSION6_CAMP_TILE.tx, MISSION6_CAMP_TILE.ty + 1);
    this.spawnUnit(
      'luzzu_1',
      'luzzu',
      MISSION6_LUZZU_SPAWN_TILE.tx,
      MISSION6_LUZZU_SPAWN_TILE.ty,
    );
  }

  private spawnInitialMission7Entities(): void {
    for (const n of MISSION7_NODES) {
      this.spawnNode(n.id, n.kind, n.tx, n.ty, n.remaining, n.remaining);
    }
    this.spawnBuilding('camp_1', 'camp', MISSION7_CAMP_TILE.tx, MISSION7_CAMP_TILE.ty, 100);
    this.spawnUnit('builder_1', 'builder', MISSION7_CAMP_TILE.tx + 1, MISSION7_CAMP_TILE.ty);
    this.spawnUnit('builder_2', 'builder', MISSION7_CAMP_TILE.tx - 1, MISSION7_CAMP_TILE.ty);
    this.spawnUnit('guard_1', 'militia', MISSION7_CAMP_TILE.tx, MISSION7_CAMP_TILE.ty + 1);
    this.spawnUnit(
      'luzzu_1',
      'luzzu',
      MISSION7_LUZZU_SPAWN_TILE.tx,
      MISSION7_LUZZU_SPAWN_TILE.ty,
    );
  }

  private spawnInitialMission8Entities(): void {
    for (const n of MISSION8_NODES) {
      this.spawnNode(n.id, n.kind, n.tx, n.ty, n.remaining, n.remaining);
    }
    this.spawnBuilding('camp_1', 'melite_citadel', MISSION8_CAMP_TILE.tx, MISSION8_CAMP_TILE.ty, 100);
    this.spawnUnit('builder_1', 'builder', MISSION8_CAMP_TILE.tx + 1, MISSION8_CAMP_TILE.ty);
    this.spawnUnit('builder_2', 'builder', MISSION8_CAMP_TILE.tx - 1, MISSION8_CAMP_TILE.ty);
    this.spawnUnit('builder_3', 'builder', MISSION8_CAMP_TILE.tx, MISSION8_CAMP_TILE.ty + 1);
    this.spawnUnit(
      'luzzu_1',
      'luzzu',
      MISSION8_LUZZU_SPAWN_TILE.tx,
      MISSION8_LUZZU_SPAWN_TILE.ty,
    );
  }

  private restoreFromSnapshot(snap: ActiveMissionSnapshot): void {
    for (const n of snap.nodes) {
      const def = MISSION1_NODES.find((m) => m.id === n.id);
      const maxRem = n.maxRemaining ?? def?.remaining ?? n.remaining;
      this.spawnNode(n.id, n.kind, n.tx, n.ty, n.remaining, maxRem);
    }
    for (const b of snap.buildings) {
      this.spawnBuilding(b.id, b.kind, b.tx, b.ty, b.progress, b.hp);
    }
    for (const u of snap.units) {
      const tx = Math.floor(u.x / TILE_SIZE);
      const ty = Math.floor(u.y / TILE_SIZE);
      const entity = this.spawnUnit(u.id, u.kind, tx, ty, u.hp);
      entity.sprite.setPosition(u.x, u.y);
      entity.selectionRing.setPosition(u.x, u.y);
    }
  }

  private spawnNode(
    id: string,
    kind: ResourceNodeKind,
    tx: number,
    ty: number,
    remaining: number,
    maxRemaining = remaining,
  ): NodeEntity {
    const pos = this.tileToWorld(tx, ty);
    const tex = resolveSpriteTexture(this, FRAME_KEYS[kind], `tex_${kind}`);
    const sprite = this.add
      .image(pos.x, pos.y, tex.key, tex.frame)
      .setDisplaySize(MIN_TOUCH_HITBOX, MIN_TOUCH_HITBOX)
      .setInteractive({ useHandCursor: true })
      .setDepth(20);

    const remainingLabel = this.add
      .text(pos.x, pos.y + 22, `${remaining}/${maxRemaining}`, {
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fff8e7',
        backgroundColor: 'rgba(13,37,56,0.82)',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(21);

    const node: NodeEntity = {
      id,
      kind,
      tx,
      ty,
      sprite,
      remaining,
      maxRemaining,
      remainingLabel,
    };
    sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation();
      this.handleNodeTap(node);
    });
    this.nodes.push(node);
    return node;
  }

  private spawnBuilding(
    id: string,
    kind: BuildingKind,
    tx: number,
    ty: number,
    progress: number,
    hp = 120,
  ): BuildingEntity {
    const pos = this.tileToWorld(tx, ty);
    const tex = resolveSpriteTexture(this, FRAME_KEYS[kind], `tex_${kind}`);
    const size = kind === 'megalith_temple' || kind === 'melite_citadel' ? 64 : MIN_TOUCH_HITBOX;
    const sprite = this.add
      .image(pos.x, pos.y, tex.key, tex.frame)
      .setDisplaySize(size, size)
      .setInteractive({ useHandCursor: true })
      .setDepth(25);

    if (progress < 100) {
      sprite.setAlpha(0.5 + (progress / 100) * 0.5);
    }

    const label =
      kind === 'megalith_temple' || progress < 100
        ? this.add
            .text(pos.x, pos.y - 34, `${Math.round(progress)}%`, {
              fontSize: '11px',
              fontStyle: 'bold',
              color: '#fff8e7',
              backgroundColor: 'rgba(13,37,56,0.8)',
              padding: { x: 4, y: 1 },
            })
            .setOrigin(0.5)
            .setDepth(30)
        : undefined;

    const entity: BuildingEntity = { id, kind, tx, ty, sprite, hp, maxHp: 120, progress, label };
    if (kind === 'rubble_wall') {
      this.pathfinder.setBlockedTile(tx, ty, true);
    }

    sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation();
      this.handleBuildingTap(entity);
    });

    this.buildings.push(entity);
    return entity;
  }

  private spawnUnit(
    id: string,
    kind: UnitKind,
    tx: number,
    ty: number,
    hp = 100,
  ): UnitEntity {
    const pos = this.tileToWorld(tx, ty);
    const tex = resolveSpriteTexture(this, FRAME_KEYS[kind], `tex_${kind}`);
    const selectionRing = this.add
      .circle(pos.x, pos.y, 24, 0xe6b84c, 0.2)
      .setStrokeStyle(2, 0xe6b84c, 1)
      .setVisible(false)
      .setDepth(34);

    const sprite = this.add
      .image(pos.x, pos.y, tex.key, tex.frame)
      .setDisplaySize(MIN_TOUCH_HITBOX, MIN_TOUCH_HITBOX)
      .setInteractive({ useHandCursor: true })
      .setDepth(35);

    const unit: UnitEntity = {
      id,
      kind,
      sprite,
      selectionRing,
      hp,
      maxHp: 100,
      path: [],
      targetNodeId: null,
      targetBuildingId: null,
      targetUnitId: null,
      gatherTimerMs: 0,
      attackTimerMs: 0,
    };

    sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation();
      this.handleUnitTap(unit);
    });

    this.units.push(unit);
    return unit;
  }

  private createOnboardingPointer(): void {
    const builder = this.units.find((u) => u.kind === 'builder');
    if (!builder) return;
    this.onboardingPointer = this.add
      .image(builder.sprite.x, builder.sprite.y - 30, 'tex_pointer')
      .setDepth(150);

    this.tweens.add({
      targets: this.onboardingPointer,
      y: builder.sprite.y - 42,
      scale: 1.15,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });
  }

  private advanceOnboarding(next: 'tap_quarry' | 'done'): void {
    this.onboardingStep = next;
    if (!this.onboardingPointer) return;

    if (next === 'tap_quarry') {
      const quarry = this.nodes.find((n) => n.kind === 'quarry');
      if (quarry) {
        this.tweens.killTweensOf(this.onboardingPointer);
        this.onboardingPointer.setPosition(quarry.sprite.x, quarry.sprite.y - 30);
        this.tweens.add({
          targets: this.onboardingPointer,
          y: quarry.sprite.y - 42,
          scale: 1.15,
          duration: 600,
          yoyo: true,
          repeat: -1,
        });
      }
    } else if (this.missionId === 7) {
      ModalOverlay.showChoiceModal({
        title: 'Water & Language Exchange',
        prompt: 'Villagers are building stone irrigation channels. How should they organize?',
        optionA: {
          label: 'Dig shared garden channels (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            SaveManager.unlockCodexCard('maltese_language');
            this.paused = false;
            this.showBanner('Gardens flourishing! +30🥐');
          },
        },
        optionB: {
          label: 'Quarry extra terrace stones (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Terrace stones ready! +35🪨');
          },
        },
      });
    } else if (this.missionId === 8) {
      ModalOverlay.showChoiceModal({
        title: 'Valletta City Charter',
        prompt: 'While laying out Valletta’s grid streets, what civic project comes first?',
        optionA: {
          label: 'Fund the Sacra Infermeria Hospital (+25🥐 & +20🪨)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('orders_hospitals');
            this.paused = false;
            this.showBanner('Sacra Infermeria blessed! +25🥐 +20🪨');
          },
        },
        optionB: {
          label: 'Train stone-mason craft guilds (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            SaveManager.unlockCodexCard('maltese_crafts_guilds');
            this.paused = false;
            this.showBanner('Craft guilds organized! +40🪨');
          },
        },
      });
    } else {
      this.onboardingPointer.destroy();
      this.onboardingPointer = null;
    }
  }

  private handleUnitTap(unit: UnitEntity): void {
    if (unit.kind === 'raider') return;
    if (this.pendingPlacement) {
      FeedbackManager.play('locked');
      this.showBanner('Tap a glowing green square to build!');
      return;
    }
    FeedbackManager.play('tap');

    const now = this.time.now;
    const isDoubleTap = unit.id === this.lastTappedUnitId && now - this.lastTappedAt < 380;
    this.lastTappedUnitId = unit.id;
    this.lastTappedAt = now;

    if (isDoubleTap) {
      this.selectAllOfKind(unit.kind);
      this.showBanner(`All ${unit.kind === 'luzzu' ? 'Luzzu boats' : `${unit.kind}s`} selected!`);
    } else if (this.missionId === 7) {
      ModalOverlay.showChoiceModal({
        title: 'Water & Language Exchange',
        prompt: 'Villagers are building stone irrigation channels. How should they organize?',
        optionA: {
          label: 'Dig shared garden channels (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            SaveManager.unlockCodexCard('maltese_language');
            this.paused = false;
            this.showBanner('Gardens flourishing! +30🥐');
          },
        },
        optionB: {
          label: 'Quarry extra terrace stones (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Terrace stones ready! +35🪨');
          },
        },
      });
    } else if (this.missionId === 8) {
      ModalOverlay.showChoiceModal({
        title: 'Valletta City Charter',
        prompt: 'While laying out Valletta’s grid streets, what civic project comes first?',
        optionA: {
          label: 'Fund the Sacra Infermeria Hospital (+25🥐 & +20🪨)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('orders_hospitals');
            this.paused = false;
            this.showBanner('Sacra Infermeria blessed! +25🥐 +20🪨');
          },
        },
        optionB: {
          label: 'Train stone-mason craft guilds (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            SaveManager.unlockCodexCard('maltese_crafts_guilds');
            this.paused = false;
            this.showBanner('Craft guilds organized! +40🪨');
          },
        },
      });
    } else {
      this.selectOnlyUnit(unit.id);
    }

    if (this.onboardingStep === 'select_builder' && unit.kind === 'builder') {
      this.advanceOnboarding('tap_quarry');
    }

    if (unit.kind === 'builder') {
      const bakeryCost = this.formatCostLabel(BUILDING_COSTS.pastizzerija);
      this.touchController.showRadialMenu(unit.sprite.x, unit.sprite.y, [
        {
          id: 'quarry',
          label: 'Quarry',
          color: 0xd4a343,
          onSelect: () => {
            const q = this.nodes.find((n) => n.kind === 'quarry');
            if (q) this.orderSelectedToNode(q);
          },
        },
        {
          id: 'pastizzerija',
          label: `Bakery\n${bakeryCost}`,
          color: 0xb45309,
          onSelect: () => this.tryBuildStructure('pastizzerija'),
        },
        {
          id: 'torri',
          label: `Torri\n${this.formatCostLabel(this.getEffectiveBuildingCost('torri'))}`,
          color: 0x0f766e,
          onSelect: () => this.tryBuildStructure('torri'),
        },
        {
          id: 'temple',
          label: this.missionId === 2 ? 'Wall\n20🪨' : 'Temple\n10🪨/step',
          color: 0x15803d,
          onSelect: () => {
            if (this.missionId === 2) {
              this.tryBuildStructure('rubble_wall');
            } else if (this.missionId === 7) {
      ModalOverlay.showChoiceModal({
        title: 'Water & Language Exchange',
        prompt: 'Villagers are building stone irrigation channels. How should they organize?',
        optionA: {
          label: 'Dig shared garden channels (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            SaveManager.unlockCodexCard('maltese_language');
            this.paused = false;
            this.showBanner('Gardens flourishing! +30🥐');
          },
        },
        optionB: {
          label: 'Quarry extra terrace stones (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Terrace stones ready! +35🪨');
          },
        },
      });
    } else if (this.missionId === 8) {
      ModalOverlay.showChoiceModal({
        title: 'Valletta City Charter',
        prompt: 'While laying out Valletta’s grid streets, what civic project comes first?',
        optionA: {
          label: 'Fund the Sacra Infermeria Hospital (+25🥐 & +20🪨)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('orders_hospitals');
            this.paused = false;
            this.showBanner('Sacra Infermeria blessed! +25🥐 +20🪨');
          },
        },
        optionB: {
          label: 'Train stone-mason craft guilds (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            SaveManager.unlockCodexCard('maltese_crafts_guilds');
            this.paused = false;
            this.showBanner('Craft guilds organized! +40🪨');
          },
        },
      });
    } else {
              const temple = this.buildings.find((b) => b.kind === 'megalith_temple');
              if (temple) this.orderSelectedToBuilding(temple);
            }
          },
        },
      ]);
    } else if (unit.kind === 'luzzu') {
      this.touchController.showRadialMenu(unit.sprite.x, unit.sprite.y, [
        {
          id: 'fish',
          label: 'Fish',
          color: 0x0369a1,
          onSelect: () => {
            const fish = this.nodes.find((n) => n.kind === 'fish_shoal');
            if (fish) this.orderSelectedToNode(fish);
          },
        },
      ]);
    }
  }

  private handleNodeTap(node: NodeEntity): void {
    this.touchController.hideRadialMenu();
    if (this.pendingPlacement) {
      FeedbackManager.play('locked');
      this.showBanner('Tap a glowing green square to build!');
      return;
    }
    if (this.pendingRallyPoint) {
      this.setRallyTarget({ tx: node.tx, ty: node.ty, nodeId: node.id });
      return;
    }
    if (this.selectedUnitIds.size === 0) {
      // Auto-select appropriate unit if none selected
      const needsLuzzu = node.kind === 'fish_shoal' || node.kind === 'survivor_raft';
      const fallback = this.units.find((u) =>
        needsLuzzu ? u.kind === 'luzzu' : u.kind === 'builder',
      );
      if (fallback) this.selectOnlyUnit(fallback.id);
    }
    const labelPrefix =
      node.kind === 'quarry'
        ? 'Limestone Quarry'
        : node.kind === 'olive_tree'
          ? 'Olive Grove'
          : node.kind === 'survivor_raft'
            ? 'Stranded Raft'
            : 'Fish Shoal';
    this.showBanner(`${labelPrefix}: ${node.remaining}/${node.maxRemaining}`);
    this.orderSelectedToNode(node);
  }

  private handleBuildingTap(building: BuildingEntity): void {
    this.touchController.hideRadialMenu();
    if (this.pendingPlacement) {
      FeedbackManager.play('locked');
      this.showBanner('Tap a glowing green square to build!');
      return;
    }
    if (this.pendingRallyPoint) {
      this.setRallyTarget({ tx: building.tx, ty: building.ty, buildingId: building.id });
      return;
    }
    if (building.kind === 'pastizzerija' && building.progress >= 100) {
      this.triggerPastizziBake();
      return;
    }

    if (building.kind === 'camp' || building.kind === 'melite_citadel') {
      const builderCost = this.formatCostLabel(UNIT_COSTS.builder);
      const guardCost = this.formatCostLabel(UNIT_COSTS.militia);
      this.touchController.showRadialMenu(building.sprite.x, building.sprite.y, [
        {
          id: 'train_builder',
          label: `+Builder\n${builderCost}`,
          color: 0x1d4ed8,
          onSelect: () => this.tryTrainUnit('builder'),
        },
        {
          id: 'train_militia',
          label: `+Guard\n${guardCost}`,
          color: 0xb91c1c,
          onSelect: () => this.tryTrainUnit('militia'),
        },
        {
          id: 'set_rally',
          label: 'Rally\nPoint',
          color: 0x0284c7,
          onSelect: () => {
            this.pendingRallyPoint = true;
            this.showBanner('Tap a Quarry, Temple, or grass to set Rally Point');
          },
        },
      ]);
      return;
    }

    if (building.progress < 100) {
      this.orderSelectedToBuilding(building);
    }
  }

  private handleWorldTap(worldX: number, worldY: number): void {
    this.touchController.hideRadialMenu();
    const tx = Phaser.Math.Clamp(Math.floor(worldX / TILE_SIZE), 0, MISSION1_COLS - 1);
    const ty = Phaser.Math.Clamp(Math.floor(worldY / TILE_SIZE), 0, MISSION1_ROWS - 1);

    if (this.pendingRallyPoint) {
      this.setRallyTarget({ tx, ty });
      return;
    }

    if (this.pendingPlacement) {
      if (this.canPlaceBuildingAt(tx, ty)) {
        const kind = this.pendingPlacement;
        this.clearPlacementGuide();
        this.placeBuildingAt(kind, tx, ty);
      } else if (this.missionId === 7) {
      ModalOverlay.showChoiceModal({
        title: 'Water & Language Exchange',
        prompt: 'Villagers are building stone irrigation channels. How should they organize?',
        optionA: {
          label: 'Dig shared garden channels (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            SaveManager.unlockCodexCard('maltese_language');
            this.paused = false;
            this.showBanner('Gardens flourishing! +30🥐');
          },
        },
        optionB: {
          label: 'Quarry extra terrace stones (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Terrace stones ready! +35🪨');
          },
        },
      });
    } else if (this.missionId === 8) {
      ModalOverlay.showChoiceModal({
        title: 'Valletta City Charter',
        prompt: 'While laying out Valletta’s grid streets, what civic project comes first?',
        optionA: {
          label: 'Fund the Sacra Infermeria Hospital (+25🥐 & +20🪨)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('orders_hospitals');
            this.paused = false;
            this.showBanner('Sacra Infermeria blessed! +25🥐 +20🪨');
          },
        },
        optionB: {
          label: 'Train stone-mason craft guilds (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            SaveManager.unlockCodexCard('maltese_crafts_guilds');
            this.paused = false;
            this.showBanner('Craft guilds organized! +40🪨');
          },
        },
      });
    } else {
        FeedbackManager.play('locked');
        this.showBanner('Tap a glowing green square to build!');
      }
      return;
    }

    // Move selected units to tapped tile
    for (const id of this.selectedUnitIds) {
      const u = this.units.find((unit) => unit.id === id);
      if (!u) continue;
      u.targetNodeId = null;
      u.targetBuildingId = null;
      const domain = u.kind === 'luzzu' ? 'water' : 'land';
      const start = {
        tx: Math.floor(u.sprite.x / TILE_SIZE),
        ty: Math.floor(u.sprite.y / TILE_SIZE),
      };
      u.path = this.pathfinder.findPath(start, { tx, ty }, domain, true);
    }
    this.pathFadeTimerMs = 2200;
  }

  private handleHudAction(action: string): void {
    this.touchController.hideRadialMenu();
    switch (action) {
      case 'selectAllBuilders':
        this.selectAllOfKind('builder');
        this.showBanner('All Builders selected!');
        break;
      case 'focusIdleBuilder':
        this.focusNextIdleBuilder();
        break;
      case 'togglePause':
        this.paused = !this.paused;
        this.showBanner(this.paused ? 'Game Paused' : 'Game Resumed');
        this.emitHudState();
        break;
      case 'buildPastizzerija':
        this.tryBuildStructure('pastizzerija');
        break;
      case 'buildRubbleWall':
        this.tryBuildStructure('rubble_wall');
        break;
      case 'trainLuzzu':
        this.tryTrainUnit('luzzu');
        break;
      case 'bakePastizzi':
        this.triggerPastizziBake();
        break;
      case 'returnToMap':
        SaveManager.flushActiveMission();
        this.scene.start('ArchipelagoMapScene');
        break;
    }
  }

  private getEffectiveBuildingCost(
    kind: Exclude<BuildingKind, 'camp' | 'megalith_temple'>,
  ): { limestone: number; provisions: number; timber: number } {
    const base = BUILDING_COSTS[kind];
    if (this.doctrine === 'master_masons') {
      return {
        limestone: Math.floor(base.limestone * 0.8),
        provisions: base.provisions,
        timber: base.timber,
      };
    }
    return { ...base };
  }

  private tryBuildStructure(kind: Exclude<BuildingKind, 'camp' | 'megalith_temple'>): void {
    if (this.pendingPlacement === kind) {
      this.clearPlacementGuide();
      this.showBanner('Build cancelled');
      return;
    }

    const cost = this.getEffectiveBuildingCost(kind);
    if (!this.economy.canAfford(cost)) {
      FeedbackManager.play('locked');
      this.showBanner(`Need ${cost.limestone} Limestone & ${cost.timber} Timber!`);
      return;
    }

    this.enterPlacementMode(kind);
  }

  private enterPlacementMode(kind: Exclude<BuildingKind, 'camp' | 'megalith_temple'>): void {
    this.touchController.hideRadialMenu();
    this.pendingRallyPoint = false;
    this.clearPlacementGuide();
    this.pendingPlacement = kind;

    // Highlight valid buildable squares in glowing green, blocked squares in faint red
    const overlay = this.add.graphics().setDepth(18);
    for (let ty = 0; ty < MISSION1_ROWS; ty++) {
      for (let tx = 0; tx < MISSION1_COLS; tx++) {
        if (!this.revealedTiles.has(`${tx},${ty}`)) continue;
        const valid = this.canPlaceBuildingAt(tx, ty);
        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;
        if (valid) {
          overlay.fillStyle(0x22c55e, 0.28);
          overlay.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          overlay.lineStyle(2, 0x4ade80, 0.75);
          overlay.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        } else if (this.missionId === 7) {
      ModalOverlay.showChoiceModal({
        title: 'Water & Language Exchange',
        prompt: 'Villagers are building stone irrigation channels. How should they organize?',
        optionA: {
          label: 'Dig shared garden channels (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            SaveManager.unlockCodexCard('maltese_language');
            this.paused = false;
            this.showBanner('Gardens flourishing! +30🥐');
          },
        },
        optionB: {
          label: 'Quarry extra terrace stones (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Terrace stones ready! +35🪨');
          },
        },
      });
    } else if (this.missionId === 8) {
      ModalOverlay.showChoiceModal({
        title: 'Valletta City Charter',
        prompt: 'While laying out Valletta’s grid streets, what civic project comes first?',
        optionA: {
          label: 'Fund the Sacra Infermeria Hospital (+25🥐 & +20🪨)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('orders_hospitals');
            this.paused = false;
            this.showBanner('Sacra Infermeria blessed! +25🥐 +20🪨');
          },
        },
        optionB: {
          label: 'Train stone-mason craft guilds (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            SaveManager.unlockCodexCard('maltese_crafts_guilds');
            this.paused = false;
            this.showBanner('Craft guilds organized! +40🪨');
          },
        },
      });
    } else {
          overlay.fillStyle(0xef4444, 0.14);
          overlay.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        }
      }
    }
    this.tweens.add({
      targets: overlay,
      alpha: 0.55,
      duration: 650,
      yoyo: true,
      repeat: -1,
    });
    this.placementOverlay = overlay;

    // Find a recommended open tile near camp for the animated ghost + pointer guide
    const camp = this.buildings.find(
      (b) => b.kind === 'camp' || b.kind === 'melite_citadel',
    );
    const baseTx = camp ? camp.tx : MISSION1_CAMP_TILE.tx;
    const baseTy = camp ? camp.ty : MISSION1_CAMP_TILE.ty;
    let sample: { tx: number; ty: number } | null = null;
    for (let r = 1; r <= 5 && !sample; r++) {
      for (let dy = -r; dy <= r && !sample; dy++) {
        for (let dx = -r; dx <= r && !sample; dx++) {
          const tx = baseTx + dx;
          const ty = baseTy + dy;
          if (this.canPlaceBuildingAt(tx, ty)) {
            sample = { tx, ty };
          }
        }
      }
    }

    this.placementSampleTile = sample;
    if (sample) {
      const pos = this.tileToWorld(sample.tx, sample.ty);
      const tex = resolveSpriteTexture(this, FRAME_KEYS[kind], `tex_${kind}`);
      const ghost = this.add
        .image(pos.x, pos.y, tex.key, tex.frame)
        .setDisplaySize(MIN_TOUCH_HITBOX, MIN_TOUCH_HITBOX)
        .setAlpha(0.72)
        .setTint(0x86efac)
        .setDepth(140);
      this.tweens.add({
        targets: ghost,
        alpha: 0.35,
        scaleX: ghost.scaleX * 1.08,
        scaleY: ghost.scaleY * 1.08,
        duration: 550,
        yoyo: true,
        repeat: -1,
      });
      this.placementGhost = ghost;

      const pointer = this.add
        .image(pos.x, pos.y - 32, 'tex_pointer')
        .setDepth(155);
      this.tweens.add({
        targets: pointer,
        y: pos.y - 44,
        scale: 1.15,
        duration: 550,
        yoyo: true,
        repeat: -1,
      });
      this.placementPointer = pointer;
    }

    const displayName =
      kind === 'pastizzerija'
        ? 'Pastizzerija'
        : kind === 'torri'
          ? 'Torri Watchtower'
          : 'Rubble Wall';
    this.showBanner(`Tap a green square to place ${displayName}`);
  }

  public getPlacementSampleTile(): { tx: number; ty: number } | null {
    return this.placementSampleTile;
  }

  private clearPlacementGuide(): void {
    this.pendingPlacement = null;
    this.placementSampleTile = null;
    if (this.placementOverlay) {
      this.tweens.killTweensOf(this.placementOverlay);
      this.placementOverlay.destroy();
      this.placementOverlay = null;
    }
    if (this.placementGhost) {
      this.tweens.killTweensOf(this.placementGhost);
      this.placementGhost.destroy();
      this.placementGhost = null;
    }
    if (this.placementPointer) {
      this.tweens.killTweensOf(this.placementPointer);
      this.placementPointer.destroy();
      this.placementPointer = null;
    }
  }

  private canPlaceBuildingAt(tx: number, ty: number): boolean {
    if (!this.pathfinder.isTraversable(tx, ty, 'land')) return false;
    if (this.buildings.some((b) => b.tx === tx && b.ty === ty)) return false;
    if (this.nodes.some((n) => n.tx === tx && n.ty === ty)) return false;
    return true;
  }

  private placeBuildingAt(
    kind: Exclude<BuildingKind, 'camp' | 'megalith_temple'>,
    tx: number,
    ty: number,
  ): void {
    if (!this.canPlaceBuildingAt(tx, ty)) {
      FeedbackManager.play('locked');
      this.showBanner('Cannot build on water or cliffs!');
      return;
    }
    const cost = this.getEffectiveBuildingCost(kind);
    if (!this.economy.spend(cost)) {
      FeedbackManager.play('locked');
      return;
    }

    const id = `${kind}_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    const building = this.spawnBuilding(id, kind, tx, ty, 100);
    this.stats.structuresBuilt += 1;
    FeedbackManager.play(kind === 'pastizzerija' ? 'bakery' : 'chisel');
    FeedbackManager.vibrate(20);

    if (kind === 'pastizzerija') {
      SaveManager.unlockCodexCard('pastizzi');
      this.economy.bakePastizziBatch();
      if (this.doctrine === 'fast_pastizzi') {
        this.economy.add('provisions', 10);
      }
      SaveManager.recordDailyProgress('pastizzi_baked', 1);
      this.showBanner('Pastizzerija built! Pastizzi speed aura active!');
    } else if (kind === 'rubble_wall') {
      SaveManager.unlockCodexCard('hajt_tas_sejjieh');
      SaveManager.recordDailyProgress('walls_built', 1);
      this.showBanner('Ħajt tas-Sejjieħ wall built!');
    } else if (kind === 'torri') {
      SaveManager.unlockCodexCard('torri_watchtowers');
      this.showBanner('Torri Watchtower built! Reveals coast & fires beacons!');
    }

    this.updateFogOfWar();
    this.emitHudState();
    SaveManager.saveActiveMission(this.createSnapshot());
    void building;
  }

  private tryTrainUnit(kind: Exclude<UnitKind, 'raider'>): void {
    const cost = UNIT_COSTS[kind];
    if (!this.economy.spend(cost)) {
      FeedbackManager.play('locked');
      this.showBanner(`Need ${cost.provisions} Provisions & ${cost.timber} Timber!`);
      return;
    }

    const campTile =
      this.missionId === 2
        ? MISSION2_CITADEL_TILE
        : this.missionId === 6
          ? MISSION6_CAMP_TILE
          : this.missionId === 7
            ? MISSION7_CAMP_TILE
            : this.missionId === 8
              ? MISSION8_CAMP_TILE
              : MISSION1_CAMP_TILE;
    const luzzuTile =
      this.missionId === 2
        ? MISSION2_LUZZU_SPAWN_TILE
        : this.missionId === 6
          ? MISSION6_LUZZU_SPAWN_TILE
          : this.missionId === 7
            ? MISSION7_LUZZU_SPAWN_TILE
            : this.missionId === 8
              ? MISSION8_LUZZU_SPAWN_TILE
              : MISSION1_LUZZU_SPAWN_TILE;
    const spawnTile =
      kind === 'luzzu'
        ? luzzuTile
        : { tx: campTile.tx + 1, ty: campTile.ty + 1 };

    const unit = this.spawnUnit(
      `${kind}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      kind,
      spawnTile.tx,
      spawnTile.ty,
    );
    FeedbackManager.play(kind === 'luzzu' ? 'splash' : 'bell');
    this.selectOnlyUnit(unit.id);

    // Smart Rally Point auto-dispatch for newly trained land units
    if (this.rallyTarget && kind !== 'luzzu') {
      if (this.rallyTarget.nodeId) {
        const node = this.nodes.find((n) => n.id === this.rallyTarget?.nodeId);
        if (node) this.orderSelectedToNode(node);
      } else if (this.rallyTarget.buildingId) {
        const bld = this.buildings.find((b) => b.id === this.rallyTarget?.buildingId);
        if (bld) this.orderSelectedToBuilding(bld);
      } else if (this.missionId === 7) {
      ModalOverlay.showChoiceModal({
        title: 'Water & Language Exchange',
        prompt: 'Villagers are building stone irrigation channels. How should they organize?',
        optionA: {
          label: 'Dig shared garden channels (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            SaveManager.unlockCodexCard('maltese_language');
            this.paused = false;
            this.showBanner('Gardens flourishing! +30🥐');
          },
        },
        optionB: {
          label: 'Quarry extra terrace stones (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Terrace stones ready! +35🪨');
          },
        },
      });
    } else if (this.missionId === 8) {
      ModalOverlay.showChoiceModal({
        title: 'Valletta City Charter',
        prompt: 'While laying out Valletta’s grid streets, what civic project comes first?',
        optionA: {
          label: 'Fund the Sacra Infermeria Hospital (+25🥐 & +20🪨)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('orders_hospitals');
            this.paused = false;
            this.showBanner('Sacra Infermeria blessed! +25🥐 +20🪨');
          },
        },
        optionB: {
          label: 'Train stone-mason craft guilds (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            SaveManager.unlockCodexCard('maltese_crafts_guilds');
            this.paused = false;
            this.showBanner('Craft guilds organized! +40🪨');
          },
        },
      });
    } else {
        unit.path = this.pathfinder.findPath(
          spawnTile,
          { tx: this.rallyTarget.tx, ty: this.rallyTarget.ty },
          'land',
          true,
        );
        this.pathFadeTimerMs = 2200;
      }
    }

    this.updateFogOfWar();
    this.emitHudState();
    SaveManager.saveActiveMission(this.createSnapshot());
  }

  private triggerPastizziBake(): void {
    const bakery = this.buildings.find((b) => b.kind === 'pastizzerija' && b.progress >= 100);
    if (!bakery) {
      FeedbackManager.play('locked');
      this.showBanner('Build a Pastizzerija first!');
      return;
    }
    this.economy.bakePastizziBatch();
    const bonus = this.doctrine === 'fast_pastizzi' ? 10 : 0;
    if (bonus > 0) this.economy.add('provisions', bonus);
    SaveManager.recordDailyProgress('pastizzi_baked', 1);
    if (this.economy.getPastizziBaked() >= PASTIZZI_TARGET_BATCHES) {
      SaveManager.unlockBadge('master_baker');
    }
    this.spawnFloatingText(bakery.sprite.x, bakery.sprite.y - 20, `+${25 + bonus} 🥐`, '#fde047');
    FeedbackManager.play('bakery');
    FeedbackManager.vibrate(15);
    this.showBanner(`Fresh Pastizzi baked! (${this.economy.getPastizziBaked()}/${PASTIZZI_TARGET_BATCHES})`);
    this.emitHudState();
    if (
      this.templeMilestoneShown &&
      !this.allTasksCompleted &&
      this.economy.getPastizziBaked() >= PASTIZZI_TARGET_BATCHES
    ) {
      this.triggerVictory();
    }
  }

  private selectOnlyUnit(unitId: string): void {
    this.selectedUnitIds.clear();
    this.selectedUnitIds.add(unitId);
    for (const u of this.units) {
      u.selectionRing.setVisible(u.id === unitId);
    }
  }

  private selectAllOfKind(kind: UnitKind): void {
    this.selectedUnitIds.clear();
    for (const u of this.units) {
      if (u.kind === kind) {
        this.selectedUnitIds.add(u.id);
        u.selectionRing.setVisible(true);
      } else if (this.missionId === 7) {
      ModalOverlay.showChoiceModal({
        title: 'Water & Language Exchange',
        prompt: 'Villagers are building stone irrigation channels. How should they organize?',
        optionA: {
          label: 'Dig shared garden channels (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            SaveManager.unlockCodexCard('maltese_language');
            this.paused = false;
            this.showBanner('Gardens flourishing! +30🥐');
          },
        },
        optionB: {
          label: 'Quarry extra terrace stones (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Terrace stones ready! +35🪨');
          },
        },
      });
    } else if (this.missionId === 8) {
      ModalOverlay.showChoiceModal({
        title: 'Valletta City Charter',
        prompt: 'While laying out Valletta’s grid streets, what civic project comes first?',
        optionA: {
          label: 'Fund the Sacra Infermeria Hospital (+25🥐 & +20🪨)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('orders_hospitals');
            this.paused = false;
            this.showBanner('Sacra Infermeria blessed! +25🥐 +20🪨');
          },
        },
        optionB: {
          label: 'Train stone-mason craft guilds (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            SaveManager.unlockCodexCard('maltese_crafts_guilds');
            this.paused = false;
            this.showBanner('Craft guilds organized! +40🪨');
          },
        },
      });
    } else {
        u.selectionRing.setVisible(false);
      }
    }
  }

  private focusNextIdleBuilder(): void {
    const idle = this.units.find(
      (u) =>
        u.kind === 'builder' &&
        u.path.length === 0 &&
        !u.targetNodeId &&
        !u.targetBuildingId,
    );
    if (!idle) {
      this.showBanner('All builders are busy!');
      return;
    }
    this.selectOnlyUnit(idle.id);
    this.cameras.main.pan(idle.sprite.x, idle.sprite.y, 260, 'Sine.easeOut');
    this.showBanner('Idle Builder selected');
  }

  private setRallyTarget(target: { tx: number; ty: number; nodeId?: string; buildingId?: string }): void {
    this.pendingRallyPoint = false;
    this.rallyTarget = target;
    this.drawRallyLine();
    FeedbackManager.play('bell');
    this.showBanner('Rally Point set!');
  }

  private drawRallyLine(): void {
    this.rallyGraphics.clear();
    if (!this.rallyTarget) return;
    const camp = this.buildings.find(
      (b) => b.kind === 'camp' || b.kind === 'melite_citadel',
    );
    if (!camp) return;
    const dest = this.tileToWorld(this.rallyTarget.tx, this.rallyTarget.ty);
    this.rallyGraphics.lineStyle(2, 0x38bdf8, 0.85);
    this.rallyGraphics.lineBetween(camp.sprite.x, camp.sprite.y, dest.x, dest.y);
    this.rallyGraphics.fillStyle(0x38bdf8, 0.95);
    this.rallyGraphics.fillCircle(dest.x, dest.y, 6);
  }

  private handleMinimapJump(payload: { nx: number; ny: number }): void {
    const worldW = MISSION1_COLS * TILE_SIZE;
    const worldH = MISSION1_ROWS * TILE_SIZE;
    this.cameras.main.centerOn(payload.nx * worldW, payload.ny * worldH);
  }

  private handleHudSelectUnit(unitId: string): void {
    const unit = this.units.find((u) => u.id === unitId);
    if (!unit) return;
    this.selectOnlyUnit(unit.id);
    this.cameras.main.pan(unit.sprite.x, unit.sprite.y, 220, 'Sine.easeOut');
  }

  private handleFocusWorld(pos: { x: number; y: number }): void {
    this.cameras.main.pan(pos.x, pos.y, 260, 'Sine.easeOut');
  }

  private findFriendlyUnitNear(worldX: number, worldY: number): UnitEntity | null {
    for (const u of this.units) {
      if (u.kind === 'raider') continue;
      if (Phaser.Math.Distance.Between(worldX, worldY, u.sprite.x, u.sprite.y) <= 30) {
        return u;
      }
    }
    return null;
  }

  private handleDragAssign(
    startWorldX: number,
    startWorldY: number,
    endWorldX: number,
    endWorldY: number,
  ): boolean {
    const unit = this.findFriendlyUnitNear(startWorldX, startWorldY);
    if (!unit) return false;
    this.selectOnlyUnit(unit.id);

    const node = this.nodes.find(
      (n) => Phaser.Math.Distance.Between(endWorldX, endWorldY, n.sprite.x, n.sprite.y) <= 32,
    );
    if (node) {
      this.orderSelectedToNode(node);
      return true;
    }

    const bld = this.buildings.find(
      (b) => Phaser.Math.Distance.Between(endWorldX, endWorldY, b.sprite.x, b.sprite.y) <= 36,
    );
    if (bld && bld.progress < 100) {
      this.orderSelectedToBuilding(bld);
      return true;
    }

    const tx = Phaser.Math.Clamp(Math.floor(endWorldX / TILE_SIZE), 0, MISSION1_COLS - 1);
    const ty = Phaser.Math.Clamp(Math.floor(endWorldY / TILE_SIZE), 0, MISSION1_ROWS - 1);
    const domain = unit.kind === 'luzzu' ? 'water' : 'land';
    const start = {
      tx: Math.floor(unit.sprite.x / TILE_SIZE),
      ty: Math.floor(unit.sprite.y / TILE_SIZE),
    };
    unit.targetNodeId = null;
    unit.targetBuildingId = null;
    unit.path = this.pathfinder.findPath(start, { tx, ty }, domain, true);
    this.pathFadeTimerMs = 2200;
    return true;
  }

  private spawnFloatingText(x: number, y: number, text: string, color = '#fff8e7'): void {
    const label = this.add
      .text(x, y, text, {
        fontSize: '12px',
        fontStyle: 'bold',
        color,
        stroke: '#0d2538',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(160);

    this.tweens.add({
      targets: label,
      y: y - 26,
      alpha: 0,
      duration: 900,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private orderSelectedToNode(node: NodeEntity): void {
    if (this.onboardingStep !== 'done' && node.kind === 'quarry') {
      this.advanceOnboarding('done');
    }

    let ordered = false;
    const isWaterNode = node.kind === 'fish_shoal' || node.kind === 'survivor_raft';
    for (const id of this.selectedUnitIds) {
      const u = this.units.find((unit) => unit.id === id);
      if (!u) continue;
      if (isWaterNode && u.kind !== 'luzzu') continue;
      if (!isWaterNode && u.kind !== 'builder') continue;

      const domain = u.kind === 'luzzu' ? 'water' : 'land';
      const start = {
        tx: Math.floor(u.sprite.x / TILE_SIZE),
        ty: Math.floor(u.sprite.y / TILE_SIZE),
      };
      u.path = this.pathfinder.findPath(start, { tx: node.tx, ty: node.ty }, domain, true);
      u.targetNodeId = node.id;
      u.targetBuildingId = null;
      ordered = true;
    }

    if (ordered) {
      this.pathFadeTimerMs = 2200;
      FeedbackManager.play(node.kind === 'fish_shoal' ? 'splash' : 'chisel');
    }
  }

  private orderSelectedToBuilding(building: BuildingEntity): void {
    for (const id of this.selectedUnitIds) {
      const u = this.units.find((unit) => unit.id === id);
      if (!u || u.kind !== 'builder') continue;
      const start = {
        tx: Math.floor(u.sprite.x / TILE_SIZE),
        ty: Math.floor(u.sprite.y / TILE_SIZE),
      };
      u.path = this.pathfinder.findPath(start, { tx: building.tx, ty: building.ty }, 'land', true);
      u.targetBuildingId = building.id;
      u.targetNodeId = null;
    }
    this.pathFadeTimerMs = 2200;
  }

  private isSlowMoActive(): boolean {
    return (
      this.difficulty === 'explorer' &&
      (this.touchController.isRadialMenuOpen() ||
        this.pendingPlacement !== null ||
        this.pendingRallyPoint)
    );
  }

  public update(_time: number, delta: number): void {
    if (this.allTasksCompleted) return;

    if (this.bannerTimerMs > 0) {
      this.bannerTimerMs -= delta;
      if (this.bannerTimerMs <= 0) {
        this.statusBanner = '';
      }
    }

    if (this.pathFadeTimerMs > 0) {
      this.pathFadeTimerMs = Math.max(0, this.pathFadeTimerMs - delta);
    }
    this.drawActivePaths();

    if (this.paused) {
      this.emitHudState();
      return;
    }

    const simDelta = this.isSlowMoActive() ? delta * 0.25 : delta;
    this.elapsedSeconds += simDelta / 1000;
    this.economy.update(simDelta);

    // Passive Pastizzerija baking every 18 seconds
    const hasBakery = this.buildings.some((b) => b.kind === 'pastizzerija' && b.progress >= 100);
    if (hasBakery) {
      this.autoBakeTimerMs += simDelta;
      if (this.autoBakeTimerMs >= 18_000) {
        this.autoBakeTimerMs = 0;
        this.economy.bakePastizziBatch();
        FeedbackManager.play('bakery');
        if (
          this.templeMilestoneShown &&
          !this.allTasksCompleted &&
          this.economy.getPastizziBaked() >= PASTIZZI_TARGET_BATCHES
        ) {
          this.triggerVictory();
        }
      }
    }

    // Mid-mission Choice Moment (pauses briefly while player decides)
    const choiceTriggerTime = this.missionId === 6 ? 20 : 28;
    if (!this.choiceShown && this.elapsedSeconds >= choiceTriggerTime) {
      this.triggerChoiceMoment();
    }

    // Mission 2 Roman coastal landings (both modes) & Mission 1 Commander raiders (Mission 6 is peaceful rescue)
    if (this.missionId === 2 || (this.missionId === 1 && this.difficulty === 'commander')) {
      const raiderInterval =
        this.missionId === 2
          ? this.difficulty === 'commander'
            ? 18_000
            : 26_000
          : this.grandMaster
            ? 22_000
            : 32_000;
      this.raiderSpawnTimerMs += simDelta;
      if (this.raiderSpawnTimerMs >= raiderInterval) {
        this.raiderSpawnTimerMs = 0;
        const spawn = this.missionId === 2 ? { tx: 18, ty: 11 } : { tx: 19, ty: 6 };
        const raider = this.spawnUnit(`raider_${Date.now()}`, 'raider', spawn.tx, spawn.ty, 60);
        const targetBld = this.buildings.find((b) =>
          this.missionId === 2
            ? b.kind === 'melite_citadel'
            : b.kind === 'megalith_temple',
        );
        if (targetBld) {
          raider.path = this.pathfinder.findPath(
            spawn,
            { tx: targetBld.tx, ty: targetBld.ty },
            'land',
            true,
          );
        }
      }

      // Adaptive Difficulty: offer friendly supply aid if player stalls low on resources
      if (
        this.difficulty === 'commander' &&
        !this.adaptiveAidGranted &&
        this.elapsedSeconds > 150 &&
        this.economy.getResources().limestone < 20
      ) {
        this.adaptiveAidGranted = true;
        this.economy.add('limestone', 25);
        this.economy.add('provisions', 25);
        this.showBanner('Supply crate arrived! (+25🪨 +25🥐) Tip: Try Explorer Mode anytime');
      }
    }

    // Torri watchtower beacon fire
    this.torriAttackTimerMs += simDelta;
    if (this.torriAttackTimerMs >= 1400) {
      this.torriAttackTimerMs = 0;
      const torris = this.buildings.filter((b) => b.kind === 'torri' && b.progress >= 100);
      for (const torri of torris) {
        const target = this.units.find(
          (u) =>
            u.kind === 'raider' &&
            u.hp > 0 &&
            Phaser.Math.Distance.Between(torri.sprite.x, torri.sprite.y, u.sprite.x, u.sprite.y) <=
              190,
        );
        if (target) {
          this.damageUnit(target, 12, '🔥');
        }
      }
    }

    // Mission 2 truce timer victory check
    if (this.missionId === 2 && !this.templeMilestoneShown) {
      const truceTarget =
        this.difficulty === 'commander'
          ? MISSION2_TRUCE_SECONDS_COMMANDER
          : MISSION2_TRUCE_SECONDS_EXPLORER;
      if (this.elapsedSeconds >= truceTarget) {
        this.triggerVictory();
      }
    }

    // Mission 7 (Arab-Era Farming) & Mission 8 (Founding Valletta) victory checks
    if (this.missionId === 7 && !this.templeMilestoneShown) {
      const wallsCount = this.buildings.filter((b) => b.kind === 'rubble_wall').length;
      if (
        this.economy.getResources().provisions >= MISSION7_PROVISIONS_GOAL &&
        wallsCount >= MISSION7_WALLS_GOAL
      ) {
        this.triggerVictory();
      }
    } else if (this.missionId === 8 && !this.templeMilestoneShown) {
      const wallsCount = this.buildings.filter((b) => b.kind === 'rubble_wall').length;
      const torriCount = this.buildings.filter((b) => b.kind === 'torri').length;
      const hasBakery = this.buildings.some((b) => b.kind === 'pastizzerija');
      if (
        wallsCount >= MISSION8_WALLS_GOAL &&
        torriCount >= MISSION8_TORRI_GOAL &&
        hasBakery
      ) {
        this.triggerVictory();
      }
    }

    this.updateUnits(simDelta);
    this.emitHudState();
  }

  private drawActivePaths(): void {
    this.pathGraphics.clear();
    if (this.pathFadeTimerMs <= 0) return;

    const alpha = Math.min(0.85, this.pathFadeTimerMs / 1000);
    for (const u of this.units) {
      if (u.kind === 'raider' || u.path.length === 0) continue;
      this.pathGraphics.lineStyle(3, 0x4ade80, alpha);
      let prevX = u.sprite.x;
      let prevY = u.sprite.y;
      for (const pt of u.path) {
        const next = this.tileToWorld(pt.tx, pt.ty);
        this.pathGraphics.lineBetween(prevX, prevY, next.x, next.y);
        prevX = next.x;
        prevY = next.y;
      }
      this.pathGraphics.fillStyle(0xe6b84c, alpha);
      this.pathGraphics.fillCircle(prevX, prevY, 6);
    }
  }

  private updateUnits(delta: number): void {
    const auraActive = this.economy.isPastizziAuraActive();
    const bakeries = this.buildings.filter((b) => b.kind === 'pastizzerija');
    const walls = this.buildings.filter((b) => b.kind === 'rubble_wall');

    for (const unit of [...this.units]) {
      if (unit.hp <= 0) continue;
      let speedMult = 1;
      if (unit.kind === 'raider') {
        const nearWall = walls.some(
          (w) =>
            Phaser.Math.Distance.Between(
              unit.sprite.x,
              unit.sprite.y,
              w.sprite.x,
              w.sprite.y,
            ) <= 56,
        );
        if (nearWall) speedMult *= 0.5;
      } else if (auraActive) {
        const nearBakery = bakeries.some(
          (b) =>
            Phaser.Math.Distance.Between(
              unit.sprite.x,
              unit.sprite.y,
              b.sprite.x,
              b.sprite.y,
            ) <= PASTIZZI_AURA_RADIUS,
        );
        if (nearBakery || bakeries.length > 0) {
          speedMult = this.doctrine === 'fast_pastizzi' ? 1.5 : 1.4;
        }
      }

      // Guard (militia) auto-defend & combat
      if (unit.kind === 'militia') {
        const nearestRaider = this.findNearestUnit(unit.sprite.x, unit.sprite.y, 'raider', 165);
        if (nearestRaider) {
          const dist = Phaser.Math.Distance.Between(
            unit.sprite.x,
            unit.sprite.y,
            nearestRaider.sprite.x,
            nearestRaider.sprite.y,
          );
          if (dist <= 54) {
            unit.path = [];
            unit.attackTimerMs += delta;
            if (unit.attackTimerMs >= 850) {
              unit.attackTimerMs = 0;
              const utx = Math.floor(unit.sprite.x / TILE_SIZE);
              const uty = Math.floor(unit.sprite.y / TILE_SIZE);
              const onPlateau = this.grid[uty]?.[utx] === 'plateau';
              const dmg = onPlateau ? 24 : 18;
              this.damageUnit(nearestRaider, dmg, '⚔️');
            }
            continue;
          } else if (unit.path.length === 0) {
            const start = {
              tx: Math.floor(unit.sprite.x / TILE_SIZE),
              ty: Math.floor(unit.sprite.y / TILE_SIZE),
            };
            const goal = {
              tx: Math.floor(nearestRaider.sprite.x / TILE_SIZE),
              ty: Math.floor(nearestRaider.sprite.y / TILE_SIZE),
            };
            unit.path = this.pathfinder.findPath(start, goal, 'land', true);
          }
        }
      }

      // Raider combat against nearby units or buildings
      if (unit.kind === 'raider') {
        const targetUnit =
          this.findNearestUnit(unit.sprite.x, unit.sprite.y, 'militia', 52) ??
          this.findNearestUnit(unit.sprite.x, unit.sprite.y, 'builder', 52);
        if (targetUnit) {
          unit.attackTimerMs += delta;
          if (unit.attackTimerMs >= 1100) {
            unit.attackTimerMs = 0;
            const dmg = this.difficulty === 'explorer' ? 4 : 8;
            this.damageUnit(targetUnit, dmg, '💥');
          }
          continue;
        }
        const targetBuilding = this.buildings.find(
          (b) =>
            Phaser.Math.Distance.Between(unit.sprite.x, unit.sprite.y, b.sprite.x, b.sprite.y) <=
            54,
        );
        if (targetBuilding) {
          unit.attackTimerMs += delta;
          if (unit.attackTimerMs >= 1200) {
            unit.attackTimerMs = 0;
            const dmg = this.difficulty === 'explorer' ? 5 : 10;
            const minHp =
              this.difficulty === 'explorer' &&
              (targetBuilding.kind === 'camp' || targetBuilding.kind === 'melite_citadel')
                ? 30
                : 0;
            targetBuilding.hp = Math.max(minHp, targetBuilding.hp - dmg);
            this.spawnFloatingText(targetBuilding.sprite.x, targetBuilding.sprite.y - 16, `-${dmg}`, '#f87171');
            if (targetBuilding.hp <= 0) {
              if (targetBuilding.kind === 'pastizzerija') {
                this.economyBuildingLost = true;
              }
              this.destroyBuilding(targetBuilding);
            }
          }
          continue;
        }
      }

      if (unit.path.length > 0) {
        const nextTile = unit.path[0];
        const targetPos = this.tileToWorld(nextTile.tx, nextTile.ty);
        const dx = targetPos.x - unit.sprite.x;
        const dy = targetPos.y - unit.sprite.y;
        const dist = Math.hypot(dx, dy);
        const luzzuBaseSpeed = this.doctrine === 'sea_wolves' ? 155 : 115;
        const step = ((unit.kind === 'luzzu' ? luzzuBaseSpeed : 95) * speedMult * delta) / 1000;

        if (dist <= step) {
          unit.sprite.setPosition(targetPos.x, targetPos.y);
          unit.selectionRing.setPosition(targetPos.x, targetPos.y);
          unit.path.shift();
          this.updateFogOfWar();
        } else if (this.missionId === 7) {
      ModalOverlay.showChoiceModal({
        title: 'Water & Language Exchange',
        prompt: 'Villagers are building stone irrigation channels. How should they organize?',
        optionA: {
          label: 'Dig shared garden channels (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            SaveManager.unlockCodexCard('maltese_language');
            this.paused = false;
            this.showBanner('Gardens flourishing! +30🥐');
          },
        },
        optionB: {
          label: 'Quarry extra terrace stones (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Terrace stones ready! +35🪨');
          },
        },
      });
    } else if (this.missionId === 8) {
      ModalOverlay.showChoiceModal({
        title: 'Valletta City Charter',
        prompt: 'While laying out Valletta’s grid streets, what civic project comes first?',
        optionA: {
          label: 'Fund the Sacra Infermeria Hospital (+25🥐 & +20🪨)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('orders_hospitals');
            this.paused = false;
            this.showBanner('Sacra Infermeria blessed! +25🥐 +20🪨');
          },
        },
        optionB: {
          label: 'Train stone-mason craft guilds (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            SaveManager.unlockCodexCard('maltese_crafts_guilds');
            this.paused = false;
            this.showBanner('Craft guilds organized! +40🪨');
          },
        },
      });
    } else {
          unit.sprite.x += (dx / dist) * step;
          unit.sprite.y += (dy / dist) * step;
          unit.selectionRing.setPosition(unit.sprite.x, unit.sprite.y);
        }
        continue;
      }

      // Gathering at target node
      if (unit.targetNodeId) {
        const node = this.nodes.find((n) => n.id === unit.targetNodeId);
        if (!node || node.remaining <= 0) {
          unit.targetNodeId = null;
          continue;
        }
        const dist = Phaser.Math.Distance.Between(
          unit.sprite.x,
          unit.sprite.y,
          node.sprite.x,
          node.sprite.y,
        );
        if (dist <= TILE_SIZE * 1.65) {
          unit.gatherTimerMs += delta * speedMult;
          if (unit.gatherTimerMs >= 1100) {
            unit.gatherTimerMs = 0;
            const amount = 8;
            node.remaining = Math.max(0, node.remaining - amount);
            node.remainingLabel.setText(`${node.remaining}/${node.maxRemaining}`);
            if (node.remaining === 0) {
              node.sprite.setAlpha(0.4);
            }
            if (node.kind === 'quarry') {
              this.economy.add('limestone', amount);
              this.stats.limestoneGathered += amount;
              SaveManager.recordDailyProgress('limestone_gathered', amount);
              if (this.stats.limestoneGathered >= 120) {
                SaveManager.unlockBadge('stone_baron');
              }
              this.spawnFloatingText(unit.sprite.x, unit.sprite.y - 18, `+${amount} 🪨`, '#fde047');
              SaveManager.unlockCodexCard('globigerina_limestone');
              FeedbackManager.play('chisel');
            } else if (node.kind === 'olive_tree') {
              this.economy.add('timber', amount);
              this.stats.timberGathered += amount;
              this.spawnFloatingText(unit.sprite.x, unit.sprite.y - 18, `+${amount} 🪵`, '#bef264');
            } else if (node.kind === 'survivor_raft') {
              node.remaining = 0;
              node.remainingLabel.setText('Rescued!');
              node.sprite.setAlpha(0.35);
              unit.targetNodeId = null;
              this.survivorsRescued += 1;
              this.economy.add('provisions', 15);
              SaveManager.unlockCodexCard('st_pauls_shipwreck');
              this.spawnFloatingText(unit.sprite.x, unit.sprite.y - 18, 'Rescued! +15 🥐', '#4ade80');
              FeedbackManager.play('bell');
              this.showBanner(`Survivor raft rescued! (${this.survivorsRescued}/${MISSION6_TOTAL_SURVIVORS})`);
              if (this.survivorsRescued >= MISSION6_TOTAL_SURVIVORS) {
                this.triggerVictory();
              }
            } else if (node.kind === 'fish_shoal') {
              const fishBonus = this.doctrine === 'sea_wolves' ? 5 : 0;
              const fishTotal = amount + fishBonus;
              this.economy.add('provisions', fishTotal);
              this.stats.provisionsGathered += fishTotal;
              SaveManager.unlockBadge('luzzu_captain');
              this.spawnFloatingText(unit.sprite.x, unit.sprite.y - 18, `+${fishTotal} 🥐`, '#7dd3fc');
              SaveManager.unlockCodexCard('luzzu_eye');
              FeedbackManager.play('splash');
            }
            SaveManager.saveActiveMission(this.createSnapshot());
          }
        }
      }

      // Constructing target building (Megalithic Temple)
      if (unit.targetBuildingId) {
        const b = this.buildings.find((bld) => bld.id === unit.targetBuildingId);
        if (!b || b.progress >= 100) {
          unit.targetBuildingId = null;
          continue;
        }
        const dist = Phaser.Math.Distance.Between(
          unit.sprite.x,
          unit.sprite.y,
          b.sprite.x,
          b.sprite.y,
        );
        if (dist <= TILE_SIZE * 1.8) {
          unit.gatherTimerMs += delta * speedMult;
          if (unit.gatherTimerMs >= 900) {
            unit.gatherTimerMs = 0;
            const res = this.economy.getResources();
            const blockCost = this.doctrine === 'master_masons' ? 8 : 10;
            if (res.limestone >= blockCost) {
              this.economy.spend({ limestone: blockCost, provisions: 0, timber: 0 });
              b.progress = Math.min(100, b.progress + 15);
              b.sprite.setAlpha(0.5 + (b.progress / 100) * 0.5);
              b.label?.setText(`${Math.round(b.progress)}%`);
              this.spawnFloatingText(b.sprite.x, b.sprite.y - 22, '+15% 🏛️', '#fde047');
              FeedbackManager.play('chisel');
              SaveManager.saveActiveMission(this.createSnapshot());

              if (b.kind === 'megalith_temple' && b.progress >= 100) {
                this.triggerVictory();
              }
            } else if (this.missionId === 7) {
      ModalOverlay.showChoiceModal({
        title: 'Water & Language Exchange',
        prompt: 'Villagers are building stone irrigation channels. How should they organize?',
        optionA: {
          label: 'Dig shared garden channels (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            SaveManager.unlockCodexCard('maltese_language');
            this.paused = false;
            this.showBanner('Gardens flourishing! +30🥐');
          },
        },
        optionB: {
          label: 'Quarry extra terrace stones (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Terrace stones ready! +35🪨');
          },
        },
      });
    } else if (this.missionId === 8) {
      ModalOverlay.showChoiceModal({
        title: 'Valletta City Charter',
        prompt: 'While laying out Valletta’s grid streets, what civic project comes first?',
        optionA: {
          label: 'Fund the Sacra Infermeria Hospital (+25🥐 & +20🪨)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('orders_hospitals');
            this.paused = false;
            this.showBanner('Sacra Infermeria blessed! +25🥐 +20🪨');
          },
        },
        optionB: {
          label: 'Train stone-mason craft guilds (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            SaveManager.unlockCodexCard('maltese_crafts_guilds');
            this.paused = false;
            this.showBanner('Craft guilds organized! +40🪨');
          },
        },
      });
    } else {
              this.showBanner('Need 10 Limestone to raise temple blocks!');
            }
          }
        }
      }
    }
  }

  private updateFogOfWar(): void {
    const revealRadius = 4;
    for (const u of this.units) {
      if (u.kind === 'raider') continue;
      const utx = Math.floor(u.sprite.x / TILE_SIZE);
      const uty = Math.floor(u.sprite.y / TILE_SIZE);
      for (let dy = -revealRadius; dy <= revealRadius; dy++) {
        for (let dx = -revealRadius; dx <= revealRadius; dx++) {
          const tx = utx + dx;
          const ty = uty + dy;
          if (tx >= 0 && ty >= 0 && tx < MISSION1_COLS && ty < MISSION1_ROWS) {
            this.revealedTiles.add(`${tx},${ty}`);
          }
        }
      }
    }
    for (const b of this.buildings) {
      const bRadius = b.kind === 'torri' ? 6 : 3;
      for (let dy = -bRadius; dy <= bRadius; dy++) {
        for (let dx = -bRadius; dx <= bRadius; dx++) {
          const tx = b.tx + dx;
          const ty = b.ty + dy;
          if (tx >= 0 && ty >= 0 && tx < MISSION1_COLS && ty < MISSION1_ROWS) {
            this.revealedTiles.add(`${tx},${ty}`);
          }
        }
      }
    }

    this.fogGraphics.clear();
    this.fogGraphics.fillStyle(0x071724, 0.58);
    for (let ty = 0; ty < MISSION1_ROWS; ty++) {
      for (let tx = 0; tx < MISSION1_COLS; tx++) {
        if (!this.revealedTiles.has(`${tx},${ty}`)) {
          this.fogGraphics.fillRect(tx * TILE_SIZE, ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
      }
    }
  }

  private findNearestUnit(
    x: number,
    y: number,
    kind: UnitKind,
    maxDist: number,
  ): UnitEntity | null {
    let best: UnitEntity | null = null;
    let bestDist = maxDist;
    for (const u of this.units) {
      if (u.kind !== kind || u.hp <= 0) continue;
      const d = Phaser.Math.Distance.Between(x, y, u.sprite.x, u.sprite.y);
      if (d <= bestDist) {
        bestDist = d;
        best = u;
      }
    }
    return best;
  }

  private damageUnit(unit: UnitEntity, dmg: number, icon: string): void {
    unit.hp = Math.max(0, unit.hp - dmg);
    this.spawnFloatingText(unit.sprite.x, unit.sprite.y - 18, `-${dmg} ${icon}`, '#f87171');
    FeedbackManager.play('chisel');
    if (unit.hp <= 0) {
      this.destroyUnit(unit);
    }
  }

  private destroyUnit(unit: UnitEntity): void {
    if (unit.kind === 'luzzu') this.luzzuDamaged = true;
    this.selectedUnitIds.delete(unit.id);
    unit.sprite.destroy();
    unit.selectionRing.destroy();
    this.units = this.units.filter((u) => u.id !== unit.id);
  }

  private destroyBuilding(building: BuildingEntity): void {
    if (building.kind === 'rubble_wall') {
      this.pathfinder.setBlockedTile(building.tx, building.ty, false);
    }
    building.sprite.destroy();
    building.label?.destroy();
    this.buildings = this.buildings.filter((b) => b.id !== building.id);
  }

  private triggerChoiceMoment(): void {
    this.choiceShown = true;
    this.paused = true;

    if (this.missionId === 2) {
      ModalOverlay.showChoiceModal({
        title: 'Melite Council Choice',
        prompt: 'A Mediterranean storm is approaching! How should Melite prepare?',
        optionA: {
          label: 'Warn coastal fishermen (+25🥐 & +15🪵)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('timber', 15);
            this.paused = false;
            this.showBanner('Fishermen safe! +25🥐 +15🪵');
          },
        },
        optionB: {
          label: 'Reinforce Melite’s stone quarries (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Quarries reinforced! +35🪨');
          },
        },
      });
    } else if (this.missionId === 6) {
      ModalOverlay.showChoiceModal({
        title: 'Maltese Hospitality',
        prompt: 'Shipwrecked travelers are cold on the beach. What do you share first?',
        optionA: {
          label: 'Share warm Pastizzi & cloaks (+20🥐 & +15🪨)',
          onChoose: () => {
            this.economy.add('provisions', 20);
            this.economy.add('limestone', 15);
            this.paused = false;
            this.showBanner('Travelers warmed! +20🥐 +15🪨');
          },
        },
        optionB: {
          label: 'Gather extra firewood for campfires (+25🪵)',
          onChoose: () => {
            this.economy.add('timber', 25);
            this.paused = false;
            this.showBanner('Campfires lit! +25🪵');
          },
        },
      });
    } else if (this.missionId === 7) {
      ModalOverlay.showChoiceModal({
        title: 'Water & Language Exchange',
        prompt: 'Villagers are building stone irrigation channels. How should they organize?',
        optionA: {
          label: 'Dig shared garden channels (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            SaveManager.unlockCodexCard('maltese_language');
            this.paused = false;
            this.showBanner('Gardens flourishing! +30🥐');
          },
        },
        optionB: {
          label: 'Quarry extra terrace stones (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Terrace stones ready! +35🪨');
          },
        },
      });
    } else if (this.missionId === 8) {
      ModalOverlay.showChoiceModal({
        title: 'Valletta City Charter',
        prompt: 'While laying out Valletta’s grid streets, what civic project comes first?',
        optionA: {
          label: 'Fund the Sacra Infermeria Hospital (+25🥐 & +20🪨)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('orders_hospitals');
            this.paused = false;
            this.showBanner('Sacra Infermeria blessed! +25🥐 +20🪨');
          },
        },
        optionB: {
          label: 'Train stone-mason craft guilds (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            SaveManager.unlockCodexCard('maltese_crafts_guilds');
            this.paused = false;
            this.showBanner('Craft guilds organized! +40🪨');
          },
        },
      });
    } else {
      ModalOverlay.showChoiceModal({
        title: 'Temple Builders’ Choice',
        prompt: 'Passing villagers ask to share a fresh batch of Pastizzi!',
        optionA: {
          label: 'Share Pastizzi with neighbors (+20🪨 goodwill)',
          onChoose: () => {
            this.economy.add('limestone', 20);
            this.paused = false;
            this.showBanner('Neighbors helped quarry stone! +20🪨');
          },
        },
        optionB: {
          label: 'Save extra provisions for your camp (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            this.paused = false;
            this.showBanner('Camp provisions stocked! +30🥐');
          },
        },
      });
    }
  }

  private triggerVictory(): void {
    if (this.allTasksCompleted) return;
    this.templeMilestoneShown = true;

    const timeLimit = this.grandMaster ? 420 : 600;
    const star1 = true;
    const wallsCount = this.buildings.filter((b) => b.kind === 'rubble_wall').length;
    const hasBakery = this.buildings.some((b) => b.kind === 'pastizzerija');
    const star2 =
      this.missionId === 2
        ? wallsCount >= 6
        : this.missionId === 6
          ? hasBakery
          : this.missionId === 7
            ? wallsCount >= MISSION7_WALLS_GOAL
            : this.missionId === 8
              ? this.stats.limestoneGathered >= 100
              : this.economy.getPastizziBaked() >= PASTIZZI_TARGET_BATCHES;
    const star3 =
      this.missionId === 2
        ? star1 && star2 && !this.economyBuildingLost
        : this.missionId === 6
          ? star1 && star2 && this.elapsedSeconds <= 360
          : this.missionId === 7
            ? star1 && star2 && hasBakery
            : this.missionId === 8
              ? star1 && star2 && this.elapsedSeconds <= 480
              : star1 && star2 && this.elapsedSeconds <= timeLimit && !this.luzzuDamaged;
    const stars = (star1 ? 1 : 0) + (star2 ? 1 : 0) + (star3 ? 1 : 0);

    SaveManager.unlockBadge('first_temple');
    if (this.missionId === 1 && star2) SaveManager.unlockBadge('master_baker');
    if (this.grandMaster && stars === 3) SaveManager.unlockBadge('grand_master');

    SaveManager.recordMissionStars(this.missionId, stars);
    if (stars === 3) {
      this.allTasksCompleted = true;
      SaveManager.clearActiveMission();
    }

    const grade = stars === 3 ? '🥇 Gold Mason' : stars === 2 ? '🥈 Silver Mason' : '🥉 Bronze Mason';
    const tip =
      this.missionId === 6
        ? !hasBakery
          ? 'Tip: Build a Pastizzerija hospitality shelter on shore to earn Star 2!'
          : 'Wonderful hospitality! Every traveler in St. Paul’s Bay is safe.'
        : this.missionId === 2
          ? wallsCount < 6
            ? 'Tip: Build 6 Ħajt tas-Sejjieħ walls to slow Roman raiders and earn Star 2!'
            : 'Great defense! Position Guards on Melite’s plateau for +35% attack power.'
          : this.economy.getPastizziBaked() < PASTIZZI_TARGET_BATCHES
            ? 'Tip: Build a Pastizzerija early and tap 🥐 Bake to hit 8 batches & boost speed!'
            : this.stats.structuresBuilt < 2
              ? 'Tip: Place Ħajt tas-Sejjieħ walls to protect your builders in Commander Mode.'
              : 'Great pacing! Try Grand Master Challenge from the Briefing screen.';

    const mission = CAMPAIGN_MISSIONS.find((m) => m.id === this.missionId) ?? CAMPAIGN_MISSIONS[0];
    const newlyUnlocked = mission.codexIds
      .filter((id) => SaveManager.unlockCodexCard(id))
      .map((id) => HERITAGE_CODEX.find((c) => c.id === id)!)
      .filter(Boolean);

    FeedbackManager.play('victory');
    FeedbackManager.vibrate([25, 45, 30]);

    ModalOverlay.showVictoryModal({
      missionTitle: mission.title,
      stars,
      starLabels: mission.starLabels,
      starChecks: [star1, star2, star3],
      unlockedCards: newlyUnlocked,
      analysis: {
        elapsedSeconds: this.elapsedSeconds,
        limestoneGathered: this.stats.limestoneGathered,
        structuresBuilt: this.stats.structuresBuilt,
        pastizziBaked: this.economy.getPastizziBaked(),
        grade,
        tip,
      },
      onContinue: () => {
        this.scene.start('ArchipelagoMapScene');
      },
    });
  }

  private emitHudState(): void {
    const temple = this.buildings.find((b) => b.kind === 'megalith_temple');
    const worldW = MISSION1_COLS * TILE_SIZE;
    const worldH = MISSION1_ROWS * TILE_SIZE;
    const cam = this.cameras.main;

    const idleBuilderCount = this.units.filter(
      (u) =>
        u.kind === 'builder' &&
        u.path.length === 0 &&
        !u.targetNodeId &&
        !u.targetBuildingId,
    ).length;

    const selectedUnits = this.units
      .filter((u) => this.selectedUnitIds.has(u.id))
      .map((u) => ({ id: u.id, kind: u.kind }));

    const dots = [
      ...this.buildings.map((b) => ({
        nx: (b.tx * TILE_SIZE + TILE_SIZE / 2) / worldW,
        ny: (b.ty * TILE_SIZE + TILE_SIZE / 2) / worldH,
        color: b.kind === 'megalith_temple' ? 0xfacc15 : 0xfb923c,
        radius: 2.5,
      })),
      ...this.units.map((u) => ({
        nx: u.sprite.x / worldW,
        ny: u.sprite.y / worldH,
        color: u.kind === 'raider' ? 0xef4444 : 0x38bdf8,
        radius: u.kind === 'raider' ? 2.8 : 2,
      })),
    ];

    const offscreenTargets: Array<{
      label: string;
      worldX: number;
      worldY: number;
      screenX: number;
      screenY: number;
      isThreat: boolean;
    }> = [];

    const viewLeft = cam.scrollX;
    const viewRight = cam.scrollX + cam.width / cam.zoom;
    const viewTop = cam.scrollY;
    const viewBottom = cam.scrollY + cam.height / cam.zoom;

    const raider = this.units.find((u) => u.kind === 'raider');
    if (
      raider &&
      (raider.sprite.x < viewLeft ||
        raider.sprite.x > viewRight ||
        raider.sprite.y < viewTop ||
        raider.sprite.y > viewBottom)
    ) {
      offscreenTargets.push({
        label: '⚠️ Raider!',
        worldX: raider.sprite.x,
        worldY: raider.sprite.y,
        screenX: (raider.sprite.x - cam.scrollX) * cam.zoom,
        screenY: (raider.sprite.y - cam.scrollY) * cam.zoom,
        isThreat: true,
      });
    } else if (
      this.difficulty === 'explorer' &&
      temple &&
      temple.progress < 100 &&
      (temple.sprite.x < viewLeft ||
        temple.sprite.x > viewRight ||
        temple.sprite.y < viewTop ||
        temple.sprite.y > viewBottom)
    ) {
      offscreenTargets.push({
        label: '🏛️ Temple',
        worldX: temple.sprite.x,
        worldY: temple.sprite.y,
        screenX: (temple.sprite.x - cam.scrollX) * cam.zoom,
        screenY: (temple.sprite.y - cam.scrollY) * cam.zoom,
        isThreat: false,
      });
    }

    const wallsBuilt = this.buildings.filter((b) => b.kind === 'rubble_wall').length;
    const torriBuilt = this.buildings.filter((b) => b.kind === 'torri').length;
    const hasShelter = this.buildings.some((b) => b.kind === 'pastizzerija');
    const truceTarget =
      this.difficulty === 'commander'
        ? MISSION2_TRUCE_SECONDS_COMMANDER
        : MISSION2_TRUCE_SECONDS_EXPLORER;

    this.game.events.emit('hud:update', {
      missionId: this.missionId,
      resources: this.economy.getResources(),
      templeProgress: temple?.progress ?? 0,
      pastizziBaked: this.economy.getPastizziBaked(),
      wallsBuilt,
      torriBuilt,
      truceRemainingSeconds: Math.max(0, truceTarget - this.elapsedSeconds),
      survivorsRescued: this.survivorsRescued,
      hasShelter,
      auraActive: this.economy.isPastizziAuraActive(),
      difficulty: this.difficulty,
      elapsedSeconds: this.elapsedSeconds,
      statusBanner: this.statusBanner || undefined,
      paused: this.paused,
      slowMo: this.isSlowMoActive(),
      idleBuilderCount,
      selectedUnits,
      minimap: {
        grid: this.grid,
        dots,
        camRect: {
          nx: cam.scrollX / worldW,
          ny: cam.scrollY / worldH,
          nw: cam.width / cam.zoom / worldW,
          nh: cam.height / cam.zoom / worldH,
        },
      },
      offscreenTargets,
    });
  }

  private showBanner(msg: string): void {
    this.statusBanner = msg;
    this.bannerTimerMs = 2800;
  }

  private createSnapshot(): ActiveMissionSnapshot {
    const temple = this.buildings.find((b) => b.kind === 'megalith_temple');
    return {
      missionId: this.missionId,
      difficulty: this.difficulty,
      doctrine: this.doctrine,
      grandMaster: this.grandMaster,
      elapsedSeconds: this.elapsedSeconds,
      resources: this.economy.getResources(),
      pastizziBaked: this.economy.getPastizziBaked(),
      templeProgress: temple?.progress ?? 0,
      luzzuDamaged: this.luzzuDamaged,
      onboardingCompleted: this.onboardingStep === 'done',
      stats: { ...this.stats },
      units: this.units.map((u) => ({
        id: u.id,
        kind: u.kind,
        x: u.sprite.x,
        y: u.sprite.y,
        hp: u.hp,
        maxHp: u.maxHp,
      })),
      buildings: this.buildings.map((b) => ({
        id: b.id,
        kind: b.kind,
        tx: b.tx,
        ty: b.ty,
        hp: b.hp,
        maxHp: b.maxHp,
        progress: b.progress,
      })),
      nodes: this.nodes.map((n) => ({
        id: n.id,
        kind: n.kind,
        tx: n.tx,
        ty: n.ty,
        remaining: n.remaining,
        maxRemaining: n.maxRemaining,
      })),
      savedAt: Date.now(),
    };
  }

  private formatCostLabel(cost: { limestone: number; provisions: number; timber: number }): string {
    const parts: string[] = [];
    if (cost.limestone > 0) parts.push(`${cost.limestone}🪨`);
    if (cost.provisions > 0) parts.push(`${cost.provisions}🥐`);
    if (cost.timber > 0) parts.push(`${cost.timber}🪵`);
    return parts.join(' ');
  }

  private tileToWorld(tx: number, ty: number): { x: number; y: number } {
    return {
      x: tx * TILE_SIZE + TILE_SIZE / 2,
      y: ty * TILE_SIZE + TILE_SIZE / 2,
    };
  }
}
