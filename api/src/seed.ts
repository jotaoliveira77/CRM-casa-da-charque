/**
 * Prepara um banco recém-criado: usuário da gerência, catálogo inicial e configuração.
 * Só age quando não existe nenhum usuário, então pode rodar a cada subida (ou a cada deploy) sem apagar nada.
 */
import bcrypt from 'bcryptjs';
import { prisma } from './db.js';
import { env } from './env.js';
import { PRODUTOS_PADRAO } from './dados-iniciais.js';

async function main() {
  if ((await prisma.usuario.count()) > 0) {
    console.log('[seed] Banco já tem usuários; nada a fazer.');
    return;
  }
  if (!env.SEED_ADMIN_EMAIL || !env.SEED_SENHA) {
    throw new Error('Banco vazio: defina SEED_ADMIN_EMAIL e SEED_SENHA para criar o usuário da gerência.');
  }
  await prisma.$transaction(async tx => {
    await tx.usuario.create({
      data: { nome: 'Gerência', email: env.SEED_ADMIN_EMAIL!, senhaHash: await bcrypt.hash(env.SEED_SENHA!, 10), papel: 'ADMIN' },
    });
    if ((await tx.produto.count()) === 0) await tx.produto.createMany({ data: PRODUTOS_PADRAO });
    await tx.configuracao.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
  });
  console.log(`[seed] Usuário da gerência e catálogo inicial criados. Entre com ${env.SEED_ADMIN_EMAIL} e a senha de SEED_SENHA.`);
}

main()
  .catch(e => {
    console.error('[seed] Falhou:', e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
