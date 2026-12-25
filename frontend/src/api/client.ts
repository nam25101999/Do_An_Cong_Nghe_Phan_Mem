import type { Plan } from '../features/editor/model/types';

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch { throw new ApiError(0, 'Không kết nối được máy chủ'); }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error ?? 'Máy chủ chưa sẵn sàng, vui lòng thử lại');
  return data as T;
}

export interface User { id: string; email: string; name: string }
export interface DesignSummary { id: string; name: string; createdAt: string; updatedAt: string }
export interface Credentials { email: string; password: string }

export const api = {
  me: () => request<{ user: User | null }>('GET', '/auth/me').then(r => r.user),
  login: (input: Credentials) => request<{ user: User }>('POST', '/auth/login', input).then(r => r.user),
  register: (input: Credentials & { name: string }) => request<{ user: User }>('POST', '/auth/register', input).then(r => r.user),
  logout: () => request<null>('POST', '/auth/logout'),
  listDesigns: () => request<{ designs: DesignSummary[] }>('GET', '/designs').then(r => r.designs),
  getDesign: (id: string) => request<{ design: DesignSummary & { plan: Plan } }>('GET', `/designs/${id}`).then(r => r.design),
  createDesign: (name: string, plan: Plan) => request<{ design: DesignSummary }>('POST', '/designs', { name, plan }).then(r => r.design),
  updateDesign: (id: string, name: string, plan: Plan) => request<{ design: DesignSummary }>('PUT', `/designs/${id}`, { name, plan }).then(r => r.design),
  deleteDesign: (id: string) => request<null>('DELETE', `/designs/${id}`),
};
