import Phaser from 'phaser';
import { MIN_TOUCH_HITBOX } from '../config/gameConfig';

export interface RadialActionItem {
  id: string;
  label: string;
  color: number;
  onSelect: () => void;
}

export interface TouchControllerHooks {
  onTapWorld: (worldX: number, worldY: number) => void;
  onDragAssign?: (startWorldX: number, startWorldY: number, endWorldX: number, endWorldY: number) => boolean;
  canStartDragAssign?: (worldX: number, worldY: number) => boolean;
  getWorldBounds: () => { width: number; height: number };
}

export class TouchInputController {
  private readonly scene: Phaser.Scene;
  private readonly hooks: TouchControllerHooks;

  private radialContainer: Phaser.GameObjects.Container | null = null;
  private dragVectorGraphics: Phaser.GameObjects.Graphics;
  private isDragging = false;
  private isUnitDragAssign = false;
  private dragMoved = false;
  private tappedInteractiveObject = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragStartWorldX = 0;
  private dragStartWorldY = 0;
  private camStartScrollX = 0;
  private camStartScrollY = 0;
  private lastPinchDistance = 0;

  constructor(scene: Phaser.Scene, hooks: TouchControllerHooks) {
    this.scene = scene;
    this.hooks = hooks;
    this.dragVectorGraphics = this.scene.add.graphics().setDepth(210);
    this.bindCameraControls();
  }

  private isInsideHudZone(pointerY: number): boolean {
    const bottomHudHeight = this.scene.scale.width < 660 ? 116 : 68;
    return pointerY < 60 || pointerY > this.scene.scale.height - bottomHudHeight;
  }

  private bindCameraControls(): void {
    const input = this.scene.input;
    input.addPointer(1); // Enable 2-finger pinch on touchscreens

    input.on(
      'pointerdown',
      (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        if (this.isInsideHudZone(pointer.y)) {
          return;
        }

        this.tappedInteractiveObject = currentlyOver.length > 0;

        if (input.pointer1.isDown && input.pointer2.isDown) {
          this.isDragging = false;
          this.isUnitDragAssign = false;
          this.dragVectorGraphics.clear();
          this.lastPinchDistance = Phaser.Math.Distance.Between(
            input.pointer1.x,
            input.pointer1.y,
            input.pointer2.x,
            input.pointer2.y,
          );
          return;
        }

        const worldPt = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.isUnitDragAssign = Boolean(
          this.hooks.canStartDragAssign && this.hooks.canStartDragAssign(worldPt.x, worldPt.y),
        );
        this.dragStartWorldX = worldPt.x;
        this.dragStartWorldY = worldPt.y;

        this.isDragging = true;
        this.dragMoved = false;
        this.dragStartX = pointer.x;
        this.dragStartY = pointer.y;
        const cam = this.scene.cameras.main;
        this.camStartScrollX = cam.scrollX;
        this.camStartScrollY = cam.scrollY;
      },
    );

    input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const cam = this.scene.cameras.main;

      if (input.pointer1.isDown && input.pointer2.isDown) {
        const dist = Phaser.Math.Distance.Between(
          input.pointer1.x,
          input.pointer1.y,
          input.pointer2.x,
          input.pointer2.y,
        );
        if (this.lastPinchDistance > 0) {
          const ratio = dist / this.lastPinchDistance;
          cam.setZoom(Phaser.Math.Clamp(cam.zoom * ratio, 0.5, 1.85));
        }
        this.lastPinchDistance = dist;
        this.dragMoved = true;
        return;
      }

      if (!this.isDragging || !pointer.isDown) return;

      const dx = pointer.x - this.dragStartX;
      const dy = pointer.y - this.dragStartY;
      if (Math.hypot(dx, dy) > 16) {
        this.dragMoved = true;
      }

      if (this.dragMoved) {
        if (this.isUnitDragAssign) {
          const worldPt = cam.getWorldPoint(pointer.x, pointer.y);
          this.drawDragVector(this.dragStartWorldX, this.dragStartWorldY, worldPt.x, worldPt.y);
        } else {
          const bounds = this.hooks.getWorldBounds();
          cam.scrollX = Phaser.Math.Clamp(
            this.camStartScrollX - dx / cam.zoom,
            0,
            Math.max(0, bounds.width - cam.width / cam.zoom),
          );
          cam.scrollY = Phaser.Math.Clamp(
            this.camStartScrollY - dy / cam.zoom,
            0,
            Math.max(0, bounds.height - cam.height / cam.zoom),
          );
        }
      }
    });

    input.on(
      'pointerup',
      (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        this.lastPinchDistance = 0;
        this.dragVectorGraphics.clear();

        if (this.dragMoved && this.isUnitDragAssign && this.hooks.onDragAssign) {
          const endWorld = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
          this.hooks.onDragAssign(
            this.dragStartWorldX,
            this.dragStartWorldY,
            endWorld.x,
            endWorld.y,
          );
          this.hideRadialMenu();
        } else {
          const hitObject = this.tappedInteractiveObject || currentlyOver.length > 0;
          if (!this.dragMoved && !hitObject && !this.isInsideHudZone(pointer.y)) {
            const worldPoint = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
            this.hooks.onTapWorld(worldPoint.x, worldPoint.y);
          }
        }

        this.isDragging = false;
        this.isUnitDragAssign = false;
        this.dragMoved = false;
        this.tappedInteractiveObject = false;
      },
    );

    input.on(
      'wheel',
      (_pointer: Phaser.Input.Pointer, _objs: unknown[], _dx: number, deltaY: number) => {
        const cam = this.scene.cameras.main;
        const nextZoom = cam.zoom - deltaY * 0.001;
        cam.setZoom(Phaser.Math.Clamp(nextZoom, 0.5, 1.85));
      },
    );
  }

  private drawDragVector(x1: number, y1: number, x2: number, y2: number): void {
    const g = this.dragVectorGraphics;
    g.clear();
    g.lineStyle(4, 0x4ade80, 0.9);
    g.lineBetween(x1, y1, x2, y2);
    g.fillStyle(0xe6b84c, 0.95);
    g.fillCircle(x2, y2, 10);
  }

  public showRadialMenu(worldX: number, worldY: number, items: RadialActionItem[]): void {
    this.hideRadialMenu();
    if (items.length === 0) return;

    const container = this.scene.add.container(worldX, worldY).setDepth(200);
    container.setData(
      'labels',
      items.map((item) => item.label),
    );
    const ring = this.scene.add.circle(0, 0, 72, 0x0d2538, 0.25);
    ring.setStrokeStyle(2, 0xe6b84c, 0.75);
    container.add(ring);

    const radius = 76;
    const btnRadius = Math.max(30, MIN_TOUCH_HITBOX / 2);
    const step = (Math.PI * 2) / items.length;
    const startAngle = items.length === 4 ? -Math.PI * 0.75 : -Math.PI / 2;

    items.forEach((item, index) => {
      const angle = startAngle + index * step;
      const bx = Math.cos(angle) * radius;
      const by = Math.sin(angle) * radius;

      const btn = this.scene.add
        .circle(bx, by, btnRadius, item.color, 0.96)
        .setStrokeStyle(2, 0xfff8e7, 0.95)
        .setInteractive({ useHandCursor: true });

      const txt = this.scene.add
        .text(bx, by, item.label, {
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#ffffff',
          align: 'center',
          wordWrap: { width: btnRadius * 2 - 6 },
        })
        .setOrigin(0.5);

      btn.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        pointer.event.stopPropagation();
        this.hideRadialMenu();
        item.onSelect();
      });

      container.add([btn, txt]);
    });

    this.radialContainer = container;
  }

  public hideRadialMenu(): void {
    if (this.radialContainer) {
      this.radialContainer.destroy(true);
      this.radialContainer = null;
    }
  }

  public isRadialMenuOpen(): boolean {
    return this.radialContainer !== null;
  }

  public destroy(): void {
    this.hideRadialMenu();
    this.dragVectorGraphics.destroy();
  }
}
