/**
 * Função da Vercel que atende toda a API. O vercel.json reescreve qualquer caminho para cá,
 * e o Fastify recebe a URL original (/api/clientes, /api/auth/login, ...).
 * Importa o código já compilado por `tsc` (pasta dist/), gerado no build.
 */
import { criarApp } from '../dist/app.js';

const app = await criarApp();
await app.ready();

export default function handler(req, res) {
  app.server.emit('request', req, res);
}
