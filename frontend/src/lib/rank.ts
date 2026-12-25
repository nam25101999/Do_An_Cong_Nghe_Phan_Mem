// Bậc hạng và màu huy hiệu. Mốc điểm giống TIERS trong backend/src/game/scoring.ts, ở đây chỉ để hiển thị.
export const TIERS = [
  { name: 'Đồng', min: 0, light: '#e8ab7c', dark: '#8a4f2c' }, { name: 'Bạc', min: 1100, light: '#e6ecff', dark: '#6d7aa6' }, { name: 'Vàng', min: 1250, light: '#ffe08f', dark: '#b97a14' },
  { name: 'Bạch Kim', min: 1400, light: '#a8f5ea', dark: '#23868b' }, { name: 'Kim Cương', min: 1600, light: '#a9d2ff', dark: '#2c62d8' }, { name: 'Cao Thủ', min: 1800, light: '#e3c8ff', dark: '#7a2be0' },
] as const;
export const tierIndex = (name: string) => Math.max(0, TIERS.findIndex(t => t.name === name));
