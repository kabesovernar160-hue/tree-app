import { httpApi, type Api } from './client';
import { mockApi } from './mock';

export { ApiRequestError, type Api } from './client';

/** Единственная точка входа во все запросы. VITE_MOCK=1 — работа без бэкенда. */
export const api: Api = import.meta.env.VITE_MOCK === '1' ? mockApi : httpApi;
