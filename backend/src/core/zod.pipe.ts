import { BadRequestException, type PipeTransform } from '@nestjs/common';
import type { z } from 'zod';

export class Zod<S extends z.ZodType> implements PipeTransform<unknown, z.output<S>> {
  constructor(private readonly schema: S) {}
  transform(value: unknown) {
    const result = this.schema.safeParse(value ?? {});
    if (result.success) return result.data;
    const issue = result.error.issues[0];
    throw new BadRequestException({ message: issue?.message ?? 'Dữ liệu không hợp lệ', field: issue?.path.join('.') });
  }
}
