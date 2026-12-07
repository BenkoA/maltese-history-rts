import type { DoctrineId } from '../data/progression';

export type ResourceType = 'limestone' | 'provisions' | 'timber';

export type DifficultyMode = 'explorer' | 'commander';

export type LanguageCode = 'en' | 'mt';

export type TileKind = 'grass' | 'sand' | 'cliff' | 'water' | 'temple_pad' | 'plateau';

export type UnitKind = 'builder' | 'luzzu' | 'militia' | 'raider' | 'convoy';

export type BuildingKind =
  | 'camp'
  | 'pastizzerija'
  | 'rubble_wall'
  | 'torri'
  | 'bir'
  | 'megalith_temple'
  | 'melite_citadel';

export type ResourceNodeKind =
  | 'quarry'
  | 'olive_tree'
  | 'fish_shoal'
  | 'survivor_raft'
  | 'salini'
  | 'frawli'
  | 'patata';

export interface ResourceCost {
  limestone: number;
  provisions: number;
  timber: number;
}

export interface ResourceBag {
  limestone: number;
  provisions: number;
  timber: number;
}

export interface CodexCard {
  id: string;
  title: string;
  malteseTerm: string;
  era: string;
  siteTag: string;
  summary: string;
  didYouKnow: string;
  visitPrompt?: string;
}

export interface MissionRiddle {
  question: string;
  options: [string, string];
  correctIndex: 0 | 1;
  explanation: string;
}

export interface MissionVocabChip {
  mt: string;
  en: string;
}

export interface MissionMetadata {
  id: number;
  chapterNumber?: number;
  title: string;
  titleMt?: string;
  era: string;
  location: string;
  isFree: boolean;
  mapPin: { xRatio: number; yRatio: number; island: 'malta' | 'gozo' | 'comino' };
  shortHook: string;
  shortHookMt?: string;
  guideName?: string;
  guideGreeting?: string;
  guideGreetingMt?: string;
  guidePortrait?: string;
  vocab?: MissionVocabChip[];
  riddle?: MissionRiddle;
  starLabels: [string, string, string];
  codexIds: string[];
}

export interface SavedUnitState {
  id: string;
  kind: UnitKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export interface SavedBuildingState {
  id: string;
  kind: BuildingKind;
  tx: number;
  ty: number;
  hp: number;
  maxHp: number;
  progress: number; // 0..100
}

export interface SavedNodeState {
  id: string;
  kind: ResourceNodeKind;
  tx: number;
  ty: number;
  remaining: number;
  maxRemaining?: number;
}

export interface ActiveMissionSnapshot {
  missionId: number;
  difficulty: DifficultyMode;
  doctrine?: DoctrineId;
  grandMaster?: boolean;
  elapsedSeconds: number;
  resources: ResourceBag;
  pastizziBaked: number;
  templeProgress: number; // 0..100
  luzzuDamaged: boolean;
  onboardingCompleted: boolean;
  stats?: {
    limestoneGathered: number;
    timberGathered: number;
    provisionsGathered: number;
    structuresBuilt: number;
  };
  units: SavedUnitState[];
  buildings: SavedBuildingState[];
  nodes: SavedNodeState[];
  savedAt: number;
}

export interface DailyQuestState {
  dateKey: string;
  questId: string;
  progress: number;
  completed: boolean;
}

export interface CampaignSaveData {
  version: number;
  difficulty: DifficultyMode;
  language?: LanguageCode;
  easyRead?: boolean;
  muted: boolean;
  starsByMission: Record<number, number>;
  unlockedCodexIds: string[];
  unlockedBadgeIds: string[];
  unlockedFoodIds?: string[];
  visitedSiteIds?: string[];
  solvedRiddleMissionIds?: number[];
  dailyQuest: DailyQuestState | null;
  activeMission: ActiveMissionSnapshot | null;
}
