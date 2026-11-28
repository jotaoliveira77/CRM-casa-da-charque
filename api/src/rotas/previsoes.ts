import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';
import { autenticar } from '../auth.js';
import { avaliar, preverRecompra, type ClienteEntrada } from '../previsao.js';

const Consulta = z.object({
  horizonte: z.coerce.number().int('A janela precisa ser um número inteiro de dias.').min(1, 'A janela precisa ter de 1 a 60 dias.').max(60, 'A janela precisa ter de 1 a 60 dias.').default(7),
});

const ABERTAS = ['novo', 'qualificacao', 'necessidade', 'proposta', 'negociacao', 'aguardando'] as const;

export async function rotasPrevisoes(app: FastifyInstance) {
  app.addHook('preHandler', autenticar);

  /** Previsão de recompra de todos os clientes com pelo menos uma compra, ordenada por prioridade. */
  app.get('/previsoes/recompra', async req => {
    const { horizonte } = Consulta.parse(req.query);
    const agora = Date.now();

    const [clientes, vendas, abertas, produtos] = await Promise.all([
      prisma.cliente.findMany({ select: { id: true, tipo: true } }),
      prisma.oportunidade.findMany({
        where: { etapa: 'ganha', fechadoEm: { not: null } },
        select: { clienteId: true, fechadoEm: true, itens: { select: { produtoId: true, kg: true, precoKg: true } } },
      }),
      prisma.oportunidade.findMany({ where: { etapa: { in: [...ABERTAS] } }, select: { clienteId: true } }),
      prisma.produto.findMany(),
    ]);

    const porCliente = new Map<string, ClienteEntrada>(clientes.map(c => [c.id, { id: c.id, tipo: c.tipo, vendas: [] }]));
    for (const v of vendas) {
      porCliente.get(v.clienteId)?.vendas.push({
        fechadoEm: v.fechadoEm!.getTime(),
        itens: v.itens.map(i => ({ produtoId: i.produtoId, kg: Number(i.kg), precoKg: Number(i.precoKg) })),
      });
    }
    const entrada = [...porCliente.values()];
    const comAberta = new Set(abertas.map(o => o.clienteId));
    const catalogo = produtos.map(p => ({ id: p.id, precoKg: Number(p.precoKg), ativo: p.ativo }));

    const previsoes = preverRecompra(entrada, catalogo, { agora, horizonteDias: horizonte });

    return {
      geradoEm: new Date(agora).toISOString(),
      horizonteDias: horizonte,
      avaliacao: avaliar(entrada),
      clientes: previsoes.map(p => ({
        ...p,
        ultimaCompra: new Date(p.ultimaCompra).toISOString(),
        proximaCompra: new Date(p.proximaCompra).toISOString(),
        temOportunidadeAberta: comAberta.has(p.clienteId),
      })),
    };
  });
}
