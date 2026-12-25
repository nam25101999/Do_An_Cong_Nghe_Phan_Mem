import { Injectable } from '@nestjs/common';
import { Db } from '../core/db.service.js';
import type { User } from '../generated/prisma/client.js';

@Injectable()
export class AuditService {
  constructor(private readonly db: Db) {}
  async log(admin: User, action: string) { await this.db.auditLog.create({ data: { adminId: admin.id, action: action.slice(0, 200) } }); }
}
