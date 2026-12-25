import type { CeilingType, FloorType, LampType, LightTone, Room, RoomFinish, RoomType } from './types';

export const FLOORS: Record<FloorType, string> = { oak: 'Gỗ sồi', walnut: 'Gỗ óc chó', tile: 'Gạch trắng', graytile: 'Gạch xám', marble: 'Đá cẩm thạch', terrazzo: 'Terrazzo' };
export const CEILINGS: Record<CeilingType, string> = { flat: 'Trần phẳng', cove: 'Giật cấp, đèn hắt', wood: 'Ốp gỗ', beams: 'Dầm gỗ' };
export const LAMPS: Record<LampType, string> = { panel: 'Đèn ốp trần', pendant: 'Đèn thả', chandelier: 'Đèn chùm', spots: 'Đèn âm trần', none: 'Không có đèn' };
export const LIGHTS: Record<LightTone, { name: string; color: string }> = {
  warm: { name: 'Vàng ấm (3000K)', color: '#ffd2a0' }, neutral: { name: 'Trung tính (4000K)', color: '#fff0dc' }, cool: { name: 'Trắng (6000K)', color: '#eaf2ff' },
};
export const WALL_COLORS = ['#f4f1ea', '#ffffff', '#e4dccb', '#cfd6d2', '#b9c7cf', '#d9b8a5', '#8fa08c', '#4b5a63'];
export const ITEM_COLORS = ['#a9794f', '#5b3d2a', '#d5bd97', '#ebe8e1', '#8d9499', '#2a2d30', '#3f5a56', '#7c4a2d', '#a34a3a', '#42597a'];

const DEFAULTS: RoomFinish = { floor: 'oak', wall: '#f4f1ea', ceiling: 'flat', ceilingColor: '#ffffff', lamp: 'panel', light: 'neutral' };
const BY_ROOM: Partial<Record<RoomType, Partial<RoomFinish>>> = {
  khach: { ceiling: 'cove', lamp: 'chandelier', light: 'warm' }, ngu: { lamp: 'pendant', light: 'warm' },
  bep: { floor: 'graytile', lamp: 'spots' }, wc: { floor: 'marble', lamp: 'spots' }, tho: { floor: 'walnut', ceiling: 'wood', light: 'warm' },
};
export const finishOf = (room: Room): RoomFinish => room.finish ?? { ...DEFAULTS, ...BY_ROOM[room.type] };
