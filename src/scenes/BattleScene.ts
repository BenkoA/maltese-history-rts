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
import {
  createMission1Grid,
  MISSION1_CAMP_TILE,
  MISSION1_COLS,
  MISSION1_LUZZU_SPAWN_TILE,
  MISSION1_NODES,
  MISSION1_ROWS,
  MISSION1_TEMPLE_TILE,
} from '../data/missions/mission1';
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
  gatherTimerMs: number;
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
}

export class BattleScene extends Phaser.Scene {
  private grid: TileKind[][] = [];
  private pathfinder!: GridPathfinder;
  private economy!: EconomySystem;
  private touchController!: TouchInputController;

  private difficulty: DifficultyMode = 'explorer';
  private missionId = 1;
  private elapsedSeconds = 0;
  private luzzuDamaged = false;
  private templeMilestoneShown = false;
  private allTasksCompleted = false;

  private units: UnitEntity[] = [];
  private buildings: BuildingEntity[] = [];
  private nodes: NodeEntity[] = [];
  private selectedUnitIds = new Set<string>();

  private onboardingStep: 'select_builder' | 'tap_quarry' | 'done' = 'select_builder';
  private onboardingPointer: Phaser.GameObjects.Image | null = null;
  private fogGraphics!: Phaser.GameObjects.Graphics;
  private revealedTiles = new Set<string>();
  private statusBanner = '';
  private bannerTimerMs = 0;

  private pendingPlacement: Exclude<BuildingKind, 'camp' | 'megalith_temple'> | null = null;
  private raiderSpawnTimerMs = 0;
  private autoBakeTimerMs = 0;

  constructor() {
    super({ key: 'BattleScene' });
  }

  public create(data?: { missionId?: number; resume?: boolean }): void {
    this.missionId = data?.missionId ?? 1;
    const resumeSnapshot = data?.resume ? SaveManager.getActiveMission() : null;

    this.difficulty = resumeSnapshot?.difficulty ?? SaveManager.getDifficulty();
    this.elapsedSeconds = resumeSnapshot?.elapsedSeconds ?? 0;
    this.luzzuDamaged = resumeSnapshot?.luzzuDamaged ?? false;
    this.templeMilestoneShown = false;
    this.allTasksCompleted = false;
    this.units = [];
    this.buildings = [];
    this.nodes = [];
    this.selectedUnitIds.clear();
    this.revealedTiles.clear();
    this.pendingPlacement = null;

    this.grid = createMission1Grid();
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

    // Fog of war overlay
    this.fogGraphics = this.add.graphics().setDepth(90);

    // Spawn nodes, buildings, and units (either fresh or restored)
    if (resumeSnapshot) {
      this.restoreFromSnapshot(resumeSnapshot);
      this.onboardingStep = resumeSnapshot.onboardingCompleted ? 'done' : 'select_builder';
    } else {
      this.spawnInitialMission1Entities();
      this.onboardingStep = 'select_builder';
    }

    this.touchController = new TouchInputController(this, {
      onTapWorld: (wx, wy) => this.handleWorldTap(wx, wy),
      getWorldBounds: () => ({ width: worldWidth, height: worldHeight }),
    });

    // Launch HUD overlay scene
    this.scene.launch('HudScene');
    this.game.events.on('hud:action', this.handleHudAction, this);

    // Register auto-save snapshot provider
    SaveManager.registerSnapshotProvider(() => this.createSnapshot());

    if (this.onboardingStep !== 'done') {
      this.createOnboardingPointer();
    }

    this.updateFogOfWar();
    this.emitHudState();

    // Center camera around starting camp & quarry
    const campPos = this.tileToWorld(MISSION1_CAMP_TILE.tx + 2, MISSION1_CAMP_TILE.ty);
    this.cameras.main.centerOn(campPos.x, campPos.y);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('hud:action', this.handleHudAction, this);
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
      this.spawnNode(n.id, n.kind, n.tx, n.ty, n.remaining);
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

  private restoreFromSnapshot(snap: ActiveMissionSnapshot): void {
    for (const n of snap.nodes) {
      this.spawnNode(n.id, n.kind, n.tx, n.ty, n.remaining);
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
  ): NodeEntity {
    const pos = this.tileToWorld(tx, ty);
    const tex = resolveSpriteTexture(this, FRAME_KEYS[kind], `tex_${kind}`);
    const sprite = this.add
      .image(pos.x, pos.y, tex.key, tex.frame)
      .setDisplaySize(MIN_TOUCH_HITBOX, MIN_TOUCH_HITBOX)
      .setInteractive({ useHandCursor: true })
      .setDepth(20);

    const node: NodeEntity = { id, kind, tx, ty, sprite, remaining };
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
    const size = kind === 'megalith_temple' ? 64 : MIN_TOUCH_HITBOX;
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
      gatherTimerMs: 0,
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
    FeedbackManager.play('tap');
    this.selectOnlyUnit(unit.id);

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
          id: 'temple',
          label: 'Temple\n10🪨/step',
          color: 0x15803d,
          onSelect: () => {
            const temple = this.buildings.find((b) => b.kind === 'megalith_temple');
            if (temple) this.orderSelectedToBuilding(temple);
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
    if (this.selectedUnitIds.size === 0) {
      // Auto-select appropriate unit if none selected
      const fallback = this.units.find((u) =>
        node.kind === 'fish_shoal' ? u.kind === 'luzzu' : u.kind === 'builder',
      );
      if (fallback) this.selectOnlyUnit(fallback.id);
    }
    this.orderSelectedToNode(node);
  }

  private handleBuildingTap(building: BuildingEntity): void {
    this.touchController.hideRadialMenu();
    if (building.kind === 'pastizzerija' && building.progress >= 100) {
      this.triggerPastizziBake();
      return;
    }

    if (building.kind === 'camp') {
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

    if (this.pendingPlacement) {
      this.placeBuildingAt(this.pendingPlacement, tx, ty);
      this.pendingPlacement = null;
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
  }

  private handleHudAction(action: string): void {
    switch (action) {
      case 'selectAllBuilders':
        this.selectedUnitIds.clear();
        for (const u of this.units) {
          if (u.kind === 'builder') {
            this.selectedUnitIds.add(u.id);
            u.selectionRing.setVisible(true);
          } else {
            u.selectionRing.setVisible(false);
          }
        }
        this.showBanner('All Builders selected!');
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

  private tryBuildStructure(kind: Exclude<BuildingKind, 'camp' | 'megalith_temple'>): void {
    const cost = BUILDING_COSTS[kind];
    if (!this.economy.canAfford(cost)) {
      FeedbackManager.play('locked');
      this.showBanner(`Need ${cost.limestone} Limestone & ${cost.timber} Timber!`);
      return;
    }

    // Auto-place near the camp for fast one-tap mobile UX
    const camp = this.buildings.find((b) => b.kind === 'camp');
    const baseTx = camp ? camp.tx : MISSION1_CAMP_TILE.tx;
    const baseTy = camp ? camp.ty : MISSION1_CAMP_TILE.ty;

    const offsets =
      kind === 'pastizzerija'
        ? [
            { dx: 2, dy: -1 },
            { dx: 1, dy: -2 },
            { dx: 3, dy: 0 },
          ]
        : [
            { dx: 4, dy: -1 },
            { dx: 4, dy: 0 },
            { dx: 4, dy: 1 },
            { dx: 5, dy: -1 },
          ];

    for (const off of offsets) {
      const tx = baseTx + off.dx;
      const ty = baseTy + off.dy;
      if (this.canPlaceBuildingAt(tx, ty)) {
        this.placeBuildingAt(kind, tx, ty);
        return;
      }
    }

    this.pendingPlacement = kind;
    this.showBanner(`Tap open grass to place ${kind.replace('_', ' ')}`);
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
    const cost = BUILDING_COSTS[kind];
    if (!this.economy.spend(cost)) {
      FeedbackManager.play('locked');
      return;
    }

    const id = `${kind}_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    const building = this.spawnBuilding(id, kind, tx, ty, 100);
    FeedbackManager.play(kind === 'pastizzerija' ? 'bakery' : 'chisel');
    FeedbackManager.vibrate(20);

    if (kind === 'pastizzerija') {
      SaveManager.unlockCodexCard('pastizzi');
      this.economy.bakePastizziBatch();
      this.showBanner('Pastizzerija built! +40% Pastizzi speed aura!');
    } else if (kind === 'rubble_wall') {
      SaveManager.unlockCodexCard('hajt_tas_sejjieh');
      this.showBanner('Ħajt tas-Sejjieħ wall built!');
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

    const spawnTile =
      kind === 'luzzu'
        ? MISSION1_LUZZU_SPAWN_TILE
        : { tx: MISSION1_CAMP_TILE.tx + 1, ty: MISSION1_CAMP_TILE.ty + 1 };

    const unit = this.spawnUnit(
      `${kind}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      kind,
      spawnTile.tx,
      spawnTile.ty,
    );
    FeedbackManager.play(kind === 'luzzu' ? 'splash' : 'bell');
    this.selectOnlyUnit(unit.id);
    this.updateFogOfWar();
    this.emitHudState();
    SaveManager.saveActiveMission(this.createSnapshot());
  }

  private triggerPastizziBake(): void {
    const hasBakery = this.buildings.some((b) => b.kind === 'pastizzerija' && b.progress >= 100);
    if (!hasBakery) {
      FeedbackManager.play('locked');
      this.showBanner('Build a Pastizzerija first!');
      return;
    }
    this.economy.bakePastizziBatch();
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

  private orderSelectedToNode(node: NodeEntity): void {
    if (this.onboardingStep !== 'done' && node.kind === 'quarry') {
      this.advanceOnboarding('done');
    }

    let ordered = false;
    for (const id of this.selectedUnitIds) {
      const u = this.units.find((unit) => unit.id === id);
      if (!u) continue;
      if (node.kind === 'fish_shoal' && u.kind !== 'luzzu') continue;
      if (node.kind !== 'fish_shoal' && u.kind !== 'builder') continue;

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
  }

  public update(_time: number, delta: number): void {
    if (this.allTasksCompleted) return;

    this.elapsedSeconds += delta / 1000;
    this.economy.update(delta);

    if (this.bannerTimerMs > 0) {
      this.bannerTimerMs -= delta;
      if (this.bannerTimerMs <= 0) {
        this.statusBanner = '';
      }
    }

    // Passive Pastizzerija baking every 18 seconds
    const hasBakery = this.buildings.some((b) => b.kind === 'pastizzerija' && b.progress >= 100);
    if (hasBakery) {
      this.autoBakeTimerMs += delta;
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

    // Commander Mode: periodic coastal raider scouts
    if (this.difficulty === 'commander') {
      this.raiderSpawnTimerMs += delta;
      if (this.raiderSpawnTimerMs >= 32_000) {
        this.raiderSpawnTimerMs = 0;
        const raider = this.spawnUnit(`raider_${Date.now()}`, 'raider', 19, 6, 60);
        const temple = this.buildings.find((b) => b.kind === 'megalith_temple');
        if (temple) {
          raider.path = this.pathfinder.findPath(
            { tx: 19, ty: 6 },
            { tx: temple.tx, ty: temple.ty },
            'land',
            true,
          );
        }
      }
    }

    this.updateUnits(delta);
    this.emitHudState();
  }

  private updateUnits(delta: number): void {
    const auraActive = this.economy.isPastizziAuraActive();
    const bakeries = this.buildings.filter((b) => b.kind === 'pastizzerija');

    for (const unit of this.units) {
      let speedMult = 1;
      if (auraActive) {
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
          speedMult = 1.4;
        }
      }

      if (unit.path.length > 0) {
        const nextTile = unit.path[0];
        const targetPos = this.tileToWorld(nextTile.tx, nextTile.ty);
        const dx = targetPos.x - unit.sprite.x;
        const dy = targetPos.y - unit.sprite.y;
        const dist = Math.hypot(dx, dy);
        const step = ((unit.kind === 'luzzu' ? 115 : 95) * speedMult * delta) / 1000;

        if (dist <= step) {
          unit.sprite.setPosition(targetPos.x, targetPos.y);
          unit.selectionRing.setPosition(targetPos.x, targetPos.y);
          unit.path.shift();
          this.updateFogOfWar();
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
            if (node.kind === 'quarry') {
              this.economy.add('limestone', amount);
              SaveManager.unlockCodexCard('globigerina_limestone');
              FeedbackManager.play('chisel');
            } else if (node.kind === 'olive_tree') {
              this.economy.add('timber', amount);
            } else if (node.kind === 'fish_shoal') {
              this.economy.add('provisions', amount);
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
            if (res.limestone >= 10) {
              this.economy.spend({ limestone: 10, provisions: 0, timber: 0 });
              b.progress = Math.min(100, b.progress + 15);
              b.sprite.setAlpha(0.5 + (b.progress / 100) * 0.5);
              b.label?.setText(`${Math.round(b.progress)}%`);
              FeedbackManager.play('chisel');
              SaveManager.saveActiveMission(this.createSnapshot());

              if (b.kind === 'megalith_temple' && b.progress >= 100) {
                this.triggerVictory();
              }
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
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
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

  private triggerVictory(): void {
    if (this.allTasksCompleted) return;
    this.templeMilestoneShown = true;

    const star1 = true;
    const star2 = this.economy.getPastizziBaked() >= PASTIZZI_TARGET_BATCHES;
    const star3 = star1 && star2 && this.elapsedSeconds <= 600 && !this.luzzuDamaged;
    const stars = (star1 ? 1 : 0) + (star2 ? 1 : 0) + (star3 ? 1 : 0);

    SaveManager.recordMissionStars(this.missionId, stars);
    if (stars === 3) {
      this.allTasksCompleted = true;
      SaveManager.clearActiveMission();
    }

    const mission = CAMPAIGN_MISSIONS[0];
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
      onContinue: () => {
        this.scene.start('ArchipelagoMapScene');
      },
    });
  }

  private emitHudState(): void {
    const temple = this.buildings.find((b) => b.kind === 'megalith_temple');
    this.game.events.emit('hud:update', {
      resources: this.economy.getResources(),
      templeProgress: temple?.progress ?? 0,
      pastizziBaked: this.economy.getPastizziBaked(),
      auraActive: this.economy.isPastizziAuraActive(),
      difficulty: this.difficulty,
      elapsedSeconds: this.elapsedSeconds,
      statusBanner: this.statusBanner || undefined,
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
      elapsedSeconds: this.elapsedSeconds,
      resources: this.economy.getResources(),
      pastizziBaked: this.economy.getPastizziBaked(),
      templeProgress: temple?.progress ?? 0,
      luzzuDamaged: this.luzzuDamaged,
      onboardingCompleted: this.onboardingStep === 'done',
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
