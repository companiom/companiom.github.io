# Companion

Plataforma SaaS multiempresa de gestão de jornada, escalas, tarefas, demandas, metas e relatórios — com aplicativo Android, painel da empresa e administração geral do produto.

Este repositório contém o **site comercial** (GitHub Pages), a **API** (Cloudflare Worker + D1) e os **painéis web**. O aplicativo Android vive no projeto do app e consome a mesma API.

## Estrutura

```
site/                     site público + painéis (publicado no GitHub Pages)
  index.html              página comercial
  privacidade.html        política de privacidade
  termos.html             termos de uso
  admin/                  painel do administrador geral do Companion
  painel/                 painel da empresa (gestor)
  assets/config.js        URL pública da API e WhatsApp padrão
  assets/style.css        identidade do site
  assets/app.js           conteúdo dinâmico, temas, formulário, WhatsApp
  assets/console.css      estilos dos painéis
  assets/console.js       lógica dos painéis
worker/
  src/index.js            API (rotas, autenticação, multiempresa, auditoria)
  schema.sql              schema D1
  wrangler.toml           configuração do Worker e do binding D1
  test/api.test.mjs       testes de integração com D1 local
.github/workflows/pages.yml   deploy do site no GitHub Pages
docs/                     arquitetura, implantação, API, segurança e progresso
```

## Rodar localmente

```bash
# Site (qualquer servidor estático)
cd site && python3 -m http.server 8080

# API (D1 local)
npx wrangler d1 execute companion --local --config worker/wrangler.toml --file worker/schema.sql
npx wrangler dev --config worker/wrangler.toml --local --port 8787 \
  --var SESSION_SECRET:dev-secret-com-mais-de-32-caracteres \
  --var SETUP_TOKEN:token-de-configuracao
```

Depois de criar o administrador em `POST /api/setup`, preencha `site/assets/config.js` com a URL da API.

## Testes

```bash
node worker/test/api.test.mjs
```

27 testes cobrem autenticação, papéis, isolamento entre empresas, matrícula do gerente, limites de plano, pedidos, conteúdo do site, temas, auditoria e CORS.

## Deploy

- **Site:** push em `main` dispara o workflow do GitHub Pages (Settings → Pages → Source: GitHub Actions). Endereço: `https://orenandnv.github.io/companion/`.
- **API:** criar D1, aplicar `schema.sql`, publicar o Worker, definir `SESSION_SECRET`, `SETUP_TOKEN` e `SITE_ORIGINS`.

## Segurança

- Nenhuma credencial no site ou no APK.
- Sessões assinadas com HMAC; senhas com PBKDF2 e salt individual.
- Toda consulta de empresa usa o `company_id` do token, nunca o enviado pelo cliente.
- Rotas administrativas exigem `platform_admin`; rotas da empresa exigem perfil de gestão e empresa ativa.
- Auditoria das mutações e limite de tentativas de login/pedidos.
