export type Tab = 'park' | 'shop' | 'profile';

export interface NavState {
  tab: Tab;
  /** Открытый экран дерева (поверх вкладок) */
  treeId: number | null;
}

export const TAB_TITLES: Record<Tab, string> = { park: 'Мой парк', shop: 'Магазин', profile: 'Профиль' };
