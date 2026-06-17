# AWS Study Platform

Plataforma de estudos para certificações AWS / Cloud — começando pela **AWS Certified AI Practitioner (AIF-C01)**.

## Stack

- **Frontend:** Next.js 14 (App Router) + TypeScript + Tailwind + shadcn/ui
- **Backend:** Node.js + Express + TypeScript
- **Banco:** Neon Postgres + Drizzle ORM
- **Auth:** E-mail/senha (bcrypt + JWT em cookie httpOnly) — _stub no MVP_
- **Conteúdo:** MDX + vídeos YouTube + links AWS
- **Deploy:** Vercel + Neon

## Estrutura (monorepo pnpm + Turborepo)

```
aws-study-platform/
├── apps/
│   ├── web/         # Next.js (front)
│   └── api/         # Express (back)
├── packages/
│   ├── db/          # Drizzle schema + client
│   ├── content/     # MDX da trilha AIF-C01
│   └── ui/          # (futuro) componentes compartilhados
└── turbo.json
```

## Rodando localmente

### Pré-requisitos

- Node 20+
- pnpm 9+ (`npm i -g pnpm`)
- Conta no Neon (https://neon.tech) — opcional no MVP (a página de trilha funciona sem DB)

### Setup

```bash
pnpm install

# Copie e ajuste as variáveis de ambiente
cp apps/web/.env.example apps/web/.env.local
cp apps/api/.env.example apps/api/.env

# (opcional) gerar schema no Neon
pnpm --filter @aws-study/db db:push
pnpm --filter @aws-study/db db:seed
```

### Dev

```bash
# Rodar tudo em paralelo (web + api)
pnpm dev

# Ou separadamente:
pnpm --filter @aws-study/web dev    # http://localhost:3000
pnpm --filter @aws-study/api dev    # http://localhost:4000
```

## Rotas do MVP

| Rota | Descrição |
|---|---|
| `/` | Landing |
| `/certificacoes` | Catálogo de certs |
| `/trilhas/ai-practitioner` | Página da trilha AIF-C01 |
| `/trilhas/ai-practitioner/[modulo]` | Página de cada módulo (MDX) |

## Endpoints da API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/certifications` | Lista de certs ativas |
| GET | `/certifications/:slug` | Detalhe + módulos |
| POST | `/auth/register` | Cadastro (stub) |
| POST | `/auth/login` | Login (stub) |
| POST | `/auth/logout` | Logout |
| POST | `/progress/:moduleId/complete` | Marca módulo como concluído |

## Próximas fases

- **Fase 2:** Auth real + progresso persistido
- **Fase 3:** Flashcards + simulados
- **Fase 4:** Adicionar SAA + Databricks DEA
- **Fase 5:** Admin panel

## Licença

MIT — uso pessoal / educacional.
