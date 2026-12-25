import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

// Thiếu hoặc sai cấu hình thì dừng ngay lúc khởi động.
// API_PORT được ưu tiên vì công cụ khác hay đặt sẵn PORT; nơi triển khai thường chỉ cấp PORT.
export const env = schema.parse({ ...process.env, PORT: process.env.API_PORT ?? process.env.PORT });
export const isProduction = env.NODE_ENV === 'production';
