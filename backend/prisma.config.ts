import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // "prisma generate" không cần kết nối nên cho phép thiếu địa chỉ.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
