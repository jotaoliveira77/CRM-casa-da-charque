'use client';

import { useState } from 'react';
import { useCrm } from '@/components/crm-provider';
import { BannerExemplo } from '@/components/banner-exemplo';
import { CONFIANCA, SITUACAO_RECOMPRA, oportunidadeRecompra, quandoPrevisto, usePrevisao } from '@/components/previsao';
import { cliente, nomeUsuario, produto } from '@/lib/calculos';
import { BRL0, NUM, PCT, fmtData, relDias } from '@/lib/formato';
import type { SituacaoRecompra } from '@/lib/tipos';

const HORIZONTES = [7, 14, 30];

export default function RecompraPage() {
  const { db, abrirCli, abrirOp } = useCrm();
  const [horizonte, setHorizonte] = useState(7);
  const [filtro, setFiltro] = useState<SituacaoRecompra | ''>('');
  const { dados, erro } = usePrevisao(horizonte);

  const linhas = (dados?.clientes ?? [])
    .map(p => ({ p, c: cliente(db, p.clienteId) }))
    .filter((x): x is { p: typeof x.p; c: NonNullable<typeof x.c> } => !!x.c)
    .filter(x => !filtro || x.p.situacao === filtro);
  const todos = dados?.clientes ?? [];
  const esperadas = todos.reduce((s, p) => s + p.chance, 0);
  const valorEsperado = todos.reduce((s, p) => s + p.prioridade, 0);
  const emRisco = todos.filter(p => p.situacao === 'risco');
  const av = dados?.avaliacao;

  return (
    <>
      <BannerExemplo />
      <div className="view-head">
        <div>
          <div className="eyebrow">Previsão de recompra</div>
          <h1>Quem deve comprar nos próximos {horizonte} dias</h1>
          <p>O sistema aprende o ritmo de compra de cada cliente e estima quando e o que ele vai pedir de novo.</p>
        </div>
        <div className="toolbar">
          <label className="muted" htmlFor="sel-horizonte">Janela</label>
          <select className="input" id="sel-horizonte" value={horizonte} onChange={e => setHorizonte(+e.target.value)}>
            {HORIZONTES.map(h => <option key={h} value={h}>{h} dias</option>)}
          </select>
          <select className="input" value={filtro} onChange={e => setFiltro(e.target.value as SituacaoRecompra | '')} aria-label="Situação">
            <option value="">Todas as situações</option>
            {Object.entries(SITUACAO_RECOMPRA).map(([k, v]) => <option key={k} value={k}>{v.rot}</option>)}
          </select>
        </div>
      </div>

      {erro && <div className="banner"><span><strong>Não foi possível calcular a previsão.</strong> {erro}</span></div>}

      <div className="kpis">
        <div className="kpi lead">
          <span className="eyebrow">Valor esperado</span>
          <span className="val">{dados ? BRL0.format(valorEsperado) : '…'}</span>
          <span className="sub">em recompras nos próximos {horizonte} dias</span>
        </div>
        <div className="kpi">
          <span className="eyebrow">Pedidos esperados</span>
          <span className="val">{dados ? NUM.format(esperadas) : '…'}</span>
          <span className="sub">soma das chances de {todos.length} clientes</span>
        </div>
        <div className="kpi">
          <span className="eyebrow">Clientes em risco</span>
          <span className="val">{dados ? emRisco.length : '…'}</span>
          <span className="sub">bem além do ritmo normal de compra</span>
        </div>
        <div className="kpi">
          <span className="eyebrow">Erro médio da previsão</span>
          <span className="val">{av?.amostras ? `${NUM.format(av.erroMedioDias)} dias` : '—'}</span>
          <span className="sub">
            {av?.amostras
              ? `regra fixa de 30 dias: ${NUM.format(av.erroMedioRegraFixaDias)} dias · ${av.amostras} compras testadas`
              : 'precisa de clientes com 3 ou mais compras'}
          </span>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Cliente</th><th>Ritmo de compra</th><th>Última compra</th><th>Próxima compra</th>
              <th>Chance em {horizonte} dias</th><th>Pedido sugerido</th><th>Situação</th><th />
            </tr>
          </thead>
          <tbody>
            {!dados && !erro ? (
              <tr><td colSpan={8} className="empty">Calculando a previsão…</td></tr>
            ) : linhas.length ? (
              linhas.map(({ p, c }) => {
                const st = SITUACAO_RECOMPRA[p.situacao];
                return (
                  <tr key={p.clienteId}>
                    <td>
                      <button className="linkish" onClick={() => abrirCli(c.id)}>{c.nome}</button>
                      <span className="sub">{c.tipo} · {nomeUsuario(db, c.responsavelId)}</span>
                    </td>
                    <td>
                      a cada {NUM.format(Math.round(p.intervaloMedioDias))} dias
                      <span className="sub">
                        {p.base === 'cliente'
                          ? `± ${NUM.format(Math.round(p.desvioDias))} dias · ${p.compras} pedidos · ${CONFIANCA[p.confianca].toLowerCase()}`
                          : `1 pedido: usa o ritmo de clientes ${p.base === 'tipo' ? `do tipo ${c.tipo}` : 'parecidos'}`}
                      </span>
                    </td>
                    <td>
                      {fmtData(p.ultimaCompra)}
                      <span className="sub">{relDias(p.ultimaCompra)}</span>
                    </td>
                    <td>
                      {fmtData(p.proximaCompra)}
                      <span className="sub">
                        {p.diasAteProxima > 0 ? `em ${p.diasAteProxima} dias` : p.diasAteProxima === 0 ? 'hoje' : `${-p.diasAteProxima} dias atrás`}
                      </span>
                    </td>
                    <td>
                      <span className="prob">
                        <span className="track" aria-hidden="true"><i style={{ width: `${p.chance * 100}%` }} /></span>
                        <strong className="num">{PCT.format(p.chance)}</strong>
                      </span>
                      {(p.situacao === 'atrasado' || p.situacao === 'risco') && (
                        <span className="sub">{PCT.format(p.ativo)} de ainda ser cliente</span>
                      )}
                    </td>
                    <td>
                      <strong className="num">{BRL0.format(p.sugestao.valor)}</strong>
                      <span className="sub">
                        {p.sugestao.itens.map(i => `${NUM.format(i.kg)} kg ${produto(db, i.produtoId)?.nome ?? ''}`).join(' · ')}
                      </span>
                    </td>
                    <td><span className={`chip ${st.cls}`}>{st.rot}</span></td>
                    <td>
                      {p.temOportunidadeAberta ? (
                        <span className="chip accent" title="Este cliente já tem oportunidade aberta no funil">No funil</span>
                      ) : (
                        <button className="btn sm" onClick={() => abrirOp(oportunidadeRecompra(c, p))} title={quandoPrevisto(p)}>
                          Criar oportunidade
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr><td colSpan={8} className="empty">Nenhum cliente com compras nessa situação.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <section className="panel">
        <div className="panel-head"><h2>Como a previsão funciona</h2></div>
        <ol className="explica">
          <li><strong>Ritmo:</strong> média dos intervalos entre as compras do cliente, com mais peso para as recentes. Quem comprou uma vez só usa o ritmo de clientes do mesmo tipo.</li>
          <li><strong>Chance:</strong> o intervalo é tratado como uma distribuição normal. A chance é a probabilidade de a próxima compra cair na janela, sabendo que o cliente ainda não comprou.</li>
          <li><strong>Risco de perda:</strong> quanto mais o cliente passa da data sem comprar, menor a probabilidade de ele ainda ser cliente (teorema de Bayes).</li>
          <li><strong>Pedido sugerido:</strong> produtos que aparecem em pelo menos 40% dos últimos 5 pedidos, na quantidade média e com o preço atual do catálogo.</li>
          <li><strong>Prioridade:</strong> a lista é ordenada por chance × valor do pedido, o valor esperado de cada ligação.</li>
          <li>
            <strong>Validação:</strong> o sistema refaz as previsões do passado usando só o histórico anterior a cada compra.
            {av?.amostras
              ? ` Em ${av.amostras} compras, acertou a data com até 5 dias de diferença em ${PCT.format(av.acertoAte5Dias)} dos casos; a regra fixa de 30 dias acertou ${PCT.format(av.acertoAte5DiasRegraFixa)}.`
              : ''}
          </li>
        </ol>
      </section>
    </>
  );
}
