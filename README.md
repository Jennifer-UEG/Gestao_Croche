# Fio & Encanto — Sistema de Vendas de Crochê

Sistema full-stack em **Node.js + Express + SQLite (`node:sqlite`)** e **React + Vite** para venda de peças de crochê artesanais, com perfis distintos para **cliente** e **vendedora**.

## Requisitos e inicialização

- Node.js 22.5 ou superior (para usar o módulo SQLite integrado)
- Uma chave administrativa com no mínimo 32 caracteres no `.env`

### 1. Configurar ambiente e instalar dependências

```powershell
npm.cmd install
npm.cmd --prefix frontend install
Copy-Item .env.example .env
```

Edite `.env` e substitua `ADMIN_API_KEY` por uma chave aleatória (mínimo 32 caracteres).

### 2. Iniciar em desenvolvimento

Backend (API em `http://localhost:3000`):

```powershell
npm.cmd run dev
```

Frontend React (em `http://localhost:5173`, com proxy para `/api` e `/uploads`):

```powershell
npm.cmd run frontend:dev
```

### 3. Build de produção

Para gerar o bundle React em `frontend/dist` e servir tudo pelo backend em `http://localhost:3000`:

```powershell
npm.cmd run frontend:build
npm.cmd start
```

## Contas de demonstração

Criadas automaticamente na primeira inicialização:

- **Cliente**: `cliente@croche.com` / `croche123`
- **Vendedora**: `vendedora@croche.com` / `croche123`

Novos clientes também podem criar conta diretamente na tela de login.

## Principais funcionalidades

- **Autenticação e permissões**: login com JWT HMAC-SHA256 para cliente e vendedora (compatível também com `x-admin-api-key` e `x-tracking-token`).
- **Catálogo e filtros**: 8 categorias (`Vestido`, `Boné`, `Roupas para bebê`, `Naninha`, `Amigurumi`, `Top`, `Bolsa`, `Outros`), até 3 fotos por produto, carrossel automático a cada 2s ao passar o mouse, visualização ampliada com setas e avaliações, busca aproximada por nome, ordenação (menor preço, maior preço, mais vendidos, mais novos), paginação 4×3 (12 itens/página) e aviso de produto *Esgotado* acinzentado quando `stock === 0`.
- **Perfil e endereços**: foto de perfil opcional com ícone de edição, cadastro de até 5 endereços com opção "sem número" e alerta quando houver pedido em rota.
- **Carrinho e checkout simulado**: seleção parcial via checkboxes, contador de unidades no cabeçalho, pagamento simulado por Cartão (até 3× sem juros, sem armazenar CVV ou número completo) e Pix (QR Code fictício + anexo de comprovante).
- **Gestão da vendedora**: cadastro/edição de produtos e fotos, análise de comprovantes Pix (aprovação ou recusa com motivo e telefone), atualização manual de status sem retrocesso, registro de entrega mal sucedida com prazo em dias para nova tentativa, e atendimento SAC.
- **Avaliações**: clientes avaliam produtos entregues de 0 a 5 estrelas com descrição e até 3 anexos opcionais.

## Testes

```powershell
node --test
```
