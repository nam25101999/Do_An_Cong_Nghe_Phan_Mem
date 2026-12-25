// Nạp đầu tiên trong các test có database. Mỗi file test dùng một database riêng nên chạy song song được.
import { basename } from 'node:path';

const file = basename(process.argv[1] ?? 'x').split('.')[0];
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = `${process.env.TEST_DATABASE_URL ?? 'postgresql://app:app@127.0.0.1:5433/brain_arena_test'}_${file}`;
process.env.REDIS_URL = '';
