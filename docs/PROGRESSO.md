# Progresso — Companion

Atualizado em 02/12/2026.

## Concluído e verificado

- **Site comercial** (`site/`): página de vendas completa, responsiva, com 10 temas pré-visualizáveis, planos dinâmicos, formulário de contratação, botão flutuante de WhatsApp (`5521985167098`) e páginas de privacidade/termos. JS validado com `node --check`.
- **API** (`worker/`): Cloudflare Worker + D1 com autenticação por sessão assinada (HMAC), senhas/PIN com PBKDF2 (100k iterações, limite do Workers), papéis (`platform_admin`, `company_admin`, `manager_superior`, `manager_sector`, `employee`), isolamento por empresa em todas as consultas, pedidos com protocolo único, planos, conteúdo do site editável, licenças, auditoria e fila de notificações.
- **Testes**: `node worker/test/api.test.mjs` → **27/27 passando** contra `wrangler dev` + D1 local, incluindo tentativas de acesso cruzado entre empresas A e B, matrícula duplicada, PIN incorreto, limite de assentos, alteração de matrícula com confirmação de senha, tema inválido e CORS.
- **Painéis** (`site/admin`, `site/painel`, `assets/console.*`): login, pedidos com histórico, empresas, planos, conteúdo do site, licenças, auditoria; dashboard, equipe com PIN, setores/filiais, tarefas, demandas, metas, tema e troca de matrícula/senha.

## Bloqueado

1. **GitHub Pages não ativado.** O workflow `Deploy site` falha em `actions/configure-pages` com `Resource not accessible by integration`: o `GITHUB_TOKEN` do Actions não pode criar o site do Pages. A ativação é um clique em **Settings → Pages → Source: GitHub Actions** (ou executar uma vez com um token com permissão de administração). Depois disso, todo push em `main` publica sozinho em `https://orenandnv.github.io/companion/`.
2. **API ainda não publicada.** O login na Cloudflare foi feito no navegador, mas publicar exige credencial de deploy (`wrangler`), que não deve ser colada no chat. Passos em `docs/IMPLANTACAO.md`.
3. **Sincronização do código restante.** O site já está no repositório; `worker/` e `assets/console.*` estão prontos no workspace e precisam ser enviados ao repositório.
4. **Aplicativo Android multiempresa:** ainda não adaptado ao novo contrato (`/api/auth/employee` com empresa + matrícula + PIN). O app atual continua white-label e funcional no modelo anterior (equipe local).

## Próximos passos

1. Ativar o Pages (Settings → Pages → GitHub Actions) e conferir o deploy.
2. Criar o D1, aplicar `worker/schema.sql`, publicar o Worker e definir `SESSION_SECRET`/`SETUP_TOKEN`.
3. Preencher `site/assets/config.js` com a URL do Worker.
4. Criar o administrador geral via `POST /api/setup` e cadastrar o primeiro plano/empresa.
5. Adaptar o app Android para consumir `/api/auth/employee` e exibir o tema da empresa.
