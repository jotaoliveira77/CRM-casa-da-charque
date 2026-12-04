import type { Prisma } from '@prisma/client';

type Tx = Prisma.TransactionClient;

/**
 * Catálogo inicial, criado só num banco vazio para o sistema já abrir com os produtos da casa.
 * Os preços são um ponto de partida: a gerência confere e ajusta em Ajustes → Produtos.
 */
export const PRODUTOS_PADRAO = [
  { nome: 'Charque bovino ponta de agulha', precoKg: 38.9 },
  { nome: 'Charque bovino traseiro', precoKg: 52.5 },
  { nome: 'Carne de sol (coxão duro)', precoKg: 49.9 },
  { nome: 'Jabá dianteiro', precoKg: 34.0 },
  { nome: 'Linguiça calabresa', precoKg: 27.9 },
  { nome: 'Bacon manta', precoKg: 31.5 },
  { nome: 'Paio', precoKg: 29.9 },
  { nome: 'Toucinho salgado', precoKg: 18.9 },
];

/** Apaga clientes, oportunidades (com itens) e contatos. */
export async function limparMovimento(tx: Tx) {
  await tx.interacao.deleteMany();
  await tx.itemOportunidade.deleteMany();
  await tx.oportunidade.deleteMany();
  await tx.cliente.deleteMany();
}
