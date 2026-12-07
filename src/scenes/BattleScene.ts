import Phaser from 'phaser';
import {
  BUILDING_COSTS,
  FRAME_KEYS,
  getEraFoodConfig,
  getMissionSpriteTheme,
  MIN_TOUCH_HITBOX,
  MISSION_LANDMARKS,
  PASTIZZI_AURA_RADIUS,
  PASTIZZI_BAKE_COOLDOWN_MS,
  PASTIZZI_TARGET_BATCHES,
  TILE_SIZE,
  UNIT_COSTS,
} from '../config/gameConfig';
import { CAMPAIGN_MISSIONS, HERITAGE_CODEX } from '../data/codex';
import {
  KITCHEN_RECIPES,
  type IngredientId,
} from '../data/malteseFoods';
import { pickMalteseCallout } from '../data/malteseLanguage';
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
  createMission3Grid,
  MISSION3_CAMP_TILE,
  MISSION3_LUZZU_SPAWN_TILE,
  MISSION3_NODES,
  MISSION3_SIEGE_SECONDS_COMMANDER,
  MISSION3_SIEGE_SECONDS_EXPLORER,
  MISSION3_ST_ELMO_TILE,
} from '../data/missions/mission3';
import {
  createMission4Grid,
  MISSION4_BATTAGLIONI_GOAL,
  MISSION4_CAMP_TILE,
  MISSION4_LUZZU_SPAWN_TILE,
  MISSION4_NODES,
  MISSION4_TORRI_GOAL,
} from '../data/missions/mission4';
import {
  createMission5Grid,
  MISSION5_CAMP_TILE,
  MISSION5_DOCK_TILE,
  MISSION5_LUZZU_SPAWN_TILE,
  MISSION5_NODES,
  MISSION5_OHIO_GOAL_TILE,
  MISSION5_OHIO_START_TILE,
  MISSION5_TOTAL_SURVIVORS,
} from '../data/missions/mission5';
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
import {
  createSkirmishGrid,
  SKIRMISH_CAMP_TILE,
  SKIRMISH_LUZZU_SPAWN_TILE,
  SKIRMISH_MISSION_ID,
  SKIRMISH_NODES,
} from '../data/missions/skirmish';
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
  private hpBarGraphics!: Phaser.GameObjects.Graphics;
  private torriSignalGraphics!: Phaser.GameObjects.Graphics;
  private waveFoamGraphics!: Phaser.GameObjects.Graphics;
  private skirmishEra?: number;
  private skirmishPace?: 'peaceful' | 'balanced' | 'siege';
  private wakeTimerMs = 0;
  private convoyTimerMs = 0;
  private birRefreshTimerMs = 0;
  private calloutCounter = 0;
  private equinoxAligned = false;
  private xelterCooldownMs = 0;
  private fenekFeastTimerMs = 0;
  private lampukiSpeedTimerMs = 0;
  private ingredients: Record<IngredientId, number> = {
    tomato: 1,
    hobz: 1,
    olive: 1,
    lampuki: 1,
    gbejniet: 2,
    fenek: 1,
    patata: 1,
    honey: 1,
  };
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
  private bakeCooldownMs = 0;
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
    skirmishEra?: number;
    skirmishPace?: 'peaceful' | 'balanced' | 'siege';
  }): void {
    this.missionId = data?.missionId ?? 1;
    this.skirmishEra = data?.skirmishEra;
    this.skirmishPace = data?.skirmishPace;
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
    this.bakeCooldownMs = 0;
    this.convoyTimerMs = 0;
    this.equinoxAligned = false;
    this.xelterCooldownMs = 0;
    this.fenekFeastTimerMs = 0;
    this.lampukiSpeedTimerMs = 0;
    this.ingredients = {
      tomato: 1,
      hobz: 1,
      olive: 1,
      lampuki: 1,
      gbejniet: 2,
      fenek: 1,
      patata: 1,
      honey: 1,
    };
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
        : this.missionId === 3
          ? createMission3Grid()
          : this.missionId === 4
            ? createMission4Grid()
            : this.missionId === 5
              ? createMission5Grid()
              : this.missionId === 6
                ? createMission6Grid()
                : this.missionId === 7
                  ? createMission7Grid()
                  : this.missionId === 8
                    ? createMission8Grid()
                    : this.missionId === SKIRMISH_MISSION_ID
                      ? createSkirmishGrid()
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
    this.renderMissionLandmarks();

    // Path trails, rally line, Torri signal network, HP bars & Fog of war overlay
    this.waveFoamGraphics = this.add.graphics().setDepth(4);
    this.pathGraphics = this.add.graphics().setDepth(28);
    this.rallyGraphics = this.add.graphics().setDepth(29);
    this.torriSignalGraphics = this.add.graphics().setDepth(32);
    this.hpBarGraphics = this.add.graphics().setDepth(42);
    this.fogGraphics = this.add.graphics().setDepth(90);

    // Spawn nodes, buildings, and units (either fresh or restored)
    if (resumeSnapshot) {
      this.restoreFromSnapshot(resumeSnapshot);
      this.onboardingStep = resumeSnapshot.onboardingCompleted ? 'done' : 'select_builder';
    } else if (this.missionId === 2) {
      this.spawnInitialMission2Entities();
      this.onboardingStep = 'done';
    } else if (this.missionId === 3) {
      this.spawnInitialMission3Entities();
      this.onboardingStep = 'done';
    } else if (this.missionId === 4) {
      this.spawnInitialMission4Entities();
      this.onboardingStep = 'done';
    } else if (this.missionId === 5) {
      this.spawnInitialMission5Entities();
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
    } else if (this.missionId === SKIRMISH_MISSION_ID) {
      this.spawnInitialSkirmishEntities();
      this.onboardingStep = 'done';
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
    const focusTile = this.getMissionCampTile();
    const campPos = this.tileToWorld(focusTile.tx + 2, focusTile.ty);
    this.cameras.main.centerOn(campPos.x, campPos.y);
    FeedbackManager.startAmbientMusic('battle', this.skirmishEra ?? this.missionId);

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

        // Organic Mediterranean texture speckles & shoreline bevels
        const hash = (tx * 73 + ty * 37) % 11;
        if (tile === 'grass' || tile === 'plateau') {
          g.fillStyle(tile === 'plateau' ? 0xc2b278 : 0x6b8c3b, 0.42);
          g.fillCircle(px + 10 + hash * 2, py + 14 + (hash % 5) * 4, 2.5);
          if (hash % 3 === 0) {
            g.fillStyle(0xd9c89e, 0.35);
            g.fillCircle(px + 34 - hash, py + 32, 2);
          }
        } else if (tile === 'sand') {
          g.fillStyle(0xf6e6b8, 0.45);
          g.fillCircle(px + 14 + hash, py + 22, 3);
        } else if (tile === 'cliff') {
          g.fillStyle(0x57534e, 0.55);
          g.fillRect(px + 4, py + TILE_SIZE - 8, TILE_SIZE - 8, 6);
          g.fillStyle(0xa8a29e, 0.35);
          g.fillRect(px + 6, py + 6, TILE_SIZE - 14, 5);
        } else if (tile === 'water') {
          g.lineStyle(1.5, 0x38bdf8, 0.3);
          g.lineBetween(px + 8, py + 24, px + 36, py + 24);
        }

        g.lineStyle(1, 0x000000, 0.05);
        g.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
      }
    }
  }

  private renderMissionLandmarks(): void {
    const deco = this.add.graphics().setDepth(16);

    // Mission 1 (3600 BC): Prehistoric stone sphere rollers (rombli) along the megalith path
    if (this.missionId === 1) {
      for (const pt of [
        { tx: 8, ty: 6 },
        { tx: 10, ty: 6 },
        { tx: 12, ty: 5.5 },
      ]) {
        const cx = pt.tx * TILE_SIZE + 24;
        const cy = pt.ty * TILE_SIZE + 24;
        deco.fillStyle(0xfef3c7, 0.85);
        deco.fillCircle(cx - 7, cy, 4);
        deco.fillCircle(cx + 7, cy + 3, 4);
        deco.lineStyle(1, 0x92671d, 0.8);
        deco.strokeCircle(cx - 7, cy, 4);
        deco.strokeCircle(cx + 7, cy + 3, 4);
      }
    }

    // Mission 3 (1565 AD): Famous Floating Iron Chain across Grand Harbour mouth
    if (this.missionId === 3) {
      const yChain = 8 * TILE_SIZE + 14;
      const xStart = 9 * TILE_SIZE + 4;
      const xEnd = 12 * TILE_SIZE - 4;
      deco.lineStyle(4, 0x334155, 0.95);
      deco.lineBetween(xStart, yChain, xEnd, yChain);
      for (let x = xStart + 14; x < xEnd; x += 24) {
        deco.fillStyle(0x92400e, 1);
        deco.fillRoundedRect(x - 6, yChain - 4, 12, 8, 2);
        deco.fillStyle(0xe2e8f0, 0.9);
        deco.fillCircle(x, yChain, 2.5);
      }
    }

    const landmarks = MISSION_LANDMARKS[this.missionId] ?? [];
    for (const lm of landmarks) {
      this.add
        .text(lm.tx * TILE_SIZE + 24, lm.ty * TILE_SIZE + 12, lm.label, {
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fef3c7',
          backgroundColor: 'rgba(16, 42, 64, 0.72)',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(17);
    }
  }

  private renderAnimatedSeafoam(timeMs: number): void {
    const g = this.waveFoamGraphics;
    g.clear();
    const pulse = 0.45 + 0.3 * Math.sin(timeMs * 0.0035);
    const shift = Math.sin(timeMs * 0.0035) * 2.5;
    g.lineStyle(3, 0xe0f2fe, pulse);

    const rows = this.grid.length;
    const cols = this.grid[0]?.length ?? 0;
    for (let ty = 0; ty < rows; ty++) {
      for (let tx = 0; tx < cols; tx++) {
        if (this.grid[ty][tx] !== 'water') continue;
        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;
        if (ty > 0 && this.grid[ty - 1][tx] !== 'water') {
          g.lineBetween(px + 2, py + 3 + shift, px + TILE_SIZE - 2, py + 3 + shift);
        }
        if (tx > 0 && this.grid[ty][tx - 1] !== 'water') {
          g.lineBetween(px + 3 + shift, py + 2, px + 3 + shift, py + TILE_SIZE - 2);
        }
        if (ty < rows - 1 && this.grid[ty + 1][tx] !== 'water') {
          g.lineBetween(
            px + 2,
            py + TILE_SIZE - 3 - shift,
            px + TILE_SIZE - 2,
            py + TILE_SIZE - 3 - shift,
          );
        }
        if (tx < cols - 1 && this.grid[ty][tx + 1] !== 'water') {
          g.lineBetween(
            px + TILE_SIZE - 3 - shift,
            py + 2,
            px + TILE_SIZE - 3 - shift,
            py + TILE_SIZE - 2,
          );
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

  private spawnInitialMission3Entities(): void {
    for (const n of MISSION3_NODES) {
      this.spawnNode(n.id, n.kind, n.tx, n.ty, n.remaining, n.remaining);
    }
    this.spawnBuilding('camp_1', 'camp', MISSION3_CAMP_TILE.tx, MISSION3_CAMP_TILE.ty, 100, 180);
    this.spawnBuilding(
      'st_elmo_1',
      'melite_citadel',
      MISSION3_ST_ELMO_TILE.tx,
      MISSION3_ST_ELMO_TILE.ty,
      100,
      260,
    );
    // Decorative Ottoman galley offshore
    const galleyPos = this.tileToWorld(21, 5);
    const galleyTex = resolveSpriteTexture(this, 'ottoman_galley_01', 'tex_luzzu');
    const galley = this.add
      .image(galleyPos.x, galleyPos.y, galleyTex.key, galleyTex.frame)
      .setDisplaySize(64, 56)
      .setDepth(19);
    this.tweens.add({
      targets: galley,
      y: galleyPos.y - 5,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.spawnUnit('builder_1', 'builder', MISSION3_CAMP_TILE.tx + 1, MISSION3_CAMP_TILE.ty);
    this.spawnUnit('builder_2', 'builder', MISSION3_ST_ELMO_TILE.tx - 1, MISSION3_ST_ELMO_TILE.ty);
    this.spawnUnit('guard_1', 'militia', MISSION3_ST_ELMO_TILE.tx + 1, MISSION3_ST_ELMO_TILE.ty);
    this.spawnUnit('guard_2', 'militia', MISSION3_ST_ELMO_TILE.tx, MISSION3_ST_ELMO_TILE.ty - 1);
    this.spawnUnit(
      'luzzu_1',
      'luzzu',
      MISSION3_LUZZU_SPAWN_TILE.tx,
      MISSION3_LUZZU_SPAWN_TILE.ty,
    );
    this.spawnUnit(
      'luzzu_2',
      'luzzu',
      MISSION3_LUZZU_SPAWN_TILE.tx,
      MISSION3_LUZZU_SPAWN_TILE.ty + 1,
    );
  }

  private spawnInitialMission4Entities(): void {
    for (const n of MISSION4_NODES) {
      this.spawnNode(n.id, n.kind, n.tx, n.ty, n.remaining, n.remaining);
    }
    this.spawnBuilding('camp_1', 'camp', MISSION4_CAMP_TILE.tx, MISSION4_CAMP_TILE.ty, 100, 200);
    this.spawnBuilding('m4_torri_1', 'torri', 10, 6, 100);
    // Decorative besieged Valletta fortress gate on the eastern perimeter (French sorties emerge here!)
    const gatePos = this.tileToWorld(20, 6);
    const gateTex = resolveSpriteTexture(this, 'valletta_bastion_01', 'tex_melite_citadel');
    this.add
      .image(gatePos.x, gatePos.y, gateTex.key, gateTex.frame)
      .setDisplaySize(58, 58)
      .setTint(0xcbd5e1)
      .setDepth(19);
    this.spawnUnit('builder_1', 'builder', MISSION4_CAMP_TILE.tx + 1, MISSION4_CAMP_TILE.ty);
    this.spawnUnit('builder_2', 'builder', MISSION4_CAMP_TILE.tx - 1, MISSION4_CAMP_TILE.ty);
    this.spawnUnit('guard_1', 'militia', MISSION4_CAMP_TILE.tx + 2, MISSION4_CAMP_TILE.ty + 1);
    this.spawnUnit('guard_2', 'militia', MISSION4_CAMP_TILE.tx + 2, MISSION4_CAMP_TILE.ty - 1);
    this.spawnUnit(
      'luzzu_1',
      'luzzu',
      MISSION4_LUZZU_SPAWN_TILE.tx,
      MISSION4_LUZZU_SPAWN_TILE.ty,
    );
  }

  private spawnInitialMission5Entities(): void {
    for (const n of MISSION5_NODES) {
      this.spawnNode(n.id, n.kind, n.tx, n.ty, n.remaining, n.remaining);
    }
    this.spawnBuilding('camp_1', 'camp', MISSION5_CAMP_TILE.tx, MISSION5_CAMP_TILE.ty, 100, 200);
    this.spawnBuilding(
      'dock_1',
      'melite_citadel',
      MISSION5_DOCK_TILE.tx,
      MISSION5_DOCK_TILE.ty,
      100,
      240,
    );
    this.spawnBuilding('m5_torri_1', 'torri', 9, 7, 100);
    this.createMission5Xelter(11, 6);
    this.spawnUnit('builder_1', 'builder', MISSION5_CAMP_TILE.tx + 1, MISSION5_CAMP_TILE.ty);
    this.spawnUnit('builder_2', 'builder', MISSION5_CAMP_TILE.tx - 1, MISSION5_CAMP_TILE.ty);
    this.spawnUnit('guard_1', 'militia', 12, 7);
    this.spawnUnit(
      'luzzu_1',
      'luzzu',
      MISSION5_LUZZU_SPAWN_TILE.tx,
      MISSION5_LUZZU_SPAWN_TILE.ty,
    );
    const ohio = this.spawnUnit(
      'ss_ohio',
      'convoy',
      MISSION5_OHIO_START_TILE.tx,
      MISSION5_OHIO_START_TILE.ty,
      240,
    );
    ohio.path = this.pathfinder.findPath(
      MISSION5_OHIO_START_TILE,
      MISSION5_OHIO_GOAL_TILE,
      'water',
      true,
    );
  }

  private createMission5Xelter(tx: number, ty: number): void {
    const pos = this.tileToWorld(tx, ty);
    const shelterBg = this.add
      .circle(pos.x, pos.y, 24, 0xd8be82, 0.96)
      .setStrokeStyle(3, 0xf97316)
      .setInteractive({ useHandCursor: true })
      .setDepth(24);
    this.add
      .text(pos.x, pos.y, '🚨', { fontSize: '18px' })
      .setOrigin(0.5)
      .setDepth(25);
    this.add
      .text(pos.x, pos.y + 24, 'Xelter', {
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fff8e7',
        backgroundColor: 'rgba(13,37,56,0.85)',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(25);
    shelterBg.setName('mission5-xelter');
    shelterBg.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation();
      this.activateMission5Xelter(pos.x, pos.y);
    });
  }

  public activateMission5Xelter(worldX?: number, worldY?: number): boolean {
    if (this.xelterCooldownMs > 0) {
      const s = Math.ceil(this.xelterCooldownMs / 1000);
      FeedbackManager.play('locked');
      this.showBanner(`Xelter crews regrouping (${s}s)`);
      return false;
    }
    this.xelterCooldownMs = 12_000;
    this.economy.add('provisions', 15);
    const ohio = this.units.find((u) => u.kind === 'convoy');
    if (ohio) {
      ohio.hp = Math.min(ohio.maxHp, ohio.hp + 18);
    }
    FeedbackManager.play('bell');
    const fx = worldX ?? 11 * TILE_SIZE + 24;
    const fy = worldY ?? 6 * TILE_SIZE + 24;
    this.spawnFloatingText(fx, fy - 20, '🛡️ Xelter Safe! +15🥐 +18 Hull', '#4ade80');
    this.showBanner('Families safe in rock-cut Xelter! Victory Kitchen rations shared (+15🥐)!');
    this.emitHudState();
    return true;
  }

  private spawnInitialSkirmishEntities(): void {
    for (const n of SKIRMISH_NODES) {
      this.spawnNode(n.id, n.kind, n.tx, n.ty, n.remaining, n.remaining);
    }
    this.spawnBuilding('camp_1', 'camp', SKIRMISH_CAMP_TILE.tx, SKIRMISH_CAMP_TILE.ty, 100, 220);
    this.spawnUnit('builder_1', 'builder', SKIRMISH_CAMP_TILE.tx + 1, SKIRMISH_CAMP_TILE.ty);
    this.spawnUnit('builder_2', 'builder', SKIRMISH_CAMP_TILE.tx - 1, SKIRMISH_CAMP_TILE.ty);
    this.spawnUnit('guard_1', 'militia', SKIRMISH_CAMP_TILE.tx + 2, SKIRMISH_CAMP_TILE.ty);
    this.spawnUnit('guard_2', 'militia', SKIRMISH_CAMP_TILE.tx, SKIRMISH_CAMP_TILE.ty + 1);
    this.spawnUnit(
      'luzzu_1',
      'luzzu',
      SKIRMISH_LUZZU_SPAWN_TILE.tx,
      SKIRMISH_LUZZU_SPAWN_TILE.ty,
    );
  }

  private getMissionCampTile(): { tx: number; ty: number } {
    switch (this.missionId) {
      case 2:
        return MISSION2_CITADEL_TILE;
      case 3:
        return MISSION3_CAMP_TILE;
      case 4:
        return MISSION4_CAMP_TILE;
      case 5:
        return MISSION5_CAMP_TILE;
      case 6:
        return MISSION6_CAMP_TILE;
      case 7:
        return MISSION7_CAMP_TILE;
      case 8:
        return MISSION8_CAMP_TILE;
      case SKIRMISH_MISSION_ID:
        return SKIRMISH_CAMP_TILE;
      default:
        return MISSION1_CAMP_TILE;
    }
  }

  private getMissionLuzzuTile(): { tx: number; ty: number } {
    switch (this.missionId) {
      case 2:
        return MISSION2_LUZZU_SPAWN_TILE;
      case 3:
        return MISSION3_LUZZU_SPAWN_TILE;
      case 4:
        return MISSION4_LUZZU_SPAWN_TILE;
      case 5:
        return MISSION5_LUZZU_SPAWN_TILE;
      case 6:
        return MISSION6_LUZZU_SPAWN_TILE;
      case 7:
        return MISSION7_LUZZU_SPAWN_TILE;
      case 8:
        return MISSION8_LUZZU_SPAWN_TILE;
      case SKIRMISH_MISSION_ID:
        return SKIRMISH_LUZZU_SPAWN_TILE;
      default:
        return MISSION1_LUZZU_SPAWN_TILE;
    }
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
      if (this.missionId === 5 && u.kind === 'convoy') {
        entity.path = this.pathfinder.findPath(
          { tx, ty },
          MISSION5_OHIO_GOAL_TILE,
          'water',
          true,
        );
      }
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

    if (kind === 'olive_tree') {
      this.tweens.add({
        targets: sprite,
        angle: { from: -2.5, to: 2.5 },
        duration: 1800 + ((tx * 137 + ty * 91) % 600),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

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
    const theme = getMissionSpriteTheme(this.missionId, this.skirmishEra);
    const frameKey =
      kind === 'melite_citadel'
        ? theme.citadelFrame
        : kind === 'camp' && theme.campFrame
          ? theme.campFrame
          : FRAME_KEYS[kind];
    const fallbackKey =
      kind === 'camp' && theme.campFallback ? theme.campFallback : `tex_${kind}`;
    const tex = resolveSpriteTexture(this, frameKey, fallbackKey);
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

    const maxHp = Math.max(120, hp);
    const entity: BuildingEntity = { id, kind, tx, ty, sprite, hp, maxHp, progress, label };
    if (kind === 'rubble_wall') {
      this.pathfinder.setBlockedTile(tx, ty, true);
    }

    sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation();
      this.handleBuildingTap(entity);
    });

    this.buildings.push(entity);
    if (kind === 'rubble_wall') {
      this.updateWallOrientations();
    }
    return entity;
  }

  private updateWallOrientations(): void {
    const walls = this.buildings.filter((b) => b.kind === 'rubble_wall');
    for (const w of walls) {
      const hasHoriz = walls.some(
        (other) => other.id !== w.id && other.ty === w.ty && Math.abs(other.tx - w.tx) === 1,
      );
      const hasVert = walls.some(
        (other) => other.id !== w.id && other.tx === w.tx && Math.abs(other.ty - w.ty) === 1,
      );
      // hajt_sejjieh_01 is drawn at ~-26deg isometric; +26deg aligns it horizontally, -64deg vertically
      w.sprite.setAngle(hasVert && !hasHoriz ? -64 : 26);
    }
  }

  private spawnUnit(
    id: string,
    kind: UnitKind,
    tx: number,
    ty: number,
    hp = 100,
  ): UnitEntity {
    const pos = this.tileToWorld(tx, ty);
    const theme = getMissionSpriteTheme(this.missionId, this.skirmishEra);
    const frameKey =
      kind === 'militia'
        ? theme.militiaFrame
        : kind === 'raider'
          ? theme.raiderFrame
          : FRAME_KEYS[kind];
    const fallbackKey =
      kind === 'raider' && theme.raiderFallback ? theme.raiderFallback : `tex_${kind}`;
    const tex = resolveSpriteTexture(this, frameKey, fallbackKey);
    const selectionRing = this.add
      .circle(pos.x, pos.y, 24, 0xe6b84c, 0.2)
      .setStrokeStyle(2, 0xe6b84c, 1)
      .setVisible(false)
      .setDepth(34);

    const unitSize = kind === 'convoy' ? 64 : MIN_TOUCH_HITBOX;
    const sprite = this.add
      .image(pos.x, pos.y, tex.key, tex.frame)
      .setDisplaySize(unitSize, kind === 'convoy' ? 48 : unitSize)
      .setInteractive({ useHandCursor: true })
      .setDepth(35);

    const maxHp = Math.max(hp, kind === 'convoy' ? 240 : 100);
    const unit: UnitEntity = {
      id,
      kind,
      sprite,
      selectionRing,
      hp,
      maxHp,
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
    if (unit.kind === 'convoy') {
      FeedbackManager.play('tap');
      const pct = Math.round((unit.hp / unit.maxHp) * 100);
      this.showBanner(`SS Ohio Tanker: ${pct}% Hull — Sail Luzzu nearby to repair!`);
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
    } else {
      this.selectOnlyUnit(unit.id);
      const bark = pickMalteseCallout(unit.kind, this.calloutCounter++);
      this.spawnFloatingText(unit.sprite.x, unit.sprite.y - 24, bark, '#fde047');
      if (unit.kind === 'militia') {
        const utx = Math.floor(unit.sprite.x / TILE_SIZE);
        const uty = Math.floor(unit.sprite.y / TILE_SIZE);
        if (this.grid[uty]?.[utx] === 'plateau') {
          this.showBanner('🛡️ High Ground! +35% Plateau Defense');
        }
      }
    }

    if (this.onboardingStep === 'select_builder' && unit.kind === 'builder') {
      this.advanceOnboarding('tap_quarry');
    }

    if (unit.kind === 'builder') {
      const bakeryCost = this.formatCostLabel(BUILDING_COSTS.pastizzerija);
      const foodCfg = getEraFoodConfig(this.missionId);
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
          label: `${foodCfg.buildingName}\n${bakeryCost}`,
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
          label:
            this.missionId !== 1
              ? 'Ħajt tas-Sejjieħ\n20🪨'
              : 'Temple\n10🪨/step',
          color: 0x15803d,
          onSelect: () => {
            if (this.missionId !== 1) {
              this.tryBuildStructure('rubble_wall');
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
    if (node.kind === 'frawli') {
      if (node.remaining <= 0) {
        this.showBanner('Mġarr Frawli patch harvested! Look for another valley patch.');
        return;
      }
      node.remaining -= 1;
      node.remainingLabel.setText(`${node.remaining}/${node.maxRemaining}`);
      if (node.remaining === 0) node.sprite.setAlpha(0.4);
      for (const u of this.units) {
        if (u.kind !== 'raider' && u.hp > 0) {
          u.hp = Math.min(u.maxHp, u.hp + 25);
        }
      }
      this.economy.add('provisions', 10);
      SaveManager.unlockFoodCard('frawli');
      FeedbackManager.play('bell');
      this.spawnFloatingText(node.sprite.x, node.sprite.y - 20, '🍓 +25 HP & +10🥐', '#fb7185');
      this.showBanner('Mġarr Frawli collected! All friendly units healed +25 HP!');
      this.emitHudState();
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
          : node.kind === 'patata'
            ? 'Terra Rossa Patata'
            : node.kind === 'salini'
              ? 'Salini Salt Pans'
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
      const birCost = this.formatCostLabel(this.getEffectiveBuildingCost('bir'));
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
          id: 'build_bir',
          label: `Bir\n${birCost}`,
          color: 0x0ea5e9,
          onSelect: () => this.tryBuildStructure('bir'),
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

    if (building.kind === 'megalith_temple' && !this.equinoxAligned) {
      this.touchController.showRadialMenu(building.sprite.x, building.sprite.y, [
        {
          id: 'raise_temple',
          label: 'Raise\n10🪨/step',
          color: 0x15803d,
          onSelect: () => this.orderSelectedToBuilding(building),
        },
        {
          id: 'align_equinox',
          label: '☀️ Align\nEquinox',
          color: 0xd97706,
          onSelect: () => this.alignEquinoxTemple(building),
        },
      ]);
      return;
    }

    if (building.progress < 100 || building.hp < building.maxHp) {
      this.orderSelectedToBuilding(building);
    }
  }

  public alignEquinoxTemple(temple?: BuildingEntity): boolean {
    const target = temple ?? this.buildings.find((b) => b.kind === 'megalith_temple');
    if (!target || this.equinoxAligned) return false;
    this.equinoxAligned = true;

    // Golden Mnajdra Equinox sunrise beam illuminating the central apse
    const beam = this.add.graphics().setDepth(27);
    beam.lineStyle(8, 0xfef08a, 0.78);
    beam.lineBetween(target.sprite.x + 180, target.sprite.y + 40, target.sprite.x, target.sprite.y);
    beam.fillStyle(0xfacc15, 0.45);
    beam.fillCircle(target.sprite.x, target.sprite.y, 28);
    this.tweens.add({
      targets: beam,
      alpha: 0.18,
      duration: 2400,
      yoyo: true,
      repeat: 2,
    });

    this.economy.add('limestone', 20);
    target.progress = Math.min(100, target.progress + 15);
    target.sprite.setAlpha(0.5 + (target.progress / 100) * 0.5);
    target.label?.setText(`${Math.round(target.progress)}%`);
    FeedbackManager.play('victory');
    this.spawnFloatingText(target.sprite.x, target.sprite.y - 26, '☀️ Equinox Aligned! +15% +20🪨', '#fde047');
    this.showBanner('☀️ Mnajdra Equinox sunrise aligned! +15% Temple & +20🪨!');
    this.emitHudState();
    if (target.progress >= 100) {
      this.triggerVictory();
    }
    return true;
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
      case 'openKitchen':
        this.openKitchenModal();
        break;
      case 'showMissionInfo':
        this.openMissionInfoModal();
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

    const foodCfg = getEraFoodConfig(this.missionId);
    const displayName =
      kind === 'pastizzerija'
        ? foodCfg.buildingName
        : kind === 'torri'
          ? 'Torri Watchtower'
          : kind === 'bir'
            ? 'Bir Rainwater Cistern'
            : 'Ħajt tas-Sejjieħ';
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
    const building = this.spawnBuilding(id, kind, tx, ty, 10);
    FeedbackManager.play('chisel');
    FeedbackManager.vibrate(15);

    // Dispatch selected builder (or nearest builder) to walk to the site and construct it
    const assignedBuilders = this.units.filter(
      (u) => this.selectedUnitIds.has(u.id) && u.kind === 'builder',
    );
    const builder =
      assignedBuilders[0] ?? this.findNearestUnit(building.sprite.x, building.sprite.y, 'builder', 9999);
    if (builder) {
      this.selectOnlyUnit(builder.id);
      this.orderSelectedToBuilding(building);
    }

    const foodCfg = getEraFoodConfig(this.missionId);
    const displayName =
      kind === 'pastizzerija'
        ? foodCfg.buildingName
        : kind === 'torri'
          ? 'Torri'
          : kind === 'bir'
            ? 'Bir'
            : 'Ħajt tas-Sejjieħ';
    this.showBanner(`Builder heading to build ${displayName}!`);
    this.emitHudState();
    SaveManager.saveActiveMission(this.createSnapshot());
  }

  private completeBuildingConstruction(b: BuildingEntity): void {
    b.progress = 100;
    b.sprite.setAlpha(1);
    b.label?.destroy();
    b.label = undefined;
    this.stats.structuresBuilt += 1;

    FeedbackManager.play(b.kind === 'pastizzerija' ? 'bakery' : 'bell');
    FeedbackManager.vibrate(20);

    if (b.kind === 'pastizzerija') {
      const foodCfg = getEraFoodConfig(this.missionId);
      SaveManager.unlockCodexCard(foodCfg.codexId);
      this.economy.bakePastizziBatch();
      if (this.doctrine === 'fast_pastizzi') {
        this.economy.add('provisions', 10);
      }
      SaveManager.recordDailyProgress('pastizzi_baked', 1);
      this.showBanner(`${foodCfg.buildingName} built! ${foodCfg.foodName} speed aura active!`);
    } else if (b.kind === 'rubble_wall') {
      SaveManager.unlockCodexCard('hajt_tas_sejjieh');
      SaveManager.recordDailyProgress('walls_built', 1);
      this.showBanner('Ħajt tas-Sejjieħ built!');
    } else if (b.kind === 'torri') {
      SaveManager.unlockCodexCard('torri_watchtowers');
      const linkedCount = this.buildings.filter(
        (other) => other.kind === 'torri' && other.progress >= 100,
      ).length;
      this.showBanner(
        linkedCount >= 2
          ? 'Torri Signal Chain linked! +25% Guard Defense & wide sea sight!'
          : 'Torri Watchtower built! Build a 2nd Torri to link signal fires!',
      );
    } else if (b.kind === 'bir') {
      SaveManager.unlockCodexCard('bir_sienja_water');
      SaveManager.unlockBadge('water_keeper');
      this.add
        .circle(b.sprite.x, b.sprite.y, 175, 0x38bdf8, 0.1)
        .setStrokeStyle(1.5, 0x38bdf8, 0.4)
        .setDepth(14);
      this.showBanner('Bir Cistern built! Nearby groves & quarries yield +50% 💧');
    }

    this.updateFogOfWar();
    this.emitHudState();
    SaveManager.saveActiveMission(this.createSnapshot());
  }

  private tryTrainUnit(kind: Exclude<UnitKind, 'raider' | 'convoy'>): void {
    const cost = UNIT_COSTS[kind];
    if (!this.economy.spend(cost)) {
      FeedbackManager.play('locked');
      this.showBanner(`Need ${cost.provisions} Provisions & ${cost.timber} Timber!`);
      return;
    }

    const campTile = this.getMissionCampTile();
    let luzzuTile = this.getMissionLuzzuTile();
    if (kind === 'luzzu') {
      // Offset spawn if another Luzzu already occupies the tile so boats never stack invisibly
      const candidates = [
        luzzuTile,
        { tx: luzzuTile.tx + 1, ty: luzzuTile.ty },
        { tx: luzzuTile.tx - 1, ty: luzzuTile.ty },
        { tx: luzzuTile.tx, ty: luzzuTile.ty + 1 },
        { tx: luzzuTile.tx + 1, ty: luzzuTile.ty + 1 },
      ];
      const openWater = candidates.find(
        (c) =>
          this.pathfinder.isTraversable(c.tx, c.ty, 'water') &&
          !this.units.some(
            (u) =>
              u.kind === 'luzzu' &&
              Math.floor(u.sprite.x / TILE_SIZE) === c.tx &&
              Math.floor(u.sprite.y / TILE_SIZE) === c.ty,
          ),
      );
      if (openWater) luzzuTile = openWater;
    }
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
    const foodCfg = getEraFoodConfig(this.missionId);
    const bakery = this.buildings.find((b) => b.kind === 'pastizzerija' && b.progress >= 100);
    if (!bakery) {
      FeedbackManager.play('locked');
      this.showBanner(`Build a ${foodCfg.buildingName} first!`);
      return;
    }
    if (this.bakeCooldownMs > 0) {
      const secs = Math.ceil(this.bakeCooldownMs / 1000);
      FeedbackManager.play('locked');
      this.showBanner(`Hearth warming! Ready in ${secs}s`);
      return;
    }
    this.bakeCooldownMs = PASTIZZI_BAKE_COOLDOWN_MS;
    this.economy.bakePastizziBatch();
    this.ingredients.hobz += 1;
    this.ingredients.honey += 1;
    this.ingredients.gbejniet += 1;
    SaveManager.unlockFoodCard(foodCfg.codexId === 'ftira_unesco' ? 'ftira' : 'pastizzi');
    const bonus = this.doctrine === 'fast_pastizzi' ? 10 : 0;
    if (bonus > 0) this.economy.add('provisions', bonus);
    SaveManager.recordDailyProgress('pastizzi_baked', 1);
    if (this.economy.getPastizziBaked() >= PASTIZZI_TARGET_BATCHES) {
      SaveManager.unlockBadge('master_baker');
    }
    this.spawnFloatingText(
      bakery.sprite.x,
      bakery.sprite.y - 20,
      `+${25 + bonus} ${foodCfg.icon}`,
      '#fde047',
    );
    FeedbackManager.play('bakery');
    FeedbackManager.vibrate(15);
    this.showBanner(
      `Fresh ${foodCfg.foodName} ready! (${this.economy.getPastizziBaked()}/${PASTIZZI_TARGET_BATCHES})`,
    );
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

  public update(time: number, delta: number): void {
    if (this.allTasksCompleted) return;

    this.renderAnimatedSeafoam(time);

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
    if (this.bakeCooldownMs > 0) {
      this.bakeCooldownMs = Math.max(0, this.bakeCooldownMs - simDelta);
    }
    if (this.xelterCooldownMs > 0) {
      this.xelterCooldownMs = Math.max(0, this.xelterCooldownMs - simDelta);
    }
    if (this.fenekFeastTimerMs > 0) {
      this.fenekFeastTimerMs = Math.max(0, this.fenekFeastTimerMs - simDelta);
    }
    if (this.lampukiSpeedTimerMs > 0) {
      this.lampukiSpeedTimerMs = Math.max(0, this.lampukiSpeedTimerMs - simDelta);
    }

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
    const choiceTriggerTime = this.missionId === 5 ? 18 : this.missionId === 6 ? 20 : 28;
    if (
      this.missionId !== SKIRMISH_MISSION_ID &&
      !this.choiceShown &&
      this.elapsedSeconds >= choiceTriggerTime
    ) {
      this.triggerChoiceMoment();
    }

    // Coastal raider waves (Missions 2, 3, 4, Mission 1 Commander, and Skirmish Balanced/Siege)
    const skirmishRaiders =
      this.missionId === SKIRMISH_MISSION_ID && this.skirmishPace !== 'peaceful';
    if (
      this.missionId === 2 ||
      this.missionId === 3 ||
      this.missionId === 4 ||
      skirmishRaiders ||
      (this.missionId === 1 && this.difficulty === 'commander')
    ) {
      const raiderInterval =
        this.missionId === SKIRMISH_MISSION_ID
          ? this.skirmishPace === 'siege'
            ? 14_000
            : 24_000
          : this.missionId === 3
            ? this.difficulty === 'commander'
              ? 16_000
              : 24_000
            : this.missionId === 4
              ? this.difficulty === 'commander'
                ? 18_000
                : 26_000
              : this.missionId === 2
                ? this.difficulty === 'commander'
                  ? 18_000
                  : 26_000
                : this.grandMaster
                  ? 22_000
                  : 32_000;
      this.raiderSpawnTimerMs += simDelta;
      if (this.raiderSpawnTimerMs >= raiderInterval) {
        this.raiderSpawnTimerMs = 0;
        const spawn =
          this.missionId === 3
            ? { tx: 18, ty: 5 }
            : this.missionId === 4
              ? { tx: 20, ty: 6 }
              : this.missionId === SKIRMISH_MISSION_ID
                ? { tx: 19, ty: 7 }
                : this.missionId === 2
                  ? { tx: 18, ty: 11 }
                  : { tx: 19, ty: 6 };
        const raider = this.spawnUnit(`raider_${Date.now()}`, 'raider', spawn.tx, spawn.ty, 60);
        const targetBld = this.buildings.find((b) =>
          this.missionId === 2 || this.missionId === 3
            ? b.kind === 'melite_citadel'
            : this.missionId === 4 || this.missionId === SKIRMISH_MISSION_ID
              ? b.kind === 'camp'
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

    // Mission 3: Luzzu supply boats near Fort St. Elmo repair & resupply the fort
    if (this.missionId === 3) {
      this.convoyTimerMs += simDelta;
      if (this.convoyTimerMs >= 2000) {
        this.convoyTimerMs = 0;
        const stElmo = this.buildings.find((b) => b.id === 'st_elmo_1' || b.kind === 'melite_citadel');
        if (stElmo && stElmo.hp < stElmo.maxHp) {
          const nearbyLuzzu = this.units.find(
            (u) =>
              u.kind === 'luzzu' &&
              Phaser.Math.Distance.Between(u.sprite.x, u.sprite.y, stElmo.sprite.x, stElmo.sprite.y) <=
                160,
          );
          if (nearbyLuzzu) {
            stElmo.hp = Math.min(stElmo.maxHp, stElmo.hp + 8);
            this.spawnFloatingText(stElmo.sprite.x, stElmo.sprite.y - 24, '+8 🔧 Luzzu Supply', '#4ade80');
          }
        }
      }
    }

    // Mission 5: Operation Pedestal — SS Ohio convoy escort & Luzzu hull repairs
    if (this.missionId === 5 && !this.templeMilestoneShown) {
      const ohio = this.units.find((u) => u.kind === 'convoy');
      if (ohio) {
        this.convoyTimerMs += simDelta;
        if (this.convoyTimerMs >= 2000) {
          this.convoyTimerMs = 0;
          const escortLuzzu = this.units.find(
            (u) =>
              u.kind === 'luzzu' &&
              Phaser.Math.Distance.Between(u.sprite.x, u.sprite.y, ohio.sprite.x, ohio.sprite.y) <=
                115,
          );
          if (escortLuzzu && ohio.hp < ohio.maxHp) {
            ohio.hp = Math.min(ohio.maxHp, ohio.hp + 10);
            this.spawnFloatingText(ohio.sprite.x, ohio.sprite.y - 24, '+10 🔧 Luzzu Escort', '#4ade80');
          }
          // Every ~8s (every 4th tick), coastal/air bombardment hits SS Ohio (reduced by active Torri)
          if (Math.floor(this.elapsedSeconds) % 8 <= 1 && this.elapsedSeconds > 6) {
            const torrisDone = this.buildings.filter(
              (b) => b.kind === 'torri' && b.progress >= 100,
            ).length;
            const rawDmg = this.difficulty === 'explorer' ? 10 : 16;
            const strikeDmg = Math.max(4, rawDmg - torrisDone * 3);
            const floorHp = this.difficulty === 'explorer' ? 54 : 36;
            ohio.hp = Math.max(floorHp, ohio.hp - strikeDmg);
            ohio.sprite.setTint(0xff8888);
            this.time.delayedCall(120, () => {
              if (ohio.sprite && ohio.sprite.active) ohio.sprite.clearTint();
            });
            this.spawnFloatingText(ohio.sprite.x, ohio.sprite.y - 18, `-${strikeDmg} 💥`, '#f87171');
          }
        }

        const goalWorld = this.tileToWorld(MISSION5_OHIO_GOAL_TILE.tx, MISSION5_OHIO_GOAL_TILE.ty);
        if (
          Phaser.Math.Distance.Between(ohio.sprite.x, ohio.sprite.y, goalWorld.x, goalWorld.y) <=
            36 ||
          ohio.path.length === 0
        ) {
          this.triggerVictory();
        }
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
          this.fireTorriProjectile(torri, target);
        }
      }
    }

    // Mission 2 & Mission 3 siege timer victory checks
    if (this.missionId === 2 && !this.templeMilestoneShown) {
      const truceTarget =
        this.difficulty === 'commander'
          ? MISSION2_TRUCE_SECONDS_COMMANDER
          : MISSION2_TRUCE_SECONDS_EXPLORER;
      if (this.elapsedSeconds >= truceTarget) {
        this.triggerVictory();
      }
    } else if (this.missionId === 3 && !this.templeMilestoneShown) {
      const siegeTarget =
        this.difficulty === 'commander'
          ? MISSION3_SIEGE_SECONDS_COMMANDER
          : MISSION3_SIEGE_SECONDS_EXPLORER;
      if (this.elapsedSeconds >= siegeTarget) {
        this.triggerVictory();
      }
    } else if (this.missionId === 4 && !this.templeMilestoneShown) {
      const completedTorris = this.buildings.filter(
        (b) => b.kind === 'torri' && b.progress >= 100,
      ).length;
      const militiaCount = this.units.filter((u) => u.kind === 'militia').length;
      if (completedTorris >= MISSION4_TORRI_GOAL && militiaCount >= 4) {
        this.triggerVictory();
      }
    }

    // Mission 7 (Arab-Era Farming), Mission 8 (Founding Valletta), & Skirmish victory checks
    if (this.missionId === 7 && !this.templeMilestoneShown) {
      const wallsCount = this.buildings.filter((b) => b.kind === 'rubble_wall').length;
      if (
        this.economy.getResources().provisions >= MISSION7_PROVISIONS_GOAL &&
        wallsCount >= MISSION7_WALLS_GOAL
      ) {
        this.triggerVictory();
      }
    } else if (
      (this.missionId === 8 || this.missionId === SKIRMISH_MISSION_ID) &&
      !this.templeMilestoneShown
    ) {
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

    // Bir rainwater cisterns replenish nearby olive groves during dry Maltese summers
    const activeBirs = this.buildings.filter((b) => b.kind === 'bir' && b.progress >= 100);
    if (activeBirs.length > 0) {
      this.birRefreshTimerMs += simDelta;
      if (this.birRefreshTimerMs >= 6000) {
        this.birRefreshTimerMs = 0;
        for (const bir of activeBirs) {
          for (const n of this.nodes) {
            if (
              n.kind === 'olive_tree' &&
              n.remaining < n.maxRemaining &&
              Phaser.Math.Distance.Between(bir.sprite.x, bir.sprite.y, n.sprite.x, n.sprite.y) <=
                185
            ) {
              n.remaining = Math.min(n.maxRemaining, n.remaining + 4);
              n.remainingLabel.setText(`${n.remaining}/${n.maxRemaining}`);
              n.sprite.setAlpha(1);
            }
          }
        }
      }
    }

    this.updateUnits(simDelta);
    this.drawTorriSignalsAndPlateau(time);
    this.drawHealthBars();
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
      } else if (auraActive && unit.kind !== 'convoy') {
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
      if (unit.kind === 'luzzu' && this.lampukiSpeedTimerMs > 0) {
        speedMult *= 1.2;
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
              const baseDmg = onPlateau ? 24 : 18;
              const dmg =
                this.fenekFeastTimerMs > 0 ? Math.round(baseDmg * 1.2) : baseDmg;
              this.lungeSprite(unit.sprite, nearestRaider.sprite.x, nearestRaider.sprite.y);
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
            const linkedTorris =
              this.buildings.filter((b) => b.kind === 'torri' && b.progress >= 100).length >= 2;
            const rawDmg = this.difficulty === 'explorer' ? 4 : 8;
            const dmg =
              targetUnit.kind === 'militia' && linkedTorris
                ? Math.max(2, Math.round(rawDmg * 0.75))
                : rawDmg;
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
        const baseSpeed =
          unit.kind === 'luzzu' ? luzzuBaseSpeed : unit.kind === 'convoy' ? 12 : 95;
        const step = (baseSpeed * speedMult * delta) / 1000;

        if (Math.abs(dx) > 1) {
          unit.sprite.setFlipX(dx < 0);
        }
        unit.sprite.setAngle(Math.sin(this.time.now * 0.018 + unit.sprite.x * 0.05) * 3.5);

        if (unit.kind === 'luzzu' || unit.kind === 'convoy') {
          this.wakeTimerMs += delta;
          if (this.wakeTimerMs >= 380) {
            this.wakeTimerMs = 0;
            this.spawnWaterWake(unit.sprite.x, unit.sprite.y + 8);
          }
        }

        if (dist <= step) {
          unit.sprite.setPosition(targetPos.x, targetPos.y);
          unit.selectionRing.setPosition(targetPos.x, targetPos.y);
          unit.path.shift();
          if (unit.path.length === 0) {
            unit.sprite.setAngle(0);
          }
          this.updateFogOfWar();
        } else {
          unit.sprite.x += (dx / dist) * step;
          unit.sprite.y += (dy / dist) * step;
          unit.selectionRing.setPosition(unit.sprite.x, unit.sprite.y);
        }
        continue;
      } else if (unit.sprite.angle !== 0) {
        unit.sprite.setAngle(0);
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
            this.lungeSprite(unit.sprite, node.sprite.x, node.sprite.y);
            const nearBir = this.buildings.some(
              (b) =>
                b.kind === 'bir' &&
                b.progress >= 100 &&
                Phaser.Math.Distance.Between(b.sprite.x, b.sprite.y, node.sprite.x, node.sprite.y) <=
                  185,
            );
            const amount = nearBir ? 12 : 8;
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
              this.ingredients.olive += 1;
              this.ingredients.tomato += 1;
              SaveManager.unlockFoodCard('kunserva');
              this.spawnFloatingText(
                unit.sprite.x,
                unit.sprite.y - 18,
                `+${amount} 🪵${nearBir ? '💧' : ''} +🫒🍅`,
                '#bef264',
              );
            } else if (node.kind === 'patata') {
              const patataGain = amount + 2;
              this.economy.add('provisions', patataGain);
              this.stats.provisionsGathered += patataGain;
              this.ingredients.patata += 1;
              this.ingredients.fenek += 1;
              SaveManager.unlockFoodCard('patata_maltija');
              this.spawnFloatingText(
                unit.sprite.x,
                unit.sprite.y - 18,
                `+${patataGain} 🥔🥐`,
                '#fde68a',
              );
              FeedbackManager.play('chisel');
            } else if (node.kind === 'salini') {
              const saltProvisions = amount + 2;
              this.economy.add('provisions', saltProvisions);
              this.stats.provisionsGathered += saltProvisions;
              this.ingredients.gbejniet += 1;
              SaveManager.unlockCodexCard('salini_salt_pans');
              SaveManager.unlockFoodCard('gbejniet');
              this.spawnFloatingText(
                unit.sprite.x,
                unit.sprite.y - 18,
                `+${saltProvisions} 🧂🥐 +🧀`,
                '#f8fafc',
              );
              FeedbackManager.play('chisel');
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
              const totalSurvivors =
                this.missionId === 5 ? MISSION5_TOTAL_SURVIVORS : MISSION6_TOTAL_SURVIVORS;
              this.showBanner(`Survivor raft rescued! (${this.survivorsRescued}/${totalSurvivors})`);
              if (this.missionId === 6 && this.survivorsRescued >= MISSION6_TOTAL_SURVIVORS) {
                this.triggerVictory();
              }
            } else if (node.kind === 'fish_shoal') {
              const fishBonus = this.doctrine === 'sea_wolves' ? 5 : 0;
              const fishTotal = amount + fishBonus;
              this.economy.add('provisions', fishTotal);
              this.stats.provisionsGathered += fishTotal;
              this.ingredients.lampuki += 1;
              SaveManager.unlockBadge('luzzu_captain');
              SaveManager.unlockFoodCard('lampuki');
              this.spawnFloatingText(unit.sprite.x, unit.sprite.y - 18, `+${fishTotal} 🥐 +🐟`, '#7dd3fc');
              SaveManager.unlockCodexCard('luzzu_eye');
              FeedbackManager.play('splash');
            }
            SaveManager.saveActiveMission(this.createSnapshot());
          }
        }
      }

      // Constructing or repairing target building
      if (unit.targetBuildingId) {
        const b = this.buildings.find((bld) => bld.id === unit.targetBuildingId);
        if (!b || (b.progress >= 100 && b.hp >= b.maxHp)) {
          unit.targetBuildingId = null;
          this.autoChainBuilder(unit);
          continue;
        }
        const dist = Phaser.Math.Distance.Between(
          unit.sprite.x,
          unit.sprite.y,
          b.sprite.x,
          b.sprite.y,
        );
        if (dist <= TILE_SIZE * 1.8) {
          if (b.progress >= 100 && b.hp < b.maxHp) {
            unit.gatherTimerMs += delta * speedMult;
            if (unit.gatherTimerMs >= 650) {
              unit.gatherTimerMs = 0;
              b.hp = Math.min(b.maxHp, b.hp + 20);
              this.lungeSprite(unit.sprite, b.sprite.x, b.sprite.y);
              this.spawnFloatingText(b.sprite.x, b.sprite.y - 20, '+20 🔧', '#4ade80');
              FeedbackManager.play('chisel');
              if (b.hp >= b.maxHp) {
                unit.targetBuildingId = null;
                this.autoChainBuilder(unit);
              }
            }
          } else if (b.kind === 'megalith_temple') {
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
                this.lungeSprite(unit.sprite, b.sprite.x, b.sprite.y);
                this.spawnFloatingText(b.sprite.x, b.sprite.y - 22, '+15% 🏛️', '#fde047');
                FeedbackManager.play('chisel');
                SaveManager.saveActiveMission(this.createSnapshot());

                if (b.progress >= 100) {
                  this.triggerVictory();
                }
              } else {
                this.showBanner('Need 10 Limestone to raise temple blocks!');
              }
            }
          } else {
            unit.gatherTimerMs += delta * speedMult;
            if (unit.gatherTimerMs >= 550) {
              unit.gatherTimerMs = 0;
              b.progress = Math.min(100, b.progress + 30);
              b.sprite.setAlpha(0.5 + (b.progress / 100) * 0.5);
              b.label?.setText(`${Math.round(b.progress)}%`);
              this.lungeSprite(unit.sprite, b.sprite.x, b.sprite.y);
              this.spawnFloatingText(b.sprite.x, b.sprite.y - 22, '+30% 🔨', '#a7f3d0');
              FeedbackManager.play('chisel');
              if (b.progress >= 100) {
                unit.targetBuildingId = null;
                this.completeBuildingConstruction(b);
                this.autoChainBuilder(unit);
              }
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
    const linkedTorris =
      this.buildings.filter((b) => b.kind === 'torri' && b.progress >= 100).length >= 2;
    for (const b of this.buildings) {
      const bRadius = b.kind === 'torri' ? (linkedTorris ? 8 : 6) : 3;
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

  private autoChainBuilder(unit: UnitEntity): void {
    if (unit.kind !== 'builder') return;
    const start = {
      tx: Math.floor(unit.sprite.x / TILE_SIZE),
      ty: Math.floor(unit.sprite.y / TILE_SIZE),
    };

    // 1. Repair nearby damaged structure within 5 tiles
    const damaged = this.buildings.find(
      (b) =>
        b.progress >= 100 &&
        b.hp < b.maxHp &&
        Math.hypot(b.tx - start.tx, b.ty - start.ty) <= 5,
    );
    if (damaged) {
      unit.path = this.pathfinder.findPath(start, { tx: damaged.tx, ty: damaged.ty }, 'land', true);
      unit.targetBuildingId = damaged.id;
      unit.targetNodeId = null;
      return;
    }

    // 2. Construct nearest unfinished structure (excluding megalith_temple) within 6 tiles
    const unfinished = this.buildings.find(
      (b) =>
        b.progress < 100 &&
        b.kind !== 'megalith_temple' &&
        Math.hypot(b.tx - start.tx, b.ty - start.ty) <= 6,
    );
    if (unfinished) {
      unit.path = this.pathfinder.findPath(
        start,
        { tx: unfinished.tx, ty: unfinished.ty },
        'land',
        true,
      );
      unit.targetBuildingId = unfinished.id;
      unit.targetNodeId = null;
      return;
    }

    // 3. Resume gathering at nearest quarry within 6 tiles
    const quarry = this.nodes.find(
      (n) =>
        n.kind === 'quarry' &&
        n.remaining > 0 &&
        Math.hypot(n.tx - start.tx, n.ty - start.ty) <= 6,
    );
    if (quarry) {
      unit.path = this.pathfinder.findPath(start, { tx: quarry.tx, ty: quarry.ty }, 'land', true);
      unit.targetNodeId = quarry.id;
      unit.targetBuildingId = null;
    }
  }

  private drawHealthBars(): void {
    const g = this.hpBarGraphics;
    g.clear();

    const drawBar = (x: number, y: number, ratio: number, width = 32) => {
      const clamped = Phaser.Math.Clamp(ratio, 0, 1);
      const bx = x - width / 2;
      g.fillStyle(0x0d2538, 0.85);
      g.fillRect(bx - 1, y - 1, width + 2, 6);
      const color = clamped > 0.55 ? 0x22c55e : clamped > 0.28 ? 0xfacc15 : 0xef4444;
      g.fillStyle(color, 1);
      g.fillRect(bx, y, Math.max(2, width * clamped), 4);
    };

    for (const u of this.units) {
      if (u.hp <= 0) continue;
      if (u.hp < u.maxHp || u.kind === 'convoy') {
        drawBar(u.sprite.x, u.sprite.y - 28, u.hp / u.maxHp, u.kind === 'convoy' ? 46 : 30);
      }
    }

    for (const b of this.buildings) {
      if (b.hp < b.maxHp || (this.missionId === 3 && b.kind === 'melite_citadel')) {
        drawBar(b.sprite.x, b.sprite.y - 34, b.hp / b.maxHp, 38);
      }
    }
  }

  private drawTorriSignalsAndPlateau(timeMs: number): void {
    const g = this.torriSignalGraphics;
    g.clear();

    // 1. De Redin Coastal Torri Line-of-Sight Signal Network
    const torris = this.buildings.filter((b) => b.kind === 'torri' && b.progress >= 100);
    const pulse = 0.45 + 0.35 * Math.sin(timeMs * 0.005);
    for (let i = 0; i < torris.length; i++) {
      const a = torris[i];
      g.fillStyle(0xf97316, 0.9);
      g.fillCircle(a.sprite.x, a.sprite.y - 20, 4);
      for (let j = i + 1; j < torris.length; j++) {
        const b = torris[j];
        const dist = Phaser.Math.Distance.Between(a.sprite.x, a.sprite.y, b.sprite.x, b.sprite.y);
        if (dist <= 540) {
          g.lineStyle(2.5, 0xf97316, pulse);
          g.lineBetween(a.sprite.x, a.sprite.y - 20, b.sprite.x, b.sprite.y - 20);
          g.lineStyle(1, 0xfef08a, pulse);
          g.lineBetween(a.sprite.x, a.sprite.y - 20, b.sprite.x, b.sprite.y - 20);
        }
      }
    }

    // 2. High-Ground Plateau Defense Aura beneath Defenders (+35% attack)
    for (const u of this.units) {
      if (u.kind !== 'militia' || u.hp <= 0) continue;
      const utx = Math.floor(u.sprite.x / TILE_SIZE);
      const uty = Math.floor(u.sprite.y / TILE_SIZE);
      if (this.grid[uty]?.[utx] === 'plateau') {
        g.lineStyle(2, 0xfacc15, 0.8);
        g.strokeCircle(u.sprite.x, u.sprite.y + 6, 17);
      }
    }
  }

  private fireTorriProjectile(torri: BuildingEntity, target: UnitEntity): void {
    const orb = this.add
      .circle(torri.sprite.x, torri.sprite.y - 16, 5, 0xf97316, 1)
      .setStrokeStyle(2, 0xfef08a)
      .setDepth(145);

    this.tweens.add({
      targets: orb,
      x: target.sprite.x,
      y: target.sprite.y,
      duration: 180,
      ease: 'Quad.easeIn',
      onComplete: () => {
        orb.destroy();
        if (target.hp > 0) {
          this.damageUnit(target, 12, '🔥');
        }
      },
    });
  }

  private lungeSprite(sprite: Phaser.GameObjects.Image, tx: number, ty: number): void {
    const dx = tx - sprite.x;
    const dy = ty - sprite.y;
    const d = Math.hypot(dx, dy) || 1;
    this.tweens.add({
      targets: sprite,
      scaleX: sprite.scaleX * 1.12,
      scaleY: sprite.scaleY * 1.12,
      duration: 75,
      yoyo: true,
    });
    if (Math.abs(dx / d) > 0.2) {
      sprite.setFlipX(dx < 0);
    }
  }

  private spawnWaterWake(x: number, y: number): void {
    const ring = this.add
      .ellipse(x, y, 16, 8, 0xe0f2fe, 0.45)
      .setDepth(12);
    this.tweens.add({
      targets: ring,
      scaleX: 2.1,
      scaleY: 1.8,
      alpha: 0,
      duration: 650,
      onComplete: () => ring.destroy(),
    });
  }

  private damageUnit(unit: UnitEntity, dmg: number, icon: string): void {
    unit.hp = Math.max(0, unit.hp - dmg);
    unit.sprite.setTint(0xff8888);
    this.time.delayedCall(120, () => {
      if (unit.sprite && unit.sprite.active) {
        unit.sprite.clearTint();
      }
    });
    if (unit.kind !== 'raider') {
      this.cameras.main.shake(55, 0.002);
    }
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
    if (building.kind === 'rubble_wall') {
      this.updateWallOrientations();
    }
  }

  private triggerChoiceMoment(): void {
    this.choiceShown = true;
    this.paused = true;

    if (this.missionId === 2) {
      ModalOverlay.showChoiceModal({
        title: 'Melite Council & Consul Sempronius (218 BC)',
        prompt: 'Roman ships under Consul Ti. Sempronius Longus anchor offshore! How does Melite respond?',
        historicalNote:
          'In 218 BC, the Carthaginian garrison surrendered without devastating street battles, sparing Melite’s people and opening peaceful Mediterranean trade in honey, olive oil, and fine linen.',
        optionA: {
          label: 'Negotiate peaceful treaty & share Melite honey (+25🥐 & +20🪨)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('melite_honey');
            this.paused = false;
            this.showBanner('Peaceful treaty honoured! +25🥐 +20🪨');
          },
        },
        optionB: {
          label: 'Reinforce Melite’s high limestone ridge (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Melite ridge reinforced! +35🪨');
          },
        },
      });
    } else if (this.missionId === 3) {
      ModalOverlay.showChoiceModal({
        title: 'Senglea Swimmers & Harbour Chain (1565)',
        prompt: 'Enemy axes approach the wooden palisade and floating iron chain at Senglea Point!',
        historicalNote:
          'During the 1565 Great Siege, brave Maltese swimmers dove into Grand Harbour to defend the stake barrier and iron chain while women and children carried stones and baked Ftira on the walls.',
        optionA: {
          label: 'Send Senglea swimmers & Luzzu Ftira boats (+30🥐 & +15🪵)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            this.economy.add('timber', 15);
            SaveManager.unlockCodexCard('knights_st_john');
            this.paused = false;
            this.showBanner('Harbour chain defended! +30🥐 +15🪵');
          },
        },
        optionB: {
          label: 'Carry limestone blocks to repair Fort St. Elmo (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            const stElmo = this.buildings.find((b) => b.kind === 'melite_citadel');
            if (stElmo) stElmo.hp = Math.min(stElmo.maxHp, stElmo.hp + 30);
            this.paused = false;
            this.showBanner('Fort St. Elmo reinforced! +40🪨');
          },
        },
      });
    } else if (this.missionId === 4) {
      ModalOverlay.showChoiceModal({
        title: 'Valletta Blockade & Gozo’s Ċittadella (1798)',
        prompt: 'French troops try a sortie from Valletta’s gate while Gozo signals from the Ċittadella!',
        historicalNote:
          'While Maltese Battaglioni held the French garrison trapped inside Valletta for two years, Archpriest Saverio Cassar liberated Gozo’s Ċittadella in October 1798.',
        optionA: {
          label: 'Coordinate with Saverio Cassar & village Battaglioni (+30🥐 & +20🪵)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            this.economy.add('timber', 20);
            SaveManager.unlockCodexCard('maltese_battaglioni');
            this.paused = false;
            this.showBanner('Gozo & Malta united! +30🥐 +20🪵');
          },
        },
        optionB: {
          label: 'Raise Tas-Samra stone blockade battery (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            this.paused = false;
            this.showBanner('Tas-Samra stone delivered! +40🪨');
          },
        },
      });
    } else if (this.missionId === 5) {
      ModalOverlay.showChoiceModal({
        title: 'Air-Raid Sirens & Victory Kitchens (1942)',
        prompt: 'Sirens echo across Grand Harbour as tugs lash alongside the damaged tanker SS Ohio!',
        historicalNote:
          'On 15 August 1942 (Santa Marija), Maltese tugboats and Allied destroyers guided SS Ohio past the breakwater while families sheltered in hand-carved limestone xelters and shared meals from Victory Kitchens.',
        optionA: {
          label: 'Send harbour tugs to patch SS Ohio (+40 Hull HP & +20🪨)',
          onChoose: () => {
            const ohio = this.units.find((u) => u.kind === 'convoy');
            if (ohio) ohio.hp = Math.min(ohio.maxHp, ohio.hp + 40);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('operation_pedestal');
            this.paused = false;
            this.showBanner('SS Ohio hull reinforced! +40 HP +20🪨');
          },
        },
        optionB: {
          label: 'Open Victory Kitchens & expand rock Xelters (+30🥐 & +25🪵)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            this.economy.add('timber', 25);
            this.paused = false;
            this.showBanner('Victory Kitchens & Xelters stocked! +30🥐 +25🪵');
          },
        },
      });
    } else if (this.missionId === 6) {
      ModalOverlay.showChoiceModal({
        title: 'Hospitality at San Pawl il-Baħar (60 AD)',
        prompt: '276 cold, shipwrecked travelers swim ashore in the Grigal rain. What comes first?',
        historicalNote:
          'In c. 60 AD, Maltese islanders welcomed every survivor off Selmunett reef around roaring beach bonfires and sheltered them through three winter months.',
        optionA: {
          label: 'Share warm Żejt u Għasel & dry cloaks (+20🥐 & +15🪨)',
          onChoose: () => {
            this.economy.add('provisions', 20);
            this.economy.add('limestone', 15);
            this.paused = false;
            this.showBanner('Travelers warmed! +20🥐 +15🪨');
          },
        },
        optionB: {
          label: 'Gather carob firewood for beach bonfires (+25🪵)',
          onChoose: () => {
            this.economy.add('timber', 25);
            this.paused = false;
            this.showBanner('Bonfires blazing! +25🪵');
          },
        },
      });
    } else if (this.missionId === 7) {
      ModalOverlay.showChoiceModal({
        title: 'Resettlement of Malta & Gozo (c. 1050 AD)',
        prompt: 'New farming families arrive from Sicily to revive the quiet valleys. What do you dig first?',
        historicalNote:
          'After 870 AD left Malta sparsely populated, the c. 1048–1049 resettlement brought Siculo-Arabic speech (the ancestor of Il-Malti), bir/sienja water systems, cotton, and citrus groves.',
        optionA: {
          label: 'Carve shared Bir cisterns & Sienja channels (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            SaveManager.unlockCodexCard('maltese_language');
            this.paused = false;
            this.showBanner('Sienja channels flowing! +30🥐');
          },
        },
        optionB: {
          label: 'Cut limestone for Ħajt tas-Sejjieħ terraces (+35🪨)',
          onChoose: () => {
            this.economy.add('limestone', 35);
            this.paused = false;
            this.showBanner('Ħajt tas-Sejjieħ stone ready! +35🪨');
          },
        },
      });
    } else if (this.missionId === 8) {
      ModalOverlay.showChoiceModal({
        title: 'Valletta City Charter (1566)',
        prompt: 'Ġlormu Cassar is planning Valletta’s streets and underground bjar. Which project leads?',
        historicalNote:
          'Every house in Valletta had to dig an underground rainwater bir before rising above ground, and the Sacra Infermeria became one of Europe’s finest hospitals.',
        optionA: {
          label: 'Build the Sacra Infermeria & Forn tal-Ftira (+25🥐 & +20🪨)',
          onChoose: () => {
            this.economy.add('provisions', 25);
            this.economy.add('limestone', 20);
            SaveManager.unlockCodexCard('orders_hospitals');
            this.paused = false;
            this.showBanner('Sacra Infermeria blessed! +25🥐 +20🪨');
          },
        },
        optionB: {
          label: 'Organize Maltese stone-mason guilds (+40🪨)',
          onChoose: () => {
            this.economy.add('limestone', 40);
            SaveManager.unlockCodexCard('maltese_crafts_guilds');
            this.paused = false;
            this.showBanner('Maltese mason guilds ready! +40🪨');
          },
        },
      });
    } else {
      ModalOverlay.showChoiceModal({
        title: 'Ġaħan & The Temple Doorway (3600 BC)',
        prompt: 'Silly folk hero Ġaħan offers to carry the temple doorway on his back so nobody steals it! What do you suggest instead?',
        historicalNote:
          'Ġaħan is Malta’s beloved folk trickster who once pulled his house door off its hinges to guard it! Real temple builders carved giant trilithon doorways aligned with the Equinox sunrise at Mnajdra.',
        optionA: {
          label: 'Laugh with Ġaħan & set the doorway for the Equinox sun (+25🪨)',
          onChoose: () => {
            this.economy.add('limestone', 25);
            this.paused = false;
            this.showBanner('Ġaħan cheered the masons! +25🪨 (Tap Temple to Align Equinox!)');
          },
        },
        optionB: {
          label: 'Bake warm Ħobż tax-Xgħir barley bread for everyone (+30🥐)',
          onChoose: () => {
            this.economy.add('provisions', 30);
            this.paused = false;
            this.showBanner('Warm barley bread shared! +30🥐');
          },
        },
      });
    }
  }

  private getActiveMissionMeta() {
    if (this.missionId === SKIRMISH_MISSION_ID) {
      return {
        id: SKIRMISH_MISSION_ID,
        title: 'Skirmish Island: Maltese Stronghold',
        era: 'Custom Skirmish',
        location: 'Mediterranean Outpost',
        isFree: false,
        mapPin: { xRatio: 0.5, yRatio: 0.5, island: 'malta' as const },
        shortHook:
          'Build 4 Ħajt tas-Sejjieħ, 2 Torri, and a Pastizzerija to establish your stronghold.',
        starLabels: [
          'Build 4 Ħajt tas-Sejjieħ, 2 Torri & 1 Pastizzerija',
          'Gather 100 Globigerina Limestone',
          'Train 4 Defenders or Luzzu without losing Pastizzerija',
        ] as [string, string, string],
        codexIds: ['hajt_tas_sejjieh', 'torri_watchtowers'],
      };
    }
    return CAMPAIGN_MISSIONS.find((m) => m.id === this.missionId) ?? CAMPAIGN_MISSIONS[0];
  }

  private openMissionInfoModal(): void {
    const mission = this.getActiveMissionMeta();
    const wasPaused = this.paused;
    this.paused = true;

    const wallsCount = this.buildings.filter((b) => b.kind === 'rubble_wall').length;
    const torriCount = this.buildings.filter(
      (b) => b.kind === 'torri' && b.progress >= 100,
    ).length;
    const hasBakery = this.buildings.some((b) => b.kind === 'pastizzerija');
    const temple = this.buildings.find((b) => b.kind === 'megalith_temple');
    const stElmo = this.buildings.find((b) => b.kind === 'melite_citadel');
    const ohio = this.units.find((u) => u.kind === 'convoy');
    const luzzuCount = this.units.filter((u) => u.kind === 'luzzu').length;
    const militiaCount = this.units.filter((u) => u.kind === 'militia').length;

    let task1 = false;
    let task2 = false;
    let task3 = false;

    if (this.missionId === 2) {
      task1 = this.templeMilestoneShown;
      task2 = wallsCount >= 6;
      task3 = task1 && task2 && !this.economyBuildingLost;
    } else if (this.missionId === 3) {
      task1 = this.templeMilestoneShown;
      task2 = stElmo ? stElmo.hp / stElmo.maxHp >= 0.5 : false;
      task3 = luzzuCount >= 3;
    } else if (this.missionId === 4) {
      task1 = torriCount >= MISSION4_TORRI_GOAL && militiaCount >= 4;
      task2 = torriCount >= MISSION4_TORRI_GOAL && this.elapsedSeconds <= 480;
      task3 = militiaCount >= MISSION4_BATTAGLIONI_GOAL && !this.economyBuildingLost;
    } else if (this.missionId === 5) {
      task1 = this.templeMilestoneShown;
      task2 = ohio ? ohio.hp / ohio.maxHp >= 0.6 : false;
      task3 = this.survivorsRescued >= MISSION5_TOTAL_SURVIVORS;
    } else if (this.missionId === 6) {
      task1 = this.survivorsRescued >= MISSION6_TOTAL_SURVIVORS;
      task2 = hasBakery;
      task3 = task1 && task2 && this.elapsedSeconds <= 360;
    } else if (this.missionId === 7) {
      task1 = this.economy.getResources().provisions >= 120;
      task2 = wallsCount >= MISSION7_WALLS_GOAL;
      task3 = task1 && task2 && hasBakery;
    } else if (this.missionId === 8 || this.missionId === SKIRMISH_MISSION_ID) {
      const totalTorri = this.buildings.filter((b) => b.kind === 'torri').length;
      task1 =
        wallsCount >= MISSION8_WALLS_GOAL &&
        totalTorri >= MISSION8_TORRI_GOAL &&
        hasBakery;
      task2 = this.stats.limestoneGathered >= 100;
      task3 =
        this.missionId === SKIRMISH_MISSION_ID
          ? militiaCount + luzzuCount >= 4 && !this.economyBuildingLost
          : task1 && task2 && this.elapsedSeconds <= 480;
    } else {
      task1 = (temple?.progress ?? 0) >= 100;
      task2 = this.economy.getPastizziBaked() >= PASTIZZI_TARGET_BATCHES;
      task3 = task1 && task2 && this.elapsedSeconds <= 600 && !this.luzzuDamaged;
    }

    ModalOverlay.showMissionInfoModal(mission, [task1, task2, task3], () => {
      this.paused = wasPaused;
    });
  }

  public getIngredients(): Record<IngredientId, number> {
    return { ...this.ingredients };
  }

  public openKitchenModal(): void {
    const wasPaused = this.paused;
    this.paused = true;
    ModalOverlay.showKitchenCraftingModal(
      () => this.getIngredients(),
      (recipeId) => this.craftKitchenRecipe(recipeId),
      () => {
        this.paused = wasPaused;
      },
    );
  }

  public craftKitchenRecipe(recipeId: string): { ok: boolean; message: string } {
    const recipe = KITCHEN_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return { ok: false, message: 'Recipe not found' };

    for (const req of recipe.ingredients) {
      if ((this.ingredients[req.id] ?? 0) < req.qty) {
        FeedbackManager.play('locked');
        return { ok: false, message: `Need ${req.qty} ${req.label}!` };
      }
    }
    for (const req of recipe.ingredients) {
      this.ingredients[req.id] -= req.qty;
    }

    SaveManager.unlockFoodCard(recipe.foodId);
    FeedbackManager.play('bakery');
    FeedbackManager.vibrate(20);

    if (recipe.id === 'craft_hobz_biz_zejt') {
      this.economy.add('provisions', 35);
      this.showBanner('🥖 Crafted Ħobż biż-Żejt! (+35 🥐)');
    } else if (recipe.id === 'craft_torta_lampuki') {
      this.economy.add('provisions', 45);
      this.lampukiSpeedTimerMs = 45_000;
      this.showBanner('🥧 Baked Torta tal-Lampuki! (+45 🥐 & +20% Luzzu Speed)');
    } else if (recipe.id === 'craft_stuffat_fenek') {
      this.fenekFeastTimerMs = 45_000;
      for (const u of this.units) {
        if (u.kind === 'militia' && u.hp > 0) {
          u.hp = Math.min(u.maxHp, u.hp + 25);
        }
      }
      this.showBanner('🍲 Stuffat tal-Fenek Feast! Militia +20% Attack & +25 HP!');
    } else if (recipe.id === 'trade_gbejniet') {
      this.economy.add('timber', 35);
      this.showBanner('🧀 Traded Gozitan Ġbejniet for +35 🪵 Timber!');
    } else if (recipe.id === 'craft_festa_sweets') {
      this.economy.add('provisions', 30);
      for (const u of this.units) {
        if (u.kind !== 'raider' && u.hp > 0) {
          u.hp = Math.min(u.maxHp, u.hp + 20);
        }
      }
      this.showBanner('🍯 Mini Festa! Imqaret & Qagħaq (+30 🥐 & +20 HP to all units)');
    }

    this.emitHudState();
    return { ok: true, message: recipe.effectLabel };
  }

  private triggerVictory(): void {
    if (this.allTasksCompleted) return;
    this.templeMilestoneShown = true;

    const timeLimit = this.grandMaster ? 420 : 600;
    const star1 = true;
    const wallsCount = this.buildings.filter((b) => b.kind === 'rubble_wall').length;
    const hasBakery = this.buildings.some((b) => b.kind === 'pastizzerija');
    const stElmo = this.buildings.find((b) => b.kind === 'melite_citadel');
    const ohio = this.units.find((u) => u.kind === 'convoy');
    const luzzuCount = this.units.filter((u) => u.kind === 'luzzu').length;
    const militiaCount = this.units.filter((u) => u.kind === 'militia').length;

    const star2 =
      this.missionId === 2
        ? wallsCount >= 6
        : this.missionId === 3
          ? stElmo
            ? stElmo.hp / stElmo.maxHp >= 0.5
            : false
          : this.missionId === 4
            ? this.elapsedSeconds <= 480
            : this.missionId === 5
              ? ohio
                ? ohio.hp / ohio.maxHp >= 0.6
                : false
              : this.missionId === 6
                ? hasBakery
                : this.missionId === 7
                  ? wallsCount >= MISSION7_WALLS_GOAL
                  : this.missionId === 8 || this.missionId === SKIRMISH_MISSION_ID
                    ? this.stats.limestoneGathered >= 100
                    : this.economy.getPastizziBaked() >= PASTIZZI_TARGET_BATCHES;
    const star3 =
      this.missionId === 2
        ? star1 && star2 && !this.economyBuildingLost
        : this.missionId === 3
          ? star1 && luzzuCount >= 3
          : this.missionId === 4
            ? star1 && militiaCount >= MISSION4_BATTAGLIONI_GOAL && !this.economyBuildingLost
            : this.missionId === 5
              ? star1 && this.survivorsRescued >= MISSION5_TOTAL_SURVIVORS
              : this.missionId === 6
                ? star1 && star2 && this.elapsedSeconds <= 360
                : this.missionId === 7
                  ? star1 && star2 && hasBakery
                  : this.missionId === 8
                    ? star1 && star2 && this.elapsedSeconds <= 480
                    : this.missionId === SKIRMISH_MISSION_ID
                      ? star1 && militiaCount + luzzuCount >= 4 && !this.economyBuildingLost
                      : star1 && star2 && this.elapsedSeconds <= timeLimit && !this.luzzuDamaged;
    const stars = (star1 ? 1 : 0) + (star2 ? 1 : 0) + (star3 ? 1 : 0);

    SaveManager.unlockBadge('first_temple');
    if (this.missionId === 1 && star2) SaveManager.unlockBadge('master_baker');
    if (this.grandMaster && stars === 3) SaveManager.unlockBadge('grand_master');

    if (this.missionId !== SKIRMISH_MISSION_ID) {
      SaveManager.recordMissionStars(this.missionId, stars);
    }
    if (stars === 3 || this.missionId === SKIRMISH_MISSION_ID) {
      this.allTasksCompleted = true;
      SaveManager.clearActiveMission();
    }

    const grade = stars === 3 ? '🥇 Gold Mason' : stars === 2 ? '🥈 Silver Mason' : '🥉 Bronze Mason';
    const tip =
      this.missionId === 3
        ? 'Tip: Train 3 Luzzu boats and station one near Fort St. Elmo to repair its stone walls!'
        : this.missionId === 4
          ? 'Tip: Train 6 Battaglioni at your camp and light 3 coastal Torri beacons quickly!'
          : this.missionId === 5
            ? 'Tip: Sail your Luzzu alongside SS Ohio to repair its hull and rescue both rafts!'
            : this.missionId === 6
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

    const mission = this.getActiveMissionMeta();
    const newlyUnlocked = mission.codexIds
      .filter((id) => SaveManager.unlockCodexCard(id))
      .map((id) => HERITAGE_CODEX.find((c) => c.id === id)!)
      .filter(Boolean);

    FeedbackManager.play('victory');
    FeedbackManager.vibrate([25, 45, 30]);

    ModalOverlay.showVictoryModal({
      missionId: this.missionId,
      missionTitle: mission.title,
      stars,
      starLabels: mission.starLabels,
      starChecks: [star1, star2, star3],
      unlockedCards: newlyUnlocked,
      riddle: 'riddle' in mission ? mission.riddle : undefined,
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
    const completedTorriBuilt = this.buildings.filter(
      (b) => b.kind === 'torri' && b.progress >= 100,
    ).length;
    const hasShelter = this.buildings.some((b) => b.kind === 'pastizzerija');
    const stElmo = this.buildings.find((b) => b.kind === 'melite_citadel');
    const ohio = this.units.find((u) => u.kind === 'convoy');
    const militiaCount = this.units.filter((u) => u.kind === 'militia').length;
    const luzzuCount = this.units.filter((u) => u.kind === 'luzzu').length;
    const truceTarget =
      this.missionId === 3
        ? this.difficulty === 'commander'
          ? MISSION3_SIEGE_SECONDS_COMMANDER
          : MISSION3_SIEGE_SECONDS_EXPLORER
        : this.difficulty === 'commander'
          ? MISSION2_TRUCE_SECONDS_COMMANDER
          : MISSION2_TRUCE_SECONDS_EXPLORER;

    this.game.events.emit('hud:update', {
      missionId: this.missionId,
      resources: this.economy.getResources(),
      templeProgress: temple?.progress ?? 0,
      pastizziBaked: this.economy.getPastizziBaked(),
      bakeCooldownSec: Math.ceil(this.bakeCooldownMs / 1000),
      wallsBuilt,
      torriBuilt: this.missionId === 4 ? completedTorriBuilt : torriBuilt,
      truceRemainingSeconds: Math.max(0, truceTarget - this.elapsedSeconds),
      survivorsRescued: this.survivorsRescued,
      hasShelter,
      stElmoHpPct: stElmo ? Math.round((stElmo.hp / stElmo.maxHp) * 100) : 100,
      ohioHpPct: ohio ? Math.round((ohio.hp / ohio.maxHp) * 100) : 100,
      militiaCount,
      luzzuCount,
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
