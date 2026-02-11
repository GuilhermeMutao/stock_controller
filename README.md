# Projeto Full-Stack de Upload e Processamento de Produtos

## Contexto

Este projeto é uma aplicação full-stack que permite o upload, processamento e armazenamento de arquivos CSV contendo uma lista de produtos. Ele foi desenvolvido como parte de um teste técnico e inclui funcionalidades de backend, frontend e mobile.

## Tecnologias Utilizadas

### Backend
- **Framework**: NestJS
- **Banco de Dados**: TypeORM com suporte ao PostgreSQL
- **Outras Bibliotecas**: csv-parse para leitura de arquivos CSV

### Frontend
- **Framework**: Next.js
- **Estilização**: TailwindCSS
- **Componentes**: React

### Mobile
- **Framework**: React Native
- **Gerenciamento de Estado**: Context API

## Funcionalidades

### Backend
1. **Upload de Arquivos CSV**: Permite o upload de arquivos CSV contendo produtos.
2. **Processamento em Lote**: Processa arquivos com até 200k linhas, com suporte a escalabilidade.
3. **Conversão de Moedas**: Integração com a [Exchange Rate API](https://github.com/fawazahmed0/exchange-api) para armazenar preços em múltiplas moedas (USD, EUR, BRL, etc.).
4. **Filtros e Ordenação**: Endpoint para listar produtos com suporte a filtros por nome, preço e data de validade.

### Frontend
1. **Upload de Arquivos**: Interface para upload de arquivos CSV.
2. **Indicador de Progresso**: Exibe o progresso do upload e processamento.
3. **Tabela de Produtos**: Permite visualizar os produtos processados com paginação e filtros.

### Mobile
1. **Histórico de Uploads**: Tela para visualizar o histórico de uploads realizados.
2. **Visualização de Produtos**: Tela para listar produtos processados.
3. **Upload via Mobile**: Permite o upload de arquivos diretamente do dispositivo móvel.

## Como Executar o Projeto

### Pré-requisitos
- Node.js
- Docker
- Yarn ou NPM

### Passos
1. Clone o repositório:
   ```bash
   git clone <URL_DO_REPOSITORIO>
   ```
2. Navegue até o diretório do projeto:
   ```bash
   cd stock_controller
   ```
3. Inicie os serviços com Docker:
   ```bash
   docker-compose up
   ```
4. Acesse o frontend em `http://localhost:3000` e o backend em `http://localhost:3001`.

## Melhorias Futuras
1. Implementar autenticação e autorização.
2. Adicionar testes automatizados (unitários e de integração).
3. Melhorar a interface mobile para suportar mais funcionalidades.

## Contato
Para dúvidas ou sugestões, entre em contato pelo GitHub ou crie uma issue neste repositório.
