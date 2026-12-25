import { syncClock } from './clock';

export class ApiError extends Error { constructor(message: string, readonly status: number, readonly field?: string) { super(message); } }

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const { body, method = body === undefined ? 'GET' : 'POST' } = options;
  let res: Response;
  try { res = await fetch(`/api${path}`, { method, headers: body === undefined ? {} : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); }
  catch { throw new ApiError('Không kết nối được máy chủ, bạn kiểm tra mạng rồi thử lại nhé', 0); }
  syncClock(res.headers.get('date'));
  const data = await res.json().catch(() => null) as (T & { message?: string; field?: string }) | null;
  if (!res.ok || !data) throw new ApiError(res.status < 500 && data?.message ? data.message : 'Máy chủ đang gặp lỗi, bạn thử lại sau nhé', res.status, data?.field);
  return data;
}
