# RachaAí

Aplicação web full-stack para registrar despesas em grupo, acompanhar saldos e gerar o acerto otimizado (o menor número de transferências para deixar todos quites). Projeto desenvolvido a partir da especificação acadêmica do RachaAí.

## Funcionalidades (RF1-RF11)

- RF1 - Cadastro de usuário (`/cadastro`)
- RF2 - Login com JWT (`/login`)
- RF3 - Criar grupo, criador vira admin (`/app/grupos/novo`)
- RF4 - Adicionar membros por e-mail (tela do grupo)
- RF5 - Registrar despesa (`/app/grupos/:id/despesa`)
- RF6 - Divisão igual ou personalizada (tela de despesa)
- RF7 - Visualizar saldos do grupo (tela do grupo)
- RF8 - Gerar acerto otimizado, algoritmo guloso (`/app/grupos/:id/acerto`)
- RF9 - Confirmar pagamento (tela de acerto)
- RF10 - Histórico de despesas e acertos (`/app/grupos/:id/historico`)
- RF11 - Notificações (`/app/notificacoes`)

Além disso, o sistema oferece edição e exclusão completas:
- Grupos: editar nome/descrição e excluir (admin).
- Membros: remover membros ou sair do grupo, com regras de integridade.
- Despesas: editar (recalculando os saldos) e excluir.
- Notificações: excluir individualmente.

## Tecnologias

Frontend: React 18, Vite, Tailwind CSS, React Router, Axios.
Backend: Node.js (>=18), Express, JWT, bcryptjs.
Banco: PostgreSQL.
Testes: Jest, Supertest, pg-mem.

Nota sobre o hash de senha: a especificação cita `bcrypt`. Usamos `bcryptjs`, implementação em JS puro do mesmo algoritmo (Blowfish/bcrypt), sem dependência de compilação nativa. Os hashes são compatíveis com o `bcrypt` tradicional.

## Estrutura

```
rachaai/
├── backend/        API REST (Express + PostgreSQL)
│   ├── database/   schema.sql, seed.sql e scripts de carga
│   ├── src/        config, controllers, routes, middleware, utils
│   └── tests/      testes unitários e de integração
└── frontend/       SPA (React + Vite + Tailwind)
    └── src/        api, context, components, pages, utils
```

## Como rodar

Pré-requisitos: Node.js 18+ e npm, PostgreSQL 13+ em execução.

### 1. Banco de dados

Crie o banco e carregue o schema + dados de exemplo:

```bash
createdb rachaai            # ou via psql: CREATE DATABASE rachaai;

cd backend
cp .env.example .env        # ajuste DB_USER, DB_PASSWORD etc. se necessário
npm install
npm run db:schema           # cria as tabelas (schema.sql)
npm run db:seed             # popula com dados de demonstração
```

Os scripts usam as variáveis do `.env`. Dá para recriar tudo de uma vez com `npm run db:reset` (schema + seed), ou rodar manualmente: `psql -d rachaai -f database/schema.sql` e `psql -d rachaai -f database/seed.sql`.

### 2. Backend

```bash
cd backend
npm run dev                 # sobe a API em http://localhost:3001
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env        # opcional; em dev o Vite faz proxy de /api
npm install
npm run dev                 # abre em http://localhost:5173
```

O Vite redireciona `/api` para `http://localhost:3001`, então basta subir os dois.

## Credenciais de demonstração

Todos os usuários do seed usam a senha `senha123`:

- ana@email.com (Ana)
- bruno@email.com (Bruno)
- carla@email.com (Carla)
- diego@email.com (Diego)

Entre como ana@email.com para ver o cenário do protótipo (grupo Viagem Praia com saldo +R$ 45,00 e um acerto de 2 transferências).

## Testes

```bash
cd backend
npm test
```

Cobre o algoritmo de acerto (casos de saldo, otimização e número de transferências) e os endpoints da API (cadastro, login, grupos, despesas, saldos, acerto e confirmação) — 34 testes, usando `pg-mem` (não precisa de PostgreSQL para testar).

## Algoritmo de acerto otimizado (RF8)

Para cada membro: `saldo = total pago - total devido` (a soma é sempre zero). A estratégia gulosa casa repetidamente o maior credor com o maior devedor, transferindo o menor dos dois valores. Cada passo zera pelo menos uma pessoa, resultando em no máximo n-1 transferências. Os cálculos são feitos em centavos (inteiros) para evitar erros de ponto flutuante.

## Endpoints

Autenticação
```
POST   /api/auth/register          POST /api/auth/login        GET/PUT /api/auth/me
```

Grupos (criar, listar, ver, editar, excluir)
```
GET    /api/groups                 POST   /api/groups
GET    /api/groups/:id             PUT    /api/groups/:id      DELETE /api/groups/:id
```

Membros (adicionar, remover / sair)
```
POST   /api/groups/:id/members     DELETE /api/groups/:id/members/:idUsuario
```

Despesas (registrar, editar, excluir)
```
POST   /api/groups/:id/expenses
PUT    /api/groups/:id/expenses/:idDespesa
DELETE /api/groups/:id/expenses/:idDespesa
```

Acerto e histórico
```
GET    /api/groups/:id/settlement  POST /api/groups/:id/settlement/confirm
GET    /api/groups/:id/history
```

Notificações (listar, marcar lida, marcar todas, excluir)
```
GET    /api/notifications          PUT  /api/notifications/read-all
PUT    /api/notifications/:id/read DELETE /api/notifications/:id
```

### Regras de permissão e integridade

- Editar/excluir grupo: apenas administradores. A exclusão remove em cascata membros, despesas, divisões e acertos.
- Remover membro: o admin remove qualquer um; um membro comum só pode sair (remover a si mesmo). O criador não pode sair (deve excluir o grupo). Ninguém com despesas/divisões no grupo pode ser removido antes de essas despesas serem excluídas — isso preserva a consistência dos saldos.
- Editar/excluir despesa: qualquer membro do grupo; os saldos são recalculados automaticamente e as divisões antigas são substituídas.

## Licença

Projeto acadêmico desenvolvido para fins educacionais, distribuído sob a licença MIT (ver LICENSE).
