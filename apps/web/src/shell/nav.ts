export type Tab = 'park' | 'quests' | 'shop' | 'profile';

export interface NavState {
  tab: Tab;
  /** Открытый экран дерева (поверх вкладок) */
  treeId: number | null;
}

export const TAB_ORDER: Tab[] = ['park', 'quests', 'shop', 'profile'];

export const TAB_TITLES: Record<Tab, string> = { park: 'Мой сад', quests: 'Задания', shop: 'Лавка', profile: 'Профиль' };
