import type {
  HealthResponse,
  StatsResponse,
  QueryRequest,
  QueryResponse,
  PinRequest,
  PinnedChart,
} from '../types';

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () =>
    apiFetch<HealthResponse>('/api/health'),

  stats: () =>
    apiFetch<StatsResponse>('/api/stats'),

  system: () =>
    apiFetch<any>('/api/system'),

  query: (body: QueryRequest) =>
    apiFetch<QueryResponse>('/api/query', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  sql: (query: string) =>
    apiFetch<{ data: any[]; columns?: string[]; error?: string }>('/api/sql', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  pin: (body: PinRequest) =>
    apiFetch<{ status: string; message: string }>('/api/pin', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  pinned: () =>
    apiFetch<PinnedChart[]>('/api/pinned'),

  unpin: (id: number) =>
    apiFetch<{ status: string }>(`/api/pin/${id}`, { method: 'DELETE' }),

  network: () =>
    apiFetch<{ nodes: any[]; links: any[] }>('/api/network'),

  getActorConfig: () =>
    apiFetch<Record<string, any>>('/api/settings/actor-config'),

  updateActorConfig: (config: Record<string, any>) =>
    apiFetch<{ status: string }>('/api/settings/actor-config', {
      method: 'PUT',
      body: JSON.stringify(config),
    }),

  getPrompt: () =>
    apiFetch<{ prompt: string }>('/api/settings/prompt'),

  updatePrompt: (prompt: string) =>
    apiFetch<{ status: string }>('/api/settings/prompt', {
      method: 'PUT',
      body: JSON.stringify({ prompt }),
    }),

  getModels: () =>
    apiFetch<{ current: string; available: string[] }>('/api/settings/models'),

  switchModel: (model: string) =>
    apiFetch<{ status: string; model: string }>('/api/settings/model', {
      method: 'PUT',
      body: JSON.stringify({ model }),
    }),

  queryHistory: () =>
    apiFetch<any[]>('/api/query-history'),

  backfill: () =>
    apiFetch<{ status: string; message: string }>('/api/settings/backfill', {
      method: 'POST',
    }),

  getUpdateInterval: () =>
    apiFetch<{ minutes: number }>('/api/settings/update-interval'),

  setUpdateInterval: (minutes: number) =>
    apiFetch<{ status: string }>('/api/settings/update-interval', {
      method: 'PUT',
      body: JSON.stringify({ minutes }),
    }),
};
