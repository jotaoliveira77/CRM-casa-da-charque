# Arquitetura do sistema

CRM Casa da Charque, versão `v1.0.0`.

## Visão geral

O sistema tem três serviços, cada um num container Docker:

| Serviço | Pasta | Tecnologia | Porta | Papel |
| --- | --- | --- | --- | --- |
| `web` | `web/` | Next.js 16, React 19, TypeScript | 3000 | Telas do CRM no navegador; repassa as chamadas `/api/*` para a API |
| `api` | `api/` | Node.js 22, Fastify 5, Prisma 6, Zod | 3333 | Regras de negócio, login, permissões e previsão de recompra |
| `db` | — | PostgreSQL 17 | 5432 (só na máquina local) | Guarda todos os dados |

```mermaid
flowchart LR
  U["Navegador<br/>(computador ou celular)"]
  subgraph Docker Compose
    W["web<br/>Next.js :3000"]
    A["api<br/>Fastify :3333"]
    P["previsao.ts<br/>modelo de recompra"]
    D[("db<br/>PostgreSQL :5432")]
  end
  U -- "páginas e /api/*" --> W
  W -- "rewrite /api/*" --> A
  A -- "Prisma" --> D
  A --- P
```

O navegador conversa só com o `web`. O Next.js repassa toda chamada que começa com `/api/` para a API (configuração `rewrites` em `web/next.config.ts`). Com isso, a página e a API ficam no mesmo endereço, o cookie de sessão funciona sem configuração extra e não é preciso liberar CORS.

## Camadas

```mermaid
flowchart TB
  subgraph Front ["web/ (cliente)"]
    T["Telas<br/>app/painel, funil, clientes, recompra, ajustes"]
    C["Componentes<br/>diálogos, ficha do cliente, gráfico, login"]
    E["Estado e sessão<br/>components/crm-provider.tsx"]
    L["lib/api.ts<br/>cliente HTTP"]
  end
  subgraph Back ["api/ (servidor)"]
    R["Rotas<br/>src/rotas/*.ts"]
    V["Validação<br/>Zod"]
    AU["Autenticação<br/>src/auth.ts (JWT em cookie)"]
    M["Modelo de previsão<br/>src/previsao.ts"]
    O["Acesso a dados<br/>Prisma Client"]
  end
  DB[("PostgreSQL")]
  T --> C --> E --> L
  L -- "HTTP JSON" --> R
  R --> AU
  R --> V
  R --> M
  R --> O --> DB
```

### Front (`web/`)

- **Next.js com App Router.** Cada tela é uma página em `web/app/<rota>/page.tsx`. Todas são componentes de cliente (`'use client'`): os dados vêm da API depois do login.
- **Estado central em `CrmProvider`** (`web/components/crm-provider.tsx`):
  - confere a sessão com `GET /api/auth/me`; sem sessão, mostra a tela de login;
  - carrega todos os dados de uma vez com `api.tudo()` (usuários, clientes, oportunidades, contatos, produtos e configuração). O volume de uma distribuidora cabe na memória do navegador, e assim os cálculos do painel ficam instantâneos;
  - toda alteração passa por `executar()`: chama a API, recarrega os dados e mostra uma mensagem. Se a sessão expirou (resposta 401), volta para o login.
- **Cálculos do painel** em `web/lib/calculos.ts`: vendas por período, ticket médio, conversão, situação do cliente. São funções puras sobre os dados carregados.
- **Previsão de recompra** não é calculada no navegador: o hook `usePrevisao` (`web/components/previsao.tsx`) chama `GET /api/previsoes/recompra` e chama de novo sempre que os dados mudam.
- **Sem biblioteca de componentes:** estilos em `web/app/globals.css`, com variáveis de cor, tema claro e escuro automático e layout responsivo. O gráfico mensal é SVG desenhado à mão.

### API (`api/`)

- **Fastify 5.** `src/app.ts` monta o servidor, registra autenticação, o tratamento de erros e as rotas com o prefixo `/api`.
- **Uma rota por recurso** em `src/rotas/`: `auth`, `usuarios`, `clientes`, `oportunidades`, `interacoes`, `ajustes` (produtos, configuração, backup e reset) e `previsoes`.
- **Validação com Zod.** Todo corpo de requisição passa por um esquema antes de chegar no banco. Erros de validação viram resposta 400 com a mensagem em português.
- **Erros padronizados** em `src/app.ts`: registro inexistente → 404; e-mail repetido → 409; referência inválida → 400; erro inesperado → 500 sem detalhes internos. Sempre no formato `{ "erro": "mensagem" }`.
- **Prisma 6** faz o acesso ao banco e as migrações (`api/prisma/`).
- **Regras de domínio** em `src/dominio.ts`: listas de etapas, tipos de cliente, origens e canais, e a regra da data de fechamento.
- **Modelo de previsão** em `src/previsao.ts`: TypeScript puro, sem acesso ao banco, o que permite testá-lo com dados montados à mão (`src/previsao.test.ts`).

### Banco (`db`)

PostgreSQL 17 com sete tabelas. O modelo completo está em [Modelo do banco de dados](modelo-banco-de-dados.md).

## Fluxos principais

### Login e sessão

```mermaid
sequenceDiagram
  participant N as Navegador
  participant W as web (Next.js)
  participant A as api (Fastify)
  participant D as PostgreSQL
  N->>W: POST /api/auth/login {email, senha}
  W->>A: repassa
  A->>D: busca usuário pelo e-mail
  A->>A: confere a senha com bcrypt e se o usuário está ativo
  A-->>N: Set-Cookie crm_sessao (JWT, httpOnly, 12 h) + dados do usuário
  N->>W: GET /api/clientes (cookie vai junto)
  W->>A: repassa
  A->>A: valida o JWT e recarrega o usuário (ativo?)
  A->>D: consulta
  A-->>N: JSON
```

- O token JWT guarda só o id do usuário (`sub`) e vale 12 horas, um turno de trabalho.
- O cookie é `httpOnly` (o JavaScript da página não consegue ler) e `SameSite=Lax`. Com `COOKIE_SECURE=true`, só trafega por HTTPS.
- A cada requisição a API recarrega o usuário do banco. Um usuário desativado perde o acesso na hora, mesmo com o token ainda válido.
- E-mail inexistente e senha errada recebem a mesma mensagem, para não revelar quem tem conta.

### Permissões

Dois papéis, conferidos na API (não só escondidos na tela):

| Ação | Vendedor | Gerência (`ADMIN`) |
| --- | --- | --- |
| Ver painel, funil, clientes e previsão | Sim | Sim |
| Cadastrar e editar clientes, oportunidades e contatos | Sim | Sim |
| Baixar a cópia de segurança | Sim | Sim |
| Alterar a meta mensal | Não | Sim |
| Alterar o catálogo de produtos | Não | Sim |
| Criar usuários, trocar senhas, mudar papel, desativar | Não | Sim |
| Apagar os dados | Não | Sim |

As rotas restritas usam o `preHandler` `exigirAdmin` (`api/src/auth.ts`), que responde 403 para vendedores. A gerência não pode desativar nem rebaixar o próprio usuário, para o sistema nunca ficar sem administrador.

### Mudança de etapa no funil

```mermaid
sequenceDiagram
  participant N as Navegador
  participant A as api
  participant D as PostgreSQL
  N->>A: PATCH /api/oportunidades/:id/etapa {etapa: "ganha"}
  A->>D: lê etapa e fechado_em atuais
  A->>A: dataFechamento(): entrou em ganha/perdida → marca agora,<br/>voltou para etapa aberta → apaga a data
  A->>D: atualiza etapa e fechado_em
  A-->>N: oportunidade atualizada
  N->>A: recarrega os dados (api.tudo)
```

Uma oportunidade em "Venda fechada" (`ganha`) é uma venda, e a data da venda é `fechado_em`. É a API, não o navegador, que marca essa data.

### Previsão de recompra

```mermaid
sequenceDiagram
  participant N as Navegador
  participant A as api (rotas/previsoes.ts)
  participant P as previsao.ts
  participant D as PostgreSQL
  N->>A: GET /api/previsoes/recompra?horizonte=7
  A->>D: clientes, vendas fechadas com itens, oportunidades abertas, produtos
  A->>P: preverRecompra(clientes, catálogo, {agora, horizonte})
  P-->>A: previsão por cliente, ordenada por prioridade
  A->>P: avaliar(clientes)
  P-->>A: erro médio e acerto (validação nas compras passadas)
  A-->>N: { avaliacao, clientes[] }
```

A previsão é recalculada a cada consulta a partir das vendas que estão no banco. Não há modelo salvo nem treinamento separado: uma venda nova muda a previsão na consulta seguinte. O algoritmo está descrito no [Manual técnico](manual-tecnico.md#5-previsão-de-recompra).

## Implantação com Docker Compose

```mermaid
flowchart LR
  subgraph host ["Máquina (Docker)"]
    direction LR
    db["db<br/>postgres:17-alpine<br/>volume dados-postgres"]
    api["api<br/>node:22-alpine<br/>migrate + seed + servidor"]
    web["web<br/>node:22-alpine<br/>Next standalone"]
  end
  db -- "healthy" --> api -- "healthy" --> web
```

- **Ordem de subida:** o `api` espera o `db` ficar saudável (`pg_isready`), e o `web` espera o `api` responder em `/api/health`.
- **Na subida da API** (`api/docker-entrypoint.sh`):
  1. `prisma migrate deploy`: aplica as migrações pendentes;
  2. `node dist/seed.js`: só age se o banco não tem nenhum usuário. Cria a gerência, o catálogo inicial de produtos e a configuração;
  3. inicia o servidor.
- **Imagens em dois estágios:** um estágio compila o TypeScript e outro roda só o resultado, sem as dependências de desenvolvimento. O front usa o modo `standalone` do Next.js.
- **Dados persistentes** no volume `dados-postgres`. `docker compose down` mantém os dados; `docker compose down -v` apaga.
- **Fuso horário** `America/Recife` nos três containers.

### Na Vercel

- **API:** projeto com Root Directory `api`. O `api/vercel.json` manda todos os caminhos para a função `api/api/index.js`, que entrega a requisição ao Fastify já compilado em `dist/`. O build (`npm run vercel-build`) roda `prisma migrate deploy` e o seed, como o `docker-entrypoint.sh`.
- **Front:** projeto com Root Directory `web`. O rewrite `/api/*` aponta para `API_URL`, então navegador, cookie e API continuam no mesmo endereço do ponto de vista do navegador.
- **Banco:** PostgreSQL gerenciado (Neon). A API usa a conexão com pooler (`DATABASE_URL`) e as migrações, a direta (`DATABASE_URL_UNPOOLED`).

## Decisões de projeto

| Decisão | Motivo |
| --- | --- |
| Front e API separados, com o Next repassando `/api` | A API pode ser usada por outros clientes no futuro; o repasse evita CORS e mantém o cookie no mesmo endereço |
| Sessão em cookie `httpOnly` em vez de token no `localStorage` | O JavaScript da página não acessa o token, o que reduz o risco de roubo de sessão |
| Carregar todos os dados após o login | Volume pequeno (uma distribuidora); painel e filtros respondem sem esperar a rede |
| Valores em `DECIMAL` | Dinheiro e quilos sem erro de arredondamento de ponto flutuante |
| Produtos removidos ficam inativos | O histórico de vendas continua mostrando o produto vendido |
| Previsão calculada na API, em módulo puro | Um só lugar para a regra, testável sem banco, e o navegador recebe o resultado pronto |
| Previsão com estatística em vez de rede neural ou serviço externo | Funciona com poucas compras por cliente, é explicável para a equipe de vendas e não depende de internet nem de custo por uso |
| Tudo em Docker Compose | O mesmo comando sobe o sistema em qualquer computador, inclusive na apresentação |
