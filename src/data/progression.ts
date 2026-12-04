export type DoctrineId = 'master_masons' | 'fast_pastizzi' | 'sea_wolves';

export interface DoctrineDefinition {
  id: DoctrineId;
  name: string;
  bonusText: string;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface DailyQuestDefinition {
  id: string;
  title: string;
  metric: 'pastizzi_baked' | 'walls_built' | 'limestone_gathered';
  target: number;
}

export const MALTESE_DOCTRINES: DoctrineDefinition[] = [
  {
    id: 'master_masons',
    name: 'Master Masons',
    bonusText: '-20% Limestone cost on buildings & temple blocks',
  },
  {
    id: 'fast_pastizzi',
    name: 'Pastizzi Express',
    bonusText: '+50% bakery speed aura & +10 Provisions per bake',
  },
  {
    id: 'sea_wolves',
    name: 'Luzzu Navigators',
    bonusText: '+35% Luzzu speed & +5 Provisions per fish catch',
  },
];

export const MALTESE_BADGES: BadgeDefinition[] = [
  {
    id: 'first_temple',
    title: 'Temple Raiser',
    description: 'Complete the Megalithic Temple Complex in Mission 1.',
    icon: '🏛️',
  },
  {
    id: 'master_baker',
    title: 'Master Baker',
    description: 'Bake 8 batches of Pastizzi in a single mission.',
    icon: '🥐',
  },
  {
    id: 'stone_baron',
    title: 'Quarry Master',
    description: 'Gather 120+ Globigerina Limestone in one mission.',
    icon: '🪨',
  },
  {
    id: 'luzzu_captain',
    title: 'Luzzu Captain',
    description: 'Gather fish provisions using a Maltese Luzzu.',
    icon: '⛵',
  },
  {
    id: 'grand_master',
    title: 'Grand Master',
    description: 'Complete a mission in Grand Master Challenge mode.',
    icon: '👑',
  },
  {
    id: 'historian_scholar',
    title: 'Master Historian',
    description: 'Solve a Maltese Historical Relic Riddle after a mission.',
    icon: '🧠',
  },
  {
    id: 'water_keeper',
    title: 'Keeper of Il-Bir',
    description: 'Build a Bir cistern to store precious rainwater for Malta.',
    icon: '💧',
  },
];

export const DAILY_QUEST_POOL: DailyQuestDefinition[] = [
  {
    id: 'daily_pastizzi',
    title: 'Pastizzi Baker: Bake 4 batches of Pastizzi today',
    metric: 'pastizzi_baked',
    target: 4,
  },
  {
    id: 'daily_walls',
    title: 'Limestone Mason: Build 2 Ħajt tas-Sejjieħ walls today',
    metric: 'walls_built',
    target: 2,
  },
  {
    id: 'daily_limestone',
    title: 'Quarry Challenge: Gather 64 Globigerina Limestone today',
    metric: 'limestone_gathered',
    target: 64,
  },
];

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodaysQuest(dateKey = getTodayDateKey()): DailyQuestDefinition {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return DAILY_QUEST_POOL[hash % DAILY_QUEST_POOL.length];
}
