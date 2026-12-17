# Requisitos do sistema de vendas de crochê

Este documento consolida os requisitos informados para o sistema. Ele descreve o escopo desejado e não significa que todas as funcionalidades já estejam implementadas.

## 1. Objetivo e tecnologias

- Criar um sistema para a venda de projetos e produtos de crochê.
- Desenvolver o backend com Node.js.
- Desenvolver o frontend com React, seguindo as orientações visuais e funcionais abaixo.
- Organizar o frontend com componentes e, se apropriado, hooks reutilizáveis.
- Usar a paleta de cores:
  - `#1AAB69`
  - `#AB2E1A`
  - `#2B6B4E`
  - `#563029`
  - `#21332B`

## 2. Acesso, login e permissões

- O sistema deve apresentar uma tela de login.
- Deve haver acessos e permissões distintos para **vendedor(a)** e **cliente**.
- A pessoa vendedora deve poder cadastrar e gerenciar produtos, consultar pedidos, analisar pagamentos e atualizar o andamento das entregas.
- O cliente deve poder consultar o catálogo, gerenciar seu carrinho e endereços, fazer pedidos, acompanhar seu histórico e avaliar produtos entregues.
- O backend deve aplicar as permissões correspondentes às operações de cada perfil.

## 3. Catálogo e produtos

### 3.1 Cadastro e gestão

- A pessoa vendedora deve poder cadastrar produtos com:
  - Nome.
  - Preço.
  - Descrição.
  - Categoria.
  - Até três fotos por produto.
- As categorias disponíveis são:
  - Vestido.
  - Boné.
  - Roupas para bebê.
  - Naninha.
  - Amigurumi.
  - Top.
  - Bolsa.
  - Outros.
- O backend deve aceitar e armazenar a categoria selecionada no cadastro do produto.

### 3.2 Apresentação das fotos e detalhes

- Ao passar o mouse sobre as fotos de um produto no catálogo, a imagem deve avançar automaticamente para a próxima a cada dois segundos.
- Ao clicar na imagem, o cliente deve poder visualizar as fotos em tamanho maior e navegar entre elas com setas, no próprio ritmo.
- A visualização ampliada deve apresentar também as demais informações do produto.
- Ao abrir os detalhes do produto e rolar a página, o cliente deve encontrar as avaliações existentes ou uma mensagem informando que ainda não há avaliações.

### 3.3 Estoque e indisponibilidade

- Quando um produto for vendido, sua quantidade deve ser descontada automaticamente do estoque.
- O sistema deve impedir que um produto sem estoque seja vendido.
- Quando o estoque chegar a zero, o produto deve continuar aparecendo no catálogo com a imagem acinzentada e a mensagem **“Esgotado”**.

### 3.4 Pesquisa e filtros

- O catálogo deve ter uma coluna de filtros à esquerda.
- Deve haver um campo de busca por nome que encontre produtos sem exigir que o cliente digite o nome completo (busca aproximada).
- Deve ser possível ordenar por:
  - Menor preço.
  - Maior preço.
  - Mais vendidos.
  - Mais novos.
- Deve ser possível filtrar por categoria usando caixas de seleção para as categorias cadastradas.

### 3.5 Organização e navegação do catálogo

- O catálogo deve mostrar no máximo três linhas de produtos por página.
- Deve haver até quatro produtos por linha, totalizando até doze produtos por página.
- Setas abaixo da lista devem permitir navegar para os próximos produtos.

## 4. Cabeçalho, perfil e rodapé

### 4.1 Cabeçalho

- No topo, deve haver um ícone de perfil antes da saudação.
- A saudação deve ser personalizada com o nome do cliente, por exemplo: **“Olá, [nome]!”**.
- O carrinho deve ficar no lado direito do cabeçalho.
- O ícone do carrinho deve exibir a quantidade de produtos adicionados.
- Ao clicar no ícone do perfil, devem aparecer os dados do cliente, incluindo nome, e-mail e foto.
- A foto de perfil é opcional e deve ter um ícone de lápis para indicar a opção de edição.

### 4.2 Rodapé e atendimento

- Ao rolar até o fim da tela, o cliente deve encontrar uma seção compacta de contato com e-mail, telefone, Instagram e outros canais informados pela loja.
- Deve existir uma opção de SAC para dúvidas e reclamações.

## 5. Perfil e endereços do cliente

- O cliente deve poder cadastrar até cinco endereços de entrega.
- Para cadastrar um sexto endereço, deverá excluir um dos endereços existentes.
- Cada endereço deve aceitar:
  - Logradouro.
  - Número ou opção **“sem número”**.
  - Complemento opcional.
  - Ponto de referência opcional.
  - CEP.
  - Estado.
  - Cidade.
  - Bairro.
- Endereços salvos podem ser editados mesmo enquanto houver um pedido ativo.
- Se um pedido já estiver em rota, o sistema deve avisar que a alteração do endereço salvo não será repassada ao entregador.

## 6. Carrinho

- Ao clicar no carrinho, deve ser apresentada a lista dos produtos adicionados.
- Para cada produto, devem aparecer a quantidade, controles **+** e **−**, e o valor total daquele produto.
- O carrinho deve exibir também o total geral.
- Ao abrir o carrinho, todos os produtos devem começar selecionados.
- O cliente deve poder desmarcar produtos e escolher quais deseja comprar, ou remover os que não deseja.
- O checkout deve incluir somente os produtos selecionados; os demais devem permanecer no carrinho.
- Ao clicar no valor total, o cliente deve prosseguir para o pagamento e a finalização da compra.
- Se o carrinho estiver vazio, deve aparecer um ícone de carrinho de compras e uma mensagem informando que nenhum produto foi adicionado.

## 7. Pagamento e finalização da compra

- O cliente deve poder escolher entre Pix e cartão de crédito.
- O fluxo de pagamento é uma simulação acadêmica; não deve realizar uma transação financeira real.

### 7.1 Cartão de crédito

- Solicitar número do cartão, código de segurança, validade e quantidade de parcelas.
- Não fazer validação real do número do cartão; serão usados números fictícios.
- Permitir no máximo três parcelas, sem juros.
- Como medida de proteção, o sistema não deve armazenar o código de segurança nem dados completos do cartão.

### 7.2 Pix

- Exibir um QR code fictício.
- Mostrar abaixo do QR code o valor total a pagar.
- Informar que o comprovante deve ser anexado para aprovação do pedido.

## 8. Pedidos e acompanhamento do cliente

- O cliente deve ter uma aba **“Meus pedidos”** com o histórico de pedidos concluídos e em andamento.
- O cliente deve conseguir acompanhar o status de cada pedido.
- A pessoa vendedora é responsável por acompanhar todos os pedidos e atualizar manualmente seus status.
- Os status informados para o cliente são:
  - Pedido aprovado.
  - Pedido recusado.
  - Pedido em preparação.
  - Pedido em andamento.
  - Pedido a caminho.
  - Pedido entregue.
  - Entrega mal sucedida.
- O status não deve retroceder no fluxo normal: por exemplo, um pedido a caminho não deve voltar para preparação.
- Após uma entrega mal sucedida, a pessoa vendedora deve informar em quantos dias será feita uma nova tentativa e, quando a tentativa estiver a caminho, atualizar o status para **“Pedido a caminho”** novamente.
- O histórico do pedido deve refletir as atualizações de andamento e as tentativas de entrega.

## 9. Pagamentos e ações da pessoa vendedora

- Deve haver uma tela de pagamentos para a pessoa vendedora consultar os comprovantes Pix enviados pelos clientes.
- A pessoa vendedora deve poder aprovar ou recusar o comprovante.
- Ao recusar, deve informar o motivo da recusa e um telefone de contato para esclarecimentos; o cliente deve receber essas informações.
- Ao aprovar, o status deve ser atualizado para **“Pedido aprovado”**.
- A tela de gestão deve permitir acompanhar os pedidos e atualizar seus status manualmente.

## 10. Avaliações

- Quando um pedido for entregue, o cliente poderá avaliar o produto.
- A avaliação deve aceitar de zero a cinco estrelas.
- A descrição e os anexos da avaliação são opcionais.
- As avaliações devem aparecer nos detalhes do produto.
- Se um produto ainda não tiver avaliações, deve aparecer uma mensagem informando isso.

## 11. Pontos a definir antes da implementação

Os seguintes detalhes não foram especificados e devem ser definidos antes ou durante o desenvolvimento:

- Dados reais de contato da loja e canais de atendimento do SAC.
- Tipos, tamanhos máximos e limites de quantidade para fotos, comprovantes e anexos de avaliação.
- Critério e período usados para determinar os produtos “mais vendidos”.
- Se o contador do carrinho representa unidades totais ou produtos distintos.
- Em que momento o estoque é reservado/baixado no fluxo de pagamento simulado e como é liberado se o pagamento for recusado ou o pedido cancelado.
- Fluxo de aprovação para pagamentos simulados por cartão.
- Detalhes visuais complementares do frontend, a serem informados pelo solicitante.
