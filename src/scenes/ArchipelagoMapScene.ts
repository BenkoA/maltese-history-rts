import Phaser from 'phaser';
import { CAMPAIGN_MISSIONS } from '../data/codex';
import { LicenseManager } from '../services/LicenseManager';
import { SaveManager } from '../services/SaveManager';
import { FeedbackManager } from '../systems/FeedbackManager';
import { ModalOverlay } from '../ui/ModalOverlay';

export class ArchipelagoMapScene extends Phaser.Scene {
  private mapGraphics!: Phaser.GameObjects.Graphics;
  private difficultyBtnText!: Phaser.GameObjects.Text;
  private muteBtnText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'ArchipelagoMapScene' });
  }

  public create(): void {
    const { width, height } = this.scale;

    // Deep Mediterranean Sea background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0d2538);
    this.mapGraphics = this.add.graphics();
    this.drawArchipelago(width, height);
    this.drawLivingRestorations(width, height);

    // Top Header Bar
    this.add.rectangle(width / 2, 26, width, 52, 0x102a40, 0.92).setDepth(20);
    this.add
      .text(14, 14, 'CHRONICLES OF MALTA', {
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#e6b84c',
      })
      .setDepth(21);

    const relics = SaveManager.getRelicCount();
    this.add
      .text(width / 2, 16, `${relics.found} / ${relics.total} Maltese Relics Found`, {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fff8e7',
      })
      .setOrigin(0.5, 0)
      .setDepth(21);

    // Top-right controls: Badges, Difficulty, Codex, Mute (all >= 44px touch targets)
    this.createTopControls(width);

    // Bottom-left "Malta Through Time" Living Museum button
    const museumBg = this.add
      .rectangle(86, height - 32, 148, 44, 0x1e3a5f, 0.96)
      .setStrokeStyle(2, 0xe6b84c)
      .setInteractive({ useHandCursor: true })
      .setDepth(22);
    this.add
      .text(86, height - 32, '🏛️ Time Museum', {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fff8e7',
      })
      .setOrigin(0.5)
      .setDepth(23);
    museumBg.on('pointerdown', () => {
      FeedbackManager.play('tap');
      ModalOverlay.showLivingMuseumModal();
    });

    // Mission Pins on Malta, Gozo, Comino
    this.createMissionPins(width, height);

    // If an active mid-mission save exists, show Resume prompt
    const activeSave = SaveManager.getActiveMission();
    if (activeSave) {
      this.createResumeBanner(width, height);
    }

    this.scale.on('resize', () => {
      this.scene.restart();
    });
  }

  private drawArchipelago(width: number, height: number): void {
    const g = this.mapGraphics;
    g.clear();

    // Subtle sea contour ripples
    g.lineStyle(1, 0x1e4d6b, 0.55);
    for (let r = 0; r < 6; r++) {
      g.strokeEllipse(width * 0.5, height * 0.54, width * (0.45 + r * 0.12), height * (0.45 + r * 0.12));
    }

    // GOZO (Northwest island)
    g.fillStyle(0xd8be82, 1);
    g.lineStyle(3, 0x9b7e46, 1);
    const gozoPts = [
      new Phaser.Geom.Point(width * 0.16, height * 0.25),
      new Phaser.Geom.Point(width * 0.25, height * 0.19),
      new Phaser.Geom.Point(width * 0.36, height * 0.23),
      new Phaser.Geom.Point(width * 0.35, height * 0.34),
      new Phaser.Geom.Point(width * 0.23, height * 0.36),
      new Phaser.Geom.Point(width * 0.15, height * 0.31),
    ];
    g.fillPoints(gozoPts, true);
    g.strokePoints(gozoPts, true);

    // COMINO (Between Gozo and Malta)
    const cominoPts = [
      new Phaser.Geom.Point(width * 0.40, height * 0.39),
      new Phaser.Geom.Point(width * 0.46, height * 0.37),
      new Phaser.Geom.Point(width * 0.47, height * 0.44),
      new Phaser.Geom.Point(width * 0.41, height * 0.45),
    ];
    g.fillPoints(cominoPts, true);
    g.strokePoints(cominoPts, true);

    // MALTA (Southeast main island with Grand Harbour & Marsaxlokk indent)
    const maltaPts = [
      new Phaser.Geom.Point(width * 0.48, height * 0.48),
      new Phaser.Geom.Point(width * 0.62, height * 0.47),
      new Phaser.Geom.Point(width * 0.74, height * 0.55),
      new Phaser.Geom.Point(width * 0.78, height * 0.67),
      new Phaser.Geom.Point(width * 0.71, height * 0.79),
      new Phaser.Geom.Point(width * 0.58, height * 0.80),
      new Phaser.Geom.Point(width * 0.49, height * 0.66),
    ];
    g.fillPoints(maltaPts, true);
    g.strokePoints(maltaPts, true);

    // Island labels
    this.add.text(width * 0.24, height * 0.28, 'GOZO', {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#5c431d',
    });
    this.add.text(width * 0.41, height * 0.40, 'COMINO', {
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#5c431d',
    });
    this.add.text(width * 0.58, height * 0.64, 'MALTA', {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#5c431d',
    });
  }

  private drawLivingRestorations(width: number, height: number): void {
    const m1Stars = SaveManager.getMissionStars(1);
    const m2Stars = SaveManager.getMissionStars(2);
    const m3Stars = SaveManager.getMissionStars(3);

    // Mission 1 restoration: Ħaġar Qim & Ġgantija megaliths
    if (m1Stars > 0) {
      this.add.image(width * 0.60, height * 0.74, 'tex_megalith_temple').setScale(0.5);
      this.add.image(width * 0.28, height * 0.27, 'tex_megalith_temple').setScale(0.42);
    }

    // Mission 2 restoration: Mdina golden walls
    if (m2Stars > 0) {
      this.add.image(width * 0.56, height * 0.59, 'tex_rubble_wall').setScale(0.6);
    }

    // Mission 3 restoration: Animated Luzzu in Marsaxlokk Bay
    if (m3Stars > 0 || m1Stars >= 2) {
      const luzzu = this.add.image(width * 0.77, height * 0.75, 'tex_luzzu').setScale(0.65);
      this.tweens.add({
        targets: luzzu,
        y: luzzu.y - 5,
        duration: 1400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private createTopControls(width: number): void {
    const diff = SaveManager.getDifficulty();
    const diffBg = this.add
      .rectangle(width - 210, 26, 128, 42, diff === 'explorer' ? 0x15803d : 0xb45309, 1)
      .setStrokeStyle(2, 0xfff8e7)
      .setInteractive({ useHandCursor: true })
      .setDepth(22);

    this.difficultyBtnText = this.add
      .text(width - 210, 26, diff === 'explorer' ? 'Explorer' : 'Commander', {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(23);

    diffBg.on('pointerdown', () => {
      FeedbackManager.play('tap');
      const next = SaveManager.getDifficulty() === 'explorer' ? 'commander' : 'explorer';
      SaveManager.setDifficulty(next);
      diffBg.setFillStyle(next === 'explorer' ? 0x15803d : 0xb45309);
      this.difficultyBtnText.setText(next === 'explorer' ? 'Explorer' : 'Commander');
    });

    // Badges & Daily Quest Button
    const badgesBg = this.add
      .rectangle(width - 318, 26, 76, 42, 0x15803d, 1)
      .setStrokeStyle(2, 0xe6b84c)
      .setInteractive({ useHandCursor: true })
      .setDepth(22);
    this.add
      .text(width - 318, 26, `🏅 ${SaveManager.getUnlockedBadgeIds().length}`, {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fff8e7',
      })
      .setOrigin(0.5)
      .setDepth(23);
    badgesBg.on('pointerdown', () => {
      FeedbackManager.play('tap');
      ModalOverlay.showBadgesAndDailyModal();
    });

    // Codex Button
    const codexBg = this.add
      .rectangle(width - 102, 26, 76, 42, 0x244b68, 1)
      .setStrokeStyle(2, 0xe6b84c)
      .setInteractive({ useHandCursor: true })
      .setDepth(22);
    this.add
      .text(width - 102, 26, 'Codex', {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fff8e7',
      })
      .setOrigin(0.5)
      .setDepth(23);
    codexBg.on('pointerdown', () => {
      FeedbackManager.play('tap');
      ModalOverlay.showCodexModal();
    });

    // Mute Button
    const muteBg = this.add
      .rectangle(width - 32, 26, 52, 42, 0x1e293b, 1)
      .setStrokeStyle(2, 0x94a3b8)
      .setInteractive({ useHandCursor: true })
      .setDepth(22);
    this.muteBtnText = this.add
      .text(width - 32, 26, FeedbackManager.isMuted() ? '🔇' : '🔊', {
        fontSize: '16px',
      })
      .setOrigin(0.5)
      .setDepth(23);
    muteBg.on('pointerdown', () => {
      const muted = FeedbackManager.toggleMute();
      this.muteBtnText.setText(muted ? '🔇' : '🔊');
    });
  }

  private createMissionPins(width: number, height: number): void {
    CAMPAIGN_MISSIONS.forEach((mission) => {
      const px = width * mission.mapPin.xRatio;
      const py = height * mission.mapPin.yRatio;
      const unlocked = LicenseManager.isMissionUnlocked(mission.id);
      const stars = SaveManager.getMissionStars(mission.id);

      const pin = this.add
        .circle(px, py, 24, unlocked ? 0xe6b84c : 0x475569, 1)
        .setStrokeStyle(3, unlocked ? 0xfff8e7 : 0x94a3b8)
        .setInteractive({ useHandCursor: true })
        .setDepth(15);

      const label = this.add
        .text(px, py, unlocked ? `${mission.id}` : `🔒${mission.id}`, {
          fontSize: '14px',
          fontStyle: 'bold',
          color: unlocked ? '#162432' : '#f8fafc',
        })
        .setOrigin(0.5)
        .setDepth(16);

      const caption = this.add
        .text(px, py + 30, `${mission.era}${stars > 0 ? ' ' + '⭐'.repeat(stars) : ''}`, {
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fff8e7',
          backgroundColor: 'rgba(13,37,56,0.82)',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(16);

      pin.on('pointerdown', () => {
        if (unlocked) {
          FeedbackManager.play('tap');
          const isPlayable = [1, 2, 6, 7, 8].includes(mission.id);
          ModalOverlay.showMissionBriefingModal(mission, isPlayable, (opts) => {
            this.scene.start('BattleScene', {
              missionId: mission.id,
              resume: false,
              doctrine: opts.doctrine,
              grandMaster: opts.grandMaster,
            });
          });
        } else {
          FeedbackManager.play('locked');
          ModalOverlay.showParentGate(mission.title, () => {
            this.scene.restart();
          });
        }
      });

      // Keep references used
      label.setName(`mission-pin-${mission.id}`);
      caption.setName(`mission-caption-${mission.id}`);
    });
  }

  private createResumeBanner(width: number, height: number): void {
    const active = SaveManager.getActiveMission();
    if (!active) return;

    const btn = this.add
      .rectangle(width / 2, height - 34, 290, 48, 0x15803d, 0.96)
      .setStrokeStyle(2, 0xe6b84c)
      .setInteractive({ useHandCursor: true })
      .setDepth(25);

    this.add
      .text(width / 2, height - 34, `▶ Resume Mission ${active.missionId} (${Math.round(active.templeProgress)}%)`, {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(26);

    btn.on('pointerdown', () => {
      FeedbackManager.play('tap');
      ModalOverlay.showResumeMissionModal(
        active,
        () => this.scene.start('BattleScene', { missionId: active.missionId, resume: true }),
        () => this.scene.restart(),
      );
    });
  }
}
