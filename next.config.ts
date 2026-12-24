import type { NextConfig } from 'next';
import pkg from './package.json';

const cabecalhosDeSeguranca = [
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
];

const nextConfig: NextConfig = {
  output: 'standalone',
  async headers() {
    return [{ source: '/:path*', headers: cabecalhosDeSeguranca }];
  },
  env: {
    // Usado como `buster` do cache persistido: novo deploy = cache antigo descartado.
    NEXT_PUBLIC_APP_VERSION: process.env.GITHUB_SHA ?? pkg.version,
  },
};

export default nextConfig;
