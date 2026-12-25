// Mọi kích thước và tọa độ tính bằng cm.
export type RoomType = 'khach' | 'ngu' | 'bep' | 'wc' | 'tho' | 'lamviec' | 'khac';
export type Shape = 'bed2' | 'bed1' | 'cabinet' | 'box' | 'sofa' | 'inset' | 'stove' | 'chair' | 'toilet' | 'basin' | 'round';
export type Rotation = 0 | 90 | 180 | 270;

export interface Size { w: number; h: number }
export interface Point { x: number; y: number }
export type Rect = Size & Point;

// x, y là góc trên bên trái của phần sàn món đồ chiếm, tính từ góc phòng.
// kind: loại đồ trong catalog.ts. product: mẫu của hãng trong products.ts. color: màu tự chọn, đè lên màu của mẫu.
export interface Item extends Rect { id: string; name: string; rot: Rotation; shape: Shape; flat?: true; kind?: string; product?: string; color?: string }

export type FloorType = 'oak' | 'walnut' | 'tile' | 'graytile' | 'marble' | 'terrazzo';
export type CeilingType = 'flat' | 'cove' | 'wood' | 'beams';
export type LampType = 'panel' | 'pendant' | 'chandelier' | 'spots' | 'none';
export type LightTone = 'warm' | 'neutral' | 'cool';
export interface RoomFinish { floor: FloorType; wall: string; ceiling: CeilingType; ceilingColor: string; lamp: LampType; light: LightTone }
export interface Room extends Rect { id: string; name: string; type: RoomType; items: Item[]; finish?: RoomFinish }

export type OpeningKind = 'door' | 'arch' | 'window';
export type LeafStyle = 'flat' | 'panel' | 'glass';
export type Mechanism = 'swing' | 'slide';
// Cửa được tự đặt theo các phòng (walls.ts); ở đây chỉ ghi những gì người dùng sửa hoặc thêm.
export interface OpeningEdit {
  id: string; removed?: true;
  wall?: string; pos?: number;              // bức tường và vị trí tâm cửa trên tường, từ 0 đến 1
  kind?: OpeningKind; w?: number; h?: number; sill?: number;
  style?: LeafStyle; mech?: Mechanism; color?: string;
  flip?: boolean; reverse?: boolean;        // đổi bên bản lề, đổi hướng mở
}
export interface Plan extends Size { rooms: Room[]; openings?: OpeningEdit[] }
export type Entity = Room | Item;
