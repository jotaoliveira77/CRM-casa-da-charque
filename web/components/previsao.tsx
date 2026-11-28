'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DAY } from '@/lib/constantes';
import { fmtData, isoDia } from '@/lib/formato';
import type { Cliente, Confianca, Oportunidade, PrevisaoCliente, PrevisaoRecompra, SituacaoRecompra } from '@/lib/tipos';
import { useCrm } from './crm-provider';

type Estado = { dados: PrevisaoRecompra | null; erro: string | null };

/** Busca a previsão na API e busca de novo sempre que os dados do CRM mudam (venda nova, cliente novo...). */
export function usePrevisao(horizonte = 7) {
  const { db } = useCrm();
  const [estado, setEstado] = useState<Estado>({ dados: null, erro: null });
  useEffect(() => {
    let vivo = true;
    api
      .previsaoRecompra(horizonte)
      .then(dados => vivo && setEstado({ dados, erro: null }))
      .catch(e => vivo && setEstado(s => ({ ...s, erro: e instanceof Error ? e.message : 'Erro ao calcular a previsão.' })));
    return () => {
      vivo = false;
    };
  }, [db, horizonte]);
  return estado;
}

export const SITUACAO_RECOMPRA: Record<SituacaoRecompra, { rot: string; cls: string }> = {
  janela: { rot: 'Compra prevista', cls: 'good' },
  atrasado: { rot: 'Passou da data', cls: 'warn' },
  risco: { rot: 'Risco de perda', cls: 'bad' },
  emDia: { rot: 'Em dia', cls: '' },
};

export const CONFIANCA: Record<Confianca, string> = { alta: 'Confiança alta', media: 'Confiança média', baixa: 'Confiança baixa' };

/** "em 3 dias", "hoje", "há 5 dias" a partir da data prevista. */
export function quandoPrevisto(p: PrevisaoCliente) {
  const d = p.diasAteProxima;
  if (d === 0) return 'prevista para hoje';
  if (d > 0) return `prevista para ${fmtData(p.proximaCompra)} (em ${d} ${d === 1 ? 'dia' : 'dias'})`;
  return `prevista para ${fmtData(p.proximaCompra)} (${-d} ${d === -1 ? 'dia' : 'dias'} atrás)`;
}

/** Oportunidade já preenchida com o pedido sugerido pelo modelo. */
export function oportunidadeRecompra(c: Cliente, p: PrevisaoCliente): Partial<Oportunidade> {
  const prazo = Math.max(Date.now() + DAY, p.proximaCompra);
  return {
    clienteId: c.id,
    titulo: 'Recompra prevista',
    etapa: 'proposta',
    responsavelId: c.responsavelId,
    origem: 'Recompra',
    prazo: isoDia(p.situacao === 'emDia' ? prazo : Date.now() + DAY),
    proximaAcao: 'Oferecer o pedido sugerido pela previsão de recompra',
    itens: p.sugestao.itens.map(i => ({ ...i })),
  };
}
