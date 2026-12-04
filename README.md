# CRM Casa da Charque

Sistema web de gestão do relacionamento com clientes (CRM) para a **Casa da Charque**, distribuidora de charque e carnes salgadas na CEASA de Recife-PE.

Projeto de Intervenção da disciplina **Atividades Práticas Interdisciplinares de Extensão II**, do curso de Ciência da Computação da UNINASSAU, campus Graças, Grupo 10, turma 8NB, 2026.

> **Versão atual: v2**: front em Next.js, API REST, banco PostgreSQL, login por vendedor e previsão de recompra, tudo em Docker. O protótipo v1 (só front-end, dados no navegador) continua em `crm-casa-da-charque.html`. Ver [Protótipo v1](#protótipo-v1).

## Funcionalidades

### Painel comercial
- Vendas do período (este mês, mês passado, últimos 90 dias, este ano)
- Ticket médio e taxa de conversão (vendas ganhas ÷ oportunidades encerradas)
- Propostas abertas e propostas aguardando retorno
- Clientes novos × recorrentes
- Produtos mais vendidos, em kg e em R$
- Meta comercial do mês, com quanto falta vender por dia, e gráfico dos últimos 6 meses
- Próximas ações por prazo, com as atrasadas em destaque
- Previsão de recompra: os clientes com compra prevista para os próximos 7 dias, ordenados por valor esperado. Um clique cria uma oportunidade com o pedido sugerido.

### Previsão de recompra (componente de processamento)
Tela `/recompra`, calculada pela API em [`api/src/previsao.ts`](api/src/previsao.ts). Para cada cliente com compras:

1. **Ritmo de compra:** média dos intervalos entre os pedidos, com mais peso para os recentes (média ponderada exponencialmente, meia-vida de 3 intervalos), e o desvio padrão. Quem comprou uma vez só usa a mediana dos clientes do mesmo tipo.
2. **Data prevista:** última compra + intervalo médio.
3. **Chance de comprar na janela** (7, 14 ou 30 dias): o intervalo é tratado como uma distribuição normal, e a chance é a probabilidade condicional de a compra cair na janela, sabendo que o cliente ainda não comprou.
4. **Risco de perda:** o modelo supõe que 90% dos clientes seguem comprando e, pelo teorema de Bayes, reduz essa chance quanto mais o cliente passa da data. Depois de média + 2 desvios, o cliente aparece como "Risco de perda".
5. **Pedido sugerido:** produtos presentes em pelo menos 40% dos últimos 5 pedidos, com a quantidade média ponderada e o preço atual do catálogo.
6. **Prioridade:** chance × valor do pedido sugerido (valor esperado em R$).

**Validação:** a API refaz as previsões do passado usando só o histórico anterior a cada compra (validação walk-forward) e compara com a regra fixa "sem compra há 30 dias" usada antes. A tela mostra o erro médio em dias e a taxa de acerto com até 5 dias de diferença. Os testes do modelo ficam em `api/src/previsao.test.ts` (`npm test` na pasta `api`).

A previsão só aparece para clientes com compras registradas: com o banco recém-criado, ela fica vazia até a equipe lançar as vendas.

### Funil de vendas
- Quadro com 8 etapas: Novo contato → Qualificação → Necessidade identificada → Proposta enviada → Negociação → Aguardando decisão → Venda fechada / Venda perdida
- Os cartões são arrastados entre as etapas
- Cada oportunidade guarda cliente, produtos (kg × R$/kg), valor estimado (calculado), responsável, prazo, origem, próxima ação e motivo da perda
- Filtro por vendedor e busca por cliente

### Clientes
- Cadastro com nome/razão social, CPF/CNPJ, telefone, WhatsApp, e-mail, cidade/UF, tipo (varejo, atacado, restaurante, distribuidor, mercadinho, feirante), responsável comercial e observações
- Busca e filtros por tipo e por situação (Prospecto, Novo, Recorrente, Inativo)
- Ficha do cliente com total comprado, ticket médio, última compra, oportunidades em aberto, histórico de compras e registro de contatos (ligação, WhatsApp, visita, e-mail, balcão)

### Ajustes
- Meta de vendas mensal
- Vendedores e acessos: criar usuário, trocar senha, mudar o papel e desativar
- Catálogo de produtos com preço por kg
- Cópia de segurança: baixar todos os dados em JSON
- Apagar os dados e começar do zero (por exemplo, depois de testes)

Meta, usuários, catálogo e dados são só da gerência. Ver [Acesso e permissões](#acesso-e-permissões).

## Arquitetura

| Serviço | Pasta | Tecnologia | Porta |
| --- | --- | --- | --- |
| Front | `web/` | Next.js 16, React 19, TypeScript | 3000 |
| API | `api/` | Node.js, Fastify 5, Prisma 6, Zod | 3333 |
| Banco | — | PostgreSQL 17 | 5432 (só local) |

```
Navegador ──> Next.js (web, :3000) ──/api/*──> Fastify (api, :3333) ──> PostgreSQL (:5432)
                                                  └─ previsão de recompra (api/src/previsao.ts)
```

Os dados ficam no banco, compartilhados por toda a equipe, e cada pessoa entra com o próprio e-mail e senha. O navegador fala só com o front: o Next repassa as chamadas `/api/*` para a API. Assim o cookie de sessão fica no mesmo endereço e não é preciso configurar CORS. A previsão de recompra é calculada na API a cada consulta, a partir das vendas fechadas no banco.

## Como executar

### Com Docker

Requer o [Docker Desktop](https://www.docker.com/products/docker-desktop/) (no Windows, com WSL 2).

```bash
docker compose up -d --build
```

Depois acesse `http://localhost:3000`. Na primeira subida, a API cria as tabelas, o usuário da gerência e o catálogo inicial de produtos. Clientes, vendas e vendedores são cadastrados pela equipe. O e-mail e a senha de desenvolvimento estão em [`.env.example`](.env.example).

Antes de usar com dados reais:

1. Copie `.env.example` para `.env` e troque `POSTGRES_PASSWORD`, `JWT_SECRET`, `SEED_ADMIN_EMAIL` e `SEED_SENHA`.
2. Em **Ajustes**, troque a senha da gerência, cadastre os vendedores reais e confira os preços dos produtos.

Comandos úteis:

```bash
docker compose logs -f api
```

```bash
docker compose down
```

`docker compose down -v` também apaga o banco (volume `dados-postgres`).

### Sem Docker (desenvolvimento)

Requer Node.js 20.9 ou superior e um PostgreSQL rodando (pode ser só o do Docker: `docker compose up -d db`).

```bash
cd api
cp .env.example .env
npm install
npx prisma migrate deploy
npm run seed:dev
npm run dev
```

Em outro terminal:

```bash
cd web
npm install
npm run dev
```

### Testes

```bash
cd api
npm test
```

Roda os testes do modelo de previsão de recompra (`api/src/previsao.test.ts`). A verificação de tipos é `npm run typecheck`, em `api/` e em `web/`.

### Na Vercel

Dois projetos no mesmo repositório (Root Directory `api` e `web`) e um banco Neon. Na API: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `JWT_SECRET`, `SEED_ADMIN_EMAIL` e `SEED_SENHA`. No front: `API_URL` com o endereço da API. O deploy da API aplica as migrações e, com o banco vazio, cria a gerência. Passo a passo em [docs/guia-instalacao.md](docs/guia-instalacao.md#4-publicar-na-vercel).

### Banco inicial

Na primeira subida, com o banco vazio, a API cria só o usuário da gerência, o catálogo inicial de produtos (preços para a gerência conferir) e a configuração. Não há clientes, vendas nem vendedores fictícios.

## Acesso e permissões

| Papel | Pode |
| --- | --- |
| Vendedor | Ver tudo; cadastrar e editar clientes, oportunidades e contatos; baixar a cópia de segurança |
| Gerência (`ADMIN`) | Tudo do vendedor, mais: meta mensal, catálogo de produtos, usuários (criar, trocar senha, mudar acesso, desativar) e apagar os dados |

A sessão dura 12 horas e fica num cookie `httpOnly`. Senhas são guardadas com bcrypt.

## Banco de dados

O modelo está em [`api/prisma/schema.prisma`](api/prisma/schema.prisma) e as migrações em `api/prisma/migrations/`.

| Tabela | Conteúdo |
| --- | --- |
| `usuarios` | Nome, e-mail, hash da senha, papel (`ADMIN`/`VENDEDOR`), ativo |
| `clientes` | Cadastro do cliente e vendedor responsável |
| `produtos` | Catálogo com preço por kg; produtos removidos ficam inativos para não quebrar o histórico |
| `oportunidades` | Etapa do funil, responsável, prazo, próxima ação, data de fechamento |
| `itens_oportunidade` | Produtos de cada oportunidade: kg × preço por kg negociado |
| `interacoes` | Contatos com o cliente (canal, nota, quem registrou) |
| `configuracao` | Linha única com a meta mensal |

Valores em dinheiro e quilos usam `DECIMAL`. A data de fechamento (`fechado_em`) é marcada pela API quando a oportunidade entra em "Venda fechada" ou "Venda perdida", e apagada se ela voltar para uma etapa aberta.

## API REST

Todas as rotas ficam sob `/api` e, exceto login e `health`, exigem sessão. Erros voltam como `{ "erro": "mensagem em português" }`.

| Método e rota | O que faz |
| --- | --- |
| `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` | Sessão |
| `GET /usuarios` · `POST /usuarios`* · `PATCH /usuarios/:id`* | Usuários |
| `GET/POST /clientes` · `GET/PUT/DELETE /clientes/:id` | Clientes (excluir apaga oportunidades e contatos dele) |
| `GET/POST /oportunidades` · `PUT/DELETE /oportunidades/:id` | Oportunidades com os itens |
| `PATCH /oportunidades/:id/etapa` | Move no funil |
| `GET/POST /interacoes` | Contatos |
| `GET /produtos` · `PUT /produtos`* | Catálogo (o `PUT` recebe a lista inteira) |
| `GET /configuracao` · `PUT /configuracao`* | Meta mensal |
| `GET /backup` | Cópia de todos os dados em JSON (sem senhas) |
| `POST /admin/reset`* | `{ "modo": "zerar" }` |
| `GET /previsoes/recompra?horizonte=7` | Previsão de recompra por cliente, pedido sugerido e avaliação do modelo |
| `GET /health` | Verificação de saúde (usada pelo Docker) |

\* Só gerência.

## Estrutura

| Pasta | O que tem |
| --- | --- |
| `api/src/rotas/` | Um arquivo por recurso da API |
| `api/src/previsao.ts` | Modelo de previsão de recompra (sem acesso ao banco, testado em `previsao.test.ts`) |
| `api/src/dados-iniciais.ts` · `api/src/seed.ts` | Catálogo inicial e preparação do banco vazio |
| `api/api/index.js` · `api/vercel.json` · `web/vercel.json` | Deploy na Vercel |
| `web/app/` | Layout, estilos e uma página por tela (`/painel`, `/funil`, `/clientes`, `/recompra`, `/ajustes`) |
| `web/components/` | Estado e sessão (`crm-provider.tsx`), login, diálogos, ficha do cliente, gráfico |
| `web/lib/` | Cliente da API, tipos, constantes, formatação e cálculos do painel |

## Tecnologias

- **Front:** Next.js 16 (App Router), React 19 e TypeScript, sem biblioteca de componentes. Gráficos desenhados em SVG
- **API:** Node.js, Fastify 5, Zod para validar as entradas, JWT em cookie `httpOnly` e senhas com bcrypt
- **Banco:** PostgreSQL 17 com Prisma 6 (modelo e migrações)
- **Previsão de recompra:** TypeScript puro, sem biblioteca externa: média ponderada exponencialmente, distribuição normal e teorema de Bayes. Testes com o `node:test`
- **Infraestrutura:** Docker Compose com os três serviços e verificação de saúde
- Fontes do Google Fonts (Bricolage Grotesque, Public Sans, IBM Plex Mono). Tema claro e escuro automático, layout responsivo para celular

## Regras de negócio

- Uma **venda** é uma oportunidade na etapa `ganha`. A data da venda é a de fechamento (`fechado_em`).
- O **valor** de uma oportunidade é a soma de `kg × preço por kg` dos itens.
- **Situação do cliente:** sem compras = Prospecto; 1 compra = Novo; 2 ou mais = Recorrente; última compra há mais de 45 dias = Inativo.
- **Taxa de conversão:** vendas ganhas ÷ oportunidades encerradas (ganhas + perdidas) no período.

## Limitações conhecidas

- **Restaurar cópia de segurança:** a v2 só baixa a cópia em JSON. Restaurar a partir dela ainda não tem tela; hoje é preciso restaurar o banco (por exemplo, com `pg_dump`/`pg_restore`).
- **Arrastar no celular:** o arrastar-e-soltar do funil não funciona em tela de toque. No celular, a etapa é trocada pelo campo "Etapa" dentro da oportunidade.
- **HTTPS:** o Docker Compose sobe sem HTTPS. Para uso fora da rede local, é preciso colocar um proxy com certificado na frente e usar `COOKIE_SECURE=true`.
- **Previsão de recompra:**
  - Só prevê clientes que já compraram. Com uma compra só, usa o ritmo de clientes do mesmo tipo e a confiança fica baixa.
  - Considera apenas as vendas registradas no CRM. Compras feitas fora dele (no balcão, sem cadastro) não entram.
  - Não considera sazonalidade (São João, dezembro).
  - A validação só tem amostras quando há clientes com pelo menos 3 compras registradas.

## Protótipo v1

A primeira versão (protótipo) está em `crm-casa-da-charque.html`: um arquivo único em HTML, CSS e JavaScript puro, com os dados no `localStorage` do navegador. Para abrir, basta o navegador; para servir por HTTP, `python -m http.server 8765` e acessar `http://localhost:8765/crm-casa-da-charque.html`.

Limitações que levaram à v2: os dados ficavam só no navegador onde foram cadastrados, não havia login e limpar o navegador apagava o CRM.

## Cronograma

| Sprint | Entrega | Situação |
| --- | --- | --- |
| Sprint 3 (22/10 a 13/11) | Validar a v1 com a Casa da Charque; back-end com API REST, banco de dados e login por vendedor | Feito (v2) |
| Sprint 4 (16/11 a 04/12) | Previsão de recompra; correção de bugs; versão final (`v1.0.0`); vídeos e apresentação final | Em andamento |
| Futuro | Cadastrar os clientes reais e treinar a equipe; restaurar cópia de segurança pela tela; integração com WhatsApp; emissão de pedidos e estoque; ERP/financeiro; follow-up automático; sazonalidade na previsão | — |

## Equipe

| Integrante | Matrícula |
| --- | --- |
| Carlos Eduardo Nogueira Cabral | 016333454 |
| Danilo Leite Nunes | 01608104 |
| Gabriel Henrique Dos Santos Oliveira | 01607719 |
| Geraldo Barbosa Neto | 01600900 |
| João Pedro Souza de Oliveira | 01606352 |

## Documentação

- [Documentação final](docs/README.md): [manual do usuário](docs/manual-do-usuario.md), [manual técnico](docs/manual-tecnico.md), [modelo do banco de dados](docs/modelo-banco-de-dados.md), [arquitetura](docs/arquitetura.md) e [guia de instalação e execução](docs/guia-instalacao.md)
- [Documentação do projeto (planejamento)](https://claude.ai/artifact/NvFWCJN7ER4RSSLuNxG9as): tema, problema, objetivos, requisitos, casos de uso, backlog e cronograma
- [Protótipo publicado](https://claude.ai/artifact/UsVanHe12P5AMd9ZhAn7Xm)
