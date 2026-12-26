import { Platform } from 'react-native';

// Bộ màu giống :root trong frontend/src/app/globals.css.
export const color = {
  background: '#070816', deep: '#0d1022', card: '#141831', raised: '#1b2140', border: '#2a3160', input: '#434d86',
  text: '#f6f7ff', muted: '#a9b2d6', white: '#ffffff', ink: '#170d2b', scrim: 'rgba(4, 5, 14, .78)',
  primary: '#8b45ff', neon: '#a66bff', violet: '#c09bff', electric: '#438bff', cyan: '#42d9ff', gold: '#ffc857', good: '#2be0ad', bad: '#ff6480',
} as const;
export type Tone = Exclude<keyof typeof color, 'scrim'>;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 6, md: 10, lg: 14, xl: 18, full: 999 } as const;
export const font = { body: 'BeVietnamPro_400Regular', bold: 'BeVietnamPro_600SemiBold', display: 'SairaCondensed_700Bold', heavy: 'SairaCondensed_800ExtraBold' } as const;
// Pha thêm độ trong suốt vào màu dạng #rrggbb.
export const fade = (hex: string, alpha: number) => hex + Math.round(alpha * 255).toString(16).padStart(2, '0');
export const isWeb = Platform.OS === 'web';
