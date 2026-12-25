// Dựng bản production của trang web rồi chạy. Nếu máy chủ tắt giữa chừng thì ghi lại mã thoát để biết nguyên nhân.
import { execSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const cwd = new URL('../frontend/', import.meta.url), next = createRequire(cwd).resolve('next/dist/bin/next');
execSync('npm run build', { cwd, stdio: 'inherit' });
spawn(process.execPath, [next, 'start', '-p', process.argv[2]], { cwd, stdio: 'inherit' }).on('exit', (code, signal) => {
  console.error(`Máy chủ web đã tắt lúc ${new Date().toISOString()}, mã thoát ${code}, tín hiệu ${signal}`);
  process.exit(code ?? 1);
});
