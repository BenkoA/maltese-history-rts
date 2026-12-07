import { TOTAL_RELICS } from '../config/gameConfig';
import { getTodayDateKey, getTodaysQuest } from '../data/progression';
import type {
  ActiveMissionSnapshot,
  CampaignSaveData,
  DailyQuestState,
  DifficultyMode,
  LanguageCode,
} from '../types/game';

const STORAGE_KEY = 'chronicles_of_malta_save_v1';

function createDefaultSave(): CampaignSaveData {
  return {
    version: 1,
    difficulty: 'explorer',
    language: 'en',
    easyRead: false,
    muted: false,
    starsByMission: {},
    unlockedCodexIds: [],
    unlockedBadgeIds: [],
    unlockedFoodIds: ['pastizzi', 'hobz_biz_zejt'],
    visitedSiteIds: [],
    solvedRiddleMissionIds: [],
    dailyQuest: null,
    activeMission: null,
  };
}

class SaveManagerService {
  private data: CampaignSaveData;
  private snapshotProvider: (() => ActiveMissionSnapshot | null) | null = null;
  private listenersBound = false;

  constructor() {
    this.data = this.loadFromStorage();
    this.bindLifecycleAutoSave();
    this.constructorApplyEasyRead();
  }

  private loadFromStorage(): CampaignSaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<CampaignSaveData>;
      return {
        version: 1,
        difficulty: parsed.difficulty === 'commander' ? 'commander' : 'explorer',
        language: parsed.language === 'mt' ? 'mt' : 'en',
        easyRead: Boolean(parsed.easyRead),
        muted: Boolean(parsed.muted),
        starsByMission: parsed.starsByMission ?? {},
        unlockedCodexIds: Array.isArray(parsed.unlockedCodexIds) ? parsed.unlockedCodexIds : [],
        unlockedBadgeIds: Array.isArray(parsed.unlockedBadgeIds) ? parsed.unlockedBadgeIds : [],
        unlockedFoodIds: Array.isArray(parsed.unlockedFoodIds)
          ? parsed.unlockedFoodIds
          : ['pastizzi', 'hobz_biz_zejt'],
        visitedSiteIds: Array.isArray(parsed.visitedSiteIds) ? parsed.visitedSiteIds : [],
        solvedRiddleMissionIds: Array.isArray(parsed.solvedRiddleMissionIds)
          ? parsed.solvedRiddleMissionIds
          : [],
        dailyQuest: parsed.dailyQuest ?? null,
        activeMission: parsed.activeMission ?? null,
      };
    } catch {
      return createDefaultSave();
    }
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  private bindLifecycleAutoSave(): void {
    if (this.listenersBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.listenersBound = true;

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.flushActiveMission();
      }
    });

    window.addEventListener('pagehide', () => {
      this.flushActiveMission();
    });
  }

  public registerSnapshotProvider(provider: (() => ActiveMissionSnapshot | null) | null): void {
    this.snapshotProvider = provider;
  }

  public flushActiveMission(): void {
    if (this.snapshotProvider) {
      const snapshot = this.snapshotProvider();
      if (snapshot) {
        this.data.activeMission = snapshot;
      }
    }
    this.persist();
  }

  public saveActiveMission(snapshot: ActiveMissionSnapshot): void {
    this.data.activeMission = snapshot;
    this.persist();
  }

  public clearActiveMission(): void {
    this.data.activeMission = null;
    this.persist();
  }

  public getActiveMission(): ActiveMissionSnapshot | null {
    return this.data.activeMission;
  }

  public getDifficulty(): DifficultyMode {
    return this.data.difficulty;
  }

  public setDifficulty(mode: DifficultyMode): void {
    this.data.difficulty = mode;
    this.persist();
  }

  public getLanguage(): LanguageCode {
    return this.data.language ?? 'en';
  }

  public setLanguage(lang: LanguageCode): void {
    this.data.language = lang;
    this.persist();
  }

  public constructorApplyEasyRead(): void {
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('easy-read', Boolean(this.data.easyRead));
    }
  }

  public isEasyRead(): boolean {
    return Boolean(this.data.easyRead);
  }

  public toggleEasyRead(): boolean {
    this.data.easyRead = !this.data.easyRead;
    this.persist();
    this.constructorApplyEasyRead();
    return Boolean(this.data.easyRead);
  }

  public toggleLanguage(): LanguageCode {
    const next: LanguageCode = this.getLanguage() === 'en' ? 'mt' : 'en';
    this.setLanguage(next);
    return next;
  }

  public unlockFoodCard(foodId: string): boolean {
    const list = this.data.unlockedFoodIds ?? [];
    if (list.includes(foodId)) return false;
    list.push(foodId);
    this.data.unlockedFoodIds = list;
    this.persist();
    return true;
  }

  public getUnlockedFoodIds(): string[] {
    return [...(this.data.unlockedFoodIds ?? ['pastizzi', 'hobz_biz_zejt'])];
  }

  public toggleVisitedSite(cardId: string): boolean {
    const list = this.data.visitedSiteIds ?? [];
    const idx = list.indexOf(cardId);
    let visited = false;
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.push(cardId);
      visited = true;
    }
    this.data.visitedSiteIds = list;
    this.persist();
    return visited;
  }

  public isSiteVisited(cardId: string): boolean {
    return (this.data.visitedSiteIds ?? []).includes(cardId);
  }

  public getVisitedSiteIds(): string[] {
    return [...(this.data.visitedSiteIds ?? [])];
  }

  public markRiddleSolved(missionId: number): boolean {
    const list = this.data.solvedRiddleMissionIds ?? [];
    if (list.includes(missionId)) return false;
    list.push(missionId);
    this.data.solvedRiddleMissionIds = list;
    this.persist();
    return true;
  }

  public isRiddleSolved(missionId: number): boolean {
    return (this.data.solvedRiddleMissionIds ?? []).includes(missionId);
  }

  public isMuted(): boolean {
    return this.data.muted;
  }

  public setMuted(muted: boolean): void {
    this.data.muted = muted;
    this.persist();
  }

  public getMissionStars(missionId: number): number {
    return this.data.starsByMission[missionId] ?? 0;
  }

  public recordMissionStars(missionId: number, stars: number): void {
    const prev = this.data.starsByMission[missionId] ?? 0;
    if (stars > prev) {
      this.data.starsByMission[missionId] = Math.min(3, Math.max(0, stars));
    }
    this.persist();
  }

  public unlockCodexCard(cardId: string): boolean {
    if (this.data.unlockedCodexIds.includes(cardId)) {
      return false;
    }
    this.data.unlockedCodexIds.push(cardId);
    this.persist();
    return true;
  }

  public getUnlockedCodexIds(): string[] {
    return [...this.data.unlockedCodexIds];
  }

  public unlockBadge(badgeId: string): boolean {
    if (this.data.unlockedBadgeIds.includes(badgeId)) return false;
    this.data.unlockedBadgeIds.push(badgeId);
    this.persist();
    return true;
  }

  public getUnlockedBadgeIds(): string[] {
    return [...this.data.unlockedBadgeIds];
  }

  public getDailyQuestState(): DailyQuestState {
    const today = getTodayDateKey();
    const quest = getTodaysQuest(today);
    if (!this.data.dailyQuest || this.data.dailyQuest.dateKey !== today) {
      this.data.dailyQuest = {
        dateKey: today,
        questId: quest.id,
        progress: 0,
        completed: false,
      };
      this.persist();
    }
    return { ...this.data.dailyQuest };
  }

  public recordDailyProgress(
    metric: 'pastizzi_baked' | 'walls_built' | 'limestone_gathered',
    amount: number,
  ): boolean {
    const today = getTodayDateKey();
    const quest = getTodaysQuest(today);
    const state = this.getDailyQuestState();
    if (quest.metric !== metric || state.completed) return false;

    const nextProgress = Math.min(quest.target, state.progress + amount);
    const justCompleted = nextProgress >= quest.target;
    this.data.dailyQuest = {
      dateKey: today,
      questId: quest.id,
      progress: nextProgress,
      completed: justCompleted,
    };
    this.persist();
    return justCompleted;
  }

  public getTotalStars(): number {
    return Object.values(this.data.starsByMission).reduce((sum, s) => sum + s, 0);
  }

  public getRelicCount(): { found: number; total: number } {
    const riddleBonus = (this.data.solvedRiddleMissionIds ?? []).length;
    const found = Math.min(
      TOTAL_RELICS,
      this.getTotalStars() + this.data.unlockedCodexIds.length + riddleBonus,
    );
    return { found, total: TOTAL_RELICS };
  }

  public resetAll(): void {
    this.data = createDefaultSave();
    this.persist();
  }
}

export const SaveManager = new SaveManagerService();
