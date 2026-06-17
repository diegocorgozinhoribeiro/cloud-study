# AWS Study Platform v4 — Quickstart

Plataforma para trilhas de estudo de certificacoes AWS / Cloud. MVP focado em **AWS Certified AI Practitioner (AIF-C01)**, com **15 modulos MDX** (extraidos do repositorio do Thiago), **flashcards globais E por modulo**, **perguntas rapidas por modulo** e **simulado completo** com tela de resultado.

## Novidades da v4

- 15 modulos completos do AIF-C01 (introducao, GenAI, ML, FM/LLMs, Bedrock, SageMaker, IA responsavel, Dados, Prompts, GenAI na AWS, Seguranca, Casos de uso, Servicos, Integracao, Boas praticas).
- Cada modulo tem agora 2 cards no topo: **Flashcards do modulo** e **Perguntas rapidas**.
- Flashcards globais do certificado continuam acessiveis em `/trilhas/ai-practitioner/flashcards`.
- Admin ganha upload de modulo via MDX com preview e edicao em `/admin/modulos/upload`.
- Tela de login/cadastro agora mostra o erro inline (alem do toast).

## Stack

- **Web**: Next.js 14 App Router + Tailwind + MDX (next-mdx-remote)
- **API**: Node + Express + JWT (cookie httpOnly) + zod + gray-matter
- **DB**: Neon Postgres + Drizzle ORM
- **Monorepo**: pnpm workspaces + turbo

## Estrutura

```
apps/
  api/           # Express + Drizzle (auth, certs, progresso, inscricoes, flashcards, simulado, admin, module-content, admin-modules)
  web/           # Next.js (frontend completo incluindo /admin/modulos/upload)
packages/
  db/            # Schema Drizzle + seed + scripts (db:push, db:seed, db:make-admin)
  content/       # MDX dos modulos por certificacao (ai-practitioner/01-... ate 15-...)
```

## Setup local

1. **Instalar deps** (note que adicionamos `gray-matter` na API):
   ```bash
   pnpm install
   ```

2. **Configurar `.env`** na raiz (e em `packages/db/.env`):
   ```
   DATABASE_URL=postgres://USER:PASS@HOST/db?sslmode=require
   JWT_SECRET=<gere com: openssl rand -hex 32>
   WEB_URL=http://localhost:3000
   PORT=4000
   NEXT_PUBLIC_API_URL=http://localhost:4000
   ```
   > No Windows, salve como **UTF-8 sem BOM**. Use VS Code (canto inferior direito) ou:
   > ```powershell
   > [System.IO.File]::WriteAllText('.env', $conteudo, [System.Text.UTF8Encoding]::new($false))
   > ```

3. **Aplicar schema** (a v4 adiciona `module_id` em flashcards e a tabela `module_quick_questions`):
   ```bash
   cd packages/db
   pnpm db:push
   ```

4. **Seed** (cria/atualiza certificacao AIF-C01, 15 modulos, ~120 flashcards por modulo, ~75 perguntas rapidas, flashcards globais e questoes do simulado):
   ```bash
   pnpm db:seed
   ```
   O seed e idempotente: pode rodar varias vezes. Ele preserva o simulado se ja existir.

5. **Subir tudo** (na raiz):
   ```bash
   pnpm dev
   ```
   - Web em `http://localhost:3000`
   - API em `http://localhost:4000`

## Virar admin

1. Crie sua conta em `http://localhost:3000/signup`.
2. Rode:
   ```bash
   cd packages/db
   pnpm db:make-admin seu-email@dominio.com
   ```
3. Refresh no site: o link **Admin** aparece no header.

## Fluxo de adicionar/editar modulos via UI (novo na v4)

Acesse `/admin/modulos/upload` (so admin enxerga):

1. Escolha a certificacao.
2. Faca upload de um arquivo `.mdx` (ou cole o conteudo). Um **template** ja vem preenchido para guiar o frontmatter.
3. Opcionalmente, cole **flashcards** e **perguntas rapidas** no formato `Pergunta | Resposta` (uma por linha) ou JSON.
4. Clique em **Gerar preview**. Voce ve o frontmatter parseado, contagem de linhas/caracteres e avisos de validacao.
5. Clique em **Importar modulo**: o MDX e gravado em `packages/content/<certSlug>/NN-slug.mdx`, e o modulo (mais flashcards + perguntas rapidas) e criado/atualizado no banco.
6. Se quiser editar um modulo ja existente: clique em **Carregar existente**, informe o slug, ajuste e importe de novo (substitui).

Exemplo de frontmatter minimo:

```
---
slug: meu-modulo
title: "Titulo do modulo"
domain: "Domain 3 - Foundation Models"
order: 16
estimatedMinutes: 45
summary: "Resumo curto que aparece na trilha."
videos:
  - title: "Video recomendado"
    url: "https://www.youtube.com/watch?v=XXXX"
resources:
  - title: "Doc oficial"
    url: "https://docs.aws.amazon.com/..."
---
```

## Endpoints novos da v4

### Por modulo (publicos / logado)
- `GET /modules/:certSlug/:moduleSlug/flashcards`
- `GET /modules/:certSlug/:moduleSlug/quick-questions`

### Admin
- `POST /admin/modules/preview`  -> parseia o MDX e devolve frontmatter + issues
- `POST /admin/modules/import`   -> cria/atualiza o modulo no DB e grava o arquivo
- `GET  /admin/modules/:certSlug/:moduleSlug/source` -> devolve MDX + flashcards + perguntas existentes

## Como o conteudo dos 15 modulos foi gerado

O conteudo da v4 foi extraido do repositorio publico do Thiago Codelab (https://github.com/Thiago-code-lab/aws-certified-ai-practitioner-brasil) usando um parser Python:

- Cada pasta `01-...` ate `15-...` foi convertida em um MDX em `packages/content/ai-practitioner/`.
- Os `flashcards.md` e `questoes.md` de cada modulo viraram flashcards do modulo e perguntas rapidas, respectivamente.
- O resultado consolidado fica em `packages/db/data/aif-c01-modules.json`, lido pelo `pnpm db:seed`.
- Para regerar a partir do repo atualizado, execute o script Python `build_modules.py` (incluso no zip da raiz).

Qualquer atualizacao manual de um modulo pode ser feita direto pela tela `/admin/modulos/upload` sem precisar do parser.

## Login: erro inline

Quando o usuario erra a senha ou o e-mail nao existe, agora a tela de login/cadastro mostra a mensagem em um alerta vermelho dentro do formulario (alem do toast no canto superior). Mensagens conhecidas (credenciais invalidas, e-mail ja cadastrado) sao traduzidas para portugues claro.

## Comandos uteis

```bash
pnpm install               # instalar (precisa rodar de novo na v4 por causa do gray-matter)
pnpm db:push               # aplicar schema
pnpm db:seed               # popular 15 modulos + flashcards + perguntas + simulado
pnpm dev                   # subir web + api
pnpm --filter @aws-study/api dev    # so API
pnpm --filter web dev               # so web
```
