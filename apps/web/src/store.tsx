/**
 * Общее состояние приложения: парк и профиль. Экраны читают отсюда, а не грузят каждый сам —
 * так полив на экране дерева сразу отражается в парке и в шапке.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  DevAction, MeDto, ParkDto, PlantRequest, QuestId, RewardResultDto, ShopItemId, TreeDto, WaterResultDto,
} from '@tree/shared';
import { api, ApiRequestError } from './api';

interface Store {
  park: ParkDto | null;
  me: MeDto | null;
  error: string | null;
  /** Серверное время минус локальное, мс */
  skew: number;
  refresh: () => Promise<void>;
  plant: (req: PlantRequest) => Promise<TreeDto>;
  water: (id: number) => Promise<WaterResultDto>;
  fertilize: (id: number) => Promise<WaterResultDto>;
  buy: (item: ShopItemId) => Promise<RewardResultDto>;
  claimDaily: () => Promise<RewardResultDto>;
  claimQuest: (id: QuestId) => Promise<RewardResultDto>;
  reloadTree: (id: number) => Promise<void>;
  /** Панель разработчика: выполнить действие и перечитать всё */
  dev: (action: DevAction) => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function errorText(e: unknown): string {
  if (e instanceof ApiRequestError) {
    if (e.status === 401) return 'Откройте приложение через Telegram-бота';
    if (e.status === 0) return 'Нет соединения с сервером';
    if (e.body.message) return e.body.message;
  }
  return 'Что-то пошло не так';
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [park, setPark] = useState<ParkDto | null>(null);
  const [me, setMe] = useState<MeDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [skew, setSkew] = useState(0);

  const upsertTree = useCallback((t: TreeDto) => {
    setPark((p) => p && { ...p, trees: [...p.trees.filter((x) => x.id !== t.id), t].sort((a, b) => a.slotIndex - b.slotIndex) });
    setSkew(new Date(t.serverTime).getTime() - Date.now());
  }, []);

  const refreshMe = useCallback(() => api.me().then(setMe).catch(() => {}), []);

  const refresh = useCallback(async () => {
    try {
      const [p, m] = await Promise.all([api.park(), api.me()]);
      setPark(p);
      setMe(m);
      setSkew(new Date(p.serverTime).getTime() - Date.now());
      setError(null);
    } catch (e) {
      setError(errorText(e));
    }
  }, []);

  useEffect(() => {
    refresh();
    // Вернулись в приложение — обновим воду/таймеры
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    // Деревья приносят монеты сами — раз в 30 с подтягиваем баланс и состояние парка
    const id = setInterval(() => document.visibilityState === 'visible' && refresh(), 30_000);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(id);
    };
  }, [refresh]);

  const value = useMemo<Store>(() => ({
    park, me, error, skew, refresh,
    plant: async (req) => {
      const t = await api.plant(req);
      upsertTree(t);
      refreshMe();
      return t;
    },
    water: async (id) => {
      try {
        const t = await api.water(id);
        upsertTree(t);
        refreshMe();
        return t;
      } catch (e) {
        if (e instanceof ApiRequestError && e.status === 429) api.tree(id).then(upsertTree).catch(() => {});
        throw e;
      }
    },
    fertilize: async (id) => {
      try {
        const t = await api.fertilize(id);
        upsertTree(t);
        refreshMe();
        return t;
      } catch (e) {
        if (e instanceof ApiRequestError && e.status === 429) api.tree(id).then(upsertTree).catch(() => {});
        throw e;
      }
    },
    buy: async (item) => {
      const r = await api.buy(item);
      setMe(r.me);
      return r;
    },
    claimDaily: async () => {
      const r = await api.claimDaily();
      setMe(r.me);
      return r;
    },
    claimQuest: async (id) => {
      const r = await api.claimQuest(id);
      setMe(r.me);
      return r;
    },
    reloadTree: async (id) => {
      upsertTree(await api.tree(id));
    },
    dev: async (action) => {
      await api.dev(action);
      await refresh();
    },
  }), [park, me, error, skew, refresh, upsertTree, refreshMe]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}
