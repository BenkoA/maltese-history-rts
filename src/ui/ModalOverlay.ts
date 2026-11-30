import { HERITAGE_CODEX } from '../data/codex';
import {
  getTodaysQuest,
  MALTESE_BADGES,
  MALTESE_DOCTRINES,
  type DoctrineId,
} from '../data/progression';
import { LicenseManager } from '../services/LicenseManager';
import { SaveManager } from '../services/SaveManager';
import { FeedbackManager } from '../systems/FeedbackManager';
import type { ActiveMissionSnapshot, CodexCard, MissionMetadata } from '../types/game';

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

  showCodexModal(): void {
    const unlockedIds = SaveManager.getUnlockedCodexIds();
    const cardsHtml = HERITAGE_CODEX.map((card) => {
      const unlocked = unlockedIds.includes(card.id);
      return `
        <div class="malta-codex-card" style="opacity:${unlocked ? 1 : 0.55}">
          <h3>${unlocked ? '📜' : '🔒'} ${card.title} <small>(${card.malteseTerm})</small></h3>
          <p>${unlocked ? card.summary : `Play campaigns and build Maltese landmarks to unlock (${card.era}).`}</p>
        </div>
      `;
    }).join('');

    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="codex-modal">
        <div class="malta-modal">
          <h2>Maltese Heritage Codex (${unlockedIds.length}/${HERITAGE_CODEX.length})</h2>
          ${cardsHtml}
          <div class="malta-btn-row">
            <button class="malta-btn malta-btn-primary" id="btn-close-codex">Back to Archipelago</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-close-codex')?.addEventListener('click', () => {
      FeedbackManager.play('tap');
      this.close();
    });
  },

  showResumeMissionModal(
    snapshot: ActiveMissionSnapshot,
    onResume: () => void,
    onStartFresh: () => void,
  ): void {
    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="resume-modal">
        <div class="malta-modal">
          <h2>Resume Saved Mission?</h2>
          <p>You have an auto-saved game in <strong>Mission ${snapshot.missionId}</strong> (${Math.round(snapshot.templeProgress)}% Temple built, ${snapshot.resources.limestone} Limestone).</p>
          <div class="malta-btn-row">
            <button class="malta-btn malta-btn-primary" id="btn-resume-mission">Resume Mission</button>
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

    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="mission-briefing-modal">
        <div class="malta-modal">
          <h2>${mission.title}</h2>
          <p style="color:#e6b84c;font-weight:700;margin-bottom:6px;">${mission.era} · ${mission.location}</p>
          <p>${mission.shortHook}</p>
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
          <div class="malta-btn-row">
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

    const doctrineBtns = root.querySelectorAll<HTMLButtonElement>('[data-doctrine]');
    doctrineBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        FeedbackManager.play('tap');
        selectedDoctrine = btn.dataset.doctrine as DoctrineId;
        doctrineBtns.forEach((b) => {
          b.className =
            b.dataset.doctrine === selectedDoctrine
              ? 'malta-btn malta-btn-primary'
              : 'malta-btn malta-btn-secondary';
        });
      });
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
    missionTitle: string;
    stars: number;
    starLabels: [string, string, string];
    starChecks: [boolean, boolean, boolean];
    unlockedCards: CodexCard[];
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
            <p>${c.summary}</p>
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

    const root = getModalRoot();
    root.innerHTML = `
      <div class="malta-backdrop" data-testid="victory-modal">
        <div class="malta-modal">
          <h2>${headingText}</h2>
          ${subtitleHtml}
          <div class="malta-star-row">${'⭐'.repeat(params.stars)}${'☆'.repeat(3 - params.stars)}</div>
          ${starsHtml}
          ${analysisHtml}
          ${codexHtml}
          <div class="malta-btn-row">
            ${actionButtonHtml}
          </div>
        </div>
      </div>
    `;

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
};
