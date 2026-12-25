import type { NextConfig } from 'next';

const api = process.env.API_URL ?? 'http://127.0.0.1:4000';
const config: NextConfig = {
  distDir: process.env.NEXT_DIST ?? '.next',
  poweredByHeader: false,
  devIndicators: false,
  allowedDevOrigins: ['127.0.0.1'],
  // Trình duyệt chỉ nói chuyện với một địa chỉ; Next chuyển tiếp API và Socket.IO sang NestJS.
  rewrites: async () => [{ source: '/api/:path*', destination: `${api}/api/:path*` }],
  headers: async () => [{ source: '/:path*', headers: [
    { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  ] }],
};
export default config;
