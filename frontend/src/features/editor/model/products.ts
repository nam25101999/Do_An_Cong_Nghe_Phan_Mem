// Danh mục mẫu theo hãng. HÃNG, TÊN MẪU VÀ GIÁ ĐỀU LÀ DỮ LIỆU MINH HỌA, thay bằng dữ liệu thật khi có hợp tác.
import { FURNITURE } from './catalog';
import type { Item, Size } from './types';

export interface Product extends Size { id: string; brand: string; name: string; tall: number; price: number; color: string }

export const BRANDS = ['Mộc Lam', 'Hygga', 'Velora'];

// Mỗi loại: chiều cao (cm), rồi các mẫu [hãng, tên, rộng, sâu, giá nghìn đồng, màu chính]
type Row = [brand: 0 | 1 | 2, name: string, w: number, h: number, price: number, color: string];
const RAW: Record<string, [tall: number, ...Row[]]> = {
  giuong18: [110, [0, 'Sồi An', 180, 200, 12900, '#a9794f'], [1, 'Fjord', 180, 205, 15500, '#8d9499'], [2, 'Aria nhung', 190, 210, 24900, '#3f5a56']],
  giuong12: [100, [0, 'Sồi Nhỏ', 120, 200, 7900, '#a9794f'], [1, 'Lund', 120, 200, 8900, '#b9b2a6']],
  tuao: [220, [0, 'Cánh mở 160', 160, 60, 11500, '#9c6f47'], [1, 'Trắng trơn', 180, 60, 13900, '#ebe8e1'], [2, 'Óc chó cao cấp', 200, 62, 28900, '#5b3d2a']],
  tabdau: [50, [0, 'Hai ngăn', 45, 40, 1490, '#a9794f'], [1, 'Lys', 45, 40, 1690, '#ebe8e1'], [2, 'Noir', 50, 42, 3900, '#5b3d2a']],
  trangdiem: [75, [0, 'Gương tròn', 100, 45, 4500, '#a9794f'], [2, 'Bella', 110, 45, 8900, '#e6d5cb']],
  sofa: [82, [1, 'Oslo', 200, 85, 12900, '#a7a399'], [0, 'Vải bố', 190, 82, 9900, '#c3ad8c'], [2, 'Da Milano', 220, 92, 39900, '#7c4a2d']],
  sapgu: [48, [0, 'Sập truyền thống', 200, 160, 45000, '#5a2f1d']],
  bantra: [42, [0, 'Sồi chữ nhật', 110, 60, 2900, '#a9794f'], [1, 'Nord', 100, 55, 3200, '#d5bd97'], [2, 'Mặt đá', 120, 60, 9900, '#e9e6e1']],
  ketv: [45, [0, 'Kệ dài', 180, 40, 4900, '#a9794f'], [1, 'Linje', 180, 40, 5900, '#ebe8e1'], [2, 'Óc chó', 200, 42, 14900, '#5b3d2a']],
  tuche: [120, [0, 'Tủ chè khảm', 170, 50, 38000, '#5a2f1d']],
  tham: [2, [1, 'Dệt mộc', 230, 160, 2900, '#d9d0c0'], [2, 'Lông ngắn', 240, 170, 7900, '#7f8f95']],
  bepdai: [220, [1, 'Bếp trắng', 240, 60, 32000, '#f0eee9'], [0, 'Bếp gỗ sồi', 240, 60, 28000, '#a9794f'], [2, 'Xanh rêu', 260, 62, 65000, '#4e5f52']],
  tulanh: [180, [1, 'Hai cánh', 70, 70, 13900, '#c4c8ca'], [2, 'Đen kính', 83, 72, 27900, '#2a2d30']],
  banan: [75, [0, 'Sồi 4 ghế', 140, 80, 5900, '#a9794f'], [1, 'Hem', 150, 80, 6900, '#d5bd97'], [2, 'Đá Ceramic', 160, 90, 18900, '#e2dfda']],
  ghe: [85, [0, 'Ghế sồi', 45, 45, 1200, '#a9794f'], [1, 'Ghế đệm xám', 46, 48, 1500, '#8d9499'], [2, 'Ghế nhung', 50, 50, 3900, '#3f5a56']],
  boncau: [78, [1, 'Một khối', 40, 70, 5900, '#ffffff'], [2, 'Thông minh', 42, 70, 24900, '#ffffff']],
  lavabo: [85, [1, 'Tủ trắng', 60, 45, 3900, '#ebe8e1'], [0, 'Tủ gỗ', 70, 48, 5400, '#a9794f']],
  tamdung: [200, [1, 'Kính vuông', 90, 90, 8900, '#dfe3e4']],
  maygiat: [85, [1, 'Cửa trước 9kg', 60, 60, 8900, '#f2f2f0'], [2, 'Xám 10kg', 60, 62, 14900, '#6c7175']],
  bantho: [127, [0, 'Bàn thờ gụ', 175, 60, 22000, '#5a2f1d'], [2, 'Hiện đại', 155, 60, 18000, '#7a4a2c']],
  banlv: [75, [0, 'Sồi 120', 120, 60, 3500, '#a9794f'], [1, 'Trắng', 120, 60, 2900, '#ebe8e1'], [2, 'Giám đốc', 160, 75, 16900, '#5b3d2a']],
  kesach: [190, [0, 'Năm tầng', 100, 30, 3200, '#a9794f'], [1, 'Hylla', 80, 30, 2600, '#ebe8e1']],
  cay: [140, [0, 'Bàng Singapore', 40, 40, 650, '#e7e2d8'], [1, 'Chậu xi măng', 45, 45, 890, '#8f8f8c']],
};

const BY_KIND: Record<string, Product[]> = Object.fromEntries(Object.entries(RAW).map(([kind, [tall, ...rows]]) =>
  [kind, rows.map(([brand, name, w, h, price, color], i) => ({ id: `${kind}-${i + 1}`, brand: BRANDS[brand]!, name, w, h, tall, price: price * 1000, color }))]));

export const productsOf = (kind: string | undefined): Product[] => (kind && BY_KIND[kind]) || [];
export const productOf = (item: Item) => productsOf(item.kind).find(p => p.id === item.product);
export const costOf = (items: Item[]) => items.reduce((sum, i) => sum + (productOf(i)?.price ?? 0), 0);
// Bản vẽ cũ chưa ghi loại đồ thì đoán theo tên.
export const kindOf = (item: Item) => item.kind ?? Object.keys(FURNITURE).find(k => FURNITURE[k]!.name === item.name);
export const lookOf = (item: Item) => {
  const product = productOf(item) ?? productsOf(kindOf(item))[0];
  return { color: item.color ?? product?.color ?? '#b9a88f', tall: product?.tall ?? 75 };
};
