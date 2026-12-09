# Exchanger API

API em Node.js + Express (JavaScript) consumida pelo app [exchanger](../exchanger).

## Requisitos

- Node.js 22 ou superior

## Como rodar

```bash
cd API
npm install
cp .env.example .env
npm run dev
```

A API sobe em `http://localhost:3333`. Para conferir se está no ar: `GET /health`.

## Rotas

### `POST /users`: cadastro de usuário

Grava o usuário na tabela `usuarios` do Supabase. A senha é salva como hash bcrypt, nunca em texto puro.

```json
{ "name": "Maria Silva", "email": "maria@email.com", "password": "segredo123" }
```

| Status | Quando                         | Corpo da resposta                                        |
| ------ | ------------------------------ | -------------------------------------------------------- |
| `201`  | Usuário criado                 | `{ "id", "name", "email", "createdAt" }`                 |
| `400`  | Dados inválidos                | `{ "message", "fields": { "<campo>": "<erro>" } }`       |
| `409`  | E-mail já cadastrado           | `{ "message", "fields": { "email": "<erro>" } }`         |

Regras: nome com 2 a 100 caracteres, e-mail válido (salvo em minúsculas) e senha com 6 a 72 caracteres.

### `POST /sessions`: login

Confere e-mail e senha e devolve um token JWT de sessão (válido por `JWT_EXPIRES_IN`).

```json
{ "email": "maria@email.com", "password": "segredo123" }
```

| Status | Quando                         | Corpo da resposta                                        |
| ------ | ------------------------------ | -------------------------------------------------------- |
| `200`  | Login feito                    | `{ "token", "user": { "id", "name", "email", "createdAt" } }` |
| `400`  | Campos vazios                  | `{ "message", "fields": { "<campo>": "<erro>" } }`       |
| `401`  | E-mail ou senha incorretos     | `{ "message" }`                                          |

### `GET /users/me`: usuário logado (rota protegida)

Exige o header `Authorization: Bearer <token>`. Devolve `{ "id", "name", "email", "createdAt" }` ou `401` se o token faltar, for inválido ou tiver expirado.

Para proteger outras rotas, use o middleware `ensureAuthenticated`. Ele coloca o id do usuário em `req.userId`:

```ts
routes.get('/favoritos', ensureAuthenticated, listFavoritesController)
```

## Scripts

| Script        | Descrição                                                        |
| ------------- | ---------------------------------------------------------------- |
| `npm run dev` | Roda no computador, lendo o `.env` e reiniciando a cada alteração |
| `npm start`   | Roda sem reiniciar (as variáveis precisam estar no ambiente)      |
| `npm test`    | Roda os testes automáticos (Vitest)                               |

Não há etapa de build: o Node roda os arquivos de `src/` direto.

## Variáveis de ambiente

| Variável      | Padrão        | Descrição                       |
| ------------- | ------------- | ------------------------------- |
| `PORT`        | `3333`        | Porta do servidor               |
| `NODE_ENV`    | `development` | Ambiente de execução            |
| `CORS_ORIGIN` | `*`           | Origem permitida pelo CORS      |
| `SUPABASE_URL` | —            | URL do projeto no Supabase      |
| `SUPABASE_SECRET_KEY` | —     | Secret key do Supabase (somente na API, nunca no app) |
| `JWT_SECRET`  | —             | Chave que assina os tokens de sessão. Cada pessoa gera a sua (comando no `.env.example`) e nunca a commita |
| `JWT_EXPIRES_IN` | `7d`       | Validade do token (ex.: `1h`, `7d`) |

## Estrutura

```
src/
├── app.js           # Configuração do Express (middlewares e rotas); o Vercel usa este arquivo
├── server.js        # Sobe o servidor no computador (npm run dev)
├── config/          # Variáveis de ambiente
├── lib/             # Clientes externos (Supabase, JWT) e validação comum
├── routes/          # Definição das rotas
├── controllers/     # Validam a requisição e devolvem a resposta
├── services/        # Regras de negócio e acesso ao banco
├── errors/          # Erros da aplicação (AppError → status HTTP)
└── middlewares/     # Middlewares (login, erros, 404)
test/                # Testes automáticos (Supabase simulado)
```

## Conectando com o app

O endereço que o app usa para chegar na API depende de onde ele roda:

| Onde o app roda            | URL da API                    |
| -------------------------- | ----------------------------- |
| Web / simulador iOS        | `http://localhost:3333`       |
| Emulador Android           | `http://10.0.2.2:3333`        |
| Celular físico (Expo Go)   | `http://<IP-do-computador>:3333` |

No celular físico, o computador e o celular precisam estar na mesma rede Wi-Fi.

O app descobre esse endereço sozinho a partir do IP do Metro (veja [exchanger/lib/api.ts](../exchanger/lib/api.ts)). Para forçar outro endereço, crie `exchanger/.env.local` com `EXPO_PUBLIC_API_URL=http://<endereço>:3333` e reinicie o Expo.
