import { z } from 'zod';

// Khi thêm loại phòng hoặc hình vẽ ở frontend/src/data/catalog.js thì thêm vào đây.
export const ROOM_TYPES = ['khach', 'ngu', 'bep', 'wc', 'tho', 'lamviec', 'khac'];
export const SHAPES = ['bed2', 'bed1', 'cabinet', 'box', 'sofa', 'inset', 'stove', 'chair', 'toilet', 'basin', 'round'];

const id = z.string().regex(/^[a-z0-9]{1,20}$/);
const name = z.string().trim().min(1).max(60);
const position = z.number().int().min(-5000).max(5000);
const side = (min: number, max: number) => z.number().int().min(min).max(max);

const color = z.string().regex(/^#[0-9a-f]{6}$/);
const finish = z.object({
  floor: z.enum(['oak', 'walnut', 'tile', 'graytile', 'marble', 'terrazzo']), wall: color,
  ceiling: z.enum(['flat', 'cove', 'wood', 'beams']), ceilingColor: color,
  lamp: z.enum(['panel', 'pendant', 'chandelier', 'spots', 'none']), light: z.enum(['warm', 'neutral', 'cool']),
});

const item = z.object({
  id, name, x: position, y: position, w: side(10, 1000), h: side(10, 1000),
  rot: z.literal([0, 90, 180, 270]), shape: z.enum(SHAPES), flat: z.literal(true).optional(),
  kind: z.string().regex(/^[a-z0-9]{1,20}$/).optional(), product: z.string().regex(/^[a-z0-9-]{1,30}$/).optional(), color: color.optional(),
});
const room = z.object({
  id, name, type: z.enum(ROOM_TYPES), x: position, y: position,
  w: side(1, 5000), h: side(1, 5000), items: z.array(item).max(300), finish: finish.optional(),
});
const opening = z.object({
  id: z.string().regex(/^[a-z0-9|#]{1,80}$/), removed: z.literal(true).optional(),
  wall: z.string().regex(/^[xy]\|[a-z0-9]{1,20}\|[a-z0-9]{1,20}(#\d{1,3})?$/).optional(), pos: z.number().min(0).max(1).optional(),
  kind: z.enum(['door', 'arch', 'window']).optional(), w: side(20, 1000).optional(), h: side(20, 300).optional(), sill: side(0, 300).optional(),
  style: z.enum(['flat', 'panel', 'glass']).optional(), mech: z.enum(['swing', 'slide']).optional(), color: color.optional(),
  flip: z.boolean().optional(), reverse: z.boolean().optional(),
});
const plan = z.object({ w: side(50, 5000), h: side(50, 5000), rooms: z.array(room).max(100), openings: z.array(opening).max(500).optional() });

export const designSchema = z.object({
  name: z.string('Thiếu tên thiết kế').trim().min(1, 'Vui lòng đặt tên thiết kế').max(80, 'Tên tối đa 80 ký tự'),
  plan: z.unknown().transform((value, ctx) => {
    const result = plan.safeParse(value);
    if (result.success) return result.data;
    ctx.addIssue({ code: 'custom', message: `Bản vẽ không hợp lệ (${result.error.issues[0]?.path.join('.') || 'plan'})` });
    return z.NEVER;
  }),
});

export type DesignInput = z.infer<typeof designSchema>;
