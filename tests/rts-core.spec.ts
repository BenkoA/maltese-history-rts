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
    expect(builderRadialLabels).toContain('Bakery\n40🪨 25🪵');
    expect(builderRadialLabels).toContain('Temple\n10🪨/step');

    await page.touchscreen.tap(coords.quarryScreen.x, coords.quarryScreen.y);

    // Wait for limestone to increase from gathering
    await page.waitForFunction(
      (initial) => {
        const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
        const battle = game.scene.getScene('BattleScene');
        return battle.economy.getResources().limestone > initial;
      },
      coords.initialLimestone,
      { timeout: 15_000 },
    );

    // 5. Tap "Pastizzerija" quick-build button in bottom HudScene bar (x=204, y=390-32)
    await page.touchscreen.tap(204, 390 - 32);

    const bakeryBuilt = await page.evaluate(() => {
      const game = (window as unknown as { __CHRONICLES_GAME__?: any }).__CHRONICLES_GAME__;
      const battle = game.scene.getScene('BattleScene');
      return {
        hasBakery: battle.buildings.some((b: any) => b.kind === 'pastizzerija'),
        pastizziBaked: battle.economy.getPastizziBaked(),
      };
    });
    expect(bakeryBuilt.hasBakery).toBe(true);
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
});
