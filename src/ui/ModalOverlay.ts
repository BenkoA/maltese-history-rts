import { ATLAS_PORTRAIT_RECTS } from '../config/gameConfig';
import { CAMPAIGN_MISSIONS, HERITAGE_CODEX } from '../data/codex';
import {
  INGREDIENT_LABELS,
  KITCHEN_RECIPES,
  MALTESE_FOODS,
  type IngredientId,
} from '../data/malteseFoods';
import { COLLEAGUE_PROOFREAD_ROWS } from '../data/malteseLanguage';
import {
  getTodaysQuest,
  MALTESE_BADGES,
  MALTESE_DOCTRINES,
  type DoctrineId,
} from '../data/progression';
import { LicenseManager } from '../services/LicenseManager';
import { SaveManager } from '../services/SaveManager';
import { FeedbackManager } from '../systems/FeedbackManager';
import type {
  ActiveMissionSnapshot,
  CodexCard,
  MissionMetadata,
  MissionRiddle,
} from '../types/game';

function getModalRoot(): HTMLElement {
  const el = document.getElementById('modal-root');
  if (!el) throw new Error('#modal-root not found');
  return el;
}

export const ModalOverlay = {
  close(): void {
    const root = getModalRoot();
    root.innerHTML = '';
  },

  showParentGate(missionTitle: string, onUnlocked: () => void): void {
    const challenge = LicenseManager.generateParentGateChallenge();
    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="parent-gate-modal">
        <div class="malta-modal">
          <h2>Parent Gate — Grown-Up Check</h2>
          <p>To unlock <strong>${missionTitle}</strong> (plus Missions 3–5 & Skirmish Mode), a parent must solve this quick check first:</p>
          <p style="font-size:1.1rem;font-weight:700;color:#e6b84c;" data-testid="parent-gate-prompt">${challenge.prompt}</p>
          <input class="malta-input" id="parent-gate-answer" type="number" inputmode="numeric" placeholder="Enter answer..." />
          <p id="parent-gate-error" style="color:#ff8a8a;min-height:18px;margin-top:6px;"></p>
          <div class="malta-btn-row">
            <button class="malta-btn malta-btn-primary" id="parent-gate-verify">Continue</button>
            <button class="malta-btn malta-btn-secondary" id="parent-gate-cancel">Back to Map</button>
          </div>
        </div>
      </div>
    `;

    const inputEl = document.getElementById('parent-gate-answer') as HTMLInputElement;
    const errorEl = document.getElementById('parent-gate-error') as HTMLElement;

    document.getElementById('parent-gate-cancel')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      this.close();
    });

    document.getElementById('parent-gate-verify')?.addEventListener('click', () => {
      if (LicenseManager.verifyParentGateAnswer(challenge, inputEl.value)) {
        FeedbackManager.play('bell');
        this.showUnlockCheckoutModal(onUnlocked);
      } else {
        FeedbackManager.play('locked');
        errorEl.textContent = 'Not quite! Ask a parent to try again.';
      }
    });
  },

  showUnlockCheckoutModal(onUnlocked: () => void): void {
    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="unlock-checkout-modal">
        <div class="malta-modal">
          <h2>Unlock Full Malta Campaign</h2>
          <p>Get Missions 3–5 (The Great Siege, Maltese Insurrection, Operation Pedestal) plus Skirmish Mode!</p>
          <div class="malta-btn-row">
            <button class="malta-btn malta-btn-secondary" id="btn-lemon-squeezy">Lemon Squeezy Store</button>
            <button class="malta-btn malta-btn-secondary" id="btn-itch-io">itch.io Store</button>
          </div>
          <p style="margin-top:12px;">Already have an unlock key?</p>
          <input class="malta-input" id="license-token-input" type="text" placeholder="e.g. MALTA-2026-HERO" />
          <p id="license-error" style="color:#ff8a8a;min-height:18px;margin-top:6px;"></p>
          <div class="malta-btn-row">
            <button class="malta-btn malta-btn-primary" id="btn-activate-token">Activate Key</button>
            <button class="malta-btn malta-btn-secondary" id="btn-close-checkout">Close</button>
          </div>
        </div>
      </div>
    `;

    const errorEl = document.getElementById('license-error') as HTMLElement;
    const tokenEl = document.getElementById('license-token-input') as HTMLInputElement;

    document.getElementById('btn-lemon-squeezy')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      errorEl.style.color = '#a7f3d0';
      errorEl.textContent = 'Checkout hook ready for Lemon Squeezy. Enter any 8+ char key below to test unlock.';
    });

    document.getElementById('btn-itch-io')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      errorEl.style.color = '#a7f3d0';
      errorEl.textContent = 'Checkout hook ready for itch.io. Enter any 8+ char key below to test unlock.';
    });

    document.getElementById('btn-activate-token')?.addEventListener('click', () => {
      if (LicenseManager.activateLicenseToken(tokenEl.value, 'local')) {
        FeedbackManager.play('victory');
        FeedbackManager.vibrate([20, 40, 20]);
        this.close();
        onUnlocked();
      } else {
        FeedbackManager.play('locked');
        errorEl.style.color = '#ff8a8a';
        errorEl.textContent = 'Please enter a valid unlock key (at least 8 characters).';
      }
    });

    document.getElementById('btn-close-checkout')?.addEventListener('click', () => {
      this.close();
    });
  },

  showCodexModal(initialTab: 'heritage' | 'kitchen' = 'heritage'): void {
    const unlockedIds = SaveManager.getUnlockedCodexIds();
    const unlockedFoods = SaveManager.getUnlockedFoodIds();
    const visitedIds = SaveManager.getVisitedSiteIds();
    let activeTab = initialTab;

    const render = () => {
      const cardsHtml = HERITAGE_CODEX.map((card) => {
        const unlocked = unlockedIds.includes(card.id);
        const visited = visitedIds.includes(card.id);
        const visitHtml =
          unlocked && card.visitPrompt
            ? `
              <p style="color:#fde68a;font-size:0.82rem;margin-top:4px;">🗺️ <strong>Family Explorer:</strong> ${card.visitPrompt}</p>
              <button type="button" class="malta-btn ${visited ? 'malta-btn-primary' : 'malta-btn-secondary'}" data-visit-card="${card.id}" style="min-height:34px;padding:4px 10px;font-size:0.78rem;margin-top:4px;">
                ${visited ? '✅ Visited in Real Life!' : '📍 Stamp Passport: I Visited Here!'}
              </button>
            `
            : '';
        return `
          <div class="malta-codex-card" style="opacity:${unlocked ? 1 : 0.55}">
            <h3>${unlocked ? '📜' : '🔒'} ${card.title} <small>(${card.malteseTerm})</small></h3>
            <p style="font-size:0.78rem;color:#e6b84c;margin-bottom:4px;">📍 ${card.siteTag} · ${card.era}</p>
            <p>${unlocked ? card.summary : `Play chapters and build Maltese landmarks to unlock.`}</p>
            ${unlocked ? `<p style="color:#a7f3d0;font-size:0.84rem;">💡 <strong>Did you know?</strong> ${card.didYouKnow}</p>` : ''}
            ${visitHtml}
          </div>
        `;
      }).join('');

      const foodsHtml = MALTESE_FOODS.map((food) => {
        const unlocked = unlockedFoods.includes(food.id);
        return `
          <div class="malta-codex-card" style="opacity:${unlocked ? 1 : 0.65};border-color:${unlocked ? '#f97316' : 'rgba(230,184,76,0.3)'};">
            <h3>${food.icon} #${food.rank} ${food.name}</h3>
            <p style="font-size:0.78rem;color:#fde68a;margin-bottom:4px;">🇲🇹 ${food.malteseName} · 🧺 ${food.ingredients.join(', ')}</p>
            <p style="margin-bottom:4px;">${food.origin}</p>
            <p style="color:#a7f3d0;font-size:0.82rem;margin-bottom:4px;">💡 <strong>Fun Fact:</strong> ${food.funFact}</p>
            <p style="color:#7dd3fc;font-size:0.82rem;margin:0;">⚡ <strong>In-Game:</strong> ${food.mechanicSummary}</p>
          </div>
        `;
      }).join('');

      const root = getModalRoot();
      root.innerHTML = `
        <div class="malta-backdrop" data-testid="codex-modal">
          <div class="malta-modal" style="width:min(540px, 95vw);">
            <h2>${activeTab === 'heritage' ? `Maltese Heritage Codex (${unlockedIds.length}/${HERITAGE_CODEX.length}) · Passport Stamps: <span id="passport-stamp-count">${visitedIds.length}</span>` : `🍲 Grandma’s Kitchen / Il-Kċina (${unlockedFoods.length}/10 Foods)`}</h2>
            <div style="display:flex;gap:8px;margin-bottom:10px;">
              <button type="button" class="malta-btn ${activeTab === 'heritage' ? 'malta-btn-primary' : 'malta-btn-secondary'}" id="tab-codex-heritage" style="min-height:38px;padding:6px 12px;font-size:0.84rem;">📜 Heritage Codex</button>
              <button type="button" class="malta-btn ${activeTab === 'kitchen' ? 'malta-btn-primary' : 'malta-btn-secondary'}" id="tab-codex-kitchen" style="min-height:38px;padding:6px 12px;font-size:0.84rem;">🍲 Il-Kċina (10 Foods)</button>
            </div>
            ${activeTab === 'heritage' ? cardsHtml : foodsHtml}
            <div class="malta-btn-row" style="position:sticky;bottom:0;background:#102a40;padding-top:8px;z-index:2;">
              <button class="malta-btn malta-btn-primary" id="btn-close-codex">Back to Archipelago</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('tab-codex-heritage')?.addEventListener('click', () => {
        FeedbackManager.play('tap');
        activeTab = 'heritage';
        render();
      });
      document.getElementById('tab-codex-kitchen')?.addEventListener('click', () => {
        FeedbackManager.play('tap');
        activeTab = 'kitchen';
        render();
      });

      root.querySelector('.malta-modal')?.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-visit-card]');
        if (!btn) return;
        const cardId = btn.dataset.visitCard!;
        const nowVisited = SaveManager.toggleVisitedSite(cardId);
        FeedbackManager.play('bell');
        btn.className = nowVisited ? 'malta-btn malta-btn-primary' : 'malta-btn malta-btn-secondary';
        btn.textContent = nowVisited
          ? '✅ Visited in Real Life!'
          : '📍 Stamp Passport: I Visited Here!';
        const countEl = document.getElementById('passport-stamp-count');
        if (countEl) countEl.textContent = String(SaveManager.getVisitedSiteIds().length);
      });

      document.getElementById('btn-close-codex')?.addEventListener('click', () => {
        FeedbackManager.play('tap');
        this.close();
      });
    };

    render();
  },

  showKitchenCraftingModal(
    getIngredients: () => Record<IngredientId, number>,
    onCraft: (recipeId: string) => { ok: boolean; message: string },
    onClose: () => void,
  ): void {
    let statusMsg = 'Tap a Maltese recipe below to combine ingredients from your pantry!';

    const render = () => {
      const inv = getIngredients();
      const pantryChips = (Object.keys(INGREDIENT_LABELS) as IngredientId[])
        .map(
          (id) =>
            `<span style="background:rgba(255,248,231,0.1);border:1px solid rgba(230,184,76,0.45);border-radius:999px;padding:3px 9px;font-size:0.78rem;color:#fff8e7;">${INGREDIENT_LABELS[id].icon} ${INGREDIENT_LABELS[id].name}: <strong>${inv[id] ?? 0}</strong></span>`,
        )
        .join('');

      const recipesHtml = KITCHEN_RECIPES.map((r) => {
        const canCraft = r.ingredients.every((req) => (inv[req.id] ?? 0) >= req.qty);
        const ingText = r.ingredients.map((req) => `${req.qty}× ${req.label}`).join(' + ');
        return `
          <div class="malta-codex-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div>
              <h3 style="margin-bottom:2px;">${r.icon} ${r.title}</h3>
              <p style="margin:0;font-size:0.78rem;color:#fde68a;">${ingText}</p>
              <p style="margin:2px 0 0;font-size:0.8rem;color:#7dd3fc;">${r.effectLabel}</p>
            </div>
            <button type="button" class="malta-btn ${canCraft ? 'malta-btn-primary' : 'malta-btn-secondary'}" data-craft-recipe="${r.id}" style="min-height:42px;padding:6px 12px;font-size:0.82rem;flex-shrink:0;opacity:${canCraft ? 1 : 0.6};">
              Cook!
            </button>
          </div>
        `;
      }).join('');

      const root = getModalRoot();
      root.innerHTML = `
        <div class="malta-backdrop" data-testid="kitchen-modal">
          <div class="malta-modal" style="width:min(540px, 95vw);">
            <h2>🍲 Grandma’s Kitchen / Il-Kċina</h2>
            <p id="kitchen-status-msg" style="color:#a7f3d0;font-weight:700;">${statusMsg}</p>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
              ${pantryChips}
            </div>
            ${recipesHtml}
            <div class="malta-btn-row" style="position:sticky;bottom:0;background:#102a40;padding-top:8px;z-index:2;">
              <button class="malta-btn malta-btn-primary" id="btn-close-kitchen">Resume Mission</button>
            </div>
          </div>
        </div>
      `;

      root.querySelector('.malta-modal')?.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-craft-recipe]');
        if (!btn) return;
        const result = onCraft(btn.dataset.craftRecipe!);
        statusMsg = result.ok ? `✅ ${result.message}` : `⏳ ${result.message}`;
        render();
      });

      document.getElementById('btn-close-kitchen')?.addEventListener('click', () => {
        FeedbackManager.play('tap');
        this.close();
        onClose();
      });
    };

    render();
  },

  showResumeMissionModal(
    snapshot: ActiveMissionSnapshot,
    onResume: () => void,
    onStartFresh: () => void,
  ): void {
    const meta = CAMPAIGN_MISSIONS.find((m) => m.id === snapshot.missionId);
    const chLabel = meta?.chapterNumber ?? snapshot.missionId;
    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="resume-modal">
        <div class="malta-modal">
          <h2>Resume Saved Chapter?</h2>
          <p>You have an auto-saved game in <strong>Chapter ${chLabel}</strong> (${Math.round(snapshot.templeProgress)}% progress, ${snapshot.resources.limestone} Limestone).</p>
          <div class="malta-btn-row">
            <button class="malta-btn malta-btn-primary" id="btn-resume-mission">Resume Chapter</button>
            <button class="malta-btn malta-btn-secondary" id="btn-fresh-mission">Start Fresh</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-resume-mission')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      this.close();
      onResume();
    });

    document.getElementById('btn-fresh-mission')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      SaveManager.clearActiveMission();
      this.close();
      onStartFresh();
    });
  },

  showBadgesAndDailyModal(): void {
    const unlockedBadges = SaveManager.getUnlockedBadgeIds();
    const dailyState = SaveManager.getDailyQuestState();
    const dailyQuest = getTodaysQuest(dailyState.dateKey);
    const pct = Math.min(100, Math.round((dailyState.progress / dailyQuest.target) * 100));

    const badgesHtml = MALTESE_BADGES.map((b) => {
      const unlocked = unlockedBadges.includes(b.id);
      return `
        <div class="malta-codex-card" style="opacity:${unlocked ? 1 : 0.52}">
          <h3>${unlocked ? b.icon : '🔒'} ${b.title}</h3>
          <p>${b.description}</p>
        </div>
      `;
    }).join('');

    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="badges-daily-modal">
        <div class="malta-modal">
          <h2>Daily Island Quest & Badges</h2>
          <div class="malta-codex-card" style="border-color:#4ade80;">
            <h3>${dailyState.completed ? '✅' : '🎯'} Today’s Quest: ${dailyQuest.title}</h3>
            <p>Progress: <strong>${dailyState.progress} / ${dailyQuest.target}</strong> (${pct}%)</p>
          </div>
          ${badgesHtml}
          <div class="malta-btn-row">
            <button class="malta-btn malta-btn-primary" id="btn-close-badges">Back to Archipelago</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-close-badges')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      this.close();
    });
  },

  showLivingMuseumModal(): void {
    const totalStars = SaveManager.getTotalStars();
    const unlockedCodex = SaveManager.getUnlockedCodexIds().length;
    const eras = [
      {
        era: 'Era 1 — Prehistoric Builders (3600–2500 BC)',
        site: 'Ħaġar Qim, Ġgantija & Tarxien Temples',
        unlocked: SaveManager.getMissionStars(1) > 0,
      },
      {
        era: 'Era 2 — Phoenicians, Romans & Rescue (750 BC – 870 AD)',
        site: 'Phoenician Trade · Mdina Plateau · St. Paul’s Bay · Arab Irrigation',
        unlocked:
          SaveManager.getMissionStars(2) > 0 ||
          SaveManager.getMissionStars(6) > 0 ||
          SaveManager.getMissionStars(7) > 0,
      },
      {
        era: 'Era 3 — Knights & The Capital (1530–1798 AD)',
        site: 'Birgu, Fort St. Elmo, Valletta Grid & Sacra Infermeria',
        unlocked: SaveManager.getMissionStars(3) > 0 || SaveManager.getMissionStars(8) > 0,
      },
      {
        era: 'Era 4 — Blockade & WWII Resilience (1798–1942)',
        site: 'Torri Coast · Suez Harbour · Operation Pedestal (George Cross)',
        unlocked: SaveManager.getMissionStars(4) > 0 || SaveManager.getMissionStars(5) > 0,
      },
      {
        era: 'Era 5 — Freedom & Modern Malta (1919–2008)',
        site: 'Sette Giugno (1919) · Self-Gov (1921) · Independence (1964) · Republic (1974) · EU (2004) · Euro (2008)',
        unlocked: totalStars >= 3,
      },
    ];

    const erasHtml = eras
      .map(
        (e) => `
      <div class="malta-codex-card" style="opacity:${e.unlocked ? 1 : 0.65}">
        <h3>${e.unlocked ? '🏛️' : '🗺️'} ${e.era}</h3>
        <p>${e.site}</p>
      </div>
    `,
      )
      .join('');

    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="living-museum-modal">
        <div class="malta-modal">
          <h2>Malta Through Time — Living Museum</h2>
          <p>Stars Earned: <strong>${totalStars}</strong> · Codex Relics: <strong>${unlockedCodex}/${HERITAGE_CODEX.length}</strong></p>
          ${erasHtml}
          <div class="malta-btn-row">
            <button class="malta-btn malta-btn-primary" id="btn-close-museum">Back to Archipelago</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-close-museum')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      this.close();
    });
  },

  showChoiceModal(params: {
    title: string;
    prompt: string;
    historicalNote?: string;
    optionA: { label: string; onChoose: () => void };
    optionB: { label: string; onChoose: () => void };
  }): void {
    const historyHtml = params.historicalNote
      ? `
        <div class="malta-codex-card" data-testid="what-really-happened" style="border-color:#38bdf8;background:rgba(14,165,233,0.14);">
          <h3 style="margin-bottom:3px;">📜 What Really Happened?</h3>
          <p style="margin:0;font-size:0.84rem;color:#e0f2fe;">${params.historicalNote}</p>
        </div>
      `
      : '';
    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="choice-moment-modal">
        <div class="malta-modal">
          <h2>⚖️ ${params.title}</h2>
          <p>${params.prompt}</p>
          ${historyHtml}
          <div class="malta-btn-row" style="flex-direction:column;">
            <button class="malta-btn malta-btn-primary" id="btn-choice-a">${params.optionA.label}</button>
            <button class="malta-btn malta-btn-secondary" id="btn-choice-b">${params.optionB.label}</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-choice-a')?.addEventListener('click', () => {
      FeedbackManager.play('bell');
      this.close();
      params.optionA.onChoose();
    });

    document.getElementById('btn-choice-b')?.addEventListener('click', () => {
      FeedbackManager.play('bell');
      this.close();
      params.optionB.onChoose();
    });
  },

  showMissionInfoModal(
    mission: MissionMetadata,
    taskDone: [boolean, boolean, boolean],
    onClose: () => void,
  ): void {
    const tasksHtml = mission.starLabels
      .map((label, idx) => {
        const icon = taskDone[idx] ? '✅' : idx === 0 ? '🎯' : '⭐';
        return `<div style="margin-bottom:6px;">${icon} <span>${label}</span></div>`;
      })
      .join('');

    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="mission-info-modal">
        <div class="malta-modal">
          <h2>🎯 ${mission.title}</h2>
          <p style="color:#e6b84c;font-weight:700;margin-bottom:6px;">${mission.era} · ${mission.location}</p>
          <p>${mission.shortHook}</p>
          <div class="malta-codex-card">
            <h3>Mission Goals</h3>
            ${tasksHtml}
          </div>
          <div class="malta-btn-row">
            <button class="malta-btn malta-btn-primary" id="btn-close-mission-info">Resume Mission</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-close-mission-info')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      this.close();
      onClose();
    });
  },

  showMissionBriefingModal(
    mission: MissionMetadata,
    isPlayable: boolean,
    onStart: (opts: { doctrine: DoctrineId; grandMaster: boolean }) => void,
  ): void {
    const tasksHtml = mission.starLabels
      .map(
        (label, idx) =>
          `<div style="margin-bottom:6px;">${idx === 0 ? '🎯' : '⭐'} <span>${label}</span></div>`,
      )
      .join('');

    let selectedDoctrine: DoctrineId = 'master_masons';
    const hasPrestige = SaveManager.getMissionStars(mission.id) >= 3;

    const portraitRect = mission.guidePortrait
      ? ATLAS_PORTRAIT_RECTS[mission.guidePortrait]
      : undefined;
    const scale = portraitRect ? 56 / Math.max(portraitRect.w, portraitRect.h) : 1;
    const portraitHtml = portraitRect
      ? `<div style="width:56px;height:56px;flex-shrink:0;border-radius:12px;border:2px solid #e6b84c;background-color:#0d2233;background-image:url('./assets/malta_atlas.png');background-size:${Math.round(1808 * scale)}px ${Math.round(715 * scale)}px;background-position:-${Math.round(portraitRect.x * scale)}px -${Math.round(portraitRect.y * scale)}px;"></div>`
      : '';

    const lang = SaveManager.getLanguage();
    const displayGreeting =
      lang === 'mt' && mission.guideGreetingMt ? mission.guideGreetingMt : mission.guideGreeting;
    const displayTitle = lang === 'mt' && mission.titleMt ? mission.titleMt : mission.title;
    const displayHook = lang === 'mt' && mission.shortHookMt ? mission.shortHookMt : mission.shortHook;

    const storyCardHtml = displayGreeting
      ? `
        <div class="malta-codex-card" data-testid="story-intro-card" style="display:flex;align-items:center;gap:10px;background:rgba(230,184,76,0.14);">
          ${portraitHtml}
          <div>
            <h3 style="margin-bottom:2px;">🗣️ ${mission.guideName ?? 'Maltese Guide'}</h3>
            <p style="margin:0;font-style:italic;color:#fff8e7;">“${displayGreeting}”</p>
          </div>
        </div>
      `
      : '';

    const doctrinesHtml = isPlayable
      ? `
        <div class="malta-codex-card">
          <h3>Choose Your Maltese Doctrine</h3>
          <div style="display:flex;flex-direction:column;gap:6px;" id="doctrine-picker">
            ${MALTESE_DOCTRINES.map(
              (d, i) => `
              <button type="button" class="malta-btn ${i === 0 ? 'malta-btn-primary' : 'malta-btn-secondary'}" data-doctrine="${d.id}" style="text-align:left;padding:8px 12px;min-height:42px;font-size:0.86rem;">
                <strong>${d.name}:</strong> ${d.bonusText}
              </button>`,
            ).join('')}
          </div>
        </div>
      `
      : '';

    const prestigeHtml =
      isPlayable && hasPrestige
        ? `
        <label style="display:flex;align-items:center;gap:8px;margin-top:8px;font-weight:700;color:#fde047;">
          <input type="checkbox" id="chk-grand-master" style="width:20px;height:20px;" />
          👑 Grand Master Challenge (7-min timer)
        </label>
      `
        : '';

    const vocabHtml =
      mission.vocab && mission.vocab.length > 0
        ? `
        <div class="malta-codex-card" data-testid="maltese-vocab-strip" style="padding:8px 10px;">
          <h3 style="margin-bottom:4px;">🇲🇹 Kliem Malti (Maltese Words)</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${mission.vocab
              .map(
                (v) =>
                  `<span style="background:rgba(14,165,233,0.18);border:1px solid #38bdf8;border-radius:999px;padding:2px 8px;font-size:0.78rem;color:#fff8e7;"><strong>${v.mt}</strong> = ${v.en}</span>`,
              )
              .join('')}
          </div>
        </div>
      `
        : '';

    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="mission-briefing-modal">
        <div class="malta-modal">
          <h2>${displayTitle}</h2>
          <p style="color:#e6b84c;font-weight:700;margin-bottom:6px;">${mission.era} · ${mission.location}</p>
          ${storyCardHtml}
          ${vocabHtml}
          <p>${displayHook}</p>
          <div class="malta-codex-card">
            <h3>Your Mission Tasks</h3>
            ${tasksHtml}
          </div>
          ${doctrinesHtml}
          ${prestigeHtml}
          ${
            isPlayable
              ? ''
              : '<p style="color:#a7f3d0;">Coming in Phase 2! Play Mission 1 now to raise the Megalithic Temple.</p>'
          }
          <div class="malta-btn-row" style="position:sticky;bottom:0;background:#102a40;padding-top:8px;z-index:2;">
            ${
              isPlayable
                ? '<button class="malta-btn malta-btn-primary" id="btn-start-mission">Start Mission</button>'
                : ''
            }
            <button class="malta-btn malta-btn-secondary" id="btn-cancel-mission">Back to Map</button>
          </div>
        </div>
      </div>
    `;

    const picker = document.getElementById('doctrine-picker');
    picker?.addEventListener('click', (event) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-doctrine]');
      if (!target) return;
      selectedDoctrine = target.dataset.doctrine as DoctrineId;
      const allBtns = picker.querySelectorAll<HTMLButtonElement>('[data-doctrine]');
      allBtns.forEach((b) => {
        b.className =
          b.dataset.doctrine === selectedDoctrine
            ? 'malta-btn malta-btn-primary'
            : 'malta-btn malta-btn-secondary';
      });
      FeedbackManager.play('tap');
    });

    document.getElementById('btn-start-mission')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      const gmCheckbox = document.getElementById('chk-grand-master') as HTMLInputElement | null;
      const grandMaster = Boolean(gmCheckbox?.checked);
      this.close();
      onStart({ doctrine: selectedDoctrine, grandMaster });
    });

    document.getElementById('btn-cancel-mission')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      this.close();
    });
  },

  showVictoryModal(params: {
    missionId?: number;
    missionTitle: string;
    stars: number;
    starLabels: [string, string, string];
    starChecks: [boolean, boolean, boolean];
    unlockedCards: CodexCard[];
    riddle?: MissionRiddle;
    analysis?: {
      elapsedSeconds: number;
      limestoneGathered: number;
      structuresBuilt: number;
      pastizziBaked: number;
      grade: string;
      tip: string;
    };
    onContinue: () => void;
  }): void {
    const starsHtml = [0, 1, 2]
      .map((i) => {
        const earned = params.starChecks[i];
        return `<div style="margin-bottom:4px;">${earned ? '⭐' : '☆'} <span>${params.starLabels[i]}</span></div>`;
      })
      .join('');

    const codexHtml =
      params.unlockedCards.length > 0
        ? params.unlockedCards
            .map(
              (c) => `
          <div class="malta-codex-card">
            <h3>📜 New Relic: ${c.title} (${c.malteseTerm})</h3>
            <p style="font-size:0.78rem;color:#e6b84c;margin-bottom:4px;">📍 ${c.siteTag}</p>
            <p>${c.summary}</p>
            <p style="color:#a7f3d0;font-size:0.84rem;margin-top:4px;">💡 <strong>Did you know?</strong> ${c.didYouKnow}</p>
          </div>`,
            )
            .join('')
        : '';

    const analysisHtml = params.analysis
      ? `
        <div class="malta-codex-card" data-testid="post-battle-analysis">
          <h3>📊 Tactical Analysis — ${params.analysis.grade}</h3>
          <p>Time: <strong>${Math.round(params.analysis.elapsedSeconds)}s</strong> · Limestone: <strong>${params.analysis.limestoneGathered}🪨</strong> · Pastizzi: <strong>${params.analysis.pastizziBaked}🥐</strong> · Built: <strong>${params.analysis.structuresBuilt}</strong></p>
          <p style="color:#a7f3d0;margin-top:4px;">💡 ${params.analysis.tip}</p>
        </div>
      `
      : '';

    const completedCount = params.starChecks.filter(Boolean).length;
    const totalTasks = params.starChecks.length;
    const headingText =
      completedCount === totalTasks
        ? `Victory! All ${completedCount}/${totalTasks} Tasks Completed — ${params.missionTitle}`
        : `${completedCount}/${totalTasks} Tasks Completed — ${params.missionTitle}`;

    const subtitleHtml =
      completedCount === totalTasks
        ? `<p>Amazing work! You mastered every challenge in this mission.</p>`
        : `<p>Temple raised! Close this popup to keep playing and finish the remaining tasks.</p>`;

    const actionButtonHtml =
      completedCount === totalTasks
        ? `<button class="malta-btn malta-btn-primary" id="btn-victory-map">Return to Archipelago</button>`
        : `<button class="malta-btn malta-btn-primary" id="btn-continue-mission">Continue Mission</button>`;

    const alreadySolved =
      params.missionId !== undefined && SaveManager.isRiddleSolved(params.missionId);
    const riddleHtml = params.riddle
      ? `
        <div class="malta-codex-card" data-testid="historian-riddle-card" style="border-color:#38bdf8;">
          <h3>🧠 Master Historian Bonus Riddle</h3>
          <p style="margin-bottom:6px;"><strong>${params.riddle.question}</strong></p>
          <div style="display:flex;flex-direction:column;gap:6px;" id="riddle-options">
            ${params.riddle.options
              .map(
                (opt, idx) => `
              <button type="button" class="malta-btn malta-btn-secondary" data-riddle-idx="${idx}" style="text-align:left;min-height:40px;padding:6px 10px;font-size:0.84rem;">
                ${opt}
              </button>`,
              )
              .join('')}
          </div>
          <p id="riddle-feedback" style="margin-top:6px;font-size:0.84rem;color:#fde047;">
            ${alreadySolved ? `🌟 Solved! ${params.riddle.explanation}` : ''}
          </p>
        </div>
      `
      : '';

    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="victory-modal">
        <div class="malta-modal">
          <h2>${headingText}</h2>
          ${subtitleHtml}
          <div class="malta-star-row">${'⭐'.repeat(params.stars)}${'☆'.repeat(3 - params.stars)}</div>
          ${starsHtml}
          ${riddleHtml}
          ${analysisHtml}
          ${codexHtml}
          <div class="malta-btn-row" style="position:sticky;bottom:0;background:#102a40;padding-top:8px;z-index:2;">
            ${actionButtonHtml}
          </div>
        </div>
      </div>
    `;

    if (params.riddle) {
      const riddleRef = params.riddle;
      const feedbackEl = document.getElementById('riddle-feedback');
      document.getElementById('riddle-options')?.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-riddle-idx]');
        if (!btn || !feedbackEl) return;
        const idx = Number(btn.dataset.riddleIdx);
        if (idx === riddleRef.correctIndex) {
          FeedbackManager.play('victory');
          if (params.missionId !== undefined) {
            SaveManager.markRiddleSolved(params.missionId);
          }
          SaveManager.unlockBadge('historian_scholar');
          btn.className = 'malta-btn malta-btn-primary';
          feedbackEl.style.color = '#4ade80';
          feedbackEl.textContent = `🌟 Prosit! +1 Relic Stamp — ${riddleRef.explanation}`;
        } else {
          FeedbackManager.play('tap');
          feedbackEl.style.color = '#fde047';
          feedbackEl.textContent = 'Almost! Try the other historical clue!';
        }
      });
    }

    document.getElementById('btn-victory-map')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      this.close();
      params.onContinue();
    });

    document.getElementById('btn-continue-mission')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      this.close();
    });
  },

  showSkirmishSetupModal(
    onStart: (opts: {
      era: number;
      pace: 'peaceful' | 'balanced' | 'siege';
      doctrine: DoctrineId;
    }) => void,
  ): void {
    let selectedEra = 3;
    let selectedPace: 'peaceful' | 'balanced' | 'siege' = 'balanced';
    let selectedDoctrine: DoctrineId = 'master_masons';

    const eras = [
      { id: 2, label: '218 BC · Melite' },
      { id: 3, label: '1565 · Great Siege' },
      { id: 4, label: '1798 · Battaglioni' },
      { id: 5, label: '1942 · Convoy Era' },
    ];
    const paces: Array<{ id: 'peaceful' | 'balanced' | 'siege'; label: string }> = [
      { id: 'peaceful', label: '🕊️ Peaceful Sandbox' },
      { id: 'balanced', label: '⚖️ Balanced Waves' },
      { id: 'siege', label: '🔥 Siege Challenge' },
    ];

    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="skirmish-setup-modal">
        <div class="malta-modal">
          <h2>⚔️ Skirmish Island — Maltese Stronghold</h2>
          <p>Build 4 Ħajt tas-Sejjieħ, 2 Torri, and 1 Pastizzerija in your favorite historical era!</p>
          <div class="malta-codex-card">
            <h3>1. Historical Era Sprites</h3>
            <div style="display:flex;flex-wrap:wrap;gap:6px;" id="skirmish-era-picker">
              ${eras
                .map(
                  (e) => `
                <button type="button" class="malta-btn ${e.id === selectedEra ? 'malta-btn-primary' : 'malta-btn-secondary'}" data-era="${e.id}" style="min-height:40px;padding:6px 10px;font-size:0.84rem;">
                  ${e.label}
                </button>`,
                )
                .join('')}
            </div>
          </div>
          <div class="malta-codex-card">
            <h3>2. Island Pace</h3>
            <div style="display:flex;flex-wrap:wrap;gap:6px;" id="skirmish-pace-picker">
              ${paces
                .map(
                  (p) => `
                <button type="button" class="malta-btn ${p.id === selectedPace ? 'malta-btn-primary' : 'malta-btn-secondary'}" data-pace="${p.id}" style="min-height:40px;padding:6px 10px;font-size:0.84rem;">
                  ${p.label}
                </button>`,
                )
                .join('')}
            </div>
          </div>
          <div class="malta-codex-card">
            <h3>3. Maltese Doctrine</h3>
            <div style="display:flex;flex-direction:column;gap:6px;" id="skirmish-doctrine-picker">
              ${MALTESE_DOCTRINES.map(
                (d, i) => `
                <button type="button" class="malta-btn ${i === 0 ? 'malta-btn-primary' : 'malta-btn-secondary'}" data-sk-doctrine="${d.id}" style="text-align:left;padding:8px 12px;min-height:40px;font-size:0.84rem;">
                  <strong>${d.name}:</strong> ${d.bonusText}
                </button>`,
              ).join('')}
            </div>
          </div>
          <div class="malta-btn-row" style="position:sticky;bottom:0;background:#102a40;padding-top:8px;z-index:2;">
            <button class="malta-btn malta-btn-primary" id="btn-launch-skirmish">Launch Skirmish</button>
            <button class="malta-btn malta-btn-secondary" id="btn-cancel-skirmish">Back to Map</button>
          </div>
        </div>
      </div>
    `;

    const eraPicker = document.getElementById('skirmish-era-picker');
    eraPicker?.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-era]');
      if (!btn) return;
      selectedEra = Number(btn.dataset.era);
      eraPicker.querySelectorAll<HTMLButtonElement>('[data-era]').forEach((b) => {
        b.className =
          Number(b.dataset.era) === selectedEra
            ? 'malta-btn malta-btn-primary'
            : 'malta-btn malta-btn-secondary';
      });
      FeedbackManager.play('tap');
    });

    const pacePicker = document.getElementById('skirmish-pace-picker');
    pacePicker?.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-pace]');
      if (!btn) return;
      selectedPace = btn.dataset.pace as 'peaceful' | 'balanced' | 'siege';
      pacePicker.querySelectorAll<HTMLButtonElement>('[data-pace]').forEach((b) => {
        b.className =
          b.dataset.pace === selectedPace
            ? 'malta-btn malta-btn-primary'
            : 'malta-btn malta-btn-secondary';
      });
      FeedbackManager.play('tap');
    });

    const docPicker = document.getElementById('skirmish-doctrine-picker');
    docPicker?.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-sk-doctrine]');
      if (!btn) return;
      selectedDoctrine = btn.dataset.skDoctrine as DoctrineId;
      docPicker.querySelectorAll<HTMLButtonElement>('[data-sk-doctrine]').forEach((b) => {
        b.className =
          b.dataset.skDoctrine === selectedDoctrine
            ? 'malta-btn malta-btn-primary'
            : 'malta-btn malta-btn-secondary';
      });
      FeedbackManager.play('tap');
    });

    document.getElementById('btn-launch-skirmish')?.addEventListener('click', () => {
      FeedbackManager.play('bell');
      this.close();
      onStart({ era: selectedEra, pace: selectedPace, doctrine: selectedDoctrine });
    });

    document.getElementById('btn-cancel-skirmish')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      this.close();
    });
  },

  showSchoolAndMaltiHubModal(): void {
    const easyRead = SaveManager.isEasyRead();
    const worksheetHtml = CAMPAIGN_MISSIONS.map(
      (m) => `
        <div class="malta-codex-card">
          <h3>${m.title} (${m.location})</h3>
          <p style="margin-bottom:4px;"><strong>🇲🇹 Malti:</strong> ${m.titleMt ?? ''}</p>
          <p style="margin-bottom:4px;"><strong>Key Words:</strong> ${(m.vocab ?? []).map((v) => `${v.mt} (${v.en})`).join(' · ')}</p>
          <p style="margin:0;color:#fde68a;"><strong>Class Question:</strong> ${m.riddle?.question ?? ''}</p>
        </div>
      `,
    ).join('');

    const proofreadHtml = COLLEAGUE_PROOFREAD_ROWS.map(
      (row) => `
        <div style="padding:6px 0;border-bottom:1px solid rgba(230,184,76,0.2);font-size:0.84rem;">
          <strong style="color:#e6b84c;">${row.context}:</strong>
          <span style="color:#fff8e7;">${row.maltese}</span>
          <span style="color:#94a3b8;"> — ${row.english}</span>
        </div>
      `,
    ).join('');

    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="school-hub-modal">
        <div class="malta-modal" style="width:min(540px, 95vw);">
          <h2>📚 Classroom, Accessibility & Malti Review Hub</h2>
          <div class="malta-codex-card" style="border-color:#4ade80;">
            <h3>👓 Young Reader / Dyslexia-Friendly Font</h3>
            <p>Wider letter & word spacing for ages 7–9 and comfortable reading.</p>
            <button type="button" class="malta-btn ${easyRead ? 'malta-btn-primary' : 'malta-btn-secondary'}" id="btn-toggle-easy-read" style="min-height:40px;padding:6px 12px;font-size:0.85rem;">
              ${easyRead ? '✅ Easy-Read Font: ON' : 'Enable Easy-Read Font'}
            </button>
          </div>
          <div class="malta-codex-card">
            <h3>🇲🇹 Maltese Colleague Proofreading Sheet</h3>
            <p style="font-size:0.82rem;color:#cbd5e1;">Share this list with Maltese colleagues/teachers to verify phrasing & dialect nuances:</p>
            ${proofreadHtml}
          </div>
          <div class="malta-codex-card">
            <h3>🖨️ Printable 8-Chapter Studji Soċjali Worksheet</h3>
            <button type="button" class="malta-btn malta-btn-secondary" id="btn-print-worksheet" style="min-height:40px;padding:6px 12px;font-size:0.85rem;margin-bottom:8px;">
              🖨️ Print / Save PDF Worksheet
            </button>
            ${worksheetHtml}
          </div>
          <div class="malta-btn-row" style="position:sticky;bottom:0;background:#102a40;padding-top:8px;z-index:2;">
            <button class="malta-btn malta-btn-primary" id="btn-close-school-hub">Back to Archipelago</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-toggle-easy-read')?.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      const enabled = SaveManager.toggleEasyRead();
      FeedbackManager.play('bell');
      btn.className = enabled ? 'malta-btn malta-btn-primary' : 'malta-btn malta-btn-secondary';
      btn.textContent = enabled ? '✅ Easy-Read Font: ON' : 'Enable Easy-Read Font';
    });

    document.getElementById('btn-print-worksheet')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      window.print();
    });

    document.getElementById('btn-close-school-hub')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      this.close();
    });
  },
};
