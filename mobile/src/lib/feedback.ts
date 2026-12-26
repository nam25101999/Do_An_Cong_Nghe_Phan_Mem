import * as Haptics from 'expo-haptics';
import { isWeb } from './theme';

// Rung nhẹ thay cho âm thanh của bản web. Máy không có bộ rung thì bỏ qua.
export function buzz(kind: 'right' | 'wrong' | 'tap') {
  if (isWeb) return;
  void (kind === 'tap' ? Haptics.selectionAsync() : Haptics.notificationAsync(kind === 'right' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error)).catch(() => {});
}
