# Relatório de entrega — 03/12/2026

## 1. GitHub Pages: ATIVO E VERIFICADO

- Repositório: `orenandnv/companion` (público, branch `main`).
- Pages habilitado com `build_type: workflow` e HTTPS forçado (`has_pages: true`).
- URL pública: https://orenandnv.github.io/companion/ — HTTP 200.
- Workflow `Deploy site (GitHub Pages)` passou a concluir depois da ativação do Pages.
- Arquivos conferidos por SHA-256 (local x publicado): `index.html`, `assets/style.css`,
  `assets/config.js`, `assets/console.css`, `assets/console.js`, `admin/index.html`,
  `painel/index.html`, `termos.html` — **todos idênticos**.
- `privacidade.html` estava com uma regra CSS a menos no repositório; corrigido no commit
  `f5bb53a`.
- `assets/app.js` difere do publicado apenas por **uma linha de comentário** (sem efeito
  funcional); será igualado no próximo envio.

## 2. Problema de truncamento: resolvido por ponte binária

O limite de payload da integração (~70 KB) truncava arquivos grandes. O `console.js`
(56.348 bytes) foi enviado como fragmento `base64(gzip)` de 18 KB e reconstruído no
GitHub Actions, com verificação de CRC do gzip. Resultado:

- SHA-256 local: `e084260204d0097c74378267a657b016651fde7079d6cfef072e9ff45e1073db`
- SHA-256 do arquivo servido pelo Pages: idêntico, 56.348 bytes.

A ponte (`restore-asset.yml` + `.build/*.b64`) já foi removida do repositório.

## 3. Armazenamento do ambiente

- `/workspace`: 32 GB totais, 19 GB usados, **13 GB livres** — sem necessidade de limpeza.
- Maiores diretórios: `mateus` 2,4 GB, `qr-gerador-app` 1,1 GB, `nexti descompactado` 344 MB,
  `entrega` 101 MB, `tools` (home) 4,1 GB, `android-sdk` (home) 148 MB.
- Nada foi apagado. Caches regeneráveis identificados: `.gradle`, builds `android/app/build`,
  `.wrangler`, `.tmp` — candidatos a limpeza **somente com autorização**.

## 4. Pendências que exigem intervenção

1. **Conta Google** conectada ao Freebuff como "Mateus Companion": não há sessão Google
   neste navegador, então a renomeação para "Companion" precisa ser feita pelo titular
   (myaccount.google.com → Informações pessoais → Nome).
2. **Conta GitHub `companion`**: o usuário `companion` já existe (HTTP 200 na API pública).
   É necessária uma decisão de nome (alternativas livres: `companion-saas`, `companionbr`).
   A criação da conta exige verificação de e-mail e CAPTCHA — intervenção humana.
3. **Cloudflare**: o Worker e o D1 não foram publicados porque não existe credencial de
   deploy no ambiente. É necessário um API token da Cloudflare em
   Settings → Project settings → Secrets (`CLOUDFLARE_API_TOKEN`).

## 5. Estado do código

- `site/` completo e publicado (site comercial, 10 temas, planos dinâmicos, formulário,
  WhatsApp `5521985167098`, privacidade, termos, painel da empresa, administração).
- `worker/` (API, schema D1, testes 27/27) pronto no workspace, **ainda não publicado** no
  repositório nem na Cloudflare.
- App Android: inalterado; ainda não consome `/api/auth/employee`.
