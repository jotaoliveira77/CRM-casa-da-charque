import type { NextConfig } from 'next';

/**
 * O navegador chama sempre /api/... no mesmo endereço do front, e o Next repassa para a API.
 * Assim o cookie de sessão fica no mesmo domínio e não é preciso configurar CORS.
 * API_URL é lido no build (no Docker, vem como build arg; na Vercel, das variáveis do projeto).
 */
const API_URL = process.env.API_URL ?? 'http://localhost:3333';

// Na Vercel, sem API_URL o front apontaria para localhost e nenhum login funcionaria.
if (process.env.VERCEL && !process.env.API_URL) {
  throw new Error('Defina API_URL (endereço da API, ex.: https://crm-casa-da-charque-api.vercel.app) nas variáveis do projeto na Vercel.');
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // standalone é para a imagem Docker; a Vercel faz o próprio empacotamento.
  output: process.env.VERCEL ? undefined : 'standalone',
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
