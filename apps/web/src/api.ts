import WebApp from '@twa-dev/sdk';
import type { ApiError, TreeDto } from '@tree/shared';

export class ApiRequestError extends Error {
  constructor(public status: number, public body: ApiError) {
    super(body.error);
  }
}

async function request<T>(path: string, method: 'GET' | 'POST' = 'GET'): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: WebApp.initData ? { Authorization: `tma ${WebApp.initData}` } : {},
  });
  const body = await res.json();
  if (!res.ok) throw new ApiRequestError(res.status, body as ApiError);
  return body as T;
}

export const api = {
  getTree: () => request<TreeDto>('/api/tree'),
  water: () => request<TreeDto>('/api/tree/water', 'POST'),
};
