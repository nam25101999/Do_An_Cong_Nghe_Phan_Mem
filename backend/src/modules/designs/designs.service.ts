import type { Db } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http-error.js';
import type { DesignInput } from './designs.schema.js';

const MAX_DESIGNS = 100;
const summary = { id: true, name: true, createdAt: true, updatedAt: true } as const;
const missing = () => new HttpError(404, 'Không tìm thấy thiết kế này');

// Mọi truy vấn đều lọc theo userId: không ai đọc hay sửa được thiết kế của người khác.
export function createDesignsService(db: Db) {
  return {
    list: (userId: string) => db.design.findMany({ where: { userId }, select: summary, orderBy: { updatedAt: 'desc' } }),
    async get(userId: string, id: string) {
      const design = await db.design.findFirst({ where: { id, userId }, select: { ...summary, plan: true } });
      if (!design) throw missing();
      return design;
    },
    async create(userId: string, { name, plan }: DesignInput) {
      if (await db.design.count({ where: { userId } }) >= MAX_DESIGNS) {
        throw new HttpError(409, `Mỗi tài khoản lưu tối đa ${MAX_DESIGNS} thiết kế`);
      }
      return db.design.create({ data: { userId, name, plan }, select: summary });
    },
    async update(userId: string, id: string, { name, plan }: DesignInput) {
      const [design] = await db.design.updateManyAndReturn({ where: { id, userId }, data: { name, plan }, select: summary });
      if (!design) throw missing();
      return design;
    },
    async remove(userId: string, id: string) {
      const { count } = await db.design.deleteMany({ where: { id, userId } });
      if (!count) throw missing();
    },
  };
}
export type DesignsService = ReturnType<typeof createDesignsService>;
