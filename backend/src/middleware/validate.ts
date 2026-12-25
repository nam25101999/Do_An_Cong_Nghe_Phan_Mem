import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { HttpError } from '../utils/http-error.js';

// Thay req.body bằng dữ liệu đã kiểm tra; trường lạ bị loại bỏ.
export const validate = (schema: ZodType): RequestHandler => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) throw new HttpError(400, result.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ');
  req.body = result.data;
  next();
};
