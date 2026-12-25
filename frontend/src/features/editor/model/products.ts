// Danh mục mẫu theo hãng. HÃNG, TÊN MẪU VÀ GIÁ ĐỀU LÀ DỮ LIỆU MINH HỌA, thay bằng dữ liệu thật khi có hợp tác.
import { FURNITURE } from './catalog';
import type { Item, Size } from './types';

// Mẫu 3D chi tiết trong public/models (nguồn: public/models/CREDITS.md). turn: độ cần xoay để mặt trước hướng đúng.
export interface DetailedLook { id: string; turn: number }
export const modelUrl = (id: string) => `/models/${id}.glb`;
export const thumbUrl = (id: string) => `/models/${id}.webp`;

export interface Product extends Size { id: string; look?: DetailedLook; brand: string; name: string; tall: number; price: number; color: string }

export const BRANDS = ['Mộc Lam', 'Hygga', 'Velora'];

// Mỗi loại: chiều cao (cm), rồi các mẫu [hãng, tên, rộng, sâu, giá nghìn đồng, màu chính, mẫu 3D chi tiết, cao riêng, xoay].
// Mã mẫu tính theo thứ tự nên mẫu mới phải thêm vào CUỐI hàng, nếu không thiết kế đã lưu sẽ đổi mẫu.
type Row = [brand: 0 | 1 | 2, name: string, w: number, h: number, price: number, color: string, model?: string, tall?: number, turn?: number];
const RAW: Record<string, [tall: number, ...Row[]]> = {
  giuong18: [110, [0, 'Sồi An', 180, 200, 12900, '#a9794f'], [1, 'Fjord', 180, 205, 15500, '#8d9499'], [2, 'Aria nhung', 190, 210, 24900, '#3f5a56'],
    [0, 'Gỗ chạm Gothic', 149, 204, 32000, '#4a2c1c', 'gothicbed-01', 153]],
  giuong12: [100, [0, 'Sồi Nhỏ', 120, 200, 7900, '#a9794f'], [1, 'Lund', 120, 200, 8900, '#b9b2a6']],
  tuao: [220, [0, 'Cánh mở 160', 160, 60, 11500, '#9c6f47'], [1, 'Trắng trơn', 180, 60, 13900, '#ebe8e1'], [2, 'Óc chó cao cấp', 200, 62, 28900, '#5b3d2a']],
  tabdau: [50, [0, 'Hai ngăn', 45, 40, 1490, '#a9794f'], [1, 'Lys', 45, 40, 1690, '#ebe8e1'], [2, 'Noir', 50, 42, 3900, '#5b3d2a'],
    [1, 'Sồi ba tầng', 55, 45, 1900, '#c0935d', 'side-table-01', 55]],
  trangdiem: [75, [0, 'Gương tròn', 100, 45, 4500, '#a9794f'], [2, 'Bella', 110, 45, 8900, '#e6d5cb']],
  sofa: [82, [1, 'Oslo', 200, 85, 12900, '#a7a399'], [0, 'Vải bố', 190, 82, 9900, '#c3ad8c'], [2, 'Da Milano', 220, 92, 39900, '#7c4a2d'],
    [2, 'Da Chester', 180, 82, 42000, '#2b2a29', 'sofa-02', 71],
    [1, 'Cổ điển Pháp', 157, 66, 26900, '#b5a797', 'sofa-01', 80],
    [2, 'Hoàng gia', 273, 93, 68000, '#8a6a4a', 'sofa-03', 112],
    [0, 'Trường kỷ gỗ', 229, 97, 24500, '#6b3a22', 'chinese-sofa', 86]],
  ghebanh: [100, [1, 'Khung gỗ đệm da', 82, 99, 8900, '#262524', 'modern-arm-chair-01', 102],
    [2, 'Lounge xoay', 100, 119, 27900, '#6a3f2a', 'mid-century-lounge-chair', 117],
    [1, 'Bành cổ điển', 85, 77, 11900, '#a29e99', 'armchair-01', 106],
    [0, 'Ghế bập bênh', 71, 83, 5900, '#5a2f1d', 'rockingchair-01', 100],
    [2, 'Đôn da', 88, 62, 6500, '#33302e', 'ottoman-01', 62]],
  sapgu: [48, [0, 'Sập truyền thống', 200, 160, 45000, '#5a2f1d']],
  bantra: [42, [0, 'Sồi chữ nhật', 110, 60, 2900, '#a9794f'], [1, 'Nord', 100, 55, 3200, '#d5bd97'], [2, 'Mặt đá', 120, 60, 9900, '#e9e6e1'],
    [1, 'Chân cong', 120, 60, 4900, '#b98a55', 'modern-coffee-table-01', 39, 90],
    [2, 'Tròn mặt trắng', 120, 120, 7900, '#c9ccd2', 'coffee-table-round-01', 46],
    [0, 'Bàn trà vuông gụ', 84, 84, 8500, '#6b3a22', 'chinese-tea-table', 50]],
  ketv: [45, [0, 'Kệ dài', 180, 40, 4900, '#a9794f'], [1, 'Linje', 180, 40, 5900, '#ebe8e1'], [2, 'Óc chó', 200, 42, 14900, '#5b3d2a'],
    [1, 'Nan gỗ 244', 244, 52, 12900, '#8a6540', 'modern-wooden-cabinet', 68]],
  tuche: [120, [0, 'Tủ chè khảm', 170, 50, 38000, '#5a2f1d'],
    [0, 'Tủ kính vòm', 202, 67, 46000, '#5a2f1d', 'vintage-cabinet-01', 223]],
  tham: [2, [1, 'Dệt mộc', 230, 160, 2900, '#d9d0c0'], [2, 'Lông ngắn', 240, 170, 7900, '#7f8f95']],
  bepdai: [220, [1, 'Bếp trắng', 240, 60, 32000, '#f0eee9'], [0, 'Bếp gỗ sồi', 240, 60, 28000, '#a9794f'], [2, 'Xanh rêu', 260, 62, 65000, '#4e5f52']],
  tulanh: [180, [1, 'Hai cánh', 70, 70, 13900, '#c4c8ca'], [2, 'Đen kính', 83, 72, 27900, '#2a2d30']],
  banan: [75, [0, 'Sồi 4 ghế', 140, 80, 5900, '#a9794f'], [1, 'Hem', 150, 80, 6900, '#d5bd97'], [2, 'Đá Ceramic', 160, 90, 18900, '#e2dfda'],
    [0, 'Bàn tròn gỗ gụ', 110, 110, 9800, '#5a2f1d', 'round-wooden-table-01', 78],
    [1, 'Gỗ gọn 113', 113, 71, 3900, '#a8683a', 'wooden-table-02', 78]],
  ghe: [85, [0, 'Ghế sồi', 45, 45, 1200, '#a9794f'], [1, 'Ghế đệm xám', 46, 48, 1500, '#8d9499'], [2, 'Ghế nhung', 50, 50, 3900, '#3f5a56'],
    [2, 'Da chần nút', 44, 58, 4500, '#3f2d25', 'dining-chair-02', 97],
    [1, 'Gỗ sơn trắng', 43, 54, 1300, '#e8e6e1', 'painted-wooden-chair-01', 96]],
  boncau: [78, [1, 'Một khối', 40, 70, 5900, '#ffffff'], [2, 'Thông minh', 42, 70, 24900, '#ffffff']],
  lavabo: [85, [1, 'Tủ trắng', 60, 45, 3900, '#ebe8e1'], [0, 'Tủ gỗ', 70, 48, 5400, '#a9794f']],
  tamdung: [200, [1, 'Kính vuông', 90, 90, 8900, '#dfe3e4']],
  maygiat: [85, [1, 'Cửa trước 9kg', 60, 60, 8900, '#f2f2f0'], [2, 'Xám 10kg', 60, 62, 14900, '#6c7175']],
  bantho: [127, [0, 'Bàn thờ gụ', 175, 60, 22000, '#5a2f1d'], [2, 'Hiện đại', 155, 60, 18000, '#7a4a2c']],
  banlv: [75, [0, 'Sồi 120', 120, 60, 3500, '#a9794f'], [1, 'Trắng', 120, 60, 2900, '#ebe8e1'], [2, 'Giám đốc', 160, 75, 16900, '#5b3d2a'],
    [2, 'Bàn thép văn phòng', 200, 95, 8900, '#7d8185', 'metal-office-desk', 79]],
  kesach: [190, [0, 'Năm tầng', 100, 30, 3200, '#a9794f'], [1, 'Hylla', 80, 30, 2600, '#ebe8e1'],
    [1, 'Kệ ô vuông', 108, 37, 3600, '#c9a271', 'wooden-display-shelves-01', 156, 90],
    [0, 'Kệ khung thép', 110, 50, 4200, '#c39a63', 'steel-frame-shelves-01', 214],
    [1, 'Kệ kèm ngăn kéo', 114, 49, 6900, '#c39a63', 'drawer-cabinet', 188],
    [0, 'Tủ kệ Á Đông', 92, 40, 15900, '#6b3a22', 'chinese-cabinet', 210]],
  cay: [140, [0, 'Bàng Singapore', 40, 40, 650, '#e7e2d8'], [1, 'Chậu xi măng', 45, 45, 890, '#8f8f8c'],
    [0, 'Trầu bà chậu đất', 70, 66, 450, '#b5653f', 'potted-plant-02', 84],
    [1, 'Cây leo chậu đất', 59, 63, 790, '#b5653f', 'potted-plant-01', 134]],
};

const BY_KIND: Record<string, Product[]> = Object.fromEntries(Object.entries(RAW).map(([kind, [tall, ...rows]]) =>
  [kind, rows.map(([brand, name, w, h, price, color, model, own, turn = 0], i): Product =>
    ({ id: `${kind}-${i + 1}`, brand: BRANDS[brand]!, name, w, h, tall: own ?? tall, price: price * 1000, color, ...(model && { look: { id: model, turn } }) }))]));
// Mẫu chi tiết đứng trước để được gợi ý đầu tiên.
const SORTED: Record<string, Product[]> = Object.fromEntries(Object.entries(BY_KIND).map(([kind, list]) => [kind, [...list].sort((a, b) => Number(!!b.look) - Number(!!a.look))]));

export const productsOf = (kind: string | undefined): Product[] => (kind && SORTED[kind]) || [];
export const productOf = (item: Item) => productsOf(item.kind).find(p => p.id === item.product);
export const costOf = (items: Item[]) => items.reduce((sum, i) => sum + (productOf(i)?.price ?? 0), 0);
// Bản vẽ cũ chưa ghi loại đồ thì đoán theo tên.
export const kindOf = (item: Item) => item.kind ?? Object.keys(FURNITURE).find(k => FURNITURE[k]!.name === item.name);
export const lookOf = (item: Item) => {
  const product = productOf(item) ?? BY_KIND[kindOf(item) ?? '']?.[0];
  return { color: item.color ?? product?.color ?? '#b9a88f', tall: product?.tall ?? 75, detailed: product?.look };
};
