// Tạo database test và chạy migration, trước khi chạy test.
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const cli = createRequire(import.meta.url).resolve('prisma/build/index.js');
const base = process.env.TEST_DATABASE_URL ?? 'postgresql://app:app@127.0.0.1:5433/brain_arena_test';
const suites = readdirSync(import.meta.dirname).filter(f => f.endsWith('.test.ts') && f !== 'rules.test.ts').map(f => f.split('.')[0]);
await Promise.all(suites.map(name => new Promise((ok, fail) => {
  const p = spawn(process.execPath, [cli, 'migrate', 'deploy'], { env: { ...process.env, DATABASE_URL: `${base}_${name}` } });
  let log = ''; p.stdout.on('data', d => log += d); p.stderr.on('data', d => log += d);
  p.on('exit', code => code ? fail(new Error(`${name}:\n${log}`)) : ok());
})));
