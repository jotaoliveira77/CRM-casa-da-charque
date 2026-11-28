/**
 * Previsão de recompra.
 *
 * Para cada cliente, o modelo aprende o ritmo de compra a partir do histórico de vendas fechadas:
 *
 * 1. Intervalo entre compras: média ponderada exponencialmente (as compras recentes pesam mais,
 *    meia-vida de 3 intervalos) e desvio padrão ponderado. Clientes com uma única compra usam a
 *    mediana dos clientes do mesmo tipo (restaurante, atacado...), ou a mediana geral.
 * 2. Data prevista: última compra + intervalo médio.
 * 3. Chance de comprar nos próximos N dias: o intervalo é tratado como uma distribuição normal
 *    N(média, desvio). A chance é a probabilidade condicional de a compra cair na janela, dado que
 *    o cliente ainda não comprou até hoje (taxa de risco, como em análise de sobrevivência).
 * 4. Risco de perda: o modelo supõe que 90% dos clientes seguem comprando e, pelo teorema de Bayes,
 *    reduz essa chance quanto mais o cliente passa da data sem comprar. Depois de média + 2 desvios,
 *    o cliente é marcado como "em risco".
 * 5. Pedido sugerido: produtos presentes em pelo menos 40% dos últimos 5 pedidos, com a quantidade
 *    média ponderada (recentes pesam mais) e o preço atual do catálogo.
 * 6. Prioridade: chance × valor do pedido sugerido (valor esperado), usada para ordenar a lista.
 *
 * A avaliação refaz as previsões do passado (validação walk-forward): para cada compra, usa só o
 * histórico anterior a ela e compara a data prevista com a data real. O resultado é comparado com
 * a regra fixa usada antes ("sem compra há 30 dias").
 *
 * O módulo é puro (não acessa o banco), para poder ser testado com dados montados à mão.
 */

export const DIA_MS = 864e5;

export interface ItemVenda {
  produtoId: string;
  kg: number;
  precoKg: number;
}

export interface VendaCliente {
  /** Data da venda em milissegundos. */
  fechadoEm: number;
  itens: ItemVenda[];
}

export interface ClienteEntrada {
  id: string;
  tipo: string;
  vendas: VendaCliente[];
}

export interface ProdutoCatalogo {
  id: string;
  precoKg: number;
  ativo: boolean;
}

export type Situacao = 'emDia' | 'janela' | 'atrasado' | 'risco';
export type Confianca = 'alta' | 'media' | 'baixa';

export interface Previsao {
  clienteId: string;
  compras: number;
  ultimaCompra: number;
  intervaloMedioDias: number;
  desvioDias: number;
  diasDesdeUltima: number;
  proximaCompra: number;
  /** Negativo quando a data prevista já passou. */
  diasAteProxima: number;
  /** Probabilidade de comprar dentro do horizonte, de 0 a 1. */
  chance: number;
  /** Probabilidade de o cliente ainda estar ativo (não ter trocado de fornecedor), de 0 a 1. */
  ativo: number;
  situacao: Situacao;
  confianca: Confianca;
  /** De onde veio o intervalo: do histórico do próprio cliente ou de clientes parecidos. */
  base: 'cliente' | 'tipo' | 'geral' | 'padrao';
  sugestao: { itens: ItemVenda[]; valor: number };
  prioridade: number;
}

export interface Avaliacao {
  /** Quantas compras do passado foram previstas. */
  amostras: number;
  /** Erro médio absoluto do modelo, em dias. */
  erroMedioDias: number;
  /** Erro médio absoluto da regra fixa de 30 dias. */
  erroMedioRegraFixaDias: number;
  /** Fração das previsões que acertaram a data com até 5 dias de diferença. */
  acertoAte5Dias: number;
  acertoAte5DiasRegraFixa: number;
}

export interface Opcoes {
  /** Momento da previsão (ms). */
  agora: number;
  /** Tamanho da janela de compra, em dias. */
  horizonteDias?: number;
}

const MEIA_VIDA = 3;
const INTERVALO_PADRAO = 30;
const REGRA_FIXA = 30;
const PEDIDOS_SUGESTAO = 5;
const FREQ_MINIMA = 0.4;
/** Probabilidade inicial de um cliente continuar comprando (antes de olhar há quanto tempo não compra). */
const PROB_ATIVO = 0.9;

/** Função de distribuição acumulada da normal padrão (aproximação de Abramowitz e Stegun, erro < 1e-7). */
export function normalCdf(z: number) {
  const t = 1 / (1 + 0.3275911 * (Math.abs(z) / Math.SQRT2));
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

const mediana = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Junta vendas do mesmo dia num pedido só e ordena da mais antiga para a mais recente. */
export function agruparPedidos(vendas: VendaCliente[]): VendaCliente[] {
  const ord = [...vendas].sort((a, b) => a.fechadoEm - b.fechadoEm);
  const out: VendaCliente[] = [];
  for (const v of ord) {
    const ult = out[out.length - 1];
    if (ult && v.fechadoEm - ult.fechadoEm < DIA_MS) ult.itens = [...ult.itens, ...v.itens];
    else out.push({ fechadoEm: v.fechadoEm, itens: [...v.itens] });
  }
  return out;
}

/** Média e desvio ponderados dos intervalos (em dias); o mais recente tem peso 1. */
export function ritmo(pedidos: VendaCliente[]) {
  const iv: number[] = [];
  for (let k = 1; k < pedidos.length; k++) iv.push((pedidos[k].fechadoEm - pedidos[k - 1].fechadoEm) / DIA_MS);
  if (!iv.length) return null;
  let sw = 0, sx = 0;
  const pesos = iv.map((_, k) => 0.5 ** ((iv.length - 1 - k) / MEIA_VIDA));
  iv.forEach((x, k) => { sw += pesos[k]; sx += pesos[k] * x; });
  const media = sx / sw;
  let sv = 0;
  iv.forEach((x, k) => { sv += pesos[k] * (x - media) ** 2; });
  const desvio = iv.length > 1 ? Math.sqrt(sv / sw) : null;
  return { media, desvio, n: iv.length };
}

/** Sugere o próximo pedido a partir dos últimos pedidos do cliente. */
export function sugerirPedido(pedidos: VendaCliente[], catalogo: Map<string, ProdutoCatalogo>) {
  const ultimos = pedidos.slice(-PEDIDOS_SUGESTAO).reverse(); // mais recente primeiro
  const acc = new Map<string, { vezes: number; sw: number; skg: number; ultimoPreco: number }>();
  ultimos.forEach((p, idx) => {
    const peso = 0.5 ** (idx / MEIA_VIDA);
    const porProduto = new Map<string, ItemVenda>();
    for (const i of p.itens) {
      const atual = porProduto.get(i.produtoId);
      porProduto.set(i.produtoId, atual ? { ...atual, kg: atual.kg + i.kg } : { ...i });
    }
    for (const i of porProduto.values()) {
      const a = acc.get(i.produtoId) ?? { vezes: 0, sw: 0, skg: 0, ultimoPreco: i.precoKg };
      a.vezes += 1;
      a.sw += peso;
      a.skg += peso * i.kg;
      acc.set(i.produtoId, a);
    }
  });

  const arred = (kg: number) => (kg >= 20 ? Math.round(kg / 5) * 5 : Math.max(1, Math.round(kg)));
  const monta = (entradas: [string, { sw: number; skg: number; ultimoPreco: number }][]) =>
    entradas
      .filter(([id]) => catalogo.get(id)?.ativo !== false)
      .map(([produtoId, a]) => ({
        produtoId,
        kg: arred(a.skg / a.sw),
        precoKg: catalogo.get(produtoId)?.precoKg ?? a.ultimoPreco,
      }));

  let itens = monta([...acc].filter(([, a]) => a.vezes / ultimos.length >= FREQ_MINIMA));
  if (!itens.length && ultimos[0]) {
    const ids = new Set(ultimos[0].itens.map(i => i.produtoId));
    itens = monta([...acc].filter(([id]) => ids.has(id)));
  }
  itens.sort((a, b) => b.kg * b.precoKg - a.kg * a.precoKg);
  const valor = +itens.reduce((s, i) => s + i.kg * i.precoKg, 0).toFixed(2);
  return { itens, valor };
}

/** Intervalo de referência para quem tem poucas compras: mediana do tipo, depois mediana geral. */
function referencias(clientes: { tipo: string; pedidos: VendaCliente[] }[]) {
  const porTipo = new Map<string, number[]>();
  const geral: number[] = [];
  for (const c of clientes) {
    const r = ritmo(c.pedidos);
    if (!r) continue;
    geral.push(r.media);
    porTipo.set(c.tipo, [...(porTipo.get(c.tipo) ?? []), r.media]);
  }
  return {
    tipo: (t: string) => mediana(porTipo.get(t) ?? []),
    geral: mediana(geral),
  };
}

function estimar(
  pedidos: VendaCliente[],
  tipo: string,
  ref: ReturnType<typeof referencias>,
): { media: number; desvio: number; confianca: Confianca; base: Previsao['base'] } {
  const r = ritmo(pedidos);
  if (r) {
    const desvio = Math.max(r.desvio ?? 0.3 * r.media, 0.15 * r.media, 2);
    const cv = desvio / r.media;
    const confianca: Confianca = r.n >= 3 && cv <= 0.35 ? 'alta' : 'media';
    return { media: r.media, desvio, confianca, base: 'cliente' };
  }
  const doTipo = ref.tipo(tipo);
  const media = doTipo ?? ref.geral ?? INTERVALO_PADRAO;
  const base = doTipo != null ? 'tipo' : ref.geral != null ? 'geral' : 'padrao';
  return { media, desvio: Math.max(0.35 * media, 3), confianca: 'baixa', base };
}

/**
 * Probabilidade de comprar entre hoje e hoje + h, sabendo que não comprou até hoje.
 *
 * Mistura de dois casos: com probabilidade PROB_ATIVO o cliente continua comprando no ritmo dele
 * (intervalo normal); senão, deixou de comprar. Pelo teorema de Bayes, quanto mais tempo passa sem
 * compra, menor a chance de ele ainda estar ativo:
 *
 *   P(comprar na janela | não comprou até t) = p · [F(t + h) − F(t)] / (p · S(t) + 1 − p)
 *
 * em que F é a distribuição acumulada do intervalo e S = 1 − F.
 */
export function chanceNaJanela(media: number, desvio: number, decorridos: number, h: number) {
  const F = (x: number) => normalCdf((x - media) / desvio);
  const p = PROB_ATIVO;
  const chance = (p * (F(decorridos + h) - F(decorridos))) / (p * (1 - F(decorridos)) + 1 - p);
  return Math.min(1, Math.max(0, chance));
}

/** Probabilidade de o cliente ainda estar ativo depois de `decorridos` dias sem comprar. */
export function chanceAtivo(media: number, desvio: number, decorridos: number) {
  const s = PROB_ATIVO * (1 - normalCdf((decorridos - media) / desvio));
  return s / (s + 1 - PROB_ATIVO);
}

export function preverRecompra(clientes: ClienteEntrada[], catalogo: ProdutoCatalogo[], opcoes: Opcoes): Previsao[] {
  const h = opcoes.horizonteDias ?? 7;
  const cat = new Map(catalogo.map(p => [p.id, p]));
  const comPedidos = clientes
    .map(c => ({ ...c, pedidos: agruparPedidos(c.vendas) }))
    .filter(c => c.pedidos.length > 0);
  const ref = referencias(comPedidos);

  return comPedidos
    .map(c => {
      const { media, desvio, confianca, base } = estimar(c.pedidos, c.tipo, ref);
      const ultima = c.pedidos[c.pedidos.length - 1].fechadoEm;
      const decorridos = Math.max(0, (opcoes.agora - ultima) / DIA_MS);
      const proxima = ultima + media * DIA_MS;
      const diasAte = (proxima - opcoes.agora) / DIA_MS;
      const chance = chanceNaJanela(media, desvio, decorridos, h);
      const situacao: Situacao =
        decorridos > media + 2 * desvio ? 'risco' : diasAte < 0 ? 'atrasado' : diasAte <= h ? 'janela' : 'emDia';
      const sugestao = sugerirPedido(c.pedidos, cat);
      return {
        clienteId: c.id,
        compras: c.pedidos.length,
        ultimaCompra: ultima,
        intervaloMedioDias: +media.toFixed(1),
        desvioDias: +desvio.toFixed(1),
        diasDesdeUltima: Math.floor(decorridos),
        proximaCompra: proxima,
        diasAteProxima: Math.round(diasAte),
        chance: +chance.toFixed(3),
        ativo: +chanceAtivo(media, desvio, decorridos).toFixed(3),
        situacao,
        confianca,
        base,
        sugestao,
        prioridade: +(chance * sugestao.valor).toFixed(2),
      };
    })
    .sort((a, b) => b.prioridade - a.prioridade);
}

/**
 * Validação walk-forward: para cada pedido a partir do 3º de cada cliente, prevê a data usando só os
 * pedidos anteriores e mede o erro. Compara com a regra fixa (última compra + 30 dias).
 */
export function avaliar(clientes: ClienteEntrada[]): Avaliacao {
  let n = 0, erro = 0, erroFixo = 0, ok = 0, okFixo = 0;
  for (const c of clientes) {
    const pedidos = agruparPedidos(c.vendas);
    for (let k = 2; k < pedidos.length; k++) {
      const r = ritmo(pedidos.slice(0, k))!;
      const ultima = pedidos[k - 1].fechadoEm;
      const real = (pedidos[k].fechadoEm - ultima) / DIA_MS;
      const e = Math.abs(r.media - real);
      const ef = Math.abs(REGRA_FIXA - real);
      n++;
      erro += e;
      erroFixo += ef;
      if (e <= 5) ok++;
      if (ef <= 5) okFixo++;
    }
  }
  const r1 = (x: number) => +x.toFixed(1);
  const r3 = (x: number) => +x.toFixed(3);
  return {
    amostras: n,
    erroMedioDias: n ? r1(erro / n) : 0,
    erroMedioRegraFixaDias: n ? r1(erroFixo / n) : 0,
    acertoAte5Dias: n ? r3(ok / n) : 0,
    acertoAte5DiasRegraFixa: n ? r3(okFixo / n) : 0,
  };
}
