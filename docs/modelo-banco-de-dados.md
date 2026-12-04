# Modelo do banco de dados

CRM Casa da Charque, versão `v1.0.0`. Banco PostgreSQL 17.

- Modelo: [`api/prisma/schema.prisma`](../api/prisma/schema.prisma)
- Migração inicial (SQL gerado): [`api/prisma/migrations/20261110000000_inicial/migration.sql`](../api/prisma/migrations/20261110000000_inicial/migration.sql)
- Remoção da marcação de dados de exemplo: [`api/prisma/migrations/20261204000000_remove_dados_exemplo/migration.sql`](../api/prisma/migrations/20261204000000_remove_dados_exemplo/migration.sql)

## Diagrama entidade-relacionamento

```mermaid
erDiagram
  usuarios |o--o{ clientes : "é responsável por"
  usuarios |o--o{ oportunidades : "é responsável por"
  usuarios |o--o{ interacoes : "registra"
  clientes ||--o{ oportunidades : "tem"
  clientes ||--o{ interacoes : "tem"
  oportunidades ||--o{ itens_oportunidade : "contém"
  produtos ||--o{ itens_oportunidade : "aparece em"

  usuarios {
    text id PK
    text nome
    text email UK
    text senha_hash
    Papel papel
    boolean ativo
    timestamp criado_em
  }
  clientes {
    text id PK
    text nome
    text doc
    text tel
    text whatsapp
    text email
    text cidade
    char2 uf
    text tipo
    text obs
    text responsavel_id FK
    timestamp criado_em
    timestamp atualizado_em
  }
  produtos {
    text id PK
    text nome
    decimal preco_kg
    boolean ativo
  }
  oportunidades {
    text id PK
    text cliente_id FK
    text titulo
    Etapa etapa
    text responsavel_id FK
    text origem
    date prazo
    text proxima_acao
    text motivo_perda
    text obs
    timestamp criado_em
    timestamp fechado_em
    timestamp atualizado_em
  }
  itens_oportunidade {
    text id PK
    text oportunidade_id FK
    text produto_id FK
    decimal kg
    decimal preco_kg
  }
  interacoes {
    text id PK
    text cliente_id FK
    text usuario_id FK
    text canal
    text nota
    timestamp data
  }
  configuracao {
    int id PK
    decimal meta_mensal
  }
```

Uma oportunidade pode existir sem itens enquanto está nas primeiras etapas, por isso a relação com `itens_oportunidade` é de zero ou mais. O vendedor responsável é opcional em clientes, oportunidades e contatos (o campo fica vazio se o usuário for apagado), por isso o lado de `usuarios` é de zero ou um.

## Tipos enumerados

| Tipo | Valores |
| --- | --- |
| `Papel` | `ADMIN` (gerência), `VENDEDOR` |
| `Etapa` | `novo`, `qualificacao`, `necessidade`, `proposta`, `negociacao`, `aguardando`, `ganha`, `perdida` |

Nomes das etapas na tela: Novo contato, Qualificação, Necessidade identificada, Proposta enviada, Negociação, Aguardando decisão, Venda fechada, Venda perdida.

## Tabelas

As chaves primárias de texto são CUIDs gerados pelo Prisma. Datas e horas usam `TIMESTAMP(3)`, com milissegundos.

### `usuarios`

Pessoas que entram no sistema.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | `TEXT` | Chave primária |
| `nome` | `TEXT` | Obrigatório |
| `email` | `TEXT` | Obrigatório, **único**, guardado em minúsculas |
| `senha_hash` | `TEXT` | Hash bcrypt (custo 10). A senha nunca é guardada nem devolvida pela API |
| `papel` | `Papel` | Padrão `VENDEDOR` |
| `ativo` | `BOOLEAN` | Padrão `true`. Usuário inativo não entra e perde a sessão |
| `criado_em` | `TIMESTAMP(3)` | Padrão: agora |

Usuários não são apagados, só desativados, para manter o nome nos registros antigos.

### `clientes`

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | `TEXT` | Chave primária |
| `nome` | `TEXT` | Obrigatório (nome ou razão social). Índice `clientes_nome_idx` |
| `doc` | `TEXT` | CPF ou CNPJ, opcional |
| `tel`, `whatsapp` | `TEXT` | Opcionais |
| `email` | `TEXT` | Opcional; se preenchido, precisa ser um e-mail válido (validado na API) |
| `cidade` | `TEXT` | Opcional |
| `uf` | `CHAR(2)` | Padrão `PE`; a API exige 2 letras |
| `tipo` | `TEXT` | Um de: Varejo, Atacado, Restaurante, Distribuidor, Mercadinho, Feirante (validado na API) |
| `obs` | `TEXT` | Observações e preferências |
| `responsavel_id` | `TEXT` | Vendedor responsável → `usuarios.id`. Se o usuário for apagado, vira `NULL` |
| `criado_em` | `TIMESTAMP(3)` | Padrão: agora |
| `atualizado_em` | `TIMESTAMP(3)` | Atualizado pelo Prisma a cada alteração |

### `produtos`

Catálogo da distribuidora.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | `TEXT` | Chave primária |
| `nome` | `TEXT` | Obrigatório |
| `preco_kg` | `DECIMAL(10,2)` | Preço de tabela por quilo |
| `ativo` | `BOOLEAN` | Padrão `true`. Produto removido do catálogo fica `false` |

Um produto que já foi vendido não pode ser apagado (`RESTRICT` em `itens_oportunidade`). Por isso, remover um produto na tela de Ajustes só o marca como inativo: ele some das listas de escolha, mas continua aparecendo no histórico de vendas.

### `oportunidades`

Cada negociação com um cliente. Uma oportunidade na etapa `ganha` é uma venda.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | `TEXT` | Chave primária |
| `cliente_id` | `TEXT` | Obrigatório → `clientes.id`. Índice. Apagar o cliente apaga a oportunidade (`CASCADE`) |
| `titulo` | `TEXT` | Descrição; vazio vira "Oportunidade" |
| `etapa` | `Etapa` | Padrão `novo`. Índice |
| `responsavel_id` | `TEXT` | → `usuarios.id`, `SET NULL` |
| `origem` | `TEXT` | Balcão CEASA, Indicação, WhatsApp, Instagram, Telefone, Visita do vendedor ou Recompra |
| `prazo` | `DATE` | Data da próxima ação, opcional |
| `proxima_acao` | `TEXT` | O que fazer a seguir |
| `motivo_perda` | `TEXT` | Preenchido quando a venda é perdida |
| `obs` | `TEXT` | Observações |
| `criado_em` | `TIMESTAMP(3)` | Padrão: agora |
| `fechado_em` | `TIMESTAMP(3)` | Data em que entrou em `ganha` ou `perdida`. Índice. **Marcada pela API** |
| `atualizado_em` | `TIMESTAMP(3)` | Atualizado pelo Prisma |

**Regra da data de fechamento** (`dataFechamento` em `api/src/dominio.ts`):

- entrou em `ganha` ou `perdida` vindo de outra etapa → `fechado_em` = agora;
- continua na mesma etapa fechada → mantém a data;
- voltou para uma etapa aberta → `fechado_em` = `NULL`.

### `itens_oportunidade`

Produtos de cada oportunidade.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | `TEXT` | Chave primária |
| `oportunidade_id` | `TEXT` | → `oportunidades.id`, `CASCADE`. Índice |
| `produto_id` | `TEXT` | → `produtos.id`, `RESTRICT` |
| `kg` | `DECIMAL(10,2)` | Maior que zero (validado na API) |
| `preco_kg` | `DECIMAL(10,2)` | Preço negociado; pode ser diferente do preço de tabela. Zero ou mais |

O **valor** de uma oportunidade é a soma de `kg × preco_kg` dos itens. Não é guardado: é calculado quando necessário, para nunca ficar diferente dos itens.

### `interacoes`

Registro de contatos com o cliente.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | `TEXT` | Chave primária |
| `cliente_id` | `TEXT` | → `clientes.id`, `CASCADE`. Índice |
| `usuario_id` | `TEXT` | Quem registrou → `usuarios.id`, `SET NULL`. Preenchido pela API com o usuário logado |
| `canal` | `TEXT` | Ligação, WhatsApp, Visita, E-mail ou Balcão |
| `nota` | `TEXT` | Obrigatório: o que foi conversado |
| `data` | `TIMESTAMP(3)` | Padrão: agora |

### `configuracao`

Linha única (`id = 1`) com as configurações gerais.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | `INTEGER` | Sempre 1 |
| `meta_mensal` | `DECIMAL(12,2)` | Meta de vendas do mês, padrão 0 |

## Relacionamentos e exclusões

| Relação | Ao apagar o registro "pai" |
| --- | --- |
| `clientes` → `oportunidades`, `interacoes` | Apaga junto (`CASCADE`): excluir um cliente apaga o histórico dele |
| `oportunidades` → `itens_oportunidade` | Apaga junto (`CASCADE`) |
| `produtos` → `itens_oportunidade` | Impede (`RESTRICT`); por isso produtos são inativados, não apagados |
| `usuarios` → `clientes`, `oportunidades`, `interacoes` | Deixa o campo vazio (`SET NULL`) |

## Índices

| Índice | Uso |
| --- | --- |
| `usuarios_email_key` (único) | Login e impedir e-mail repetido |
| `clientes_nome_idx` | Listagem e busca por nome |
| `oportunidades_etapa_idx` | Funil e vendas (`etapa = 'ganha'`) |
| `oportunidades_cliente_id_idx` | Histórico do cliente e previsão de recompra |
| `oportunidades_fechado_em_idx` | Vendas por período |
| `itens_oportunidade_oportunidade_id_idx` | Itens de cada oportunidade |
| `interacoes_cliente_id_idx` | Contatos do cliente |

## Dados derivados (não guardados)

Estes valores são calculados a partir das tabelas e nunca gravados, para não ficarem desatualizados:

| Dado | Como é calculado | Onde |
| --- | --- | --- |
| Valor da oportunidade | Soma de `kg × preco_kg` dos itens | Front (`web/lib/calculos.ts`) e previsão |
| Situação do cliente | Sem compras: Prospecto; 1 compra: Novo; 2 ou mais: Recorrente; última compra há mais de 45 dias: Inativo | Front |
| Taxa de conversão | Vendas ganhas ÷ oportunidades encerradas no período | Front |
| Previsão de recompra | Modelo sobre as vendas fechadas de cada cliente | API (`api/src/previsao.ts`) |

## Consultas úteis

Para conferir os dados direto no banco (por exemplo, com DBeaver ou `psql` em `localhost:5432`, usuário `crm`, banco `crm`):

```sql
-- Vendas do mês corrente
SELECT c.nome, o.fechado_em, SUM(i.kg * i.preco_kg) AS valor
FROM oportunidades o
JOIN clientes c ON c.id = o.cliente_id
JOIN itens_oportunidade i ON i.oportunidade_id = o.id
WHERE o.etapa = 'ganha' AND o.fechado_em >= date_trunc('month', now())
GROUP BY c.nome, o.fechado_em
ORDER BY o.fechado_em;

-- Quilos vendidos por produto
SELECT p.nome, SUM(i.kg) AS kg
FROM itens_oportunidade i
JOIN produtos p ON p.id = i.produto_id
JOIN oportunidades o ON o.id = i.oportunidade_id
WHERE o.etapa = 'ganha'
GROUP BY p.nome
ORDER BY kg DESC;
```

## Migrações

As alterações no modelo são feitas no `schema.prisma` e viram uma migração SQL nova:

```bash
cd api
npx prisma migrate dev --name descricao-da-mudanca   # gera e aplica em desenvolvimento
```

Em produção (e no Docker), `prisma migrate deploy` aplica as migrações pendentes a cada subida da API.
