import WebApp from '@twa-dev/sdk';
import type {
  ApiError, DevAction, MeDto, ParkDto, PlantRequest, QuestId, RewardResultDto, ShopItemId, TreeDto, WaterResultDto,
} from '@tree/shared';

export class ApiRequestError extends Error {
  constructor(public readonly status: number, public readonly body: ApiError) {
    super(body.message ?? body.error);
  }
}

export interface Api {
  me(): Promise<MeDto>;
  park(): Promise<ParkDto>;
  tree(id: number): Promise<TreeDto>;
  plant(req: PlantRequest): Promise<TreeDto>;
  water(id: number): Promise<WaterResultDto>;
  fertilize(id: number): Promise<WaterResultDto>;
  buy(item: ShopItemId): Promise<RewardResultDto>;
  claimDaily(): Promise<RewardResultDto>;
  claimQuest(id: QuestId): Promise<RewardResultDto>;
  /** Панель разработчика (бета) */
  dev(action: DevAction): Promise<{ ok: true }>;
}

async function request<T>(path: string, init: { method?: 'GET' | 'POST'; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (WebApp.initData) headers.Authorization = `tma ${WebApp.initData}`;
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(path, {
      method: init.method ?? 'GET',
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiRequestError(0, { error: 'internal', message: 'Нет соединения' });
  }
  const body = await res.json().catch(() => ({ error: 'internal' }));
  if (!res.ok) throw new ApiRequestError(res.status, body as ApiError);
  return body as T;
}

export const httpApi: Api = {
  me: () => request('/api/me'),
  park: () => request('/api/park'),
  tree: (id) => request(`/api/trees/${id}`),
  plant: (req) => request('/api/trees', { method: 'POST', body: req }),
  water: (id) => request(`/api/trees/${id}/water`, { method: 'POST' }),
  fertilize: (id) => request(`/api/trees/${id}/fertilize`, { method: 'POST' }),
  buy: (item) => request('/api/shop/buy', { method: 'POST', body: { item } }),
  claimDaily: () => request('/api/daily', { method: 'POST' }),
  claimQuest: (id) => request(`/api/quests/${id}/claim`, { method: 'POST' }),
  dev: (action) => request('/api/dev', { method: 'POST', body: action }),
};
