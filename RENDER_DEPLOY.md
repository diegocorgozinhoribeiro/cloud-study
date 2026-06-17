# Deploy no Render (web + api + banco)

Você consegue subir o projeto inteiro **apenas no Render**. O Vercel não é obrigatório. Esse guia usa:

- **Render Web Service** para a API (Express)
- **Render Web Service** para o site (Next.js)
- **Neon Postgres** para o banco (free permanente). Se preferir, dá pra trocar pelo Postgres do próprio Render.

O arquivo `render.yaml` na raiz já declara tudo. Você só importa o repo no Render como **Blueprint** e configura 1 secret (DATABASE_URL).

---

## 1. Sobe o código no GitHub

```bash
cd C:\dev\cloud-study
git init
git add .
git commit -m "setup render"
git branch -M main
git remote add origin https://github.com/SEU_USER/aws-study-platform.git
git push -u origin main
```

> Não suba `.env`. Confira o `.gitignore`.

## 2. Cria o banco no Neon (recomendado)

Você já tem. Só vai precisar do connection string (algo como `postgres://user:pass@ep-xxxxx.neon.tech/dbname?sslmode=require`).

Se quiser usar o Postgres do Render em vez do Neon: descomente o bloco final do `render.yaml`.

## 3. Roda a migration uma vez (do seu PC contra o banco de prod)

No seu Windows, com o `.env` do `packages/db` apontando pro banco de prod:

```powershell
cd C:\dev\cloud-study\packages\db
pnpm db:push     # cria/atualiza schema no banco do Neon
pnpm db:seed     # popula 15 módulos, flashcards, perguntas, simulado
pnpm db:make-admin seu@email.com   # te promove a admin
```

## 4. Importa o Blueprint no Render

1. Acessa https://dashboard.render.com
2. Clica em **New +** > **Blueprint**
3. Conecta o GitHub e seleciona o repo `aws-study-platform`
4. O Render lê o `render.yaml` e mostra 2 services pra criar:
   - `aws-study-api`
   - `aws-study-web`
5. Em `aws-study-api`, cola o valor do **DATABASE_URL** (Neon connection string)
6. Clica em **Apply**

O Render vai:
- Instalar deps (`pnpm install`)
- Buildar o Next (`pnpm --filter @aws-study/web build`)
- Subir API em `https://aws-study-api.onrender.com`
- Subir Web em `https://aws-study-web.onrender.com`

## 5. Configurar domínios cruzados

Depois do primeiro deploy, anota as URLs reais que o Render gerou (podem ter sufixo diferente, ex: `-abc123.onrender.com`). Ajusta:

- `aws-study-api` → env `WEB_URL` = URL do web (libera CORS). Aceita lista separada por vírgula.
- `aws-study-web` → env `NEXT_PUBLIC_API_URL` e `INTERNAL_API_URL` = URL da api.

Depois clica em **Manual Deploy > Clear cache & deploy** no web (o NEXT_PUBLIC_API_URL precisa ser embutido no build).

## 6. Confirmação

- `GET https://aws-study-api.onrender.com/health` deve responder `{ ok: true, ... }`.
- `https://aws-study-web.onrender.com/` deve abrir o site.
- Login com o usuário admin que você criou no passo 3.
- Abrir um módulo: deve carregar conteúdo e (se houver) vídeos.

---

## Detalhes importantes

**Free tier do Render dorme.** Serviços no plano free hibernam após ~15 min sem tráfego. O primeiro request depois disso demora 30–60s. Para evitar:
- Upgrade para Starter ($7/mês por service), OU
- Usa um pinger externo (UptimeRobot) batendo no `/health` a cada 10min.

**Build com pnpm + monorepo.** O `render.yaml` usa `corepack enable && pnpm install` na raiz, que respeita o workspace. Funciona com `pnpm@9`.

**Por que `tsx` em prod e não `node dist`?** Porque o monorepo usa `@aws-study/db` como workspace dependency e isso quebra com `tsc` sem ajuste. `tsx` roda direto o TypeScript, simples e rápido o suficiente pro Express. Se quiser builds AOT clássicos, depois trocamos por `tsup`.

**Conteúdo MDX no servidor Next.** O Next precisa enxergar `packages/content/**` em runtime. O `render.yaml` mantém `rootDir: .` (raiz do repo), então `process.cwd()` em prod no web vai ser a raiz; o `content.ts` já resolve `../../packages/content`. Funciona.

**Cookies cross-site.** A API setta cookie `httpOnly` no login. Como api e web vão estar em sub-domínios diferentes do `onrender.com`, certifique-se de que o cookie está com `sameSite='none'` e `secure=true` em prod. (Já deve estar; se o login não persistir, abrir um issue e a gente ajusta o `auth.ts`.)

---

## Alternativa: Vercel pro web + Render pra api

Vantagens da Vercel pro Next: CDN global, cold start melhor, edge functions. Se quiser:

1. Vercel → New Project → importa o repo → **Root Directory: `apps/web`**
2. Define `NEXT_PUBLIC_API_URL=https://aws-study-api.onrender.com`
3. Em `aws-study-api` no Render, adiciona o domínio da Vercel em `WEB_URL` (separado por vírgula)
4. Banco continua Neon.

Projeto roda 100% gratuito assim e fica mais rápido pro usuário final que o web no Render free. Mas se o objetivo é ter tudo num lugar só, o Render-only resolve.
