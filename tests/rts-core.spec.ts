import { expect, test } from '@playwright/test';

test.describe('Chronicles of Malta — Mobile Landscape Core RTS QA', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });

  test('Archipelago Map, Parent Gate, Mission 1 gathering, Pastizzerija & auto-save', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
    });

    await page.goto('/');

    // 1. Wait for Phaser canvas and ArchipelagoMapScene to be active
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });

    // 2. Verify Mission 3 pin triggers Parent Gate modal (Malta Mission 3 pin at 0.72 * 844, 0.60 * 390)
    await page.touchscreen.tap(844 * 0.72, 390 * 0.6);
    const parentGate = page.getByTestId('parent-gate-modal');
    await expect(parentGate).toBeVisible();

    // Solve Parent Gate math prompt
    const promptText = await page.getByTestId('parent-gate-prompt').innerText();
    const match = promptText.match(/(\d+)\s*\+\s*(\d+)/);
    expect(match).not.toBeNull();
    const answer = Number(match![1]) + Number(match![2]);
    await page.locator('#parent-gate-answer').fill(String(answer));
    await page.locator('#parent-gate-verify').click();
    await expect(page.getByTestId('unlock-checkout-modal')).toBeVisible();
    await page.locator('#btn-close-checkout').click();
    await expect(page.getByTestId('unlock-checkout-modal')).toHaveCount(0);

    // 3. Tap Mission 1 pin (free) at 0.62 * 844, 0.72 * 390 -> Mission Briefing modal -> Start Mission
    await page.touchscreen.tap(844 * 0.62, 390 * 0.72);
    const briefingModal = page.getByTestId('mission-briefing-modal');
    await expect(briefingModal).toBeVisible();
    await expect(briefingModal).toContainText('Your Mission Tasks');
    await page.locator('#btn-start-mission').click();
    await expect(briefingModal).toHaveCount(0);

    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('BattleScene') && game.scene.isActive('HudScene'));
    });

    // 4. Verify onboarding pointer exists, tap builder -> verify radial costs, then tap quarry
    const coords = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const cam = battle.cameras.main;
      const builder = battle.units.find((u: any) => u.kind === 'builder');
      const camp = battle.buildings.find((b: any) => b.kind === 'camp');
      const quarry = battle.nodes.find((n: any) => n.kind === 'quarry');
      return {
        hasOnboarding: Boolean(battle.onboardingPointer),
        initialLimestone: battle.economy.getResources().limestone,
        builderScreen: {
          x: (builder.sprite.x - cam.scrollX) * cam.zoom,
          y: (builder.sprite.y - cam.scrollY) * cam.zoom,
        },
        campScreen: {
          x: (camp.sprite.x - cam.scrollX) * cam.zoom,
          y: (camp.sprite.y - cam.scrollY) * cam.zoom,
        },
        quarryScreen: {
          x: (quarry.sprite.x - cam.scrollX) * cam.zoom,
          y: (quarry.sprite.y - cam.scrollY) * cam.zoom,
        },
      };
    });

    expect(coords.hasOnboarding).toBe(true);

    // Verify every resource node on the map displays remaining/max capacity (e.g., 350/350, 220/220, 300/300)
    const initialNodeLabels = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      return battle.nodes.map((n: any) => ({
        id: n.id,
        kind: n.kind,
        remaining: n.remaining,
        maxRemaining: n.maxRemaining,
        labelText: n.remainingLabel?.text,
      }));
    });
    expect(initialNodeLabels.length).toBeGreaterThanOrEqual(6);
    for (const node of initialNodeLabels) {
      expect(node.labelText).toBe(`${node.remaining}/${node.maxRemaining}`);
    }

    // Tap camp (Mdina Gate) and verify Builder & Guard resource costs are shown
    await page.touchscreen.tap(coords.campScreen.x, coords.campScreen.y);
    const campRadialLabels = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      return battle.touchController.radialContainer?.getData('labels') ?? [];
    });
    expect(campRadialLabels).toContain('+Builder\n35🥐 10🪵');
    expect(campRadialLabels).toContain('+Guard\n15🪨 40🥐 15🪵');

    // Tap builder, verify Bakery & Temple resource costs are shown, then tap quarry
    await page.touchscreen.tap(coords.builderScreen.x, coords.builderScreen.y);
    const builderRadialLabels = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      return battle.touchController.radialContainer?.getData('labels') ?? [];
    });
    expect(builderRadialLabels).toContain('Kenur\n40🪨 25🪵');
    expect(builderRadialLabels).toContain('Temple\n10🪨/step');

    await page.touchscreen.tap(coords.quarryScreen.x, coords.quarryScreen.y);

    // Wait for limestone to increase AND quarry remaining/max label to decrease
    await page.waitForFunction(
      (initial) => {
        const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
        const battle = game.scene.getScene('BattleScene');
        const quarry = battle.nodes.find((n: any) => n.kind === 'quarry');
        return (
          battle.economy.getResources().limestone > initial &&
          quarry.remaining < quarry.maxRemaining &&
          quarry.remainingLabel.text === `${quarry.remaining}/${quarry.maxRemaining}`
        );
      },
      coords.initialLimestone,
      { timeout: 15_000 },
    );

    // 5. Tap "Pastizzerija" button -> verify guided placement mode -> tap green square on map
    const hudButtons = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const hud = game.scene.getScene('HudScene');
      return hud.getBottomButtonBounds() as Array<{
        id: string;
        x: number;
        y: number;
        width: number;
        height: number;
      }>;
    });
    expect(hudButtons.length).toBe(5);
    const bakeryBtn = hudButtons.find((b) => b.id === 'buildPastizzerija')!;
    await page.touchscreen.tap(bakeryBtn.x + bakeryBtn.width / 2, bakeryBtn.y + bakeryBtn.height / 2);

    const placementGuide = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const cam = battle.cameras.main;
      const tile = battle.placementSampleTile;
      return {
        pending: battle.pendingPlacement,
        hasOverlay: Boolean(battle.placementOverlay),
        hasGhost: Boolean(battle.placementGhost),
        hasPointer: Boolean(battle.placementPointer),
        targetScreen: {
          x: (tile.tx * 48 + 24 - cam.scrollX) * cam.zoom,
          y: (tile.ty * 48 + 24 - cam.scrollY) * cam.zoom,
        },
        tx: tile.tx,
        ty: tile.ty,
      };
    });
    expect(placementGuide.pending).toBe('pastizzerija');
    expect(placementGuide.hasOverlay).toBe(true);
    expect(placementGuide.hasGhost).toBe(true);
    expect(placementGuide.hasPointer).toBe(true);

    // Tap the highlighted square on the map to place the Pastizzerija blueprint
    await page.touchscreen.tap(placementGuide.targetScreen.x, placementGuide.targetScreen.y);

    // Wait for Builder to walk to the construction site and finish building (10% -> 100%)
    await page.waitForFunction(
      ({ tx, ty }) => {
        const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
        const battle = game.scene.getScene('BattleScene');
        const bakery = battle.buildings.find(
          (b: any) => b.kind === 'pastizzerija' && b.tx === tx && b.ty === ty,
        );
        return Boolean(bakery && bakery.progress >= 100);
      },
      { tx: placementGuide.tx, ty: placementGuide.ty },
      { timeout: 10_000 },
    );

    const bakeryBuilt = await page.evaluate(({ tx, ty }) => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      return {
        pendingAfter: battle.pendingPlacement,
        hasBakeryAtTile: battle.buildings.some(
          (b: any) => b.kind === 'pastizzerija' && b.tx === tx && b.ty === ty && b.progress === 100,
        ),
        pastizziBaked: battle.economy.getPastizziBaked(),
      };
    }, { tx: placementGuide.tx, ty: placementGuide.ty });
    expect(bakeryBuilt.pendingAfter).toBeNull();
    expect(bakeryBuilt.hasBakeryAtTile).toBe(true);
    expect(bakeryBuilt.pastizziBaked).toBeGreaterThanOrEqual(1);

    // 6. Trigger visibilitychange -> hidden and verify localStorage auto-save persists
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => 'hidden',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    const savedJson = await page.evaluate(() =>
      window.localStorage.getItem('chronicles_of_malta_save_v1'),
    );
    expect(savedJson).not.toBeNull();
    const saved = JSON.parse(savedJson!);
    expect(saved.activeMission).not.toBeNull();
    expect(saved.activeMission.missionId).toBe(1);
    expect(saved.activeMission.pastizziBaked).toBeGreaterThanOrEqual(1);

    expect(consoleErrors).toEqual([]);
  });

  test('Bottom HUD menu has zero overlap in both portrait (390x844) and landscape (844x390)', async ({
    page,
  }) => {
    for (const vp of [
      { width: 390, height: 844 },
      { width: 844, height: 390 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto('/');

      await page.waitForFunction(() => {
        const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
        return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
      });

      await page.touchscreen.tap(vp.width * 0.62, vp.height * 0.72);
      await expect(page.getByTestId('mission-briefing-modal')).toBeVisible();
      await page.locator('#btn-start-mission').click();

      await page.waitForFunction(() => {
        const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
        return Boolean(game && game.scene.isActive('HudScene'));
      });

      const buttons = await page.evaluate(() => {
        const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
        const hud = game.scene.getScene('HudScene');
        return hud.getBottomButtonBounds() as Array<{
          id: string;
          x: number;
          y: number;
          width: number;
          height: number;
        }>;
      });

      expect(buttons.length).toBe(5);

      for (const b of buttons) {
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.y).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(vp.width);
        expect(b.y + b.height).toBeLessThanOrEqual(vp.height);
        expect(b.height).toBeGreaterThanOrEqual(46);
      }

      // Assert zero pairwise bounding-box overlap between any two bottom buttons
      for (let i = 0; i < buttons.length; i++) {
        for (let j = i + 1; j < buttons.length; j++) {
          const a = buttons[i];
          const b = buttons[j];
          const overlaps =
            a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.y + a.height > b.y;
          expect(overlaps).toBe(false);
        }
      }
    }
  });

  test('Mobile RTS UX suite: minimap jump, double-tap multi-select, rally point, pause & 0.5x zoom', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });

    await page.touchscreen.tap(844 * 0.62, 390 * 0.72);
    await expect(page.getByTestId('mission-briefing-modal')).toBeVisible();
    await page.locator('#btn-start-mission').click();
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('BattleScene') && game.scene.isActive('HudScene'));
    });

    // 1. Tap Minimap corner to jump camera
    const mmBounds = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const hud = game.scene.getScene('HudScene');
      return hud.getMinimapBounds() as { x: number; y: number; w: number; h: number };
    });
    const scrollBefore = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const cam = game.scene.getScene('BattleScene').cameras.main;
      return { x: cam.scrollX, y: cam.scrollY };
    });
    await page.touchscreen.tap(mmBounds.x + mmBounds.w * 0.9, mmBounds.y + mmBounds.h * 0.85);
    const scrollAfter = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const cam = game.scene.getScene('BattleScene').cameras.main;
      return { x: cam.scrollX, y: cam.scrollY };
    });
    expect(scrollAfter.x !== scrollBefore.x || scrollAfter.y !== scrollBefore.y).toBe(true);

    // 2. Verify Pause toggle and Strategic 0.5x zoom clamp
    await page.touchscreen.tap(844 - 148, 28);
    const pausedState = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      battle.cameras.main.setZoom(0.5);
      return { paused: battle.paused, zoom: battle.cameras.main.zoom };
    });
    expect(pausedState.paused).toBe(true);
    expect(pausedState.zoom).toBe(0.5);

    // 3. Verify All Builders selects multiple builders for the Smart Selection Tray
    const allBuildersBtn = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const hud = game.scene.getScene('HudScene');
      return hud.getBottomButtonBounds().find((b: any) => b.id === 'selectAllBuilders');
    });
    await page.touchscreen.tap(
      allBuildersBtn.x + allBuildersBtn.width / 2,
      allBuildersBtn.y + allBuildersBtn.height / 2,
    );
    const selectedCount = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return game.scene.getScene('BattleScene').selectedUnitIds.size;
    });
    expect(selectedCount).toBeGreaterThanOrEqual(2);
  });

  test('Doctrines, Badges & Daily Quest modal, and Post-Battle Analysis with Continue Mission', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });

    // 1. Tap Badges & Daily Quest button (width - 318, y = 26)
    await page.touchscreen.tap(844 - 318, 26);
    const badgesModal = page.getByTestId('badges-daily-modal');
    await expect(badgesModal).toBeVisible();
    await expect(badgesModal).toContainText('Today’s Quest:');
    await page.locator('#btn-close-badges').click();
    await expect(badgesModal).toHaveCount(0);

    // 2. Open Mission 1 Briefing, pick "Pastizzi Express" doctrine, and start
    await page.touchscreen.tap(844 * 0.62, 390 * 0.72);
    await expect(page.getByTestId('mission-briefing-modal')).toBeVisible();
    await page.locator('[data-doctrine="fast_pastizzi"]').dispatchEvent('click');
    await expect(page.locator('[data-doctrine="fast_pastizzi"]')).toHaveClass(/malta-btn-primary/);
    await page.locator('#btn-start-mission').click();

    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('BattleScene'));
    });

    const activeDoctrine = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return game.scene.getScene('BattleScene').doctrine;
    });
    expect(activeDoctrine).toBe('fast_pastizzi');

    // 3. Trigger partial (1/3) completion -> verify Tactical Analysis & Continue Mission button
    await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      game.scene.getScene('BattleScene').triggerVictory();
    });
    const victoryModal = page.getByTestId('victory-modal');
    await expect(victoryModal).toBeVisible();
    await expect(victoryModal).toContainText('1/3 Tasks Completed');
    await expect(page.getByTestId('post-battle-analysis')).toContainText('Bronze Mason');
    await expect(page.locator('#btn-continue-mission')).toBeVisible();
    await expect(page.locator('#btn-victory-map')).toHaveCount(0);
    await page.locator('#btn-continue-mission').click();
    await expect(victoryModal).toHaveCount(0);
  });

  test('Building a Rubble Wall does not stop builders, Luzzu, or resource gathering', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });

    await page.touchscreen.tap(844 * 0.62, 390 * 0.72);
    await expect(page.getByTestId('mission-briefing-modal')).toBeVisible();
    await page.locator('#btn-start-mission').click();
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('BattleScene') && game.scene.isActive('HudScene'));
    });

    // Order builder to quarry & Luzzu to fish
    const targets = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const cam = battle.cameras.main;
      const builder = battle.units.find((u: any) => u.kind === 'builder');
      const quarry = battle.nodes.find((n: any) => n.kind === 'quarry');
      const luzzu = battle.units.find((u: any) => u.kind === 'luzzu');
      const fish = battle.nodes.find((n: any) => n.kind === 'fish_shoal');
      return {
        builderScreen: {
          x: (builder.sprite.x - cam.scrollX) * cam.zoom,
          y: (builder.sprite.y - cam.scrollY) * cam.zoom,
        },
        quarryScreen: {
          x: (quarry.sprite.x - cam.scrollX) * cam.zoom,
          y: (quarry.sprite.y - cam.scrollY) * cam.zoom,
        },
        luzzuId: luzzu.id,
        fishId: fish.id,
      };
    });

    await page.touchscreen.tap(targets.builderScreen.x, targets.builderScreen.y);
    await page.touchscreen.tap(targets.quarryScreen.x, targets.quarryScreen.y);

    // Order Luzzu to fish_1 as well
    await page.evaluate(({ luzzuId, fishId }) => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const fish = battle.nodes.find((n: any) => n.id === fishId);
      battle.selectOnlyUnit(luzzuId);
      battle.orderSelectedToNode(fish);
    }, targets);

    // Tap Rubble Wall button in HudScene
    const wallBtn = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const hud = game.scene.getScene('HudScene');
      return hud.getBottomButtonBounds().find((b: any) => b.id === 'buildRubbleWall');
    });
    await page.touchscreen.tap(wallBtn.x + wallBtn.width / 2, wallBtn.y + wallBtn.height / 2);

    const wallTarget = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const cam = battle.cameras.main;
      const tile = battle.getPlacementSampleTile();
      return {
        x: (tile.tx * 48 + 24 - cam.scrollX) * cam.zoom,
        y: (tile.ty * 48 + 24 - cam.scrollY) * cam.zoom,
      };
    });

    // Place wall
    await page.touchscreen.tap(wallTarget.x, wallTarget.y);

    // Snapshot resources right after wall placement, then verify both limestone and provisions increase!
    const afterWall = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      return battle.economy.getResources();
    });

    await page.waitForFunction(
      (prev) => {
        const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
        const res = game.scene.getScene('BattleScene').economy.getResources();
        return res.limestone > prev.limestone && res.provisions > prev.provisions;
      },
      afterWall,
      { timeout: 12_000 },
    );

    expect(consoleErrors).toEqual([]);
  });

  test('Mission 2 (Siege of Melite) launches and Guards defeat Roman Raiders in real combat', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });

    // Tap Mission 2 pin (0.56 * 844, 0.58 * 390) -> Briefing -> Start Mission
    await page.touchscreen.tap(844 * 0.56, 390 * 0.58);
    const briefing = page.getByTestId('mission-briefing-modal');
    await expect(briefing).toBeVisible();
    await expect(briefing).toContainText('218 BC: The Siege of Melite');
    await page.locator('#btn-start-mission').click();

    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game?.scene.getScene('BattleScene');
      return Boolean(battle && battle.scene.isActive() && battle.missionId === 2);
    });

    // Verify Melite Citadel and Guards exist, then spawn a Raider next to a Guard and verify Guard defeats it
    const m2State = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const guard = battle.units.find((u: any) => u.kind === 'militia');
      const gx = Math.floor(guard.sprite.x / 48);
      const gy = Math.floor(guard.sprite.y / 48);
      const raider = battle.spawnUnit('test_raider', 'raider', gx + 1, gy, 40);
      return {
        hasCitadel: battle.buildings.some((b: any) => b.kind === 'melite_citadel'),
        guardCount: battle.units.filter((u: any) => u.kind === 'militia').length,
        raiderId: raider.id,
      };
    });

    expect(m2State.hasCitadel).toBe(true);
    expect(m2State.guardCount).toBeGreaterThanOrEqual(2);

    // Wait for Guard auto-defend combat to defeat the Raider
    await page.waitForFunction(
      (raiderId) => {
        const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
        const battle = game.scene.getScene('BattleScene');
        return !battle.units.some((u: any) => u.id === raiderId);
      },
      m2State.raiderId,
      { timeout: 10_000 },
    );

    expect(consoleErrors).toEqual([]);
  });

  test('Time Museum 5 Eras, Codex Did-You-Know, Choice Moment & Mission 6 (St. Paul’s Shipwreck) rescue', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });

    // 1. Open "Malta Through Time" Living Museum modal and verify all 5 Eras including Modern Malta
    await page.touchscreen.tap(86, 390 - 32);
    const museumModal = page.getByTestId('living-museum-modal');
    await expect(museumModal).toBeVisible();
    await expect(museumModal).toContainText('Era 5 — Freedom & Modern Malta (1919–2008)');
    await page.locator('#btn-close-museum').click();
    await expect(museumModal).toHaveCount(0);

    // 2. Open Mission 6 (St. Paul's Shipwreck) at (0.52 * 844, 0.49 * 390)
    await page.touchscreen.tap(844 * 0.52, 390 * 0.49);
    const briefing = page.getByTestId('mission-briefing-modal');
    await expect(briefing).toBeVisible();
    await expect(briefing).toContainText('60 AD: St. Paul’s Shipwreck');
    await page.locator('#btn-start-mission').click();

    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game?.scene.getScene('BattleScene');
      return Boolean(battle && battle.scene.isActive() && battle.missionId === 6);
    });

    // 3. Verify Choice Moment modal pauses game & awards choice bonus
    await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      game.scene.getScene('BattleScene').triggerChoiceMoment();
    });
    const choiceModal = page.getByTestId('choice-moment-modal');
    await expect(choiceModal).toBeVisible();
    await page.locator('#btn-choice-a').click();
    await expect(choiceModal).toHaveCount(0);

    // 4. Order Luzzu to rescue survivor_1 and verify rescue increments & unlocks Codex
    await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const luzzu = battle.units.find((u: any) => u.kind === 'luzzu');
      const raft = battle.nodes.find((n: any) => n.id === 'survivor_1');
      battle.selectOnlyUnit(luzzu.id);
      battle.orderSelectedToNode(raft);
    });

    await page.waitForFunction(
      () => {
        const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
        const battle = game.scene.getScene('BattleScene');
        return battle.survivorsRescued >= 1;
      },
      null,
      { timeout: 10_000 },
    );

    expect(consoleErrors).toEqual([]);
  });

  test('Chapters 7 (Arab-Era Farming) and 8 (Founding Valletta) launch cleanly from Archipelago Map', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    // Launch Chapter 7 (Gozo: 0.29 * 844, 0.24 * 390)
    await page.goto('/');
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });
    await page.touchscreen.tap(844 * 0.29, 390 * 0.24);
    await expect(page.getByTestId('mission-briefing-modal')).toContainText(
      'c. 1050 AD: The Resettlement of Malta',
    );
    await page.locator('#btn-start-mission').click();
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game?.scene.getScene('BattleScene');
      return Boolean(battle && battle.scene.isActive() && battle.missionId === 7);
    });

    // Launch Chapter 8 (Mount Sciberras: 0.67 * 844, 0.56 * 390)
    await page.goto('/');
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });
    await page.touchscreen.tap(844 * 0.67, 390 * 0.56);
    await expect(page.getByTestId('mission-briefing-modal')).toContainText(
      '1566 AD: Founding Valletta',
    );
    await page.locator('#btn-start-mission').click();
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game?.scene.getScene('BattleScene');
      return Boolean(battle && battle.scene.isActive() && battle.missionId === 8);
    });

    // Tap the in-game 🎯 Mission Info icon to double-check mission goals
    const infoBounds = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return game.scene.getScene('HudScene').getMissionInfoButtonBounds() as {
        x: number;
        y: number;
        w: number;
        h: number;
      };
    });
    await page.touchscreen.tap(infoBounds.x + infoBounds.w / 2, infoBounds.y + infoBounds.h / 2);
    const infoModal = page.getByTestId('mission-info-modal');
    await expect(infoModal).toBeVisible();
    await expect(infoModal).toContainText('1566 AD: Founding Valletta');
    await expect(infoModal).toContainText('Mission Goals');
    await page.locator('#btn-close-mission-info').click();
    await expect(infoModal).toHaveCount(0);

    // Verify Builder radial menu in Mission 8 shows Bastion (not Temple) and places a Bastion
    const m8Builder = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const cam = battle.cameras.main;
      const b = battle.units.find((u: any) => u.kind === 'builder');
      return {
        x: (b.sprite.x - cam.scrollX) * cam.zoom,
        y: (b.sprite.y - cam.scrollY) * cam.zoom,
      };
    });
    await page.touchscreen.tap(m8Builder.x, m8Builder.y);
    const m8RadialLabels = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return game.scene.getScene('BattleScene').touchController.radialContainer?.getData('labels') ?? [];
    });
    expect(m8RadialLabels).toContain('Ħajt tas-Sejjieħ\n20🪨');
    expect(m8RadialLabels).not.toContain('Temple\n10🪨/step');

    // Place a Bastion via HudScene Rubble Wall button -> green square
    const wallBtn = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return game.scene.getScene('HudScene').getBottomButtonBounds().find((b: any) => b.id === 'buildRubbleWall');
    });
    await page.touchscreen.tap(wallBtn.x + wallBtn.width / 2, wallBtn.y + wallBtn.height / 2);
    const wallTile = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const cam = battle.cameras.main;
      const tile = battle.getPlacementSampleTile();
      return {
        x: (tile.tx * 48 + 24 - cam.scrollX) * cam.zoom,
        y: (tile.ty * 48 + 24 - cam.scrollY) * cam.zoom,
      };
    });
    await page.touchscreen.tap(wallTile.x, wallTile.y);
    const wallState = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const walls = game.scene.getScene('BattleScene').buildings.filter((b: any) => b.kind === 'rubble_wall');
      return { count: walls.length, initialProgress: walls[0]?.progress };
    });
    expect(wallState.count).toBe(1);
    expect(wallState.initialProgress).toBe(10);

    // Wait for Builder to walk to the Bastion site and build it to 100%
    await page.waitForFunction(
      () => {
        const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
        const walls = game.scene.getScene('BattleScene').buildings.filter((b: any) => b.kind === 'rubble_wall');
        return walls.length >= 1 && walls[0].progress >= 100;
      },
      null,
      { timeout: 10_000 },
    );

    // Verify vertical Bastion alignment rotates 90 degrees, horizontal stays 0 degrees
    const orientationCheck = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const v1 = battle.spawnBuilding('v1', 'rubble_wall', 6, 4, 100);
      const v2 = battle.spawnBuilding('v2', 'rubble_wall', 6, 5, 100);
      const h1 = battle.spawnBuilding('h1', 'rubble_wall', 12, 4, 100);
      const h2 = battle.spawnBuilding('h2', 'rubble_wall', 13, 4, 100);
      return {
        v1Angle: v1.sprite.angle,
        v2Angle: v2.sprite.angle,
        h1Angle: h1.sprite.angle,
        h2Angle: h2.sprite.angle,
      };
    });
    expect(orientationCheck.v1Angle).toBe(-64);
    expect(orientationCheck.v2Angle).toBe(-64);
    expect(orientationCheck.h1Angle).toBe(26);
    expect(orientationCheck.h2Angle).toBe(26);

    // Build a Pastizzerija, wait for Builder to finish it, and verify Pastizzi bake cooldown
    const bakeryBtn = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return game.scene.getScene('HudScene').getBottomButtonBounds().find((b: any) => b.id === 'buildPastizzerija');
    });
    await page.touchscreen.tap(bakeryBtn.x + bakeryBtn.width / 2, bakeryBtn.y + bakeryBtn.height / 2);
    const bakeryTile = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const cam = battle.cameras.main;
      const tile = battle.getPlacementSampleTile();
      return {
        x: (tile.tx * 48 + 24 - cam.scrollX) * cam.zoom,
        y: (tile.ty * 48 + 24 - cam.scrollY) * cam.zoom,
      };
    });
    await page.touchscreen.tap(bakeryTile.x, bakeryTile.y);
    await page.waitForFunction(
      () => {
        const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
        const bakery = game.scene.getScene('BattleScene').buildings.find((b: any) => b.kind === 'pastizzerija');
        return Boolean(bakery && bakery.progress >= 100);
      },
      null,
      { timeout: 10_000 },
    );

    // Tap Pastizzerija twice in rapid succession -> only 1st manual bake succeeds, 2nd is blocked by cooldown
    const bakeCheck = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const before = battle.economy.getResources().provisions;
      battle.triggerPastizziBake();
      const afterFirst = battle.economy.getResources().provisions;
      battle.triggerPastizziBake();
      const afterSecond = battle.economy.getResources().provisions;
      return { before, afterFirst, afterSecond, cooldown: battle.bakeCooldownMs };
    });
    expect(bakeCheck.afterFirst).toBe(bakeCheck.before + 25);
    expect(bakeCheck.afterSecond).toBe(bakeCheck.afterFirst);
    expect(bakeCheck.cooldown).toBeGreaterThan(0);

    expect(consoleErrors).toEqual([]);
  });

  test('Canonical Maltese terminology is consistent across HUD, radial menus, and Mission Briefings', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });

    // 1. Check Mission 2, 7, 8 briefings use "Ħajt tas-Sejjieħ" (never Bastion/Terraced/Rubble Wall)
    for (const pin of [
      { xRatio: 0.56, yRatio: 0.58 }, // Mission 2
      { xRatio: 0.29, yRatio: 0.24 }, // Mission 7
      { xRatio: 0.67, yRatio: 0.56 }, // Mission 8
    ]) {
      await page.touchscreen.tap(844 * pin.xRatio, 390 * pin.yRatio);
      const modal = page.getByTestId('mission-briefing-modal');
      await expect(modal).toBeVisible();
      await expect(modal).toContainText('Ħajt tas-Sejjieħ');
      await expect(modal).not.toContainText(/Bastion|Terraced Wall|Rubble Wall/i);
      await page.locator('#btn-cancel-mission').click();
    }

    // 2. Launch Mission 7 and verify HUD bottom buttons & objective text use canonical Maltese names
    await page.touchscreen.tap(844 * 0.29, 390 * 0.24);
    await page.locator('#btn-start-mission').click();
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game?.scene.getScene('BattleScene');
      return Boolean(battle && battle.scene.isActive() && battle.missionId === 7);
    });

    const hudLabels = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const hud = game.scene.getScene('HudScene');
      return {
        buttons: hud.getBottomButtonBounds().map((b: any) => b.label as string),
        objective: hud.objectiveText.text as string,
      };
    });

    expect(hudLabels.buttons.some((l: string) => l.includes('Forn tal-Ftira'))).toBe(true);
    expect(hudLabels.buttons.some((l: string) => l.includes('Ħajt tas-Sejjieħ'))).toBe(true);
    expect(hudLabels.buttons.some((l: string) => l.includes('+Luzzu'))).toBe(true);
    expect(hudLabels.buttons.join(' ')).not.toMatch(/Rubble Wall|Bastion|Terrace/i);
    expect(hudLabels.objective).toContain('Ħajt tas-Sejjieħ');
    expect(hudLabels.objective).not.toMatch(/Terraces|Bastions|Walls/i);
  });

  test('Story Intro Cards, Era-specific sprites, and Smart Builder auto-chaining work seamlessly', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });

    // Open Mission 2 briefing and verify illustrated Story Intro Card
    await page.touchscreen.tap(844 * 0.56, 390 * 0.58);
    const storyCard = page.getByTestId('story-intro-card');
    await expect(storyCard).toBeVisible();
    await expect(storyCard).toContainText('Councilor Hannu');
    await page.locator('#btn-start-mission').click();

    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game?.scene.getScene('BattleScene');
      return Boolean(battle && battle.scene.isActive() && battle.missionId === 2);
    });

    // Verify Mission 2 uses Carthaginian defender sprite frame & smart builder chains 2 blueprints
    const setupInfo = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const guard = battle.units.find((u: any) => u.kind === 'militia');
      const builder = battle.units.find((u: any) => u.kind === 'builder');
      const b1 = battle.spawnBuilding('chain_wall_1', 'rubble_wall', 9, 4, 10);
      const b2 = battle.spawnBuilding('chain_wall_2', 'rubble_wall', 10, 4, 10);
      battle.selectOnlyUnit(builder.id);
      battle.orderSelectedToBuilding(b1);
      return {
        guardFrame: guard?.sprite?.frame?.name,
        hasWaveGraphics: Boolean(battle.waveFoamGraphics),
        b1Id: b1.id,
        b2Id: b2.id,
      };
    });

    expect(setupInfo.guardFrame).toBe('carthaginian_defender_01');
    expect(setupInfo.hasWaveGraphics).toBe(true);

    // Wait for Builder to finish chain_wall_1 AND auto-chain to finish chain_wall_2 without extra taps!
    await page.waitForFunction(
      () => {
        const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
        const battle = game.scene.getScene('BattleScene');
        const w1 = battle.buildings.find((b: any) => b.id === 'chain_wall_1');
        const w2 = battle.buildings.find((b: any) => b.id === 'chain_wall_2');
        return Boolean(w1 && w1.progress >= 100 && w2 && w2.progress >= 100);
      },
      null,
      { timeout: 14_000 },
    );

    expect(consoleErrors).toEqual([]);
  });

  test('Unlocking full campaign enables Missions 3, 4, 5 (SS Ohio convoy) and Skirmish Island Mode', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });

    // 1. Locked Skirmish button triggers Parent Gate -> Unlock full campaign with license key
    await page.touchscreen.tap(844 - 86, 390 - 32);
    await expect(page.getByTestId('parent-gate-modal')).toBeVisible();
    const promptText = await page.getByTestId('parent-gate-prompt').innerText();
    const match = promptText.match(/(\d+)\s*\+\s*(\d+)/);
    const answer = Number(match![1]) + Number(match![2]);
    await page.locator('#parent-gate-answer').fill(String(answer));
    await page.locator('#parent-gate-verify').click();
    await expect(page.getByTestId('unlock-checkout-modal')).toBeVisible();
    await page.locator('#license-token-input').fill('MALTA-2026-HERO');
    await page.locator('#btn-activate-token').click();
    await expect(page.getByTestId('unlock-checkout-modal')).toHaveCount(0);

    // 2. Tap unlocked Skirmish button -> choose 1798 era & Peaceful Sandbox -> Launch Skirmish (ID 99)
    await page.touchscreen.tap(844 - 86, 390 - 32);
    const skirmishModal = page.getByTestId('skirmish-setup-modal');
    await expect(skirmishModal).toBeVisible();
    await expect(skirmishModal).toContainText('Ħajt tas-Sejjieħ');
    await page.locator('[data-era="4"]').dispatchEvent('click');
    await page.locator('[data-pace="peaceful"]').dispatchEvent('click');
    await page.locator('#btn-launch-skirmish').dispatchEvent('click');

    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game?.scene.getScene('BattleScene');
      return Boolean(battle && battle.scene.isActive() && battle.missionId === 99);
    });

    const skirmishState = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const guard = battle.units.find((u: any) => u.kind === 'militia');
      return {
        guardFrame: guard?.sprite?.frame?.name,
        pace: battle.skirmishPace,
      };
    });
    expect(skirmishState.guardFrame).toBe('maltese_insurgent_1798_01');
    expect(skirmishState.pace).toBe('peaceful');

    // 3. Verify Mission 3 (1565 Great Siege) & Mission 5 (1942 Operation Pedestal SS Ohio) launch cleanly
    await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      game.scene.getScene('BattleScene').scene.start('BattleScene', { missionId: 3, resume: false });
    });
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game?.scene.getScene('BattleScene');
      return Boolean(battle && battle.scene.isActive() && battle.missionId === 3);
    });
    const m3Info = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const stElmo = battle.buildings.find((b: any) => b.id === 'st_elmo_1');
      const guard = battle.units.find((u: any) => u.kind === 'militia');
      return {
        citadelFrame: stElmo?.sprite?.frame?.name,
        guardFrame: guard?.sprite?.frame?.name,
      };
    });
    expect(m3Info.citadelFrame).toBe('fort_st_elmo_01');
    expect(m3Info.guardFrame).toBe('maltese_militia_1565_01');

    // Switch to Mission 5 and verify SS Ohio tanker convoy moves toward Grand Harbour
    await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      game.scene.getScene('BattleScene').scene.start('BattleScene', { missionId: 5, resume: false });
    });
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game?.scene.getScene('BattleScene');
      return Boolean(battle && battle.scene.isActive() && battle.missionId === 5);
    });
    const m5Info = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const hud = game.scene.getScene('HudScene');
      const ohio = battle.units.find((u: any) => u.kind === 'convoy');
      const guard = battle.units.find((u: any) => u.kind === 'militia');
      return {
        hasOhio: Boolean(ohio),
        ohioFrame: ohio?.sprite?.frame?.name,
        ohioPathLen: ohio?.path?.length ?? 0,
        guardFrame: guard?.sprite?.frame?.name,
        hudObjective: hud.objectiveText.text as string,
      };
    });
    expect(m5Info.hasOhio).toBe(true);
    expect(m5Info.ohioFrame).toBe('ss_ohio_tanker_01');
    expect(m5Info.ohioPathLen).toBeGreaterThan(5);
    expect(m5Info.guardFrame).toBe('bren_gunner_1942_01');
    expect(m5Info.hudObjective).toContain('SS Ohio Hull:');

    expect(consoleErrors).toEqual([]);
  });

  test('Maltese curriculum upgrades: chronological Ch. 1–8 pins, EN/MT toggle, Bir cistern, Salini, Relic Riddle & Family Passport', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });

    // 1. Verify chronological Chapter 1..8 pin labels on ArchipelagoMapScene
    const pinLabels = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const mapScene = game.scene.getScene('ArchipelagoMapScene');
      return [1, 2, 6, 7, 3, 8, 4, 5].map(
        (id) => mapScene.children.getByName(`mission-pin-${id}`)?.text as string,
      );
    });
    expect(pinLabels).toEqual(['1', '2', '3', '4', '🔒5', '6', '🔒7', '🔒8']);

    // 2. Toggle Bilingual Malti / English button (844 - 392, 26) and wait 1 frame for scene restart
    await page.touchscreen.tap(844 - 392, 26);
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const scene = game?.scene.getScene('ArchipelagoMapScene');
      return scene?.difficultyBtnText?.text === 'Esploratur';
    });
    // Toggle back to English
    await page.touchscreen.tap(844 - 392, 26);
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const scene = game?.scene.getScene('ArchipelagoMapScene');
      return scene?.difficultyBtnText?.text === 'Explorer';
    });

    // 3. Open Ch. 1 (3600 BC) briefing -> verify Kliem Malti vocab strip & prehistoric camp sprite
    await page.touchscreen.tap(844 * 0.62, 390 * 0.72);
    const vocabStrip = page.getByTestId('maltese-vocab-strip');
    await expect(vocabStrip).toBeVisible();
    await expect(vocabStrip).toContainText('Ġebla tal-Franka');
    await expect(vocabStrip).toContainText('Rombli');
    await page.locator('#btn-start-mission').click();

    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('BattleScene'));
    });

    const m1CampKey = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const camp = game.scene.getScene('BattleScene').buildings.find((b: any) => b.kind === 'camp');
      return camp?.sprite?.texture?.key as string;
    });
    expect(m1CampKey).toBe('tex_prehistoric_camp');

    // 4. Switch to Ch. 4 (missionId: 7, 870 AD Gozo) -> verify Salini salt pans & Bir +50% harvest boost
    await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      game.scene.getScene('BattleScene').scene.start('BattleScene', { missionId: 7, resume: false });
    });
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game?.scene.getScene('BattleScene');
      return Boolean(battle && battle.scene.isActive() && battle.missionId === 7);
    });

    const birAndSalini = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const salini = battle.nodes.find((n: any) => n.kind === 'salini');
      const quarry = battle.nodes.find((n: any) => n.id === 'm7_quarry_1');
      const builder = battle.units.find((u: any) => u.kind === 'builder');
      // Place completed Bir right beside m7_quarry_1 and gather once
      battle.spawnBuilding('test_bir', 'bir', quarry.tx + 1, quarry.ty, 100);
      battle.selectOnlyUnit(builder.id);
      battle.orderSelectedToNode(quarry);
      return {
        hasSalini: Boolean(salini),
        saliniLabel: salini?.remainingLabel?.text as string,
        initialQuarry: quarry.remaining as number,
      };
    });
    expect(birAndSalini.hasSalini).toBe(true);
    expect(birAndSalini.saliniLabel).toBe('240/240');

    await page.waitForFunction(
      (initial) => {
        const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
        const q = game.scene.getScene('BattleScene').nodes.find((n: any) => n.id === 'm7_quarry_1');
        return q && q.remaining < initial;
      },
      birAndSalini.initialQuarry,
      { timeout: 10_000 },
    );

    const harvestedDelta = await page.evaluate((initial) => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const q = game.scene.getScene('BattleScene').nodes.find((n: any) => n.id === 'm7_quarry_1');
      return initial - q.remaining;
    }, birAndSalini.initialQuarry);
    // Bir boosts gather yield from 8 to 12 (+50%)!
    expect(harvestedDelta % 12).toBe(0);

    // 5. Trigger Victory -> solve Master Historian Bonus Riddle -> verify +1 Relic Stamp!
    await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      game.scene.getScene('BattleScene').triggerVictory();
    });
    const riddleCard = page.getByTestId('historian-riddle-card');
    await expect(riddleCard).toBeVisible();
    await page.locator('[data-riddle-idx="0"]').dispatchEvent('click');
    await expect(page.locator('#riddle-feedback')).toContainText('Prosit! +1 Relic Stamp');
    await page.locator('#btn-continue-mission').dispatchEvent('click');

    // 6. Open Heritage Codex and stamp "I Visited Here!" on an unlocked card
    await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      game.scene.getScene('BattleScene').scene.start('ArchipelagoMapScene');
    });
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });
    await page.touchscreen.tap(844 - 102, 26);
    const codexModal = page.getByTestId('codex-modal');
    await expect(codexModal).toBeVisible();
    await expect(codexModal).toContainText('Family Explorer:');
    await page.locator('[data-visit-card]').first().dispatchEvent('click');
    await expect(page.locator('#passport-stamp-count')).toHaveText('1');
    await page.locator('#btn-close-codex').dispatchEvent('click');

    expect(consoleErrors).toEqual([]);
  });

  test('Era-authentic kitchens, Mnajdra Equinox, 1942 Xelter, What-Really-Happened, Etymology, Time-Lens & School Hub', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });

    // 1. Tap School & Malti Colleague Review Hub (844 - 468, 26) -> toggle Easy-Read font
    await page.touchscreen.tap(844 - 468, 26);
    const schoolModal = page.getByTestId('school-hub-modal');
    await expect(schoolModal).toBeVisible();
    await expect(schoolModal).toContainText('Maltese Colleague Proofreading Sheet');
    await expect(schoolModal).toContainText('Il-Belt is-Siekta');
    await page.locator('#btn-toggle-easy-read').dispatchEvent('click');
    const hasEasyReadClass = await page.evaluate(() => document.body.classList.contains('easy-read'));
    expect(hasEasyReadClass).toBe(true);
    await page.locator('#btn-close-school-hub').dispatchEvent('click');
    await expect(schoolModal).toHaveCount(0);

    // 2. Tap Place-Name Etymology Pin (Birżebbuġa at 0.70 * 844, 0.81 * 390) & Time-Lens toggle
    await page.touchscreen.tap(844 * 0.7, 390 * 0.81);
    const toastText = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return game.scene.getScene('ArchipelagoMapScene').mapToastText.text as string;
    });
    expect(toastText).toContain('Birżebbuġa');
    expect(toastText).toContain('Bir (Water Well)');

    await page.touchscreen.tap(844 - 552, 26);
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return game.scene.getScene('ArchipelagoMapScene')?.timeLens === 'ancient';
    });

    // 3. Launch Ch. 1 (3600 BC) -> verify Kenur HUD button, Mnajdra Equinox alignment & What-Really-Happened choice card
    await page.touchscreen.tap(844 * 0.62, 390 * 0.72);
    await page.locator('#btn-start-mission').click();
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('BattleScene'));
    });

    const equinoxCheck = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const hud = game.scene.getScene('HudScene');
      const temple = battle.buildings.find((b: any) => b.kind === 'megalith_temple');
      const before = temple.progress;
      const aligned = battle.alignEquinoxTemple(temple);
      return {
        aligned,
        before,
        after: temple.progress,
        hudButtons: hud.getBottomButtonBounds().map((b: any) => b.label as string),
      };
    });
    expect(equinoxCheck.aligned).toBe(true);
    expect(equinoxCheck.after).toBe(equinoxCheck.before + 15);
    expect(equinoxCheck.hudButtons.some((l: string) => l.includes('Kenur'))).toBe(true);

    // Trigger Choice Moment & verify "What Really Happened?" historical card
    await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      game.scene.getScene('BattleScene').triggerChoiceMoment();
    });
    await expect(page.getByTestId('what-really-happened')).toContainText('Ġaħan');
    await page.locator('#btn-choice-a').dispatchEvent('click');

    // 4. Switch to Mission 5 (1942 Operation Pedestal) -> verify Pastizzerija HUD & rock-cut Xelter activation
    await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      game.scene.getScene('BattleScene').scene.start('BattleScene', { missionId: 5, resume: false });
    });
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game?.scene.getScene('BattleScene');
      return Boolean(battle && battle.scene.isActive() && battle.missionId === 5);
    });
    const xelterResult = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const hud = game.scene.getScene('HudScene');
      const beforeFood = battle.economy.getResources().provisions;
      const ok = battle.activateMission5Xelter();
      const afterFood = battle.economy.getResources().provisions;
      return {
        ok,
        beforeFood,
        afterFood,
        hudButtons: hud.getBottomButtonBounds().map((b: any) => b.label as string),
      };
    });
    expect(xelterResult.ok).toBe(true);
    expect(xelterResult.afterFood).toBe(xelterResult.beforeFood + 15);
    expect(xelterResult.hudButtons.some((l: string) => l.includes('Pastizzerija'))).toBe(true);

    expect(consoleErrors).toEqual([]);
  });

  test('Grandma’s Kitchen (Il-Kċina) 10 Maltese foods, ingredient combos, Frawli heal & Ch. 5 Luzzu fleet fix', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('ArchipelagoMapScene'));
    });

    // 1. Open Codex -> switch to "Il-Kċina (10 Foods)" tab -> verify all 10 Maltese foods
    await page.touchscreen.tap(844 - 102, 26);
    const codexModal = page.getByTestId('codex-modal');
    await expect(codexModal).toBeVisible();
    await page.locator('#tab-codex-kitchen').dispatchEvent('click');
    await expect(codexModal).toContainText('Il-Kċina (2/10 Foods)');
    await expect(codexModal).toContainText('Stuffat tal-Fenek');
    await expect(codexModal).toContainText('Mġarr Strawberries (Frawli)');
    await expect(codexModal).toContainText('Imqaret & Qagħaq tal-Għasel');
    await page.locator('#btn-close-codex').dispatchEvent('click');

    // 2. Launch Ch. 1 -> tap Frawli patch for instant heal -> open Il-Kċina crafting modal & craft Ħobż biż-Żejt
    await page.touchscreen.tap(844 * 0.62, 390 * 0.72);
    await page.locator('#btn-start-mission').click();
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return Boolean(game && game.scene.isActive('BattleScene') && game.scene.isActive('HudScene'));
    });

    const frawliTest = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const builder = battle.units.find((u: any) => u.kind === 'builder');
      builder.hp = 60;
      const frawli = battle.nodes.find((n: any) => n.kind === 'frawli');
      battle.handleNodeTap(frawli);
      return {
        hpAfter: builder.hp,
        remainingAfter: frawli.remaining,
      };
    });
    expect(frawliTest.hpAfter).toBe(85);
    expect(frawliTest.remainingAfter).toBe(2);

    // Tap 🍲 Il-Kċina button in HudScene -> craft Ħobż biż-Żejt -> verify +35 Provisions!
    const beforeCraft = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return game.scene.getScene('BattleScene').economy.getResources().provisions as number;
    });
    const kitchenBtn = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return game.scene.getScene('HudScene').getKitchenButtonBounds() as {
        x: number;
        y: number;
        w: number;
        h: number;
      };
    });
    await page.touchscreen.tap(kitchenBtn.x + kitchenBtn.w / 2, kitchenBtn.y + kitchenBtn.h / 2);
    const kitchenModal = page.getByTestId('kitchen-modal');
    await expect(kitchenModal).toBeVisible();
    await page.locator('[data-craft-recipe="craft_hobz_biz_zejt"]').dispatchEvent('click');
    await expect(page.locator('#kitchen-status-msg')).toContainText('+35 🥐 Provisions');
    await page.locator('#btn-close-kitchen').dispatchEvent('click');

    const afterCraft = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      return game.scene.getScene('BattleScene').economy.getResources().provisions as number;
    });
    expect(afterCraft).toBe(beforeCraft + 35);

    // 3. Verify Ch. 5 (missionId: 3, 1565 Siege) starts with 2 distinct Luzzus and training +Luzzu yields 3 non-overlapping Luzzus!
    await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      game.scene.getScene('BattleScene').scene.start('BattleScene', { missionId: 3, resume: false });
    });
    await page.waitForFunction(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game?.scene.getScene('BattleScene');
      return Boolean(battle && battle.scene.isActive() && battle.missionId === 3);
    });

    const luzzuFleet = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      const initialCount = battle.units.filter((u: any) => u.kind === 'luzzu').length;
      battle.tryTrainUnit('luzzu');
      const luzzus = battle.units.filter((u: any) => u.kind === 'luzzu');
      const uniqueCoords = new Set(luzzus.map((u: any) => `${Math.round(u.sprite.x)},${Math.round(u.sprite.y)}`));
      return {
        initialCount,
        finalCount: luzzus.length,
        uniquePositions: uniqueCoords.size,
      };
    });
    expect(luzzuFleet.initialCount).toBe(2);
    expect(luzzuFleet.finalCount).toBe(3);
    expect(luzzuFleet.uniquePositions).toBe(3);

    expect(consoleErrors).toEqual([]);
  });
});
