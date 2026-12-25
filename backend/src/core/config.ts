import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().default(4000),
  API_HOST: z.string().default('127.0.0.1'),
  WEB_ORIGIN: z.string().default('http://localhost:5173').transform(v => v.split(',').map(s => s.trim())),
  DATABASE_URL: z.string().min(1, 'Thiếu DATABASE_URL, hãy sao chép .env.example thành .env'),
  REDIS_URL: z.string().optional().transform(v => v || undefined),
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),
});
export const config = schema.parse(process.env);
