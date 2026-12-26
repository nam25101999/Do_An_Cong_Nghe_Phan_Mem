import { syncClock } from './clock';
import { SERVER } from './server';
import { getToken, setToken } from './session';
import type { Me } from './types';

export class ApiError extends Error { constructor(message: string, readonly status: number, readonly field?: string) { super(message); } }

const TIMEOUT = 15_000;
export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const { body, method = body === undefined ? 'GET' : 'POST' } = options, token = getToken();
  if (SERVER === null) throw new ApiError('App chưa có địa chỉ máy chủ. Đặt EXPO_PUBLIC_SERVER_URL rồi đóng gói lại.', 0);
  const abort = new AbortController(), timer = setTimeout(() => abort.abort(), TIMEOUT); // mạng di động có thể treo mà không báo lỗi
  try {
    const res = await fetch(`${SERVER}/api${path}`, {
      method, signal: abort.signal, credentials: 'omit', body: body === undefined ? undefined : JSON.stringify(body),
      headers: { 'x-client': 'mobile', ...(token && { authorization: `Bearer ${token}` }), ...(body !== undefined && { 'content-type': 'application/json' }) },
    });
    syncClock(res.headers.get('date'));
    const data = await res.json().catch(() => null) as (T & { message?: string; field?: string }) | null;
    if (!res.ok || !data) throw new ApiError(res.status < 500 && data?.message ? data.message : 'Máy chủ đang gặp lỗi, bạn thử lại sau nhé', res.status, data?.field);
    return data;
  } catch (e) {
    throw e instanceof ApiError ? e : new ApiError('Không kết nối được máy chủ, bạn kiểm tra mạng rồi thử lại nhé', 0);
  } finally { clearTimeout(timer); }
}
// Đăng nhập, đăng ký, đổi mật khẩu: máy chủ trả token mới, phải lưu xong mới gọi tiếp.
export async function signIn(path: '/auth/login' | '/auth/register' | '/auth/password', body: unknown) {
  const { user, token } = await api<{ user: Me; token: string }>(path, { body });
  await setToken(token);
  return user;
}
