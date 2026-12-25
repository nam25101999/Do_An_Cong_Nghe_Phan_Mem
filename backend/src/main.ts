import 'reflect-metadata';
import { createApp } from './bootstrap.js';
import { config } from './core/config.js';

const app = await createApp();
await app.listen(config.API_PORT, config.API_HOST);
console.log(`Brain Arena API: http://${config.API_HOST}:${config.API_PORT}/api`);
