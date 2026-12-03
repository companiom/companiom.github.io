/**
 * Companion API — Cloudflare Worker + D1
 *
 * Princípios:
 *  - toda consulta de empresa usa o company_id do token, nunca o enviado pelo cliente;
 *  - papéis são verificados no servidor em cada rota;
 *  - nenhuma credencial fica no frontend;
 *  - notificações só são marcadas como enviadas quando a API externa confirma.
 */

const THEME_IDS = [
  'aurora', 'vermelho-vivo', 'azul-confianca', 'verde-fresco', 'roxo-varejo',
  'amarelo-energia', 'azul-noite', 'vermelho-classico', 'laranja-impulso', 'grafite-premium',
];

const ORDER_STATUS = ['novo', 'em_analise', 'em_negociacao', 'aprovado', 'recusado', 'convertido'];
const COMPANY_ROLES = ['company_admin', 'manager_superior', 'manager_sector'];
const ALL_ROLES = ['platform_admin', ...COMPANY_ROLES, 'employee'];

const SITE_DEFAULTS = {
  hero: {
    eyebrow: 'Plataforma de operação',
    title: 'A operação da sua empresa, organizada em um só lugar.',
    subtitle:
      'Jornada, escalas, tarefas, metas e relatórios — no aplicativo do time e no painel da gestão, com a identidade da sua empresa.',
    primaryCta: 'Solicitar demonstração',
    secondaryCta: 'Conhecer os recursos',
  },
  contact: { email: '', whatsapp: '5521985167098', city: '' },
  notice: '',
  plansNote: 'Condições definidas sob medida para o tamanho da sua operação.',
};

/* ------------------------------------------------------------------ */
/* utilidades                                                          */
/* ------------------------------------------------------------------ */

const enc = new TextEncoder();

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });
}

function fail(message, status = 400, code = 'bad_request') {
  return json({ ok: false, error: { code, message } }, status);
}

function uid(prefix = '') {
  return prefix + crypto.randomUUID().replace(/-/g, '').slice(0, 20);
}

function nowIso() {
  return new Date().toISOString();
}

function b64url(bytes) {
  let bin = '';
  for (const b of new Uint8Array(bytes)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(str) {
  const pad = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(pad + '='.repeat((4 - (pad.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function timingSafeEqual(a, b) {
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}

async function hashPin(pin, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const material = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, material, 256,
  );
  return `pbkdf2$100000$${b64url(salt)}$${b64url(bits)}`;
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, material, 256,
  );
  return `pbkdf2$100000$${b64url(salt)}$${b64url(bits)}`;
}

async function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const [scheme, iter, saltB64, hashB64] = stored.split('$');
  if (scheme !== 'pbkdf2' || !iter || !saltB64 || !hashB64) return false;
  const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromB64url(saltB64), iterations: Number(iter), hash: 'SHA-256' },
    material, 256,
  );
  return timingSafeEqual(b64url(bits), hashB64);
}

async function createToken(secret, payload, ttlSeconds = 12 * 3600) {
  const body = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const data = b64url(enc.encode(JSON.stringify(body)));
  return `${data}.${await hmac(secret, data)}`;
}

async function readToken(secret, token) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = await hmac(secret, data);
  if (!timingSafeEqual(sig, expected)) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(fromB64url(data)));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function clean(value, max = 500) {
  if (value === null || value === undefined) return '';
  return String(value).trim().slice(0, max);
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

function digits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

function slugify(value) {
  return String(value ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 48);
}

async function body(req) {
  const type = req.headers.get('content-type') || '';
  if (!type.includes('application/json')) return {};
  const text = await req.text();
  if (text.length > 120000) throw new Error('payload_too_large');
  return text ? JSON.parse(text) : {};
}

async function audit(env, ctx, action, target = '', detail = '') {
  await env.DB.prepare(
    `INSERT INTO audit_log (id, actor_id, actor_email, company_id, action, target, detail, ip, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    uid('au_'), ctx.auth?.sub ?? null, ctx.auth?.email ?? null,
    ctx.auth?.companyId ?? null, action, target, detail.slice(0, 1000), ctx.ip, nowIso(),
  ).run();
}

async function rateLimit(env, bucket, limit, windowSeconds) {
  const key = `${bucket}:${Math.floor(Date.now() / 1000 / windowSeconds)}`;
  const row = await env.DB.prepare('SELECT count, expires_at FROM rate_limits WHERE bucket = ?').bind(key).first();
  const expires = Date.now() + windowSeconds * 1000;
  if (!row) {
    await env.DB.prepare('INSERT INTO rate_limits (bucket, count, expires_at) VALUES (?, 1, ?)').bind(key, expires).run();
    return true;
  }
  if (row.count >= limit) return false;
  await env.DB.prepare('UPDATE rate_limits SET count = count + 1 WHERE bucket = ?').bind(key).run();
  return true;
}

function corsHeaders(req, env) {
  const origin = req.headers.get('origin') || '';
  const allow = String(env.SITE_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const allowed = allow.includes(origin) || local || origin === '';
  return {
    'access-control-allow-origin': allowed ? origin || '*' : 'null',
    'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
    'access-control-allow-headers': 'content-type,authorization',
    'access-control-max-age': '86400',
    vary: 'Origin',
  };
}

/* ------------------------------------------------------------------ */
/* notificações (fila real; nada é marcado como enviado sem confirmação)*/
/* ------------------------------------------------------------------ */

async function enqueue(env, kind, payload) {
  await env.DB.prepare(
    'INSERT INTO notifications (id, kind, payload, status, created_at) VALUES (?, ?, ?, ?, ?)',
  ).bind(uid('nt_'), kind, JSON.stringify(payload), 'pending', nowIso()).run();
}

async function sendWhatsApp(env, to, text) {
  if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_ID) {
    return { ok: false, reason: 'not_configured' };
  }
  const res = await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.WHATSAPP_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: text } }),
  });
  if (!res.ok) return { ok: false, reason: `http_${res.status}` };
  return { ok: true };
}

async function processNotifications(env) {
  const rows = await env.DB.prepare(
    "SELECT * FROM notifications WHERE status = 'pending' ORDER BY created_at LIMIT 20",
  ).all();
  for (const row of rows.results || []) {
    let note;
    try { note = JSON.parse(row.payload); } catch { note = {}; }
    const target = env.ADMIN_WHATSAPP;
    if (!target) {
      await env.DB.prepare("UPDATE notifications SET status = 'not_configured', error = ? WHERE id = ?")
        .bind('ADMIN_WHATSAPP não configurado', row.id).run();
      continue;
    }
    const text = `Companion — ${row.kind}\n${note.summary || ''}\n${note.url || ''}`.trim();
    const sent = await sendWhatsApp(env, digits(target), text);
    await env.DB.prepare('UPDATE notifications SET status = ?, error = ?, sent_at = ? WHERE id = ?')
      .bind(sent.ok ? 'sent' : 'failed', sent.ok ? null : sent.reason, sent.ok ? nowIso() : null, row.id).run();
  }
}

async function checkLicenseRenewals(env) {
  const limit = new Date(Date.now() + 7 * 86400000).toISOString();
  const rows = await env.DB.prepare(
    `SELECT id, name, renews_at FROM companies
     WHERE status = 'active' AND renews_at IS NOT NULL AND renews_at <= ?`,
  ).bind(limit).all();
  for (const company of rows.results || []) {
    const today = nowIso().slice(0, 10);
    const exists = await env.DB.prepare(
      "SELECT id FROM notifications WHERE kind = 'renovacao' AND payload LIKE ? AND created_at LIKE ?",
    ).bind(`%${company.id}%`, `${today}%`).first();
    if (!exists) {
      await enqueue(env, 'renovacao', {
        companyId: company.id,
        summary: `Assinatura de ${company.name} vence em ${String(company.renews_at).slice(0, 10)}.`,
      });
    }
  }
}

/* ------------------------------------------------------------------ */
/* autenticação                                                        */
/* ------------------------------------------------------------------ */

async function authenticate(req, env) {
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const payload = await readToken(env.SESSION_SECRET || 'dev-secret-change-me', token);
  if (!payload) return null;
  if (payload.role === 'platform_admin') {
    const user = await env.DB.prepare('SELECT id, email, role, status FROM users WHERE id = ?').bind(payload.sub).first();
    if (!user || user.status !== 'active') return null;
    return payload;
  }
  if (payload.companyId) {
    const company = await env.DB.prepare('SELECT id, status FROM companies WHERE id = ?').bind(payload.companyId).first();
    if (!company || company.status !== 'active') return null;
  }
  return payload;
}

function requireRole(ctx, roles) {
  if (!ctx.auth || !roles.includes(ctx.auth.role)) return fail('Acesso não autorizado.', 403, 'forbidden');
  return null;
}

/* ------------------------------------------------------------------ */
/* handlers públicos                                                   */
/* ------------------------------------------------------------------ */

async function health() {
  return json({ ok: true, service: 'companion-api', time: nowIso() });
}

async function getSiteContent(_req, env) {
  const rows = await env.DB.prepare('SELECT key, value FROM site_content').all();
  const content = structuredClone(SITE_DEFAULTS);
  for (const row of rows.results || []) {
    try {
      const parsed = JSON.parse(row.value);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) &&
          content[row.key] && typeof content[row.key] === 'object' && !Array.isArray(content[row.key])) {
        content[row.key] = { ...content[row.key], ...parsed };
      } else {
        content[row.key] = parsed;
      }
    } catch { /* ignora conteúdo inválido */ }
  }
  const settings = await env.DB.prepare("SELECT key, value FROM settings WHERE key IN ('whatsapp','contact_email','notice')").all();
  for (const row of settings.results || []) {
    if (row.key === 'whatsapp') content.contact.whatsapp = row.value;
    if (row.key === 'contact_email') content.contact.email = row.value;
    if (row.key === 'notice') content.notice = row.value;
  }
  const plans = await env.DB.prepare(
    'SELECT id, name, price_cents, period, seats_limit, features, sort FROM plans WHERE active = 1 ORDER BY sort, name',
  ).all();
  return json({
    ok: true,
    content,
    plans: (plans.results || []).map((p) => ({
      id: p.id, name: p.name, priceCents: p.price_cents, period: p.period,
      seatsLimit: p.seats_limit, features: safeJson(p.features, []),
    })),
  });
}

function safeJson(text, fallback) {
  try { return JSON.parse(text); } catch { return fallback; }
}

async function createOrder(req, env, ctx) {
  const data = await body(req);
  if (clean(data.website, 80)) return json({ ok: true, protocol: 'recebido' }); // honeypot
  const allowed = await rateLimit(env, `order:${ctx.ip}`, 5, 600);
  if (!allowed) return fail('Muitas solicitações. Tente novamente em alguns minutos.', 429, 'rate_limited');

  const companyName = clean(data.companyName, 120);
  const contactName = clean(data.contactName, 120);
  const email = clean(data.email, 160).toLowerCase();
  const phone = digits(data.phone);
  const employees = clean(data.employees, 40);
  const segment = clean(data.segment, 80);
  const message = clean(data.message, 2000);

  const errors = {};
  if (companyName.length < 2) errors.companyName = 'Informe o nome da empresa.';
  if (contactName.length < 2) errors.contactName = 'Informe o nome do responsável.';
  if (!isEmail(email)) errors.email = 'E-mail inválido.';
  if (phone.length < 10 || phone.length > 13) errors.phone = 'Telefone inválido.';
  if (Object.keys(errors).length) return json({ ok: false, error: { code: 'validation', fields: errors } }, 422);

  const id = uid('or_');
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const protocol = `CMP-${stamp}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const at = nowIso();

  const dup = await env.DB.prepare(
    'SELECT id FROM orders WHERE email = ? AND company_name = ? AND created_at > ?',
  ).bind(email, companyName, new Date(Date.now() - 10 * 60000).toISOString()).first();
  if (dup) return json({ ok: true, protocol: 'ja_recebido' });

  await env.DB.prepare(
    `INSERT INTO orders (id, protocol, company_name, contact_name, email, phone, employees, segment, message, status, source, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'novo', 'site', ?, ?)`,
  ).bind(id, protocol, companyName, contactName, email, phone, employees, segment, message, at, at).run();

  await enqueue(env, 'pedido', {
    orderId: id,
    summary: `Novo pedido ${protocol}: ${companyName} (${contactName}) — ${phone}`,
  });
  await env.DB.prepare(
    'INSERT INTO audit_log (id, actor_email, action, target, detail, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).bind(uid('au_'), email, 'order.created', id, companyName, ctx.ip, at).run();

  return json({ ok: true, protocol, id }, 201);
}

async function login(req, env, ctx) {
  const data = await body(req);
  const email = clean(data.email, 160).toLowerCase();
  const password = String(data.password || '');
  if (!isEmail(email) || password.length < 6) return fail('Credenciais inválidas.', 401, 'invalid_credentials');
  if (!(await rateLimit(env, `login:${ctx.ip}`, 10, 600))) {
    return fail('Muitas tentativas. Aguarde alguns minutos.', 429, 'rate_limited');
  }
  const user = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
  if (!user || user.status !== 'active' || !(await verifyPassword(password, user.password_hash))) {
    return fail('Credenciais inválidas.', 401, 'invalid_credentials');
  }
  if (user.company_id) {
    const company = await env.DB.prepare('SELECT status FROM companies WHERE id = ?').bind(user.company_id).first();
    if (!company || company.status !== 'active') return fail('Empresa suspensa. Fale com o suporte.', 403, 'company_suspended');
  }
  await env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(nowIso(), user.id).run();
  const token = await createToken(env.SESSION_SECRET || 'dev-secret-change-me', {
    sub: user.id, email: user.email, role: user.role, companyId: user.company_id, name: user.name,
  });
  await audit(env, { ...ctx, auth: { sub: user.id, email: user.email, companyId: user.company_id } }, 'auth.login', user.id);
  return json({
    ok: true, token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, companyId: user.company_id },
  });
}

async function employeeLogin(req, env, ctx) {
  const data = await body(req);
  const companySlug = slugify(data.company);
  const matricula = clean(data.matricula, 40);
  const pin = digits(data.pin);
  if (!matricula || pin.length < 4) return fail('Matrícula ou PIN inválidos.', 401, 'invalid_credentials');
  if (!(await rateLimit(env, `emp:${ctx.ip}:${matricula}`, 8, 600))) {
    return fail('Muitas tentativas. Aguarde alguns minutos.', 429, 'rate_limited');
  }
  const company = companySlug
    ? await env.DB.prepare('SELECT * FROM companies WHERE slug = ?').bind(companySlug).first()
    : await env.DB.prepare('SELECT * FROM companies WHERE status = ? ORDER BY created_at LIMIT 1').bind('active').first();
  if (!company || company.status !== 'active') return fail('Empresa não encontrada ou suspensa.', 404, 'company_not_found');
  const employee = await env.DB.prepare(
    'SELECT * FROM employees WHERE company_id = ? AND matricula = ?',
  ).bind(company.id, matricula).first();
  if (!employee || employee.status !== 'active' || !employee.pin_hash || !(await verifyPassword(pin, employee.pin_hash))) {
    return fail('Matrícula ou PIN inválidos.', 401, 'invalid_credentials');
  }
  const token = await createToken(env.SESSION_SECRET || 'dev-secret-change-me', {
    sub: employee.id, role: employee.role, companyId: company.id, employeeId: employee.id, name: employee.name,
  });
  await audit(env, { ...ctx, auth: { sub: employee.id, companyId: company.id } }, 'employee.login', employee.id);
  return json({
    ok: true, token,
    employee: {
      id: employee.id, name: employee.name, matricula: employee.matricula, role: employee.role,
      companyId: company.id, companyName: company.name, theme: company.theme,
    },
  });
}

async function setup(req, env, ctx) {
  if (!env.SETUP_TOKEN) return fail('Configuração inicial indisponível.', 503, 'setup_disabled');
  const existing = await env.DB.prepare("SELECT id FROM users WHERE role = 'platform_admin' LIMIT 1").first();
  if (existing) return fail('Administrador já configurado.', 409, 'already_setup');
  const data = await body(req);
  if (!timingSafeEqual(String(data.token || ''), env.SETUP_TOKEN)) return fail('Token inválido.', 403, 'invalid_token');
  const name = clean(data.name, 120);
  const email = clean(data.email, 160).toLowerCase();
  const password = String(data.password || '');
  if (!name || !isEmail(email) || password.length < 12) {
    return fail('Informe nome, e-mail válido e senha com pelo menos 12 caracteres.', 422, 'validation');
  }
  const id = uid('us_');
  await env.DB.prepare(
    `INSERT INTO users (id, company_id, name, email, password_hash, role, status, created_at)
     VALUES (?, NULL, ?, ?, ?, 'platform_admin', 'active', ?)`,
  ).bind(id, name, email, await hashPassword(password), nowIso()).run();
  await audit(env, { ...ctx, auth: { sub: id, email, companyId: null } }, 'setup.admin_created', id);
  return json({ ok: true }, 201);
}

async function me(_req, env, ctx) {
  const u = ctx.auth;
  if (u.role === 'employee') {
    const employee = await env.DB.prepare(
      `SELECT e.id, e.name, e.matricula, e.role, e.company_id, c.name AS company_name, c.theme, c.status AS company_status
       FROM employees e JOIN companies c ON c.id = e.company_id WHERE e.id = ?`,
    ).bind(u.sub).first();
    if (!employee) return fail('Sessão inválida.', 401, 'invalid_session');
    return json({ ok: true, user: employee });
  }
  const user = await env.DB.prepare(
    `SELECT u.id, u.name, u.email, u.matricula, u.role, u.company_id, c.name AS company_name, c.theme, c.status AS company_status,
            c.seats_limit, c.subscription_status, c.renews_at
     FROM users u LEFT JOIN companies c ON c.id = u.company_id WHERE u.id = ?`,
  ).bind(u.sub).first();
  if (!user) return fail('Sessão inválida.', 401, 'invalid_session');
  return json({ ok: true, user });
}

async function changePassword(req, env, ctx) {
  const data = await body(req);
  const current = String(data.currentPassword || '');
  const next = String(data.newPassword || '');
  if (next.length < 12) return fail('A nova senha precisa de 12 caracteres ou mais.', 422, 'weak_password');
  const table = ctx.auth.role === 'employee' ? 'employees' : 'users';
  if (table === 'employees' && ctx.auth.role === 'employee') {
    return fail('Funcionário altera o PIN pelo gestor.', 403, 'pin_managed');
  }
  const row = await env.DB.prepare(`SELECT password_hash FROM ${table} WHERE id = ?`).bind(ctx.auth.sub).first();
  if (!row || !(await verifyPassword(current, row.password_hash))) return fail('Senha atual incorreta.', 403, 'invalid_password');
  await env.DB.prepare(`UPDATE ${table} SET password_hash = ? WHERE id = ?`).bind(await hashPassword(next), ctx.auth.sub).run();
  await audit(env, ctx, 'auth.password_changed', ctx.auth.sub);
  return json({ ok: true });
}

/* ------------------------------------------------------------------ */
/* painel administrativo geral                                         */
/* ------------------------------------------------------------------ */

async function adminOrders(_req, env, ctx) {
  const url = ctx.url;
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const status = clean(url.searchParams.get('status'), 30);
  const q = clean(url.searchParams.get('q'), 80);
  const params = [];
  let sql = 'SELECT * FROM orders WHERE 1=1';
  if (ORDER_STATUS.includes(status)) { sql += ' AND status = ?'; params.push(status); }
  if (q) { sql += ' AND (company_name LIKE ? OR contact_name LIKE ? OR protocol LIKE ? OR email LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`); }
  sql += ' ORDER BY created_at DESC LIMIT 200';
  const rows = await env.DB.prepare(sql).bind(...params).all();
  const counts = await env.DB.prepare('SELECT status, COUNT(*) AS total FROM orders GROUP BY status').all();
  return json({ ok: true, orders: rows.results || [], counts: counts.results || [] });
}

async function adminOrderDetail(_req, env, ctx, id) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
  if (!order) return fail('Pedido não encontrado.', 404, 'not_found');
  const notes = await env.DB.prepare('SELECT * FROM order_notes WHERE order_id = ? ORDER BY created_at DESC').bind(id).all();
  return json({ ok: true, order, notes: notes.results || [] });
}

async function adminUpdateOrder(req, env, ctx, id) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const data = await body(req);
  const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
  if (!order) return fail('Pedido não encontrado.', 404, 'not_found');
  const status = clean(data.status, 30);
  if (status && !ORDER_STATUS.includes(status)) return fail('Status inválido.', 422, 'invalid_status');
  const note = clean(data.note, 2000);
  if (status) {
    await env.DB.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').bind(status, nowIso(), id).run();
    await enqueue(env, 'pedido_status', { orderId: id, summary: `Pedido ${order.protocol} agora está em ${status}.` });
  }
  if (note) {
    await env.DB.prepare('INSERT INTO order_notes (id, order_id, author, body, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(uid('on_'), id, ctx.auth.email || 'admin', note, nowIso()).run();
  }
  if (data.createCompany === true && status === 'convertido' && !order.company_id) {
    const companyId = uid('co_');
    const slug = slugify(order.company_name) || uid('empresa-');
    await env.DB.prepare(
      `INSERT INTO companies (id, name, slug, segment, status, seats_limit, theme, subscription_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'active', 10, 'aurora', 'trial', ?, ?)`,
    ).bind(companyId, order.company_name, slug, order.segment, nowIso(), nowIso()).run();
    await env.DB.prepare('UPDATE orders SET company_id = ? WHERE id = ?').bind(companyId, id).run().catch(() => {});
    await audit(env, ctx, 'company.created_from_order', companyId, order.company_name);
  }
  await audit(env, ctx, 'order.updated', id, status || 'nota');
  return json({ ok: true });
}

async function adminCompanies(_req, env, ctx) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const rows = await env.DB.prepare(
    `SELECT c.*, p.name AS plan_name,
            (SELECT COUNT(*) FROM employees e WHERE e.company_id = c.id AND e.status = 'active') AS employees
     FROM companies c LEFT JOIN plans p ON p.id = c.plan_id ORDER BY c.created_at DESC`,
  ).all();
  return json({ ok: true, companies: rows.results || [] });
}

async function adminCreateCompany(req, env, ctx) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const data = await body(req);
  const name = clean(data.name, 120);
  const slug = slugify(data.slug || name);
  if (!name || !slug) return fail('Informe o nome da empresa.', 422, 'validation');
  const exists = await env.DB.prepare('SELECT id FROM companies WHERE slug = ?').bind(slug).first();
  if (exists) return fail('Já existe uma empresa com esse identificador.', 409, 'duplicate_slug');
  const id = uid('co_');
  const at = nowIso();
  await env.DB.prepare(
    `INSERT INTO companies (id, name, slug, segment, status, plan_id, seats_limit, theme, subscription_status, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'active', ?, ?, ?, 'trial', ?, ?)`,
  ).bind(id, name, slug, clean(data.segment, 80), clean(data.planId, 60) || null, Number(data.seatsLimit) || 10, THEME_IDS.includes(data.theme) ? data.theme : 'aurora', at, at).run();
  if (data.adminEmail) {
    const email = clean(data.adminEmail, 160).toLowerCase();
    const password = String(data.adminPassword || '');
    if (!isEmail(email) || password.length < 12) return fail('Empresa criada, mas o acesso do gestor exige e-mail válido e senha de 12+ caracteres.', 422, 'invalid_admin');
    await env.DB.prepare(
      `INSERT INTO users (id, company_id, name, email, password_hash, role, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'company_admin', 'active', ?)`,
    ).bind(uid('us_'), id, clean(data.adminName, 120) || name, email, await hashPassword(password), at).run();
  }
  await audit(env, ctx, 'company.created', id, name);
  return json({ ok: true, id }, 201);
}

async function adminUpdateCompany(req, env, ctx, id) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const company = await env.DB.prepare('SELECT * FROM companies WHERE id = ?').bind(id).first();
  if (!company) return fail('Empresa não encontrada.', 404, 'not_found');
  const data = await body(req);
  const fields = [];
  const values = [];
  if (data.name !== undefined) { fields.push('name = ?'); values.push(clean(data.name, 120)); }
  if (data.segment !== undefined) { fields.push('segment = ?'); values.push(clean(data.segment, 80)); }
  if (data.status && ['active', 'suspended'].includes(data.status)) { fields.push('status = ?'); values.push(data.status); }
  if (data.planId !== undefined) { fields.push('plan_id = ?'); values.push(clean(data.planId, 60) || null); }
  if (data.seatsLimit !== undefined) { fields.push('seats_limit = ?'); values.push(Number(data.seatsLimit) || 10); }
  if (data.theme && THEME_IDS.includes(data.theme)) { fields.push('theme = ?'); values.push(data.theme); }
  if (data.renewsAt !== undefined) { fields.push('renews_at = ?'); values.push(clean(data.renewsAt, 40) || null); }
  if (data.subscriptionStatus && ['trial', 'active', 'past_due', 'canceled'].includes(data.subscriptionStatus)) {
    fields.push('subscription_status = ?'); values.push(data.subscriptionStatus);
  }
  if (!fields.length) return fail('Nada para atualizar.', 422, 'empty');
  fields.push('updated_at = ?'); values.push(nowIso());
  await env.DB.prepare(`UPDATE companies SET ${fields.join(', ')} WHERE id = ?`).bind(...values, id).run();
  await audit(env, ctx, 'company.updated', id, JSON.stringify(data).slice(0, 500));
  return json({ ok: true });
}

async function adminPlans(_req, env, ctx) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const rows = await env.DB.prepare('SELECT * FROM plans ORDER BY sort, name').all();
  return json({ ok: true, plans: (rows.results || []).map((p) => ({ ...p, features: safeJson(p.features, []) })) });
}

async function adminSavePlan(req, env, ctx, id) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const data = await body(req);
  const name = clean(data.name, 80);
  if (!name) return fail('Informe o nome do plano.', 422, 'validation');
  const priceCents = data.priceCents === null || data.priceCents === '' || data.priceCents === undefined
    ? null : Math.max(0, Math.round(Number(data.priceCents) || 0));
  const period = ['month', 'year'].includes(data.period) ? data.period : 'month';
  const seats = data.seatsLimit === null || data.seatsLimit === '' ? null : Math.max(0, Number(data.seatsLimit) || 0);
  const features = JSON.stringify((Array.isArray(data.features) ? data.features : []).map((f) => clean(f, 120)).slice(0, 20));
  const active = data.active === false ? 0 : 1;
  const sort = Number(data.sort) || 0;
  if (id) {
    const exists = await env.DB.prepare('SELECT id FROM plans WHERE id = ?').bind(id).first();
    if (!exists) return fail('Plano não encontrado.', 404, 'not_found');
    await env.DB.prepare(
      'UPDATE plans SET name = ?, price_cents = ?, period = ?, seats_limit = ?, features = ?, active = ?, sort = ? WHERE id = ?',
    ).bind(name, priceCents, period, seats, features, active, sort, id).run();
    await audit(env, ctx, 'plan.updated', id, name);
    return json({ ok: true, id });
  }
  const newId = uid('pl_');
  await env.DB.prepare(
    `INSERT INTO plans (id, name, price_cents, period, seats_limit, features, active, sort, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(newId, name, priceCents, period, seats, features, active, sort, nowIso()).run();
  await audit(env, ctx, 'plan.created', newId, name);
  return json({ ok: true, id: newId }, 201);
}

async function adminContent(_req, env, ctx) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const rows = await env.DB.prepare('SELECT key, value, updated_at FROM site_content').all();
  const content = {};
  for (const row of rows.results || []) content[row.key] = safeJson(row.value, {});
  const settings = await env.DB.prepare("SELECT key, value FROM settings WHERE key IN ('whatsapp','contact_email','notice')").all();
  for (const row of settings.results || []) content[row.key === 'whatsapp' ? 'whatsapp' : row.key] = row.value;
  return json({ ok: true, content });
}

async function adminSaveContent(req, env, ctx) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const data = await body(req);
  const at = nowIso();
  for (const key of ['hero', 'contact', 'notice', 'plansNote', 'about', 'features']) {
    if (data[key] === undefined) continue;
    await env.DB.prepare(
      `INSERT INTO site_content (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    ).bind(key, JSON.stringify(data[key]), at).run();
  }
  if (data.whatsapp !== undefined) {
    const num = digits(data.whatsapp);
    if (num && (num.length < 10 || num.length > 14)) return fail('WhatsApp inválido.', 422, 'invalid_whatsapp');
    await env.DB.prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES ('whatsapp', ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    ).bind(num, at).run();
  }
  if (data.contactEmail !== undefined) {
    await env.DB.prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES ('contact_email', ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    ).bind(clean(data.contactEmail, 160), at).run();
  }
  await audit(env, ctx, 'site.content_updated', 'site', Object.keys(data).join(','));
  return json({ ok: true });
}

async function adminSettings(_req, env, ctx) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const rows = await env.DB.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const row of rows.results || []) map[row.key] = row.value;
  return json({ ok: true, settings: map });
}

async function adminNotifications(_req, env, ctx) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const rows = await env.DB.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100').all();
  return json({ ok: true, notifications: rows.results || [] });
}

async function adminAudit(_req, env, ctx) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const rows = await env.DB.prepare('SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 150').all();
  return json({ ok: true, audit: rows.results || [] });
}

async function adminLicenses(_req, env, ctx) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const rows = await env.DB.prepare(
    'SELECT l.*, c.name AS company_name FROM licenses l JOIN companies c ON c.id = l.company_id ORDER BY l.created_at DESC',
  ).all();
  return json({ ok: true, licenses: rows.results || [] });
}

async function adminCreateLicense(req, env, ctx) {
  const denied = requireRole(ctx, ['platform_admin']);
  if (denied) return denied;
  const data = await body(req);
  const companyId = clean(data.companyId, 60);
  const company = await env.DB.prepare('SELECT id, name FROM companies WHERE id = ?').bind(companyId).first();
  if (!company) return fail('Empresa não encontrada.', 404, 'not_found');
  const id = uid('li_');
  const raw = `CMP-${crypto.randomUUID().toUpperCase().slice(0, 8)}-${crypto.randomUUID().toUpperCase().slice(0, 8)}`;
  const expires = clean(data.expiresAt, 40) || new Date(Date.now() + 365 * 86400000).toISOString();
  await env.DB.prepare(
    'INSERT INTO licenses (id, company_id, license_key, seats, status, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).bind(id, companyId, raw, Number(data.seats) || 10, 'active', expires, nowIso()).run();
  await audit(env, ctx, 'license.created', id, company.name);
  return json({ ok: true, id, licenseKey: raw, expiresAt: expires }, 201);
}

/* ------------------------------------------------------------------ */
/* painel da empresa (gestor)                                          */
/* ------------------------------------------------------------------ */

async function managerScope(ctx) {
  if (!ctx.auth?.companyId) return fail('Empresa não identificada na sessão.', 403, 'no_company');
  if (ctx.auth.role === 'employee') return fail('Acesso restrito à gestão.', 403, 'forbidden');
  return null;
}

async function managerDashboard(_req, env, ctx) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const companyId = ctx.auth.companyId;
  const counts = await env.DB.prepare(
    `SELECT
       (SELECT COUNT(*) FROM employees WHERE company_id = ? AND status = 'active') AS employees,
       (SELECT COUNT(*) FROM tasks WHERE company_id = ? AND status != 'concluida') AS open_tasks,
       (SELECT COUNT(*) FROM demands WHERE company_id = ? AND status = 'aberta') AS open_demands,
       (SELECT COUNT(*) FROM goals WHERE company_id = ? AND status = 'ativa') AS active_goals`,
  ).bind(companyId, companyId, companyId, companyId).first();
  const company = await env.DB.prepare('SELECT * FROM companies WHERE id = ?').bind(companyId).first();
  return json({ ok: true, counts, company });
}

async function managerEmployees(_req, env, ctx) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const rows = await env.DB.prepare(
    `SELECT e.*, s.name AS sector_name, b.name AS branch_name
     FROM employees e LEFT JOIN sectors s ON s.id = e.sector_id LEFT JOIN branches b ON b.id = e.branch_id
     WHERE e.company_id = ? ORDER BY e.name`,
  ).bind(ctx.auth.companyId).all();
  return json({ ok: true, employees: rows.results || [] });
}

async function managerSaveEmployee(req, env, ctx, id) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const companyId = ctx.auth.companyId;
  const data = await body(req);
  const name = clean(data.name, 120);
  const matricula = clean(data.matricula, 40);
  const pin = digits(data.pin);
  const role = ['employee', 'manager_sector', 'manager_superior'].includes(data.role) ? data.role : 'employee';
  if (ctx.auth.role === 'manager_sector' && role !== 'employee') return fail('Gerente de setor não cria outros gerentes.', 403, 'forbidden');
  if (!name || !matricula) return fail('Informe nome e matrícula.', 422, 'validation');
  if (pin && (pin.length < 4 || pin.length > 8)) return fail('O PIN deve ter de 4 a 8 dígitos.', 422, 'invalid_pin');

  const dup = await env.DB.prepare(
    'SELECT id FROM employees WHERE company_id = ? AND matricula = ? AND id != ?',
  ).bind(companyId, matricula, id || '').first();
  if (dup) return fail('Matrícula já usada nesta empresa.', 409, 'matricula_taken');

  const seats = await env.DB.prepare('SELECT seats_limit FROM companies WHERE id = ?').bind(companyId).first();
  const used = await env.DB.prepare("SELECT COUNT(*) AS total FROM employees WHERE company_id = ? AND status = 'active'").bind(companyId).first();
  if (!id && seats && used.total >= seats.seats_limit) {
    return fail('Limite de funcionários do plano atingido.', 402, 'seat_limit');
  }

  if (id) {
    const target = await env.DB.prepare('SELECT * FROM employees WHERE id = ? AND company_id = ?').bind(id, companyId).first();
    if (!target) return fail('Funcionário não encontrado.', 404, 'not_found');
    if (ctx.auth.role === 'manager_sector' && target.sector_id !== ctx.auth.sectorId) return fail('Fora do seu setor.', 403, 'forbidden');
    const pinHash = pin ? await hashPassword(pin) : target.pin_hash;
    await env.DB.prepare(
      'UPDATE employees SET name = ?, matricula = ?, pin_hash = ?, role = ?, sector_id = ?, branch_id = ?, status = ?, updated_at = ? WHERE id = ? AND company_id = ?',
    ).bind(name, matricula, pinHash, role, clean(data.sectorId, 60) || null, clean(data.branchId, 60) || null,
      data.status === 'inactive' ? 'inactive' : 'active', nowIso(), id, companyId).run();
    await audit(env, ctx, 'employee.updated', id, `${name} (${matricula})`);
    return json({ ok: true, id });
  }
  if (!pin) return fail('Defina um PIN de 4 a 8 dígitos para o funcionário acessar o app.', 422, 'pin_required');
  const newId = uid('em_');
  await env.DB.prepare(
    `INSERT INTO employees (id, company_id, branch_id, sector_id, name, matricula, pin_hash, role, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`,
  ).bind(newId, companyId, clean(data.branchId, 60) || null, clean(data.sectorId, 60) || null, name, matricula,
    await hashPassword(pin), role, nowIso(), nowIso()).run();
  await audit(env, ctx, 'employee.created', newId, `${name} (${matricula})`);
  return json({ ok: true, id: newId }, 201);
}

async function managerChangeMatricula(req, env, ctx) {
  if (ctx.auth.role === 'employee') return fail('Acesso restrito à gestão.', 403, 'forbidden');
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const data = await body(req);
  const matricula = clean(data.matricula, 40);
  const password = String(data.password || '');
  if (!matricula) return fail('Informe a nova matrícula.', 422, 'validation');
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ? AND company_id = ?').bind(ctx.auth.sub, ctx.auth.companyId).first();
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return fail('Confirmação de identidade inválida.', 403, 'invalid_password');
  }
  const dup = await env.DB.prepare(
    'SELECT id FROM users WHERE company_id = ? AND matricula = ? AND id != ?',
  ).bind(ctx.auth.companyId, matricula, user.id).first();
  const dupEmployee = await env.DB.prepare(
    'SELECT id FROM employees WHERE company_id = ? AND matricula = ?',
  ).bind(ctx.auth.companyId, matricula).first();
  if (dup || dupEmployee) return fail('Matrícula já usada nesta empresa.', 409, 'matricula_taken');
  // O vínculo de autorização continua sendo users.role; a matrícula é apenas identificação operacional.
  const previous = user.matricula || null;
  await env.DB.prepare('UPDATE users SET matricula = ? WHERE id = ?').bind(matricula, user.id).run();
  await audit(env, ctx, 'user.matricula_changed', user.id, `${previous || '(vazia)'} -> ${matricula}`);
  return json({ ok: true, matricula, role: user.role });
}

async function managerSectors(_req, env, ctx) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const rows = await env.DB.prepare('SELECT * FROM sectors WHERE company_id = ? ORDER BY name').bind(ctx.auth.companyId).all();
  return json({ ok: true, sectors: rows.results || [] });
}

async function managerSaveSector(req, env, ctx, id) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const data = await body(req);
  const name = clean(data.name, 80);
  if (!name) return fail('Informe o nome do setor.', 422, 'validation');
  if (id) {
    await env.DB.prepare(
      'UPDATE sectors SET name = ?, operating_start = ?, operating_end = ? WHERE id = ? AND company_id = ?',
    ).bind(name, clean(data.operatingStart, 5) || '07:00', clean(data.operatingEnd, 5) || '17:00', id, ctx.auth.companyId).run();
    await audit(env, ctx, 'sector.updated', id, name);
    return json({ ok: true, id });
  }
  const newId = uid('se_');
  await env.DB.prepare(
    'INSERT INTO sectors (id, company_id, branch_id, name, operating_start, operating_end, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).bind(newId, ctx.auth.companyId, clean(data.branchId, 60) || null, name,
    clean(data.operatingStart, 5) || '07:00', clean(data.operatingEnd, 5) || '17:00', nowIso()).run();
  await audit(env, ctx, 'sector.created', newId, name);
  return json({ ok: true, id: newId }, 201);
}

async function managerBranches(_req, env, ctx) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const rows = await env.DB.prepare('SELECT * FROM branches WHERE company_id = ? ORDER BY name').bind(ctx.auth.companyId).all();
  return json({ ok: true, branches: rows.results || [] });
}

async function managerSaveBranch(req, env, ctx, id) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const data = await body(req);
  const name = clean(data.name, 80);
  if (!name) return fail('Informe o nome da filial.', 422, 'validation');
  if (id) {
    await env.DB.prepare('UPDATE branches SET name = ?, city = ? WHERE id = ? AND company_id = ?')
      .bind(name, clean(data.city, 80), id, ctx.auth.companyId).run();
    return json({ ok: true, id });
  }
  const newId = uid('br_');
  await env.DB.prepare('INSERT INTO branches (id, company_id, name, city, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(newId, ctx.auth.companyId, name, clean(data.city, 80), nowIso()).run();
  await audit(env, ctx, 'branch.created', newId, name);
  return json({ ok: true, id: newId }, 201);
}

async function managerTasks(_req, env, ctx) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const rows = await env.DB.prepare(
    `SELECT t.*, e.name AS assignee_name FROM tasks t LEFT JOIN employees e ON e.id = t.assignee_id
     WHERE t.company_id = ? ORDER BY t.created_at DESC LIMIT 200`,
  ).bind(ctx.auth.companyId).all();
  return json({ ok: true, tasks: rows.results || [] });
}

async function managerSaveTask(req, env, ctx, id) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const data = await body(req);
  const title = clean(data.title, 160);
  const status = ['aberta', 'em_andamento', 'concluida'].includes(data.status) ? data.status : 'aberta';
  if (!title) return fail('Informe o título da tarefa.', 422, 'validation');
  if (id) {
    await env.DB.prepare(
      'UPDATE tasks SET title = ?, description = ?, assignee_id = ?, status = ?, due_at = ?, updated_at = ? WHERE id = ? AND company_id = ?',
    ).bind(title, clean(data.description, 2000), clean(data.assigneeId, 60) || null, status,
      clean(data.dueAt, 40) || null, nowIso(), id, ctx.auth.companyId).run();
    await audit(env, ctx, 'task.updated', id, title);
    return json({ ok: true, id });
  }
  const newId = uid('tk_');
  await env.DB.prepare(
    `INSERT INTO tasks (id, company_id, branch_id, sector_id, title, description, assignee_id, status, due_at, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(newId, ctx.auth.companyId, clean(data.branchId, 60) || null, clean(data.sectorId, 60) || null,
    title, clean(data.description, 2000), clean(data.assigneeId, 60) || null, status, clean(data.dueAt, 40) || null,
    ctx.auth.sub, nowIso(), nowIso()).run();
  await audit(env, ctx, 'task.created', newId, title);
  return json({ ok: true, id: newId }, 201);
}

async function managerDemands(_req, env, ctx) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const rows = await env.DB.prepare(
    `SELECT d.*, e.name AS assignee_name FROM demands d LEFT JOIN employees e ON e.id = d.assignee_id
     WHERE d.company_id = ? ORDER BY d.created_at DESC LIMIT 200`,
  ).bind(ctx.auth.companyId).all();
  return json({ ok: true, demands: rows.results || [] });
}

async function managerSaveDemand(req, env, ctx, id) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const data = await body(req);
  const title = clean(data.title, 160);
  const status = ['aberta', 'em_andamento', 'concluida'].includes(data.status) ? data.status : 'aberta';
  const priority = ['baixa', 'normal', 'alta'].includes(data.priority) ? data.priority : 'normal';
  if (!title) return fail('Informe o título da demanda.', 422, 'validation');
  if (id) {
    await env.DB.prepare(
      'UPDATE demands SET title = ?, description = ?, priority = ?, status = ?, assignee_id = ?, updated_at = ? WHERE id = ? AND company_id = ?',
    ).bind(title, clean(data.description, 2000), priority, status, clean(data.assigneeId, 60) || null, nowIso(), id, ctx.auth.companyId).run();
    await audit(env, ctx, 'demand.updated', id, title);
    return json({ ok: true, id });
  }
  const newId = uid('dm_');
  await env.DB.prepare(
    `INSERT INTO demands (id, company_id, title, description, priority, status, assignee_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(newId, ctx.auth.companyId, title, clean(data.description, 2000), priority, status,
    clean(data.assigneeId, 60) || null, nowIso(), nowIso()).run();
  await audit(env, ctx, 'demand.created', newId, title);
  return json({ ok: true, id: newId }, 201);
}

async function managerGoals(_req, env, ctx) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const rows = await env.DB.prepare('SELECT * FROM goals WHERE company_id = ? ORDER BY created_at DESC').bind(ctx.auth.companyId).all();
  return json({ ok: true, goals: rows.results || [] });
}

async function managerSaveGoal(req, env, ctx, id) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  const data = await body(req);
  const title = clean(data.title, 160);
  if (!title) return fail('Informe o título da meta.', 422, 'validation');
  const status = ['ativa', 'encerrada'].includes(data.status) ? data.status : 'ativa';
  if (id) {
    await env.DB.prepare(
      'UPDATE goals SET title = ?, metric = ?, target = ?, progress = ?, period = ?, status = ?, updated_at = ? WHERE id = ? AND company_id = ?',
    ).bind(title, clean(data.metric, 80), Math.max(0, Number(data.target) || 0), Math.max(0, Number(data.progress) || 0),
      clean(data.period, 40), status, nowIso(), id, ctx.auth.companyId).run();
    await audit(env, ctx, 'goal.updated', id, title);
    return json({ ok: true, id });
  }
  const newId = uid('gl_');
  await env.DB.prepare(
    `INSERT INTO goals (id, company_id, title, metric, target, progress, period, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(newId, ctx.auth.companyId, title, clean(data.metric, 80), Math.max(0, Number(data.target) || 0),
    Math.max(0, Number(data.progress) || 0), clean(data.period, 40), status, nowIso(), nowIso()).run();
  await audit(env, ctx, 'goal.created', newId, title);
  return json({ ok: true, id: newId }, 201);
}

async function managerTheme(req, env, ctx) {
  const denied = await managerScope(ctx);
  if (denied) return denied;
  if (!['company_admin', 'manager_superior'].includes(ctx.auth.role)) return fail('Somente o administrador da empresa altera o tema.', 403, 'forbidden');
  const data = await body(req);
  if (!THEME_IDS.includes(data.theme)) return fail('Tema inválido.', 422, 'invalid_theme');
  await env.DB.prepare('UPDATE companies SET theme = ?, updated_at = ? WHERE id = ?').bind(data.theme, nowIso(), ctx.auth.companyId).run();
  await audit(env, ctx, 'company.theme_changed', ctx.auth.companyId, data.theme);
  return json({ ok: true, theme: data.theme });
}

/* ------------------------------------------------------------------ */
/* roteamento                                                           */
/* ------------------------------------------------------------------ */

const ROUTES = [
  ['POST', '/api/setup', setup, 'public'],
  ['POST', '/api/auth/login', login, 'public'],
  ['POST', '/api/auth/employee', employeeLogin, 'public'],
  ['GET', '/api/auth/me', me, 'auth'],
  ['POST', '/api/auth/password', changePassword, 'auth'],
  ['GET', '/api/health', health, 'public'],
  ['GET', '/api/site', getSiteContent, 'public'],
  ['POST', '/api/orders', createOrder, 'public'],

  ['GET', '/api/admin/orders', adminOrders, 'auth'],
  ['GET', '/api/admin/orders/:id', adminOrderDetail, 'auth'],
  ['PATCH', '/api/admin/orders/:id', adminUpdateOrder, 'auth'],
  ['GET', '/api/admin/companies', adminCompanies, 'auth'],
  ['POST', '/api/admin/companies', adminCreateCompany, 'auth'],
  ['PATCH', '/api/admin/companies/:id', adminUpdateCompany, 'auth'],
  ['GET', '/api/admin/plans', adminPlans, 'auth'],
  ['POST', '/api/admin/plans', adminSavePlan, 'auth'],
  ['PUT', '/api/admin/plans/:id', adminSavePlan, 'auth'],
  ['GET', '/api/admin/content', adminContent, 'auth'],
  ['PUT', '/api/admin/content', adminSaveContent, 'auth'],
  ['GET', '/api/admin/settings', adminSettings, 'auth'],
  ['GET', '/api/admin/notifications', adminNotifications, 'auth'],
  ['GET', '/api/admin/audit', adminAudit, 'auth'],
  ['GET', '/api/admin/licenses', adminLicenses, 'auth'],
  ['POST', '/api/admin/licenses', adminCreateLicense, 'auth'],

  ['GET', '/api/manager/dashboard', managerDashboard, 'auth'],
  ['GET', '/api/manager/employees', managerEmployees, 'auth'],
  ['POST', '/api/manager/employees', managerSaveEmployee, 'auth'],
  ['PUT', '/api/manager/employees/:id', managerSaveEmployee, 'auth'],
  ['POST', '/api/manager/me/matricula', managerChangeMatricula, 'auth'],
  ['GET', '/api/manager/sectors', managerSectors, 'auth'],
  ['POST', '/api/manager/sectors', managerSaveSector, 'auth'],
  ['PUT', '/api/manager/sectors/:id', managerSaveSector, 'auth'],
  ['GET', '/api/manager/branches', managerBranches, 'auth'],
  ['POST', '/api/manager/branches', managerSaveBranch, 'auth'],
  ['PUT', '/api/manager/branches/:id', managerSaveBranch, 'auth'],
  ['GET', '/api/manager/tasks', managerTasks, 'auth'],
  ['POST', '/api/manager/tasks', managerSaveTask, 'auth'],
  ['PUT', '/api/manager/tasks/:id', managerSaveTask, 'auth'],
  ['GET', '/api/manager/demands', managerDemands, 'auth'],
  ['POST', '/api/manager/demands', managerSaveDemand, 'auth'],
  ['PUT', '/api/manager/demands/:id', managerSaveDemand, 'auth'],
  ['GET', '/api/manager/goals', managerGoals, 'auth'],
  ['POST', '/api/manager/goals', managerSaveGoal, 'auth'],
  ['PUT', '/api/manager/goals/:id', managerSaveGoal, 'auth'],
  ['PUT', '/api/manager/theme', managerTheme, 'auth'],
];

function matchRoute(method, pathname) {
  for (const [routeMethod, pattern, handler, access] of ROUTES) {
    if (routeMethod !== method) continue;
    const patternParts = pattern.split('/');
    const pathParts = pathname.split('/');
    if (patternParts.length !== pathParts.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < patternParts.length; i++) {
      const p = patternParts[i];
      if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(pathParts[i]);
      else if (p !== pathParts[i]) { ok = false; break; }
    }
    if (ok) return { handler, access, params };
  }
  return null;
}

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (!env.DB) return json({ ok: false, error: { code: 'no_database', message: 'D1 não configurado.' } }, 503);
    if (!env.SESSION_SECRET) {
      return json({ ok: false, error: { code: 'no_secret', message: 'SESSION_SECRET não configurado.' } }, 503);
    }

    const route = matchRoute(request.method, url.pathname);
    if (!route) return json({ ok: false, error: { code: 'not_found', message: 'Rota não encontrada.' } }, 404);

    const ctx = { req: request, env, params: route.params, url, ip: request.headers.get('cf-connecting-ip') || '0.0.0.0', auth: null };
    try {
      if (route.access === 'auth') {
        ctx.auth = await authenticate(request, env);
        if (!ctx.auth) return fail('Sessão expirada. Entre novamente.', 401, 'unauthorized');
      }
      const response = await route.handler(request, env, ctx, route.params?.id);
      for (const [k, v] of Object.entries(cors)) response.headers.set(k, v);
      return response;
    } catch (error) {
      console.error('unhandled', error, error && error.stack);
      const response = fail('Erro interno. Tente novamente.', 500, 'internal_error');
      for (const [k, v] of Object.entries(cors)) response.headers.set(k, v);
      return response;
    }
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(processNotifications(env));
    ctx.waitUntil(checkLicenseRenewals(env));
  },
};

export default worker;
export { hashPassword, verifyPassword, createToken, readToken, slugify, SITE_DEFAULTS, THEME_IDS };
