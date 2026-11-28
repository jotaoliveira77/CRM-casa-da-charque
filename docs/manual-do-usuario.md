# Manual do usuário

CRM Casa da Charque, versão `v1.0.0`. Para a equipe de vendas e a gerência da Casa da Charque.

O CRM organiza os clientes, as negociações e as vendas da distribuidora num só lugar, compartilhado por toda a equipe. Ele também avisa quais clientes devem comprar de novo nos próximos dias e sugere o pedido.

## Sumário

1. [Entrar no sistema](#1-entrar-no-sistema)
2. [Navegação](#2-navegação)
3. [Painel](#3-painel)
4. [Funil de vendas](#4-funil-de-vendas)
5. [Clientes](#5-clientes)
6. [Previsão de recompra](#6-previsão-de-recompra)
7. [Ajustes](#7-ajustes)
8. [O que cada perfil pode fazer](#8-o-que-cada-perfil-pode-fazer)
9. [Uso no celular](#9-uso-no-celular)
10. [Perguntas frequentes](#10-perguntas-frequentes)

## Palavras usadas no sistema

| Palavra | Significado |
| --- | --- |
| **Oportunidade** | Uma negociação com um cliente: o que ele quer, quanto, por quanto e o que fazer a seguir |
| **Etapa** | Em que ponto a negociação está: de "Novo contato" até "Venda fechada" ou "Venda perdida" |
| **Venda** | Uma oportunidade que chegou em "Venda fechada" |
| **Contato** | Registro de uma conversa com o cliente: ligação, WhatsApp, visita, e-mail ou balcão |
| **Recompra** | Quando um cliente que já comprou volta a comprar |

## 1. Entrar no sistema

![Tela de login](img/01-login.png)

1. Abra o endereço do sistema no navegador (na própria máquina, `http://localhost:3000`).
2. Digite o **e-mail** e a **senha** que a gerência cadastrou para você.
3. Clique em **Entrar**.

A sessão dura 12 horas. Depois disso, o sistema pede o login de novo. Para sair antes, clique em **Sair**, no canto inferior esquerdo.

Esqueceu a senha? Peça para a gerência trocar em **Ajustes → Vendedores e acessos → Trocar senha**.

## 2. Navegação

O menu lateral leva às cinco telas: **Painel**, **Funil de vendas**, **Previsão de recompra**, **Clientes** e **Ajustes**. Embaixo do menu aparecem o seu nome, o seu perfil (Gerência ou Vendedor) e o botão **Sair**.

Enquanto o sistema estiver com os dados de demonstração, uma faixa amarela avisa "Dados de exemplo" no topo das telas.

Depois de qualquer alteração, uma mensagem curta confirma no rodapé da tela, por exemplo "Oportunidade salva." ou "Contato registrado.".

## 3. Painel

O resumo comercial. É a primeira tela depois do login.

![Painel](img/02-painel.png)

**Período.** No canto superior direito, escolha **Este mês**, **Mês passado**, **Últimos 90 dias** ou **Este ano**. Os indicadores e os produtos mais vendidos mudam junto.

**Indicadores:**

| Indicador | O que mostra |
| --- | --- |
| Vendas do período | Total vendido e quantidade de pedidos fechados |
| Ticket médio | Valor médio por pedido |
| Taxa de conversão | Das negociações encerradas no período, quantas viraram venda |
| Propostas abertas | Oportunidades em "Proposta enviada" ou "Negociação", e o valor delas |
| Aguardando retorno | Oportunidades em "Aguardando decisão" |
| Novos × recorrentes | Clientes que compraram pela primeira vez no período × clientes que já compravam |

**Meta comercial do mês.** Mostra quanto já foi vendido, a porcentagem da meta e quanto falta vender por dia até o fim do mês. O selo fica verde quando as vendas estão no ritmo para bater a meta. O gráfico compara os últimos 6 meses com a linha da meta.

**Produtos mais vendidos.** Em quilos e em reais, no período escolhido.

![Próximas ações e previsão de recompra no painel](img/03-painel-acoes-e-previsao.png)

**Próximas ações.** As negociações em aberto por ordem de prazo. As que passaram do prazo aparecem em vermelho, com "Atrasado". Clique no nome do cliente para abrir a oportunidade.

**Previsão de recompra.** Os clientes com mais chance de comprar nos próximos 7 dias, com o pedido sugerido. Clique em **Criar oportunidade** para abrir uma negociação já preenchida, ou em **Ver todas** para ir à tela completa ([seção 6](#6-previsão-de-recompra)).

**+ Nova oportunidade** abre o formulário de uma negociação nova ([seção 4.2](#42-criar-ou-editar-uma-oportunidade)).

## 4. Funil de vendas

Todas as negociações em andamento, organizadas por etapa.

![Funil de vendas](img/04-funil.png)

### 4.1 Quadro

As colunas são as etapas, da esquerda para a direita:

**Novo contato → Qualificação → Necessidade identificada → Proposta enviada → Negociação → Aguardando decisão → Venda fechada / Venda perdida**

O topo de cada coluna mostra quantas oportunidades ela tem e o valor somado. As colunas "Venda fechada" e "Venda perdida" mostram só os últimos 30 dias.

Cada cartão mostra o cliente, a descrição, os quilos, o valor, o prazo (vermelho se atrasado), o responsável, a origem e a próxima ação.

- **Mudar de etapa:** arraste o cartão para outra coluna. Ao soltar em "Venda fechada", a oportunidade vira uma venda com a data de hoje e passa a contar no painel.
- **Filtrar:** escolha um vendedor em **Todos os vendedores** ou digite parte do nome do cliente em **Buscar cliente…**.
- **Abrir:** clique no cartão.

### 4.2 Criar ou editar uma oportunidade

![Formulário de oportunidade](img/05-oportunidade.png)

Clique em **+ Nova oportunidade** (no funil, no painel ou na ficha do cliente) ou em um cartão existente. Preencha:

| Campo | Para que serve |
| --- | --- |
| Cliente | Obrigatório. Escolha na lista; se o cliente não existir, cadastre-o antes em Clientes |
| Descrição | Um nome curto, como "Reposição semanal" |
| Etapa | Em que ponto a negociação está. Também serve para mudar de etapa no celular |
| Responsável | Vendedor que cuida da negociação |
| Origem do cliente | Como o cliente chegou: Balcão CEASA, Indicação, WhatsApp, Instagram, Telefone, Visita do vendedor ou Recompra |
| Prazo | Data da próxima ação |
| Próxima ação | O que fazer a seguir, como "Ligar na quinta para confirmar" |
| Produtos | Um produto por linha, com os quilos e o preço por quilo. Ao escolher o produto, o preço da tabela é preenchido e pode ser alterado. **+ Adicionar produto** cria outra linha; **×** remove |
| Valor estimado | Calculado sozinho: soma de quilos × preço |
| Motivo da perda | Aparece quando a etapa é "Venda perdida" |
| Observações | Livre |

Clique em **Salvar**. Para apagar uma oportunidade, abra-a e clique em **Excluir** e depois em **Confirmar exclusão**.

## 5. Clientes

![Lista de clientes](img/06-clientes.png)

### 5.1 Lista

A lista mostra tipo, cidade, responsável, último contato, número de pedidos, total comprado e situação, ordenada pelo total comprado.

**Situação do cliente**, calculada sozinha:

| Situação | Quando |
| --- | --- |
| Prospecto | Ainda não comprou |
| Novo | Comprou uma vez |
| Recorrente | Comprou duas vezes ou mais |
| Inativo | A última compra foi há mais de 45 dias |

Use a busca (nome, CPF/CNPJ, cidade ou telefone) e os filtros de **tipo** e **situação** para encontrar clientes. Por exemplo, filtre "Inativo" para saber para quem ligar.

### 5.2 Ficha do cliente

Clique em um cliente para abrir a ficha.

![Ficha do cliente](img/07-ficha-do-cliente.png)

A ficha reúne:

- total comprado, número de pedidos, ticket médio e última compra;
- dados de contato. O link **abrir conversa** abre o WhatsApp do cliente;
- observações e preferências;
- oportunidades em aberto;
- histórico de compras, com data, produtos e valor;
- contatos registrados.

Na ficha você pode:

- **+ Nova oportunidade:** abre uma negociação já com o cliente escolhido;
- **Editar cadastro:** altera os dados do cliente;
- **Registrar contato:** no fim da ficha, escolha o canal (Ligação, WhatsApp, Visita, E-mail ou Balcão), escreva o que foi conversado e clique em **Registrar**. O contato fica no seu nome, com a data e a hora.

### 5.3 Cadastrar ou editar um cliente

Clique em **+ Novo cliente** na lista ou em **Editar cadastro** na ficha.

| Campo | Observação |
| --- | --- |
| Nome / razão social | Obrigatório |
| CPF / CNPJ | Opcional |
| Tipo de cliente | Varejo, Atacado, Restaurante, Distribuidor, Mercadinho ou Feirante. A previsão de recompra usa o tipo para clientes que compraram uma vez só |
| Telefone e WhatsApp | Opcionais |
| E-mail | Opcional; se preenchido, precisa ser válido |
| Cidade e UF | UF com 2 letras (padrão PE) |
| Responsável comercial | Vendedor que atende o cliente |
| Observações e preferências | Por exemplo: "prefere entrega cedo, paga no PIX" |

**Excluir cliente** apaga também todas as oportunidades, vendas e contatos dele. Por isso, pede confirmação ("Excluir cliente e histórico").

## 6. Previsão de recompra

O sistema aprende de quantos em quantos dias cada cliente costuma comprar e avisa quando ele deve comprar de novo, com a chance de isso acontecer e o pedido provável.

![Previsão de recompra](img/08-previsao-de-recompra.png)

### 6.1 Indicadores

| Indicador | O que mostra |
| --- | --- |
| Valor esperado | Quanto se espera vender em recompras na janela escolhida (soma de chance × valor de cada cliente) |
| Pedidos esperados | Quantos pedidos de recompra se espera receber na janela |
| Clientes em risco | Clientes que passaram muito do ritmo normal e podem ter ido para outro fornecedor |
| Erro médio da previsão | Em média, quantos dias a previsão errou nas compras passadas, comparado com a regra antiga de "30 dias sem comprar" |

### 6.2 Tabela

Os clientes aparecem em ordem de prioridade: primeiro os que juntam **mais chance** de comprar com **pedido maior**.

| Coluna | Como ler |
| --- | --- |
| Ritmo de compra | "a cada 21 dias ± 3 dias": intervalo de costume e variação. Também mostra quantos pedidos foram usados e a confiança da previsão |
| Última compra | Data e há quantos dias |
| Próxima compra | Data prevista: "em 3 dias" ou "3 dias atrás" |
| Chance em 7 dias | Probabilidade de o cliente comprar na janela. Para quem está atrasado, mostra também a chance de ele ainda ser cliente |
| Pedido sugerido | Valor e produtos que ele costuma pedir, na quantidade de costume e com o preço atual |
| Situação | **Compra prevista** (dentro da janela), **Passou da data**, **Risco de perda** ou **Em dia** |

**Confiança da previsão:** *alta* quando o cliente já tem vários pedidos num ritmo regular; *média* com poucos pedidos ou ritmo irregular; *baixa* para quem comprou uma vez só (o sistema usa o ritmo de clientes do mesmo tipo).

### 6.3 Como usar no dia a dia

1. Abra **Previsão de recompra** no começo do dia.
2. Comece pelos primeiros da lista com **Compra prevista** ou **Passou da data**: são as ligações que mais valem a pena.
3. Clique em **Criar oportunidade**. O formulário abre preenchido com o cliente, o pedido sugerido, a etapa "Proposta enviada", a origem "Recompra" e a próxima ação. Ajuste o que precisar e salve.
4. Clientes com **Risco de perda** pedem uma conversa diferente: entender se trocaram de fornecedor e por quê.
5. Quando o cliente já tem uma negociação aberta, aparece **No funil** no lugar do botão, para não duplicar.

**Janela:** troque entre 7, 14 e 30 dias para planejar a semana, a quinzena ou o mês. **Situação:** filtre, por exemplo, só os clientes em risco.

### 6.4 Como a previsão funciona

![Como a previsão funciona](img/09-previsao-como-funciona.png)

O quadro no fim da tela explica o cálculo em seis passos: ritmo, chance, risco de perda, pedido sugerido, prioridade e validação. A previsão é refeita sozinha a cada venda registrada: quanto mais vendas forem lançadas no sistema, melhor ela fica.

## 7. Ajustes

![Ajustes, visão da gerência](img/10-ajustes-gerencia.png)

| Quadro | O que faz | Quem pode alterar |
| --- | --- | --- |
| Meta comercial | Meta de vendas do mês, usada no painel. Altere e clique em **Salvar meta** | Gerência |
| Vendedores e acessos | **+ Usuário** cria um acesso (nome, e-mail, senha inicial e perfil). Em cada pessoa: **Trocar senha**, **Tornar gerência** / **Tornar vendedor**, **Desativar** / **Reativar** | Gerência |
| Produtos e preço por quilo | Catálogo e preço de tabela. **+ Produto** adiciona, **×** remove, **Salvar produtos** grava | Gerência |
| Cópia de segurança e dados | **Baixar cópia (JSON)** baixa todos os dados | Todos |
| | **Apagar dados e começar do zero** apaga clientes, vendas e contatos; mantém usuários, produtos e meta | Gerência |
| | **Recarregar exemplo** troca tudo pelos dados de demonstração | Gerência |

Os botões de apagar e recarregar pedem um segundo clique para confirmar (o texto muda para "Confirmar: …").

Observações:

- **Desativar** um vendedor corta o acesso dele na hora, mas mantém o nome nos clientes e vendas antigos.
- **Remover um produto** só o tira das listas de escolha; ele continua aparecendo nas vendas antigas.
- A gerência não pode desativar nem tirar o próprio acesso de gerência.

Para vendedores, a tela de Ajustes fica só para consulta:

![Ajustes, visão do vendedor](img/11-ajustes-vendedor.png)

## 8. O que cada perfil pode fazer

| Ação | Vendedor | Gerência |
| --- | --- | --- |
| Ver painel, funil, clientes e previsão | ✔ | ✔ |
| Cadastrar e editar clientes | ✔ | ✔ |
| Criar, editar, mover e excluir oportunidades | ✔ | ✔ |
| Registrar contatos | ✔ | ✔ |
| Baixar a cópia de segurança | ✔ | ✔ |
| Alterar a meta | | ✔ |
| Alterar produtos e preços | | ✔ |
| Criar usuários, trocar senhas, mudar perfil, desativar | | ✔ |
| Apagar os dados ou recarregar os dados de exemplo | | ✔ |

## 9. Uso no celular

<img src="img/12-celular.png" alt="Painel no celular" width="300">

O sistema funciona no navegador do celular, na mesma rede do servidor. O menu fica no topo, em uma linha que rola para o lado.

No celular, o arrastar do funil não funciona. Para mudar a etapa, toque no cartão, troque o campo **Etapa** e salve.

## 10. Perguntas frequentes

**Fechei uma venda pelo WhatsApp. Como registro?**
Abra a oportunidade do cliente (ou crie uma), confira os produtos e mude a etapa para **Venda fechada**, arrastando no funil ou pelo campo Etapa. A venda entra no painel com a data de hoje.

**Movi para "Venda fechada" por engano.**
Arraste de volta para a etapa certa. A data da venda é apagada e o valor sai das vendas.

**O cliente pediu um preço diferente da tabela.**
Altere o preço por quilo na linha do produto, dentro da oportunidade. O preço da tabela, em Ajustes, não muda.

**Por que um cliente não aparece na previsão de recompra?**
A previsão só considera clientes que já compraram pelo menos uma vez (oportunidade em "Venda fechada").

**Por que a previsão de um cliente está estranha?**
Confira se todas as vendas dele foram lançadas no sistema. Compras feitas sem registro não entram no cálculo. A confiança aparece na coluna "Ritmo de compra".

**Dois vendedores podem usar ao mesmo tempo?**
Sim. Os dados ficam no servidor e são compartilhados. Cada alteração recarrega os dados da tela de quem a fez; os outros veem a mudança na próxima ação ou ao recarregar a página.

**Apaguei um cliente sem querer.**
A exclusão não pode ser desfeita pela tela. Se houver uma cópia do banco, a gerência pode restaurar (ver o [Guia de instalação](guia-instalacao.md#cópia-de-segurança)).
