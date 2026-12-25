// Chuẩn bị database test rồi chạy API ở chế độ production.
import { execSync, spawn } from 'node:child_process';

const cwd = new URL('../backend/', import.meta.url), run = (command, env) => execSync(command, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
run('npm run db:deploy');
run('npm run seed', { NODE_ENV: 'development' }); // tài khoản demo chỉ được tạo ngoài chế độ production
spawn(process.execPath, ['dist/src/main.js'], { cwd, stdio: 'inherit' }).on('exit', code => process.exit(code ?? 1));
