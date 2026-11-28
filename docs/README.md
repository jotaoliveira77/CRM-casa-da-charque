# Documentação do CRM Casa da Charque

Documentação final da versão `v1.0.0`. Projeto de Intervenção do Grupo 10, Ciência da Computação, UNINASSAU Graças, 2026.

| Documento | Para quem | Conteúdo |
| --- | --- | --- |
| [Manual do usuário](manual-do-usuario.md) | Vendedores e gerência | Como usar cada tela, passo a passo, com capturas de tela |
| [Manual técnico](manual-tecnico.md) | Quem mantém o sistema | Tecnologias, estrutura do código, variáveis de ambiente, API REST, algoritmo da previsão de recompra, regras de negócio, segurança e como evoluir |
| [Modelo do banco de dados](modelo-banco-de-dados.md) | Quem mantém o sistema | Diagrama entidade-relacionamento, tabelas, colunas, relacionamentos, índices e migrações |
| [Arquitetura do sistema](arquitetura.md) | Quem mantém ou avalia o sistema | Serviços, camadas, fluxos de login, funil e previsão, implantação com Docker e decisões de projeto |
| [Guia de instalação e execução](guia-instalacao.md) | Quem instala ou apresenta | Requisitos, execução com e sem Docker, primeiro acesso, cópia de segurança e problemas comuns |

Os diagramas usam [Mermaid](https://mermaid.js.org/) e aparecem desenhados no GitHub.

## Resumo do sistema

CRM web para a Casa da Charque, distribuidora de charque e carnes salgadas na CEASA de Recife-PE. Reúne clientes, funil de vendas, contatos e indicadores comerciais, com login por vendedor. O componente de processamento é a **previsão de recompra**: aprende o ritmo de compra de cada cliente, estima a chance de ele comprar nos próximos dias, aponta quem está em risco de ser perdido e sugere o pedido.

| Camada | Tecnologia |
| --- | --- |
| Front | Next.js 16, React 19, TypeScript |
| API | Node.js, Fastify 5, Prisma 6, Zod |
| Banco | PostgreSQL 17 |
| Execução | Docker Compose |

Para rodar: `docker compose up -d --build` e abrir `http://localhost:3000`. Detalhes no [Guia de instalação](guia-instalacao.md).

## Equipe

| Integrante | Matrícula |
| --- | --- |
| Carlos Eduardo Nogueira Cabral | 016333454 |
| Danilo Leite Nunes | 01608104 |
| Gabriel Henrique Dos Santos Oliveira | 01607719 |
| Geraldo Barbosa Neto | 01600900 |
| João Pedro Souza de Oliveira | 01606352 |
