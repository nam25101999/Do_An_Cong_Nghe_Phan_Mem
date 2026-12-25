// Dữ liệu mẫu: loại phòng, đồ nội thất, mẫu nhà. Kích thước bằng cm.
import type { RoomType, Shape, Size } from './types.js';

export interface RoomKind extends Size { name: string; color: string }
export interface FurnitureKind extends Size { name: string; shape: Shape; rooms: RoomType[]; flat?: true }
export interface Template extends Size { name: string; rooms: [RoomType, x: number, y: number, w: number, h: number][] }

export const ROOM_TYPES: Record<RoomType, RoomKind> = {
  khach:  { name: 'Phòng khách', color: '#f6e7c8', w: 400, h: 400 },
  ngu:    { name: 'Phòng ngủ',   color: '#d9e4f5', w: 350, h: 350 },
  bep:    { name: 'Bếp & ăn',    color: '#f7d9cb', w: 350, h: 300 },
  wc:     { name: 'Nhà vệ sinh', color: '#cfe9e6', w: 200, h: 200 },
  tho:    { name: 'Phòng thờ',   color: '#f3d3d3', w: 250, h: 300 },
  lamviec:{ name: 'Phòng làm việc', color: '#dfe8d0', w: 300, h: 300 },
  khac:   { name: 'Lối đi / khác', color: '#e6e4df', w: 200, h: 200 },
};

// rooms: loại phòng được gợi ý món này lên đầu danh sách.
export const FURNITURE: Record<string, FurnitureKind> = {
  giuong18: { name: 'Giường đôi',     w: 180, h: 200, shape: 'bed2',  rooms: ['ngu'] },
  giuong12: { name: 'Giường đơn',     w: 120, h: 200, shape: 'bed1',  rooms: ['ngu'] },
  tuao:     { name: 'Tủ quần áo',     w: 160, h: 60,  shape: 'cabinet', rooms: ['ngu'] },
  tabdau:   { name: 'Tab đầu giường', w: 45,  h: 40,  shape: 'box',   rooms: ['ngu'] },
  trangdiem:{ name: 'Bàn trang điểm', w: 100, h: 45,  shape: 'box',   rooms: ['ngu'] },
  sofa:     { name: 'Sofa',           w: 200, h: 85,  shape: 'sofa',  rooms: ['khach'] },
  ghebanh:  { name: 'Ghế bành',       w: 82,  h: 99,  shape: 'sofa',  rooms: ['khach', 'ngu'] },
  sapgu:    { name: 'Sập gụ',         w: 200, h: 160, shape: 'inset', rooms: ['khach'] },
  bantra:   { name: 'Bàn trà',        w: 110, h: 60,  shape: 'inset', rooms: ['khach'] },
  ketv:     { name: 'Kệ tivi',        w: 180, h: 40,  shape: 'cabinet', rooms: ['khach', 'ngu'] },
  tuche:    { name: 'Tủ chè',         w: 170, h: 50,  shape: 'cabinet', rooms: ['khach'] },
  tham:     { name: 'Thảm',           w: 230, h: 160, shape: 'inset', rooms: ['khach', 'ngu'], flat: true },
  bepdai:   { name: 'Kệ bếp',         w: 240, h: 60,  shape: 'stove', rooms: ['bep'] },
  tulanh:   { name: 'Tủ lạnh',        w: 70,  h: 70,  shape: 'box',   rooms: ['bep'] },
  banan:    { name: 'Bàn ăn',         w: 140, h: 80,  shape: 'inset', rooms: ['bep'] },
  ghe:      { name: 'Ghế',            w: 45,  h: 45,  shape: 'chair', rooms: ['bep', 'lamviec'] },
  boncau:   { name: 'Bồn cầu',        w: 40,  h: 70,  shape: 'toilet', rooms: ['wc'] },
  lavabo:   { name: 'Lavabo',         w: 60,  h: 45,  shape: 'basin', rooms: ['wc'] },
  tamdung:  { name: 'Khu tắm đứng',   w: 90,  h: 90,  shape: 'inset', rooms: ['wc'] },
  maygiat:  { name: 'Máy giặt',       w: 60,  h: 60,  shape: 'round', rooms: ['wc'] },
  bantho:   { name: 'Bàn thờ',        w: 175, h: 60,  shape: 'inset', rooms: ['tho', 'khach'] },
  banlv:    { name: 'Bàn làm việc',   w: 120, h: 60,  shape: 'box',   rooms: ['lamviec', 'ngu'] },
  kesach:   { name: 'Kệ sách',        w: 100, h: 30,  shape: 'cabinet', rooms: ['lamviec'] },
  cay:      { name: 'Chậu cây',       w: 40,  h: 40,  shape: 'round', rooms: ['khach', 'khac'] },
};

// Mỗi phòng: [loại, x, y, rộng, dài]
export const TEMPLATES: Record<string, Template> = {
  ong:  { name: 'Nhà ống', w: 500, h: 1500, rooms: [
    ['khach', 0, 0, 500, 450], ['bep', 0, 450, 500, 400], ['wc', 0, 850, 200, 250],
    ['khac', 200, 850, 300, 250], ['ngu', 0, 1100, 500, 400]] },
  canho:{ name: 'Căn hộ', w: 800, h: 900, rooms: [
    ['khach', 0, 0, 450, 500], ['bep', 450, 0, 350, 300], ['wc', 450, 300, 350, 200],
    ['ngu', 0, 500, 400, 400], ['ngu', 400, 500, 400, 400]] },
  tro:  { name: 'Phòng trọ', w: 300, h: 600, rooms: [
    ['ngu', 0, 0, 300, 450], ['wc', 0, 450, 140, 150], ['bep', 140, 450, 160, 150]] },
  trong:{ name: 'Tự chia phòng', w: 600, h: 1000, rooms: [] },
};
