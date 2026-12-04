import { z } from 'zod';

const esquema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET precisa ter pelo menos 16 caracteres'),
  PORT: z.coerce.number().default(3333),
  HOST: z.string().default('0.0.0.0'),
  /** Cookie de sessão só por HTTPS. Na Vercel (variável VERCEL presente) o padrão é true. */
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default(process.env.VERCEL ? 'true' : 'false')
    .transform(v => v === 'true'),
  /** Só usados pelo seed, num banco vazio, para criar o usuário da gerência. */
  SEED_ADMIN_EMAIL: z.string().trim().toLowerCase().email().optional(),
  SEED_SENHA: z.string().min(8, 'SEED_SENHA precisa ter pelo menos 8 caracteres').optional(),
});

export const env = esquema.parse(process.env);
