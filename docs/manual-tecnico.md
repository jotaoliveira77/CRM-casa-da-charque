# Manual técnico

CRM Casa da Charque, versão `v1.0.0`. Para quem vai manter, corrigir ou evoluir o sistema.

Documentos relacionados: [Arquitetura](arquitetura.md) · [Modelo do banco de dados](modelo-banco-de-dados.md) · [Guia de instalação e execução](guia-instalacao.md)

## 1. Tecnologias

| Camada | Tecnologia | Versão | Uso |
| --- | --- | --- | --- |
| Front | Next.js (App Router) | 16 | Páginas, roteamento e repasse de `/api` |
| Front | React | 19 | Interface |
| Front e API | TypeScript | 5 | Linguagem, modo `strict` |
| API | Node.js | 22 (Docker); 20.9+ para desenvolvimento | Execução |
| API | Fastify | 5 | Servidor HTTP |
| API | @fastify/jwt e @fastify/cookie | 9 e 11 | Sessão em cookie |
| API | Zod | 3 | Validação das entradas |
| API | bcryptjs | 3 | Hash das senhas |
| API | Prisma | 6 | Acesso ao banco e migrações |
| Banco | PostgreSQL | 17 | Dados |
| Testes | `node:test` com `tsx` | — | Testes do modelo de previsão |
| Infraestrutura | Docker e Docker Compose | — | Execução dos três serviços |

## 2. Estrutura do repositório

```
CRM-casa-da-charque/
├── api/                         API REST
│   ├── prisma/
│   │   ├── schema.prisma        modelo do banco
│   │   └── migrations/          migrações SQL
│   ├── src/
│   │   ├── server.ts            inicia o servidor
│   │   ├── app.ts               monta o Fastify, erros e rotas
│   │   ├── env.ts               variáveis de ambiente (validadas com Zod)
│   │   ├── db.ts                Prisma Client
│   │   ├── auth.ts              sessão, autenticar e exigirAdmin
│   │   ├── dominio.ts           etapas, tipos, origens, canais e regra de fechamento
│   │   ├── serializar.ts        formato JSON devolvido pela API
│   │   ├── previsao.ts          modelo de previsão de recompra
│   │   ├── previsao.test.ts     testes do modelo
│   │   ├── dados-iniciais.ts    catálogo inicial e limpeza dos dados
│   │   ├── seed.ts              preparação do banco vazio
│   │   └── rotas/               uma rota por recurso
│   ├── api/index.js             função da Vercel (encaminha para o Fastify)
│   ├── vercel.json              configuração do projeto da API na Vercel
│   ├── Dockerfile
│   └── docker-entrypoint.sh     migração + seed + servidor
├── web/                         Front
│   ├── app/                     uma pasta por tela, layout e estilos globais
│   │   ├── painel/ funil/ clientes/ recompra/ ajustes/
│   │   ├── layout.tsx           estrutura da página e fontes
│   │   └── globals.css          estilos, cores, tema escuro, responsivo
│   ├── components/              estado (crm-provider), login, diálogos, ficha, gráfico, previsão
│   ├── lib/                     cliente da API, tipos, constantes, formatação, cálculos
│   ├── next.config.ts           repasse de /api para a API
│   └── Dockerfile
├── docs/                        esta documentação
├── docker-compose.yml           os três serviços
├── .env.example                 variáveis para o Docker Compose
└── crm-casa-da-charque.html     protótipo v1 (só front-end)
```

## 3. Variáveis de ambiente

### Docker Compose (`.env` na raiz, modelo em `.env.example`)

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | `crm` | Senha do banco |
| `JWT_SECRET` | `troque-este-segredo-em-producao` | Segredo que assina as sessões. Mínimo de 16 caracteres; use um valor aleatório em produção |
| `COOKIE_SECURE` | `false` | `true` quando o sistema estiver atrás de HTTPS |
| `SEED_ADMIN_EMAIL` | `gerencia@casadacharque.local` | E-mail da gerência criada na primeira subida |
| `SEED_SENHA` | `charque123` | Senha inicial da gerência. Obrigatória (com `SEED_ADMIN_EMAIL`) quando o banco está vazio |

### Vercel

Projeto da API: `DATABASE_URL` (com pooler), `DATABASE_URL_UNPOOLED` (direta, para migrações), `JWT_SECRET`, `SEED_ADMIN_EMAIL` e `SEED_SENHA`. `COOKIE_SECURE` passa a valer `true` por padrão quando a variável `VERCEL` existe. Projeto do front: `API_URL`. Ver o [Guia de instalação](guia-instalacao.md#4-publicar-na-vercel).

### API fora do Docker (`api/.env`, modelo em `api/.env.example`)

As mesmas da tabela acima, mais:

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://crm:crm@localhost:5432/crm?schema=public` | Conexão com o banco |
| `PORT` | `3333` | Porta da API |
| `HOST` | `0.0.0.0` | Interface de rede |
| `LOG_LEVEL` | `info` | Nível de log do Fastify |

`api/src/env.ts` valida as variáveis ao iniciar: se faltar alguma obrigatória ou o `JWT_SECRET` for curto demais, a API não sobe e mostra o motivo.

### Front

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `API_URL` | `http://localhost:3333` | Endereço da API para o repasse de `/api`. Lido **no build**; no Docker vem como argumento de build (`http://api:3333`) |

## 4. API REST

Base: `/api`. Corpo e respostas em JSON. Datas em ISO 8601; dinheiro e quilos como número.

Todas as rotas, exceto `POST /auth/login` e `GET /health`, exigem o cookie de sessão `crm_sessao`. Sem sessão válida: `401 { "erro": "Faça login para continuar." }`. Rotas marcadas com **(G)** são só da gerência; vendedor recebe `403`.

### Erros

| Situação | Código | Exemplo de corpo |
| --- | --- | --- |
| Dados inválidos (Zod) | 400 | `{ "erro": "Informe o nome do cliente", "detalhes": [...] }` |
| Referência inexistente (cliente, produto, usuário) | 400 | `{ "erro": "Referência inválida: cliente, produto ou usuário não existe." }` |
| Sem sessão | 401 | `{ "erro": "Faça login para continuar." }` |
| Sem permissão | 403 | `{ "erro": "Só a gerência pode fazer isso." }` |
| Registro não encontrado | 404 | `{ "erro": "Registro não encontrado." }` |
| E-mail repetido | 409 | `{ "erro": "Já existe um registro com esse valor (provavelmente o e-mail)." }` |
| Erro interno | 500 | `{ "erro": "Erro interno no servidor." }` (detalhes só no log) |

### Sessão

| Rota | Corpo | Resposta |
| --- | --- | --- |
| `POST /auth/login` | `{ email, senha }` | `200` usuário + cookie; `401` se e-mail ou senha estiverem errados ou o usuário estiver inativo |
| `POST /auth/logout` | — | `204`, apaga o cookie |
| `GET /auth/me` | — | Usuário logado |

Usuário devolvido: `{ id, nome, email, papel, ativo }`. A senha e o hash nunca saem da API.

### Usuários

| Rota | Corpo | Observações |
| --- | --- | --- |
| `GET /usuarios` | — | Todos, por nome |
| `POST /usuarios` **(G)** | `{ nome, email, senha, papel? }` | Senha com no mínimo 6 caracteres; papel padrão `VENDEDOR`; `201` |
| `PATCH /usuarios/:id` **(G)** | `{ nome?, papel?, ativo?, senha? }` | A gerência não pode desativar nem rebaixar o próprio usuário (`400`) |

### Clientes

| Rota | Corpo | Observações |
| --- | --- | --- |
| `GET /clientes` | — | Todos, por nome |
| `GET /clientes/:id` | — | Um cliente |
| `POST /clientes` | Cliente | `201` |
| `PUT /clientes/:id` | Cliente | Substitui todos os campos |
| `DELETE /clientes/:id` | — | `204`; apaga também as oportunidades e os contatos do cliente |

Corpo de cliente:

```json
{
  "nome": "Bar do Gerson",
  "doc": "45.678.901/0001-23",
  "tel": "(81) 98877-6655",
  "whatsapp": "(81) 98877-6655",
  "email": "",
  "cidade": "Olinda",
  "uf": "PE",
  "tipo": "Restaurante",
  "obs": "Prefere entrega cedo",
  "responsavelId": "id-do-vendedor"
}
```

Validação: `nome` obrigatório; `email` vazio ou válido; `uf` com 2 letras; `tipo` em Varejo, Atacado, Restaurante, Distribuidor, Mercadinho ou Feirante.

### Oportunidades

| Rota | Corpo | Observações |
| --- | --- | --- |
| `GET /oportunidades` | — | Todas com os itens, mais recentes primeiro |
| `POST /oportunidades` | Oportunidade | `201`; se já nascer em `ganha` ou `perdida`, recebe `fechadoEm` |
| `PUT /oportunidades/:id` | Oportunidade | Substitui os campos e a lista inteira de itens, numa transação |
| `PATCH /oportunidades/:id/etapa` | `{ etapa }` | Move no funil e aplica a regra de `fechadoEm` |
| `DELETE /oportunidades/:id` | — | `204` |

Corpo de oportunidade:

```json
{
  "clienteId": "id-do-cliente",
  "titulo": "Pedido para o fim de semana",
  "etapa": "proposta",
  "responsavelId": "id-do-vendedor",
  "origem": "WhatsApp",
  "prazo": "2026-12-05",
  "proximaAcao": "Ligar na sexta para confirmar",
  "motivoPerda": "",
  "obs": "",
  "itens": [
    { "produtoId": "id-do-produto", "kg": 40, "precoKg": 52.5 }
  ]
}
```

Validação: `clienteId` obrigatório; `prazo` vazio ou `AAAA-MM-DD`; `kg` maior que zero; `precoKg` zero ou mais; `titulo` vazio vira "Oportunidade". A resposta inclui `criadoEm` e `fechadoEm`.

### Contatos

| Rota | Corpo | Observações |
| --- | --- | --- |
| `GET /interacoes` | — | Todos, mais recentes primeiro |
| `POST /interacoes` | `{ clienteId, canal, nota }` | `canal` em Ligação, WhatsApp, Visita, E-mail ou Balcão; `nota` obrigatória; quem registra é o usuário logado |

### Produtos, configuração e dados

| Rota | Corpo | Observações |
| --- | --- | --- |
| `GET /produtos` | — | Todos, inclusive os inativos (para o histórico) |
| `PUT /produtos` **(G)** | `[{ id?, nome, precoKg }]` | Recebe o catálogo inteiro: atualiza os que têm `id`, cria os novos e inativa os que ficaram de fora |
| `GET /configuracao` | — | `{ metaMensal }` |
| `PUT /configuracao` **(G)** | `{ metaMensal }` | Meta zero ou mais |
| `GET /backup` | — | Baixa um JSON com todos os dados, sem senhas |
| `POST /admin/reset` **(G)** | `{ modo: "zerar" }` | Apaga clientes, oportunidades e contatos (mantém usuários, produtos e meta) |

### Previsão de recompra

`GET /previsoes/recompra?horizonte=7`

`horizonte`: tamanho da janela em dias, de 1 a 60 (padrão 7). Resposta:

```json
{
  "geradoEm": "2026-11-28T17:00:00.000Z",
  "horizonteDias": 7,
  "avaliacao": {
    "amostras": 37,
    "erroMedioDias": 2.1,
    "erroMedioRegraFixaDias": 14.2,
    "acertoAte5Dias": 0.892,
    "acertoAte5DiasRegraFixa": 0.108
  },
  "clientes": [
    {
      "clienteId": "…",
      "compras": 5,
      "ultimaCompra": "2026-11-10T…",
      "intervaloMedioDias": 21.2,
      "desvioDias": 3.2,
      "diasDesdeUltima": 18,
      "proximaCompra": "2026-12-01T…",
      "diasAteProxima": 3,
      "chance": 0.782,
      "ativo": 0.878,
      "situacao": "janela",
      "confianca": "alta",
      "base": "cliente",
      "sugestao": { "itens": [{ "produtoId": "…", "kg": 135, "precoKg": 38.9 }, "…"], "valor": 10197 },
      "prioridade": 7969.94,
      "temOportunidadeAberta": true
    }
  ]
}
```

| Campo | Significado |
| --- | --- |
| `situacao` | `janela` (compra prevista dentro do horizonte), `atrasado` (passou da data), `risco` (bem além do ritmo: risco de perda), `emDia` |
| `confianca` | `alta` (3 ou mais intervalos e variação até 35%), `media`, `baixa` (cliente com uma compra só) |
| `base` | De onde veio o ritmo: `cliente` (histórico próprio), `tipo` (clientes do mesmo tipo), `geral` (todos os clientes) ou `padrao` (30 dias) |
| `chance` | Probabilidade de comprar dentro do horizonte (0 a 1) |
| `ativo` | Probabilidade de o cliente ainda estar comprando (0 a 1) |
| `prioridade` | `chance × sugestao.valor`, em reais. A lista vem ordenada por ela |

### Saúde

`GET /health` → `{ "ok": true }` quando a API e o banco respondem. Usada pelo Docker.

## 5. Previsão de recompra

Componente de processamento do sistema. Código em `api/src/previsao.ts` (módulo puro, sem acesso ao banco) e rota em `api/src/rotas/previsoes.ts`.

**Problema:** a distribuidora perde vendas quando não liga para o cliente na hora em que o estoque dele está acabando. A regra anterior ("sem compra há mais de 30 dias") trata igual uma feirante que compra toda semana e uma distribuidora que compra a cada mês e meio.

**Entrada:** para cada cliente, as vendas fechadas (oportunidades em `ganha`) com data e itens; o catálogo com os preços atuais; a data de hoje e o horizonte.

### Passos

1. **Agrupar pedidos.** Vendas do mesmo cliente com menos de 24 horas de diferença viram um pedido só.

2. **Ritmo de compra.** Para os intervalos *x₁ … xₙ* (em dias) entre pedidos seguidos, calcula a média e o desvio padrão ponderados, com pesos que dobram a cada 3 intervalos mais recentes (meia-vida de 3):

   *wₖ = 0,5^((n − k) / 3)*  
   *μ = Σ wₖ·xₖ / Σ wₖ*  
   *σ = √( Σ wₖ·(xₖ − μ)² / Σ wₖ )*

   O desvio usado tem um piso de 15% da média e 2 dias, para não ficar irrealmente preciso. Com um intervalo só, usa 30% da média.

3. **Cliente com uma compra só.** Usa a mediana dos ritmos dos clientes do mesmo tipo (restaurante, atacado…); se não houver, a mediana geral; se não houver nenhuma, 30 dias. Confiança: baixa.

4. **Data prevista.** Última compra + μ.

5. **Chance de comprar na janela.** O intervalo até a próxima compra é tratado como uma variável normal N(μ, σ). Se já se passaram *t* dias desde a última compra e o horizonte é *h*, o modelo considera dois casos: com probabilidade *p* = 0,9 o cliente continua comprando no ritmo dele; senão, deixou de comprar. Pelo teorema de Bayes:

   *chance = p·[F(t + h) − F(t)] / ( p·[1 − F(t)] + (1 − p) )*

   em que *F* é a função de distribuição acumulada da normal (aproximação de Abramowitz e Stegun, erro menor que 10⁻⁷). Quanto mais o cliente passa da data sem comprar, menor fica *1 − F(t)* e mais pesa a hipótese de que ele foi embora.

6. **Probabilidade de o cliente estar ativo:** *p·[1 − F(t)] / ( p·[1 − F(t)] + (1 − p) )*.

7. **Situação.** Risco de perda se *t > μ + 2σ*; senão, atrasado se a data prevista já passou; compra prevista se cai dentro do horizonte; em dia nos demais casos.

8. **Pedido sugerido.** Nos últimos 5 pedidos, entram os produtos que aparecem em pelo menos 40% deles. A quantidade é a média ponderada (pedidos recentes pesam mais), arredondada para múltiplos de 5 kg acima de 20 kg, ou para o quilo inteiro abaixo disso. O preço é o atual do catálogo. Produtos inativos ficam de fora. Se nenhum produto passar no corte, repete os produtos do último pedido.

9. **Prioridade.** *chance × valor do pedido sugerido*: o valor esperado, em reais, de ligar para o cliente agora. A lista sai ordenada por esse valor.

### Validação

`avaliar()` faz uma validação *walk-forward*: para cada pedido a partir do 3º de cada cliente, calcula o ritmo usando **só os pedidos anteriores** a ele, prevê a data e compara com a data real. Mede o erro médio absoluto em dias e a fração de acertos com até 5 dias de diferença, e compara com a regra fixa de 30 dias. O resultado aparece na tela de previsão e na resposta da API (`avaliacao`).

Só entram na validação clientes com pelo menos 3 compras registradas; com o banco recém-criado, ela fica sem amostras. O número que vale é o que a tela mostrar com os dados da empresa.

### Limitações

- Precisa de pelo menos uma compra; clientes sem compras (prospectos) não aparecem.
- Não considera sazonalidade (São João, dezembro) nem tendência de volume.
- Só enxerga as vendas registradas no CRM.
- A probabilidade inicial de o cliente continuar ativo (90%) é fixa.

### Testes

`api/src/previsao.test.ts`, 11 testes com `node:test`:

```bash
cd api
npm test
```

Cobrem: a função de distribuição normal, o agrupamento de pedidos do mesmo dia, o ritmo de um cliente regular, o peso maior das compras recentes, chance alta perto da data e baixa logo após uma compra, risco de perda, uso do ritmo do mesmo tipo para quem comprou uma vez, pedido sugerido (frequência, preço atual e produto inativo), ordenação por prioridade, exclusão de clientes sem compra e a avaliação contra a regra fixa.

## 6. Regras de negócio

| Regra | Onde fica |
| --- | --- |
| Venda = oportunidade em `ganha`; data da venda = `fechadoEm` | `api/src/dominio.ts` (`dataFechamento`) |
| Valor = Σ kg × preço por kg | `web/lib/calculos.ts` (`valorOp`) e `api/src/previsao.ts` |
| Situação do cliente: Prospecto, Novo, Recorrente, Inativo (mais de 45 dias sem comprar) | `web/lib/calculos.ts` (`statusCliente`) |
| Taxa de conversão = ganhas ÷ (ganhas + perdidas) no período | `web/app/painel/page.tsx` |
| Meta: quanto falta e quanto vender por dia nos dias restantes do mês | `web/app/painel/page.tsx` |
| Oportunidade atrasada: aberta e com prazo antes de hoje | `web/lib/calculos.ts` (`atrasada`) |
| Funil mostra vendas fechadas e perdidas só dos últimos 30 dias | `web/app/funil/page.tsx` |
| Produto removido fica inativo | `api/src/rotas/ajustes.ts` (`PUT /produtos`) |
| Gerência não desativa nem rebaixa a si mesma | `api/src/rotas/usuarios.ts` |

## 7. Segurança

- Senhas com bcrypt (custo 10); nunca devolvidas pela API nem incluídas na cópia de segurança.
- Sessão JWT de 12 horas em cookie `httpOnly`, `SameSite=Lax`, e `Secure` quando `COOKIE_SECURE=true`.
- Usuário recarregado do banco a cada requisição: desativar alguém corta o acesso na hora.
- Permissões da gerência conferidas na API, não só escondidas na tela.
- Toda entrada validada com Zod; o Prisma usa consultas parametrizadas.
- Erros internos não expõem detalhes ao navegador (só no log).
- Login responde igual para e-mail inexistente e senha errada.
- O banco só aceita conexões da própria máquina (`127.0.0.1:5432`).

Antes de usar com dados reais: trocar `POSTGRES_PASSWORD`, `JWT_SECRET`, `SEED_ADMIN_EMAIL` e `SEED_SENHA`, e trocar a senha da gerência em Ajustes. Ver o [Guia de instalação](guia-instalacao.md#antes-de-usar-com-dados-reais).

## 8. Desenvolvimento

### Rodar em modo de desenvolvimento

Ver [Guia de instalação → Sem Docker](guia-instalacao.md#3-execução-sem-docker-desenvolvimento). A API recarrega sozinha com `tsx watch` e o front com `next dev`.

### Comandos

| Pasta | Comando | O que faz |
| --- | --- | --- |
| `api` | `npm run dev` | API com recarga automática |
| `api` | `npm test` | Testes do modelo de previsão |
| `api` | `npm run typecheck` | Verificação de tipos |
| `api` | `npm run build` | Compila para `dist/` |
| `api` | `npm run seed:dev` | Prepara um banco vazio |
| `api` | `npm run db:migrate` | Cria e aplica uma migração nova |
| `api` | `npm run db:deploy` | Aplica as migrações pendentes |
| `web` | `npm run dev` | Front com recarga automática |
| `web` | `npm run typecheck` | Verificação de tipos |
| `web` | `npm run build` | Build de produção |

### Como adicionar um campo

Exemplo: guardar a inscrição estadual do cliente.

1. `api/prisma/schema.prisma`: adicionar `inscricao String @default("")` em `Cliente`.
2. `cd api && npx prisma migrate dev --name inscricao-cliente`.
3. `api/src/rotas/clientes.ts`: adicionar o campo no esquema Zod `DadosCliente`.
4. `api/src/serializar.ts`: incluir o campo em `clienteDTO`.
5. `web/lib/tipos.ts`: incluir em `Cliente`.
6. `web/components/cliente-form-dialog.tsx` e `cliente-drawer.tsx`: campo no formulário e na ficha.
7. `npm run typecheck` nas duas pastas.

### Como adicionar uma rota

1. Criar `api/src/rotas/<recurso>.ts` exportando `async function rotasX(app)` com `app.addHook('preHandler', autenticar)`.
2. Registrar em `api/src/app.ts`, dentro do bloco com prefixo `/api`.
3. Para rotas da gerência, usar `{ preHandler: exigirAdmin }`.
4. Adicionar o método em `web/lib/api.ts`.

### Convenções

- Código, nomes e mensagens em português, sem abreviações obscuras.
- Mensagens de erro para o usuário em português, no campo `erro`.
- Commits no formato `tipo(escopo): descrição` (`feat(api): …`, `docs: …`).
- Uma branch por funcionalidade e pull request para a `main`.

## 9. Versões

| Versão | Conteúdo |
| --- | --- |
| v1 (protótipo) | Arquivo único `crm-casa-da-charque.html`, dados no navegador |
| v2 | Next.js, API REST, PostgreSQL, login e permissões, Docker |
| `v1.0.0` (tag) | v2 + previsão de recompra: versão final da disciplina (code freeze) |

Depois do code freeze, só entram correções críticas, como `v1.0.1`, `v1.0.2`…

## 10. Problemas conhecidos

Ver também a seção "Limitações conhecidas" do [README](../README.md#limitações-conhecidas).

| Problema | Situação |
| --- | --- |
| Não há tela para restaurar a cópia de segurança em JSON | Restaurar pelo banco (`pg_dump`/`pg_restore`, ver o guia de instalação) |
| Arrastar no funil não funciona em tela de toque | No celular, trocar a etapa pelo campo "Etapa" da oportunidade |
| Sem HTTPS no Docker Compose | Colocar um proxy com certificado na frente e usar `COOKIE_SECURE=true` |
| Previsão sem sazonalidade | Evolução futura |
