# Guia de instalação e execução

CRM Casa da Charque, versão `v1.0.0`.

Há três jeitos de rodar o sistema:

| Jeito | Para quem | Requisito |
| --- | --- | --- |
| **Com Docker** (recomendado) | Uso, demonstração e apresentação | Docker |
| **Sem Docker** | Desenvolvimento | Node.js 20.9+ e um PostgreSQL |
| **Na Vercel** | Uso pela equipe, pela internet | Conta na Vercel e um PostgreSQL gerenciado (Neon) |

## 1. Requisitos

### Com Docker

- **Windows 10/11:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) com WSL 2 ativado.
- **Linux:** Docker Engine com o plugin Compose (`docker compose version` precisa responder).
- **macOS:** Docker Desktop.
- Git, para baixar o código.
- Cerca de 2 GB livres em disco para as imagens.
- Portas livres: **3000** (sistema), **3333** (API) e **5432** (banco, só local).

### Sem Docker

- Node.js 20.9 ou superior (`node -v`).
- PostgreSQL 17 (ou 15+). Pode ser só o banco do Docker: `docker compose up -d db`.

## 2. Execução com Docker

### 2.1 Baixar o código

```bash
git clone https://github.com/jotaoliveira77/CRM-casa-da-charque.git
cd CRM-casa-da-charque
git checkout v1.0.0
```

O `git checkout v1.0.0` usa exatamente a versão entregue. Para a versão mais nova, fique na `main`.

### 2.2 (Opcional) Configurar senhas

Para testar na própria máquina, os valores padrão funcionam e este passo pode ser pulado. Para dados reais, ver [Antes de usar com dados reais](#antes-de-usar-com-dados-reais).

```bash
cp .env.example .env
```

### 2.3 Subir

```bash
docker compose up -d --build
```

A primeira vez leva alguns minutos: o Docker baixa as imagens, instala as dependências e compila o front e a API. Nas próximas, é rápido.

Na primeira subida, com o banco vazio, a API:

1. cria as tabelas;
2. cria o usuário da gerência, o catálogo inicial de produtos e a configuração.

O sistema começa sem clientes nem vendas: tudo é cadastrado pela equipe.

### 2.4 Conferir

```bash
docker compose ps
```

Os três serviços (`db`, `api`, `web`) precisam aparecer como `Up`, e `db` e `api` como `(healthy)`.

### 2.5 Acessar

Abra **http://localhost:3000** e entre com:

| Usuário | E-mail | Senha |
| --- | --- | --- |
| Gerência | `gerencia@casadacharque.local` | `charque123` |

São credenciais de desenvolvimento, definidas por `SEED_ADMIN_EMAIL` e `SEED_SENHA`. Os vendedores são criados pela gerência em **Ajustes → Vendedores e acessos**.

**Pelo celular, na mesma rede Wi-Fi:** descubra o IP do computador (`ipconfig` no Windows, `ip addr` no Linux) e abra `http://<ip-do-computador>:3000`. No Windows, o firewall pode pedir permissão na primeira vez.

### 2.6 Parar e voltar

```bash
docker compose down        # para; os dados continuam salvos
docker compose up -d       # sobe de novo, sem recompilar
```

### Antes de usar com dados reais

1. Edite o `.env` e troque:
   - `POSTGRES_PASSWORD`: senha forte para o banco;
   - `JWT_SECRET`: texto aleatório com 32 caracteres ou mais (por exemplo, a saída de `openssl rand -hex 32`);
   - `SEED_ADMIN_EMAIL` e `SEED_SENHA`: e-mail e senha inicial da gerência.
2. Suba com o banco vazio: `docker compose down -v` (apaga o banco!) e depois `docker compose up -d --build`.
3. Entre como gerência e, em **Ajustes**:
   - troque a senha da gerência;
   - cadastre os vendedores reais;
   - confira o catálogo de produtos e os preços;
   - defina a meta do mês.
4. Se o sistema for acessado pela internet, coloque-o atrás de um proxy com HTTPS (Nginx, Caddy, Traefik) e use `COOKIE_SECURE=true`.

Para apagar o que foi cadastrado em testes, use **Ajustes → Apagar dados e começar do zero**: apaga clientes, vendas e contatos, e mantém usuários, produtos e meta.

## 3. Execução sem Docker (desenvolvimento)

### 3.1 Banco

Com o banco do Docker:

```bash
docker compose up -d db
```

Ou crie, num PostgreSQL instalado, um usuário `crm` com senha `crm` e um banco `crm`.

### 3.2 API

```bash
cd api
cp .env.example .env       # ajuste o DATABASE_URL se o banco for outro
npm install
npx prisma migrate deploy
npm run seed:dev
npm run dev                # http://localhost:3333
```

### 3.3 Front

Em outro terminal:

```bash
cd web
npm install
npm run dev                # http://localhost:3000
```

O front repassa `/api` para `http://localhost:3333`. Para outro endereço, defina `API_URL` antes do `npm run dev` ou do `npm run build`.

### 3.4 Testes e verificações

```bash
cd api && npm test && npm run typecheck
cd ../web && npm run typecheck && npm run build
```

## 4. Publicar na Vercel

O sistema vira **dois projetos na Vercel**, ligados ao mesmo repositório, e um banco PostgreSQL gerenciado:

| Projeto | Root Directory | O que roda |
| --- | --- | --- |
| API | `api` | Uma função (`api/api/index.js`) que atende todas as rotas com o Fastify. O `api/vercel.json` reescreve qualquer caminho para ela |
| Front | `web` | Next.js. Repassa `/api/*` para a API, então o cookie de sessão fica no endereço do front e não é preciso configurar CORS |

### 1. Banco

No projeto da API, em **Storage → Create Database**, crie um banco **Neon** (Postgres) e conecte ao projeto. A integração cria `DATABASE_URL` (com pooler, usada pela API) e `DATABASE_URL_UNPOOLED` (direta, usada pelas migrações). Em outro provedor (Supabase, por exemplo), cadastre as duas variáveis à mão; se só houver uma URL, use o mesmo valor nas duas.

### 2. Projeto da API

1. **Add New → Project**, importe o repositório e escolha **Root Directory = `api`**. O resto vem do `api/vercel.json`.
2. Variáveis de ambiente:

   | Variável | Valor |
   | --- | --- |
   | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Criadas pela integração do banco |
   | `JWT_SECRET` | Texto aleatório com 32+ caracteres (`openssl rand -hex 32`) |
   | `SEED_ADMIN_EMAIL` | E-mail real da gerência |
   | `SEED_SENHA` | Senha inicial da gerência (8+ caracteres) |

   `COOKIE_SECURE` já vale `true` na Vercel.
3. **Deploy.** O build (`npm run vercel-build`) gera o Prisma Client, aplica as migrações, compila o TypeScript e, se o banco estiver vazio, cria o usuário da gerência e o catálogo inicial de produtos. Nos deploys seguintes, só aplica as migrações novas.
4. Confira `https://<api>.vercel.app/api/health`: deve responder `{"ok":true}`.

### 3. Projeto do front

1. **Add New → Project**, mesmo repositório, **Root Directory = `web`** (framework Next.js).
2. Variável `API_URL` = endereço da API, sem barra no fim (ex.: `https://crm-casa-da-charque-api.vercel.app`). Sem ela o build falha de propósito.
3. **Deploy** e abra o endereço do front.

### 4. Primeiro acesso

Entre com `SEED_ADMIN_EMAIL` / `SEED_SENHA` e, em **Ajustes**: troque a senha da gerência, cadastre os vendedores, confira os produtos e preços e defina a meta do mês. O sistema começa vazio, sem clientes nem vendas. Depois disso, `SEED_SENHA` pode ser apagada das variáveis.

Os *previews* da Vercel usam o mesmo banco da produção, a menos que você configure outro banco para o ambiente Preview: uma migração num pull request seria aplicada nos dados reais.

## 5. Operação

### Ver os logs

```bash
docker compose logs -f api
docker compose logs -f web
```

### Cópia de segurança

**Pela tela:** **Ajustes → Baixar cópia (JSON)**. Gera um arquivo com todos os dados, sem senhas. Serve para guardar e consultar; a restauração por esse arquivo ainda não tem tela.

**Pelo banco (cópia completa, com restauração):**

```bash
# Gerar
docker compose exec -T db pg_dump -U crm -d crm -Fc > crm-$(date +%F).dump

# Restaurar (substitui os dados atuais)
docker compose exec -T db pg_restore -U crm -d crm --clean --if-exists < crm-AAAA-MM-DD.dump
```

### Atualizar para uma versão nova

```bash
git pull
docker compose up -d --build
```

As migrações novas são aplicadas sozinhas quando a API sobe. Os dados são mantidos.

### Apagar tudo

```bash
docker compose down -v
```

Apaga também o volume `dados-postgres`, ou seja, **todo o banco**. Na próxima subida, o sistema começa do zero.

## 6. Problemas comuns

| Sintoma | Causa provável | Solução |
| --- | --- | --- |
| `port is already allocated` ao subir | Outro programa usa a porta 3000, 3333 ou 5432 | Feche o programa, ou troque a porta da esquerda em `docker-compose.yml` (por exemplo, `"3001:3000"`) |
| `api` não fica `healthy`; log diz `JWT_SECRET precisa ter pelo menos 16 caracteres` | `JWT_SECRET` curto no `.env` | Use um valor maior e suba de novo |
| `api` reinicia com erro de conexão ao banco | `POSTGRES_PASSWORD` mudou depois de o banco ser criado | Volte a senha antiga, ou apague o banco com `docker compose down -v` |
| Página mostra erro ao carregar os dados ("Sem conexão com o servidor" ou "Erro 500 no servidor") | API parada ou com erro | `docker compose ps` e `docker compose logs api` |
| Pelo celular ou por IP, o login aceita e volta para a tela de login | `COOKIE_SECURE=true` sem HTTPS (o navegador só guarda o cookie em HTTPS ou em `localhost`) | Use `COOKIE_SECURE=false` em acesso por `http://` |
| No Windows, `docker` não é reconhecido | Docker Desktop fechado ou WSL 2 desativado | Abra o Docker Desktop e espere "Engine running" |
| `api` não sobe; log diz `Banco vazio: defina SEED_ADMIN_EMAIL e SEED_SENHA` | Banco novo sem as credenciais iniciais | Defina as duas variáveis e suba (ou faça o deploy) de novo |
| Na Vercel, o build do front falha com `Defina API_URL` | Variável `API_URL` ausente no projeto do front | Cadastre `API_URL` com o endereço da API e refaça o deploy |
| Na Vercel, o login volta para a tela de login | `API_URL` aponta para endereço errado, ou a API não responde | Abra `<API_URL>/api/health` e confira os logs da função da API |
| Mudei o código do front e nada mudou | Imagem antiga | `docker compose up -d --build` |

## 7. Roteiro para a apresentação

Na véspera:

1. `docker compose up -d --build` no computador da apresentação, conectado à mesma rede que será usada.
2. Entrar como gerência e conferir que há clientes e vendas cadastrados para mostrar o Painel e a Previsão de recompra (a previsão precisa de clientes com compras registradas).
3. Percorrer Painel, Funil, Clientes, Previsão de recompra e Ajustes.
4. Testar o login de um vendedor criado em Ajustes.
5. Deixar os vídeos de fluxo de uso à mão, como plano B se a rede ou o Docker falharem.

No dia: subir com `docker compose up -d` pelo menos 5 minutos antes e abrir `http://localhost:3000`.
