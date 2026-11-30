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
  getWorldBounds: () => { width: number; height: number };
}

export class TouchInputController {
  private readonly scene: Phaser.Scene;
  private readonly hooks: TouchControllerHooks;

  private radialContainer: Phaser.GameObjects.Container | null = null;
  private isDragging = false;
  private dragMoved = false;
  private tappedInteractiveObject = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private camStartScrollX = 0;
  private camStartScrollY = 0;
  private lastPinchDistance = 0;

  constructor(scene: Phaser.Scene, hooks: TouchControllerHooks) {
    this.scene = scene;
    this.hooks = hooks;
    this.bindCameraControls();
  }

  private bindCameraControls(): void {
    const input = this.scene.input;
    input.addPointer(1); // Enable 2-finger pinch on touchscreens

    input.on(
      'pointerdown',
      (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        // Ignore HUD zones
        if (pointer.y < 64 || pointer.y > this.scene.scale.height - 76) {
          return;
        }

        this.tappedInteractiveObject = currentlyOver.length > 0;

        if (input.pointer1.isDown && input.pointer2.isDown) {
        this.isDragging = false;
        this.lastPinchDistance = Phaser.Math.Distance.Between(
          input.pointer1.x,
          input.pointer1.y,
          input.pointer2.x,
          input.pointer2.y,
        );
        return;
      }

      this.isDragging = true;
      this.dragMoved = false;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
      const cam = this.scene.cameras.main;
      this.camStartScrollX = cam.scrollX;
      this.camStartScrollY = cam.scrollY;
    });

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
          cam.setZoom(Phaser.Math.Clamp(cam.zoom * ratio, 0.75, 1.85));
        }
        this.lastPinchDistance = dist;
        this.dragMoved = true;
        return;
      }

      if (!this.isDragging || !pointer.isDown) return;

      const dx = pointer.x - this.dragStartX;
      const dy = pointer.y - this.dragStartY;
      if (Math.hypot(dx, dy) > 12) {
        this.dragMoved = true;
      }

      if (this.dragMoved) {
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
    });

    input.on(
      'pointerup',
      (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        this.lastPinchDistance = 0;
        const hitObject = this.tappedInteractiveObject || currentlyOver.length > 0;
        if (
          !this.dragMoved &&
          !hitObject &&
          pointer.y >= 64 &&
          pointer.y <= this.scene.scale.height - 76
        ) {
          const worldPoint = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
          this.hooks.onTapWorld(worldPoint.x, worldPoint.y);
        }
        this.isDragging = false;
        this.dragMoved = false;
        this.tappedInteractiveObject = false;
      },
    );

    input.on(
      'wheel',
      (_pointer: Phaser.Input.Pointer, _objs: unknown[], _dx: number, deltaY: number) => {
        const cam = this.scene.cameras.main;
        const nextZoom = cam.zoom - deltaY * 0.001;
        cam.setZoom(Phaser.Math.Clamp(nextZoom, 0.75, 1.85));
      },
    );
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

    const radius = 74;
    const btnRadius = Math.max(32, MIN_TOUCH_HITBOX / 2);
    const step = (Math.PI * 2) / items.length;
    const startAngle = -Math.PI / 2;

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

  public destroy(): void {
    this.hideRadialMenu();
  }
}
