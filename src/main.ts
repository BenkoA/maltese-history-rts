import Phaser from 'phaser';
import { registerSW } from 'virtual:pwa-register';
import { ArchipelagoMapScene } from './scenes/ArchipelagoMapScene';
import { BattleScene } from './scenes/BattleScene';
import { BootScene } from './scenes/BootScene';
import { HudScene } from './scenes/HudScene';
import './style.css';

if ('serviceWorker' in navigator) {
  try {
    registerSW({
      immediate: true,
      onRegisterError: () => {
        // Ignore gracefully when embedded inside cross-origin iframes (e.g. itch.io)
      },
    });
  } catch {
    // Ignore iframe service worker restrictions
  }
}

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#0d2538',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  input: {
    activePointers: 3,
  },
  scene: [BootScene, ArchipelagoMapScene, BattleScene, HudScene],
};

const game = new Phaser.Game(config);

// Expose lightweight read-only telemetry for automated Playwright QA
declare global {
  interface Window {
    __CHRONICLES_GAME__?: Phaser.Game;
  }
}
window.__CHRONICLES_GAME__ = game;
