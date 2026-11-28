import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DIA_MS, agruparPedidos, avaliar, chanceNaJanela, normalCdf, preverRecompra, ritmo, sugerirPedido,
  type ClienteEntrada, type ProdutoCatalogo,
} from './previsao.js';

const AGORA = Date.UTC(2026, 10, 28, 12);
const diasAtras = (d: number) => AGORA - d * DIA_MS;
const catalogo: ProdutoCatalogo[] = [
  { id: 'charque', precoKg: 40, ativo: true },
  { id: 'jaba', precoKg: 30, ativo: true },
  { id: 'paio', precoKg: 25, ativo: true },
  { id: 'velho', precoKg: 10, ativo: false },
];

/** Cliente que compra a cada `cada` dias; a última compra foi há `ultima` dias. */
const regular = (id: string, cada: number, ultima: number, n = 6, tipo = 'Restaurante'): ClienteEntrada => ({
  id,
  tipo,
  vendas: Array.from({ length: n }, (_, k) => ({
    fechadoEm: diasAtras(ultima + k * cada),
    itens: [{ produtoId: 'charque', kg: 50, precoKg: 38 }],
  })),
});

test('normalCdf bate com valores conhecidos', () => {
  assert.ok(Math.abs(normalCdf(0) - 0.5) < 1e-7);
  assert.ok(Math.abs(normalCdf(1.96) - 0.975) < 1e-3);
  assert.ok(Math.abs(normalCdf(-1) - 0.1587) < 1e-3);
});

test('vendas no mesmo dia viram um pedido só', () => {
  const p = agruparPedidos([
    { fechadoEm: diasAtras(10), itens: [{ produtoId: 'charque', kg: 10, precoKg: 40 }] },
    { fechadoEm: diasAtras(10) + 3600e3, itens: [{ produtoId: 'jaba', kg: 5, precoKg: 30 }] },
    { fechadoEm: diasAtras(30), itens: [{ produtoId: 'charque', kg: 10, precoKg: 40 }] },
  ]);
  assert.equal(p.length, 2);
  assert.equal(p[1].itens.length, 2);
  assert.ok(p[0].fechadoEm < p[1].fechadoEm);
});

test('ritmo de um cliente regular é o intervalo dele', () => {
  const r = ritmo(agruparPedidos(regular('a', 14, 3).vendas))!;
  assert.ok(Math.abs(r.media - 14) < 1e-9);
  assert.equal(r.n, 5);
});

test('compras recentes pesam mais na média', () => {
  // Intervalos antigos de 30 dias, recentes de 10: a média tem que ficar mais perto de 10.
  const datas = [0, 10, 20, 30, 60, 90, 120];
  const r = ritmo(agruparPedidos(datas.map(d => ({ fechadoEm: diasAtras(d), itens: [] }))))!;
  assert.ok(r.media < 20, `média ${r.media}`);
});

test('cliente perto da data prevista tem chance alta; quem acabou de comprar, baixa', () => {
  const [perto] = preverRecompra([regular('perto', 14, 12)], catalogo, { agora: AGORA });
  const [longe] = preverRecompra([regular('longe', 14, 1)], catalogo, { agora: AGORA });
  assert.equal(perto.situacao, 'janela');
  assert.ok(perto.chance > 0.8, `chance ${perto.chance}`);
  assert.equal(longe.situacao, 'emDia');
  assert.ok(longe.chance < 0.05, `chance ${longe.chance}`);
  assert.equal(perto.confianca, 'alta');
});

test('cliente muito atrasado fica em risco e a chance cai', () => {
  const [p] = preverRecompra([regular('sumiu', 14, 60)], catalogo, { agora: AGORA });
  assert.equal(p.situacao, 'risco');
  assert.ok(p.chance < 0.2, `chance ${p.chance}`);
  assert.equal(chanceNaJanela(14, 2, 200, 7) < 1e-4, true);
});

test('cliente com uma compra usa o ritmo dos clientes do mesmo tipo', () => {
  const novo: ClienteEntrada = { id: 'novo', tipo: 'Atacado', vendas: [{ fechadoEm: diasAtras(5), itens: [] }] };
  const ps = preverRecompra([novo, regular('a1', 20, 2, 5, 'Atacado'), regular('r1', 7, 2)], catalogo, { agora: AGORA });
  const p = ps.find(x => x.clienteId === 'novo')!;
  assert.equal(p.base, 'tipo');
  assert.equal(p.confianca, 'baixa');
  assert.ok(Math.abs(p.intervaloMedioDias - 20) < 0.1);
});

test('pedido sugerido usa produtos frequentes, preço atual e ignora inativos', () => {
  const pedidos = agruparPedidos([
    { fechadoEm: diasAtras(1), itens: [{ produtoId: 'charque', kg: 60, precoKg: 35 }, { produtoId: 'velho', kg: 9, precoKg: 9 }] },
    { fechadoEm: diasAtras(15), itens: [{ produtoId: 'charque', kg: 40, precoKg: 35 }, { produtoId: 'jaba', kg: 10, precoKg: 28 }] },
    { fechadoEm: diasAtras(29), itens: [{ produtoId: 'charque', kg: 50, precoKg: 35 }, { produtoId: 'jaba', kg: 10, precoKg: 28 }] },
    { fechadoEm: diasAtras(43), itens: [{ produtoId: 'charque', kg: 50, precoKg: 35 }, { produtoId: 'paio', kg: 5, precoKg: 25 }] },
  ]);
  const s = sugerirPedido(pedidos, new Map(catalogo.map(p => [p.id, p])));
  const ids = s.itens.map(i => i.produtoId);
  assert.deepEqual(ids, ['charque', 'jaba']); // paio só em 1 de 4 (25%); "velho" está inativo
  assert.equal(s.itens[0].precoKg, 40);
  assert.equal(s.itens[0].kg, 50);
  assert.equal(s.valor, 50 * 40 + 10 * 30);
});

test('lista sai ordenada por prioridade (chance × valor)', () => {
  const ps = preverRecompra([regular('a', 14, 1), regular('b', 14, 12), regular('c', 10, 9)], catalogo, { agora: AGORA });
  for (let k = 1; k < ps.length; k++) assert.ok(ps[k - 1].prioridade >= ps[k].prioridade);
  assert.equal(ps[ps.length - 1].clienteId, 'a');
});

test('clientes sem compras ficam de fora', () => {
  const ps = preverRecompra([{ id: 'x', tipo: 'Varejo', vendas: [] }], catalogo, { agora: AGORA });
  assert.equal(ps.length, 0);
});

test('avaliação: modelo erra menos que a regra fixa de 30 dias para clientes de ritmo próprio', () => {
  const a = avaliar([regular('a', 7, 2, 8), regular('b', 45, 2, 6), regular('c', 14, 2, 8)]);
  assert.equal(a.amostras, 6 + 4 + 6);
  assert.equal(a.erroMedioDias, 0);
  assert.ok(a.erroMedioRegraFixaDias > 10);
  assert.equal(a.acertoAte5Dias, 1);
});
