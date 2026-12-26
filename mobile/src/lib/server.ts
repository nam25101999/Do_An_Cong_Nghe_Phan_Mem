import Constants from 'expo-constants';
import { isWeb } from './theme';

// Lúc phát triển, điện thoại tải app từ máy tính nào thì gọi luôn trang web (cổng 5173) trên máy đó.
// Next chuyển tiếp /api và Socket.IO, nên máy chủ NestJS không phải mở ra mạng.
function find() {
  const set = process.env.EXPO_PUBLIC_SERVER_URL?.trim().replace(/\/+$/, '');
  if (set) return set;
  if (isWeb) return ''; // bản xem thử trên trình duyệt: cùng địa chỉ với trang
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:5173` : null;
}
export const SERVER = find();
