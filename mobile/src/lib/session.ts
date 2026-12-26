import * as SecureStore from 'expo-secure-store';
import { isWeb } from './theme';

const KEY = 'ba_session';
let token: string | null = null;

// Token nằm trong kho bảo mật của máy (Keychain, Keystore). Bản xem thử trên trình duyệt chỉ giữ trong bộ nhớ.
export async function loadToken() {
  if (isWeb) return;
  try { token = await SecureStore.getItemAsync(KEY); } catch { token = null; /* kho hỏng (ví dụ sau khi khôi phục máy) thì đăng nhập lại */ }
}
export const getToken = () => token;
export async function setToken(next: string | null) {
  token = next;
  if (isWeb) return;
  try { await (next ? SecureStore.setItemAsync(KEY, next) : SecureStore.deleteItemAsync(KEY)); } catch { /* vẫn dùng được đến khi tắt app */ }
}
