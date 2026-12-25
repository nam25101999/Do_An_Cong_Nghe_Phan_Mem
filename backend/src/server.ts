import { createApp } from './app.js';
import { env } from './config/env.js';
import { createDb } from './lib/prisma.js';

const db = createDb(env.DATABASE_URL);
const server = createApp(db).listen(env.PORT, err => {
  if (err) throw err;
  console.log(`API đang chạy tại http://localhost:${env.PORT}`);
});

function shutdown() {
  server.close(() => void db.$disconnect().finally(() => process.exit(0)));
  server.closeIdleConnections();
  setTimeout(() => process.exit(1), 5000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
