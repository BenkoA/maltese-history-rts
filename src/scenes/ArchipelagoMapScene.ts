import Phaser from 'phaser';
import { CAMPAIGN_MISSIONS } from '../data/codex';
import { MALTA_ETYMOLOGY_PINS, UI_STRINGS } from '../data/malteseLanguage';
import { SKIRMISH_MISSION_ID } from '../data/missions/skirmish';
import { LicenseManager } from '../services/LicenseManager';
import { SaveManager } from '../services/SaveManager';
import { FeedbackManager } from '../systems/FeedbackManager';
import { ModalOverlay } from '../ui/ModalOverlay';
import { resolveSpriteTexture } from './BootScene';

export class ArchipelagoMapScene extends Phaser.Scene {
  private mapGraphics!: Phaser.GameObjects.Graphics;
  private difficultyBtnText!: Phaser.GameObjects.Text;
  private muteBtnText!: Phaser.GameObjects.Text;
  private mapToastText!: Phaser.GameObjects.Text;
  private timeLens: 'all' | 'ancient' | 'fortified' = 'all';

  constructor() {
    super({ key: 'ArchipelagoMapScene' });
  }

  public create(): void {
    const { width, height } = this.scale;
    const lang = SaveManager.getLanguage();
    const strings = UI_STRINGS[lang];
    FeedbackManager.startAmbientMusic('map', 0);

    // Deep Mediterranean Sea background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0d2538);
    this.mapGraphics = this.add.graphics();
    this.drawArchipelago(width, height);
    this.drawVoyageTrail(width, height);
    this.drawLivingRestorations(width, height);
    this.createEtymologyPins(width, height);

    this.mapToastText = this.add
      .text(width / 2, 64, '', {
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fef3c7',
        backgroundColor: 'rgba(16,42,64,0.94)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5, 0)
      .setDepth(30)
      .setVisible(false);

    // Top Header Bar
    this.add.rectangle(width / 2, 26, width, 52, 0x102a40, 0.92).setDepth(20);
    this.add
      .text(12, 10, strings.mapTitle, {
        fontSize: width < 700 ? '14px' : '16px',
        fontStyle: 'bold',
        color: '#e6b84c',
      })
      .setDepth(21);

    const relics = SaveManager.getRelicCount();
    this.add
      .text(12, 30, strings.relicsFound(relics.found, relics.total), {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fff8e7',
      })
      .setDepth(21);

    // Top-right controls: Language (EN/MT), Badges, Difficulty, Codex, Mute
    this.createTopControls(width);

    // Bottom-left "Malta Through Time" Living Museum button
    const museumBg = this.add
      .rectangle(86, height - 32, 148, 44, 0x1e3a5f, 0.96)
      .setStrokeStyle(2, 0xe6b84c)
      .setInteractive({ useHandCursor: true })
      .setDepth(22);
    this.add
      .text(86, height - 32, strings.museum, {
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

    // Bottom-right "Skirmish Island" button (Parent Gate protected until unlocked)
    const skirmishUnlocked = LicenseManager.isSkirmishUnlocked();
    const skirmishX = width - 86;
    const skirmishY = height - 32;
    const skirmishBg = this.add
      .rectangle(skirmishX, skirmishY, 148, 44, skirmishUnlocked ? 0x15803d : 0x334155, 0.96)
      .setStrokeStyle(2, 0xe6b84c)
      .setInteractive({ useHandCursor: true })
      .setDepth(22);
    this.add
      .text(
        skirmishX,
        skirmishY,
        skirmishUnlocked ? strings.skirmish : strings.skirmishLocked,
        {
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#fff8e7',
        },
      )
      .setOrigin(0.5)
      .setDepth(23);
    skirmishBg.on('pointerdown', () => {
      if (LicenseManager.isSkirmishUnlocked()) {
        FeedbackManager.play('tap');
        ModalOverlay.showSkirmishSetupModal((opts) => {
          this.scene.start('BattleScene', {
            missionId: SKIRMISH_MISSION_ID,
            resume: false,
            doctrine: opts.doctrine,
            skirmishEra: opts.era,
            skirmishPace: opts.pace,
          });
        });
      } else {
        FeedbackManager.play('locked');
        ModalOverlay.showParentGate('Skirmish Island Mode', () => {
          this.scene.restart();
        });
      }
    });

    // Mission Pins across Malta & Gozo
    this.createMissionPins(width, height);

    // If an active mid-mission save exists, show Resume prompt
    const activeSave = SaveManager.getActiveMission();
    if (activeSave) {
      this.createResumeBanner(width, height);
    }

    const onResize = () => {
      this.scene.restart();
    };
    this.scale.on('resize', onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', onResize);
    });
  }

  private drawArchipelago(width: number, height: number): void {
    const g = this.mapGraphics;
    g.clear();

    // Subtle sea contour ripples & compass rose lines
    g.lineStyle(1, 0x1e4d6b, 0.45);
    for (let r = 0; r < 6; r++) {
      g.strokeEllipse(
        width * 0.52,
        height * 0.54,
        width * (0.44 + r * 0.11),
        height * (0.44 + r * 0.11),
      );
    }

    // Shallow turquoise coastal shelf glow around the Maltese Archipelago
    const drawIsland = (pts: Phaser.Geom.Point[]) => {
      g.lineStyle(8, 0x38bdf8, 0.22);
      g.strokePoints(pts, true);
      g.fillStyle(0xd8be82, 1);
      g.fillPoints(pts, true);
      g.lineStyle(2.5, 0x9b7e46, 1);
      g.strokePoints(pts, true);
    };

    // GĦAWDEX / GOZO (Detailed silhouette: Dwejra west cliffs, Xwejni/Ramla north, Mġarr southeast)
    const gozoPts = [
      new Phaser.Geom.Point(width * 0.14, height * 0.25), // Dwejra Point
      new Phaser.Geom.Point(width * 0.18, height * 0.19), // Għarb / Wied il-Mielaħ
      new Phaser.Geom.Point(width * 0.25, height * 0.18), // Xwejni Salt Pans
      new Phaser.Geom.Point(width * 0.32, height * 0.20), // Ramla l-Ħamra
      new Phaser.Geom.Point(width * 0.37, height * 0.24), // Qala Point
      new Phaser.Geom.Point(width * 0.35, height * 0.32), // Mġarr Harbour
      new Phaser.Geom.Point(width * 0.28, height * 0.35), // Xlendi Cliffs
      new Phaser.Geom.Point(width * 0.19, height * 0.34), // Ta' Ċenċ
      new Phaser.Geom.Point(width * 0.14, height * 0.29),
    ];
    drawIsland(gozoPts);

    // KEMMUNA / COMINO & KEMMUNETT (Blue Lagoon channel)
    const cominoPts = [
      new Phaser.Geom.Point(width * 0.39, height * 0.38),
      new Phaser.Geom.Point(width * 0.44, height * 0.36),
      new Phaser.Geom.Point(width * 0.46, height * 0.41),
      new Phaser.Geom.Point(width * 0.42, height * 0.44),
      new Phaser.Geom.Point(width * 0.39, height * 0.42),
    ];
    drawIsland(cominoPts);
    // Kemmunett tiny islet
    g.fillStyle(0xe6cf9c, 1);
    g.fillCircle(width * 0.38, height * 0.40, 3.5);

    // MALTA (True silhouette with Marfa, Mellieħa Bay, St. Paul's Bay indent, Grand Harbour indent, Marsaxlokk Bay, Dingli Cliffs)
    const maltaPts = [
      new Phaser.Geom.Point(width * 0.45, height * 0.46), // Marfa / Ċirkewwa
      new Phaser.Geom.Point(width * 0.49, height * 0.44), // Armier
      new Phaser.Geom.Point(width * 0.48, height * 0.48), // Mellieħa Bay indent
      new Phaser.Geom.Point(width * 0.52, height * 0.47), // Xemxija
      new Phaser.Geom.Point(width * 0.51, height * 0.51), // St. Paul's Bay indent
      new Phaser.Geom.Point(width * 0.56, height * 0.49), // Qawra Point
      new Phaser.Geom.Point(width * 0.63, height * 0.52), // Pembroke / Sliema
      new Phaser.Geom.Point(width * 0.66, height * 0.55), // Marsamxett indent
      new Phaser.Geom.Point(width * 0.69, height * 0.54), // Valletta Sciberras tip
      new Phaser.Geom.Point(width * 0.67, height * 0.58), // Il-Port il-Kbir (Grand Harbour creek)
      new Phaser.Geom.Point(width * 0.72, height * 0.57), // Ricasoli / Birgu
      new Phaser.Geom.Point(width * 0.78, height * 0.64), // Marsaskala / Delimara
      new Phaser.Geom.Point(width * 0.74, height * 0.70), // Marsaxlokk Bay indent
      new Phaser.Geom.Point(width * 0.76, height * 0.74), // Birżebbuġa / Kalafrana
      new Phaser.Geom.Point(width * 0.68, height * 0.80), // Żurrieq / Blue Grotto
      new Phaser.Geom.Point(width * 0.59, height * 0.78), // Qrendi / Ħaġar Qim cliffs
      new Phaser.Geom.Point(width * 0.49, height * 0.70), // Dingli Cliffs
      new Phaser.Geom.Point(width * 0.45, height * 0.59), // Għajn Tuffieħa / Golden Bay
      new Phaser.Geom.Point(width * 0.44, height * 0.52), // Anchor Bay
    ];
    drawIsland(maltaPts);

    // IL-GŻEJJER TA' SAN PAWL (Selmunett Islet in St. Paul's Bay)
    g.fillStyle(0xe6cf9c, 1);
    g.fillEllipse(width * 0.535, height * 0.475, 9, 5);

    // FILFLA (Protected rocky islet south of Qrendi!)
    g.fillStyle(0xc2a872, 1);
    g.lineStyle(1.5, 0x38bdf8, 0.5);
    g.fillEllipse(width * 0.57, height * 0.86, 12, 6);
    g.strokeEllipse(width * 0.57, height * 0.86, 16, 9);

    // Bilingual Island & Heritage Place Labels
    this.add.text(width * 0.21, height * 0.28, 'GĦAWDEX · GOZO', {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#5c431d',
    });
    this.add.text(width * 0.39, height * 0.44, 'KEMMUNA', {
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#cbd5e1',
    });
    this.add.text(width * 0.57, height * 0.64, 'MALTA', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#5c431d',
    });
    this.add.text(width * 0.545, height * 0.87, 'Filfla', {
      fontSize: '9px',
      fontStyle: 'italic',
      color: '#94a3b8',
    });
    this.add.text(width * 0.74, height * 0.76, 'Marsaxlokk', {
      fontSize: '9px',
      color: '#bae6fd',
    });
  }

  private drawVoyageTrail(width: number, height: number): void {
    const ordered = [...CAMPAIGN_MISSIONS].sort(
      (a, b) => (a.chapterNumber ?? a.id) - (b.chapterNumber ?? b.id),
    );

    const trail = this.add.graphics().setDepth(8);
    for (let i = 0; i < ordered.length - 1; i++) {
      const a = ordered[i];
      const b = ordered[i + 1];
      const ax = width * a.mapPin.xRatio;
      const ay = height * a.mapPin.yRatio;
      const bx = width * b.mapPin.xRatio;
      const by = height * b.mapPin.yRatio;
      const dist = Math.hypot(bx - ax, by - ay);
      const steps = Math.max(4, Math.floor(dist / 13));
      const unlockedSeg =
        LicenseManager.isMissionUnlocked(a.id) && LicenseManager.isMissionUnlocked(b.id);
      trail.fillStyle(unlockedSeg ? 0xfacc15 : 0x94a3b8, unlockedSeg ? 0.65 : 0.35);
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const px = ax + (bx - ax) * t;
        const py = ay + (by - ay) * t - Math.sin(t * Math.PI) * 8;
        trail.fillCircle(px, py, 2.2);
      }
    }
  }

  private drawLivingRestorations(width: number, height: number): void {
    const m1Stars = SaveManager.getMissionStars(1);
    const m2Stars = SaveManager.getMissionStars(2);
    const m3Stars = SaveManager.getMissionStars(3);
    const m4Stars = SaveManager.getMissionStars(4);
    const m5Stars = SaveManager.getMissionStars(5);
    const m6Stars = SaveManager.getMissionStars(6);
    const m7Stars = SaveManager.getMissionStars(7);
    const m8Stars = SaveManager.getMissionStars(8);

    // Mission 1 restoration: Ħaġar Qim & Ġgantija megaliths
    if (m1Stars > 0) {
      const tTex = resolveSpriteTexture(this, 'megalith_temple_01', 'tex_megalith_temple');
      this.add
        .image(width * 0.6, height * 0.75, tTex.key, tTex.frame)
        .setDisplaySize(32, 32)
        .setDepth(10);
      this.add
        .image(width * 0.23, height * 0.23, tTex.key, tTex.frame)
        .setDisplaySize(28, 28)
        .setDepth(10);
    }

    // Mission 2 & 7 restoration: Ħajt tas-Sejjieħ dry-stone walls
    if (m2Stars > 0 || m7Stars > 0) {
      const wTex = resolveSpriteTexture(this, 'hajt_sejjieh_01', 'tex_rubble_wall');
      this.add
        .image(width * 0.54, height * 0.62, wTex.key, wTex.frame)
        .setDisplaySize(28, 28)
        .setAngle(26)
        .setDepth(10);
    }

    // Animated Marsaxlokk & St. Paul's Bay Luzzu boats
    const lTex = resolveSpriteTexture(this, 'luzzu_boat_01', 'tex_luzzu');
    const luzzu1 = this.add
      .image(width * 0.78, height * 0.71, lTex.key, lTex.frame)
      .setDisplaySize(32, 26)
      .setDepth(11);
    this.tweens.add({
      targets: luzzu1,
      y: luzzu1.y - 4,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    if (m6Stars > 0 || m3Stars > 0 || m1Stars >= 2) {
      const luzzu2 = this.add
        .image(width * 0.49, height * 0.45, lTex.key, lTex.frame)
        .setDisplaySize(28, 22)
        .setFlipX(true)
        .setDepth(11);
      this.tweens.add({
        targets: luzzu2,
        y: luzzu2.y - 4,
        duration: 1650,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Mission 4 & 8 restoration: Coastal Torri beacon & Gozo Ċittadella signal
    if (m4Stars > 0 || m8Stars > 0) {
      const torriTex = resolveSpriteTexture(this, 'torri_watchtower_01', 'tex_torri');
      this.add
        .image(width * 0.34, height * 0.21, torriTex.key, torriTex.frame)
        .setDisplaySize(28, 28)
        .setDepth(10);
      const beacon = this.add.circle(width * 0.34, height * 0.18, 4, 0xf97316, 0.85).setDepth(11);
      this.tweens.add({
        targets: beacon,
        scale: 1.5,
        alpha: 0.25,
        duration: 900,
        yoyo: true,
        repeat: -1,
      });
    }

    // Mission 5 restoration: SS Ohio anchored at Grand Harbour
    if (m5Stars > 0 && this.timeLens !== 'ancient') {
      const ohioTex = resolveSpriteTexture(this, 'ss_ohio_tanker_01', 'tex_convoy');
      this.add
        .image(width * 0.82, height * 0.58, ohioTex.key, ohioTex.frame)
        .setDisplaySize(38, 26)
        .setDepth(11);
    }

    // Time-Lens Historical Overlay (Ancient pre-1566 vs Fortified post-1566)
    if (this.timeLens === 'ancient') {
      const lensG = this.add.graphics().setDepth(12);
      // Wide Roman Melite footprint around Mdina/Rabat
      lensG.lineStyle(2, 0xfacc15, 0.85);
      lensG.strokeCircle(width * 0.55, height * 0.6, 26);
      this.add
        .text(width * 0.69, height * 0.52, '🌿 Bare Mt. Sciberras\n(Pre-1566: No Valletta yet!)', {
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#bef264',
          backgroundColor: 'rgba(13,37,56,0.85)',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(13);
    } else if (this.timeLens === 'fortified') {
      const bastTex = resolveSpriteTexture(this, 'valletta_bastion_01', 'tex_melite_citadel');
      this.add
        .image(width * 0.68, height * 0.55, bastTex.key, bastTex.frame)
        .setDisplaySize(30, 30)
        .setDepth(12);
    }

    // 3-Star Il-Festa Fireworks Celebration over mastered Maltese towns!
    CAMPAIGN_MISSIONS.forEach((m) => {
      if (SaveManager.getMissionStars(m.id) >= 3) {
        const fx = width * m.mapPin.xRatio;
        const fy = height * m.mapPin.yRatio - 26;
        const burst = this.add.circle(fx, fy, 4, 0xfacc15, 0.9).setStrokeStyle(2, 0xef4444).setDepth(14);
        this.tweens.add({
          targets: burst,
          scale: 3.2,
          alpha: 0,
          duration: 1500,
          repeat: -1,
          delay: (m.id * 310) % 1200,
        });
      }
    });
  }

  private createEtymologyPins(width: number, height: number): void {
    const lang = SaveManager.getLanguage();
    for (const p of MALTA_ETYMOLOGY_PINS) {
      const px = width * p.xRatio;
      const py = height * p.yRatio;
      const dot = this.add
        .circle(px, py, 11, 0x0f766e, 0.92)
        .setStrokeStyle(1.5, 0x5eead4)
        .setInteractive({ useHandCursor: true })
        .setDepth(13);
      this.add
        .text(px, py, '🏷️', { fontSize: '10px' })
        .setOrigin(0.5)
        .setDepth(14);
      dot.setName(`etymology-pin-${p.id}`);
      dot.on('pointerdown', () => {
        FeedbackManager.play('bell');
        const meaning = lang === 'mt' ? p.meaningMt : p.meaningEn;
        this.showMapToast(`🏷️ ${p.name} (${p.root}): ${meaning}`);
      });
    }
  }

  private showMapToast(msg: string): void {
    this.mapToastText.setText(msg).setVisible(true);
    this.time.delayedCall(4500, () => {
      if (this.mapToastText && this.mapToastText.active) {
        this.mapToastText.setVisible(false);
      }
    });
  }

  private createTopControls(width: number): void {
    const lang = SaveManager.getLanguage();
    const strings = UI_STRINGS[lang];
    const diff = SaveManager.getDifficulty();

    // Bilingual Malti / English Toggle (🇲🇹 EN / MT) + School Hub + Time-Lens on wide landscape
    if (width >= 600) {
      const langBg = this.add
        .rectangle(width - 392, 26, 58, 42, 0x7c2d12, 1)
        .setStrokeStyle(2, 0xe6b84c)
        .setInteractive({ useHandCursor: true })
        .setDepth(22);
      this.add
        .text(width - 392, 26, lang === 'mt' ? '🇲🇹 MT' : '🇲🇹 EN', {
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#fff8e7',
        })
        .setOrigin(0.5)
        .setDepth(23);
      langBg.on('pointerdown', () => {
        FeedbackManager.play('tap');
        SaveManager.toggleLanguage();
        this.scene.restart();
      });
    }

    if (width >= 760) {
      // Classroom & Malti Colleague Review Hub button
      const schoolBg = this.add
        .rectangle(width - 468, 26, 78, 42, 0x1e3a5f, 1)
        .setStrokeStyle(2, 0x38bdf8)
        .setInteractive({ useHandCursor: true })
        .setDepth(22);
      this.add
        .text(width - 468, 26, '📚 Hub', {
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#fff8e7',
        })
        .setOrigin(0.5)
        .setDepth(23);
      schoolBg.setName('btn-school-hub');
      schoolBg.on('pointerdown', () => {
        FeedbackManager.play('tap');
        ModalOverlay.showSchoolAndMaltiHubModal();
      });

      // Time-Lens Slider Toggle (All -> Ancient Pre-1566 -> Fortified Post-1566)
      const lensLabel =
        this.timeLens === 'ancient'
          ? '⏳ Pre-1566'
          : this.timeLens === 'fortified'
            ? '⏳ Post-1566'
            : '⏳ Lens';
      const lensBg = this.add
        .rectangle(width - 552, 26, 76, 42, 0x0f766e, 1)
        .setStrokeStyle(2, 0x5eead4)
        .setInteractive({ useHandCursor: true })
        .setDepth(22);
      this.add
        .text(width - 552, 26, lensLabel, {
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fff8e7',
        })
        .setOrigin(0.5)
        .setDepth(23);
      lensBg.setName('btn-time-lens');
      lensBg.on('pointerdown', () => {
        FeedbackManager.play('bell');
        this.timeLens =
          this.timeLens === 'all'
            ? 'ancient'
            : this.timeLens === 'ancient'
              ? 'fortified'
              : 'all';
        this.scene.restart();
      });
    }

    const diffBg = this.add
      .rectangle(width - 210, 26, 128, 42, diff === 'explorer' ? 0x15803d : 0xb45309, 1)
      .setStrokeStyle(2, 0xfff8e7)
      .setInteractive({ useHandCursor: true })
      .setDepth(22);

    this.difficultyBtnText = this.add
      .text(width - 210, 26, diff === 'explorer' ? strings.explorer : strings.commander, {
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
      const st = UI_STRINGS[SaveManager.getLanguage()];
      diffBg.setFillStyle(next === 'explorer' ? 0x15803d : 0xb45309);
      this.difficultyBtnText.setText(next === 'explorer' ? st.explorer : st.commander);
    });

    // Badges & Daily Quest Button (kept at width - 318 for mobile ergonomics & test stability)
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
      .text(width - 102, 26, strings.codex, {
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
      const chNum = mission.chapterNumber ?? mission.id;

      const pin = this.add
        .circle(px, py, 22, unlocked ? 0xe6b84c : 0x475569, 1)
        .setStrokeStyle(3, unlocked ? 0xfff8e7 : 0x94a3b8)
        .setInteractive({ useHandCursor: true })
        .setDepth(15);

      const label = this.add
        .text(px, py, unlocked ? `${chNum}` : `🔒${chNum}`, {
          fontSize: '13px',
          fontStyle: 'bold',
          color: unlocked ? '#162432' : '#f8fafc',
        })
        .setOrigin(0.5)
        .setDepth(16);

      const caption = this.add
        .text(px, py + 28, `${mission.era}${stars > 0 ? ' ' + '⭐'.repeat(stars) : ''}`, {
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fff8e7',
          backgroundColor: 'rgba(13,37,56,0.84)',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(16);

      pin.on('pointerdown', () => {
        if (unlocked) {
          FeedbackManager.play('tap');
          ModalOverlay.showMissionBriefingModal(mission, true, (opts) => {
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

      label.setName(`mission-pin-${mission.id}`);
      caption.setName(`mission-caption-${mission.id}`);
    });
  }

  private createResumeBanner(width: number, height: number): void {
    const active = SaveManager.getActiveMission();
    if (!active) return;

    const meta = CAMPAIGN_MISSIONS.find((m) => m.id === active.missionId);
    const chLabel = meta?.chapterNumber ?? active.missionId;

    const btn = this.add
      .rectangle(width / 2, height - 34, 270, 46, 0x15803d, 0.96)
      .setStrokeStyle(2, 0xe6b84c)
      .setInteractive({ useHandCursor: true })
      .setDepth(25);

    this.add
      .text(width / 2, height - 34, `▶ Resume Ch. ${chLabel} (${Math.round(active.templeProgress)}%)`, {
        fontSize: '13px',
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
