import Phaser from 'phaser';
import { BUILDING_COSTS, PASTIZZI_TARGET_BATCHES, UNIT_COSTS } from '../config/gameConfig';
import { FeedbackManager } from '../systems/FeedbackManager';
import type { DifficultyMode, ResourceBag } from '../types/game';

export interface HudStatePayload {
  resources: ResourceBag;
  templeProgress: number;
  pastizziBaked: number;
  auraActive: boolean;
  difficulty: DifficultyMode;
  elapsedSeconds: number;
  statusBanner?: string;
}

export class HudScene extends Phaser.Scene {
  private resourceText!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text;
  private bannerText!: Phaser.GameObjects.Text;
  private muteLabel!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'HudScene' });
  }

  public create(): void {
    const { width, height } = this.scale;

    // Top Resource & Objective Bar (56px high)
    this.add.rectangle(width / 2, 28, width, 56, 0x0d2538, 0.92).setDepth(10);

    this.resourceText = this.add
      .text(12, 10, '🪨 90   🥐 75   🪵 65', {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fff8e7',
      })
      .setDepth(11);

    this.objectiveText = this.add
      .text(12, 32, '🏛️ Temple: 0%   🥐 Pastizzi: 0/8', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#e6b84c',
      })
      .setDepth(11);

    this.bannerText = this.add
      .text(width / 2, 66, '', {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fff8e7',
        backgroundColor: 'rgba(21,128,61,0.88)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5, 0)
      .setDepth(12)
      .setVisible(false);

    // Top-right Mute & Map buttons (>= 48px touch targets)
    this.createTopButton(width - 108, 28, 64, 46, 'Map', 0x244b68, () => {
      this.game.events.emit('hud:action', 'returnToMap');
    });

    const muteBtn = this.add
      .rectangle(width - 34, 28, 52, 46, 0x1e293b, 1)
      .setStrokeStyle(2, 0x94a3b8)
      .setInteractive({ useHandCursor: true })
      .setDepth(11);
    this.muteLabel = this.add
      .text(width - 34, 28, FeedbackManager.isMuted() ? '🔇' : '🔊', { fontSize: '16px' })
      .setOrigin(0.5)
      .setDepth(12);
    muteBtn.on('pointerdown', () => {
      const muted = FeedbackManager.toggleMute();
      this.muteLabel.setText(muted ? '🔇' : '🔊');
    });

    // Bottom Squad & Quick-Build Bar (64px high, thumb-friendly >= 48px buttons)
    this.add.rectangle(width / 2, height - 32, width, 64, 0x0d2538, 0.92).setDepth(10);

    const btnY = height - 32;
    this.createBottomButton(68, btnY, 120, 48, 'All Builders', 0x1d4ed8, () => {
      this.game.events.emit('hud:action', 'selectAllBuilders');
    });

    this.createBottomButton(
      204,
      btnY,
      138,
      48,
      `Pastizzerija (${BUILDING_COSTS.pastizzerija.limestone}🪨/${BUILDING_COSTS.pastizzerija.timber}🪵)`,
      0xb45309,
      () => {
        this.game.events.emit('hud:action', 'buildPastizzerija');
      },
    );

    this.createBottomButton(
      344,
      btnY,
      126,
      48,
      `Rubble Wall (${BUILDING_COSTS.rubble_wall.limestone}🪨)`,
      0x57534e,
      () => {
        this.game.events.emit('hud:action', 'buildRubbleWall');
      },
    );

    this.createBottomButton(
      width - 190,
      btnY,
      118,
      48,
      `+Luzzu (${UNIT_COSTS.luzzu.provisions}🥐/${UNIT_COSTS.luzzu.timber}🪵)`,
      0x0369a1,
      () => {
        this.game.events.emit('hud:action', 'trainLuzzu');
      },
    );

    this.createBottomButton(width - 66, btnY, 114, 48, '🥐 Bake', 0x15803d, () => {
      this.game.events.emit('hud:action', 'bakePastizzi');
    });

    this.game.events.on('hud:update', this.handleHudUpdate, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('hud:update', this.handleHudUpdate, this);
    });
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
    this.add
      .text(x, y, label, {
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: w - 8 },
      })
      .setOrigin(0.5)
      .setDepth(12);
    bg.on('pointerdown', () => {
      FeedbackManager.play('tap');
      onTap();
    });
  }

  private handleHudUpdate(state: HudStatePayload): void {
    const { limestone, provisions, timber } = state.resources;
    this.resourceText.setText(`🪨 ${limestone}   🥐 ${provisions}   🪵 ${timber}`);
    const auraTag = state.auraActive ? ' ⚡+40%' : '';
    this.objectiveText.setText(
      `🏛️ Temple: ${Math.round(state.templeProgress)}%   🥐 Pastizzi: ${state.pastizziBaked}/${PASTIZZI_TARGET_BATCHES}${auraTag}`,
    );

    if (state.statusBanner) {
      this.bannerText.setText(state.statusBanner).setVisible(true);
    } else {
      this.bannerText.setVisible(false);
    }
  }
}
