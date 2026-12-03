/**
 * Testes de integração da API do Companion contra wrangler dev + D1 local.
 * Uso: node worker/test/api.test.mjs
 */
import { execFileSync, spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PERSIST = path.join(ROOT, '.wrangler-test');
const PORT = 8788;
const BASE = `http://127.0.0.1:${PORT}`;
const SETUP_TOKEN = 'setup-token-de-teste-123456';
const SESSION_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';

let passed = 0;
const failures = [];

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ok  ${name}`);
  } catch (error) {
    failures.push({ name, error });
    console.log(`  FAIL ${name}: ${error.message}`);
  }
}

async function request(pathname, options = {}) {
  const headers = { accept: 'application/json', ...(options.headers || {}) };
  if (options.body) headers['content-type'] = 'application/json';
  if (options.token) headers.authorization = `Bearer ${options.token}`;
  const response = await fetch(BASE + pathname, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const text = await response.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
  return { status: response.status, data, headers: response.headers };
}

function run(command, args, options = {}) {
  return execFileSync(command, args, { cwd: ROOT, stdio: 'pipe', encoding: 'utf8', ...options });
}

async function main() {
  rmSync(PERSIST, { recursive: true, force: true });
  mkdirSync(PERSIST, { recursive: true });

  console.log('Aplicando schema no D1 local…');
  run('npx', ['wrangler', 'd1', 'execute', 'companion', '--local', '--config', 'worker/wrangler.toml',
    '--persist-to', PERSIST, '--file', 'worker/schema.sql']);

  console.log('Subindo wrangler dev…');
  const dev = spawn('npx', ['wrangler', 'dev', '--config', 'worker/wrangler.toml', '--local',
    '--port', String(PORT), '--persist-to', PERSIST,
    '--var', `SESSION_SECRET:${SESSION_SECRET}`,
    '--var', `SETUP_TOKEN:${SETUP_TOKEN}`,
    '--var', 'SITE_ORIGINS:http://localhost:8080,https://orenandnv.github.io',
  ], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });

  let devLog = '';
  dev.stdout.on('data', (chunk) => { devLog += chunk.toString(); });
  dev.stderr.on('data', (chunk) => { devLog += chunk.toString(); });

  try {
    let ready = false;
    for (let i = 0; i < 60; i++) {
      await sleep(500);
      try {
        const res = await fetch(BASE + '/api/health');
        if (res.ok) { ready = true; break; }
      } catch { /* ainda subindo */ }
    }
    if (!ready) throw new Error('wrangler dev não respondeu.\n' + devLog.slice(-2000));

    console.log('\nAPI no ar. Executando testes:\n');

    await test('health responde ok', async () => {
      const r = await request('/api/health');
      assert.equal(r.status, 200);
      assert.equal(r.data.ok, true);
    });

    await test('rota protegida sem token retorna 401', async () => {
      const r = await request('/api/admin/orders');
      assert.equal(r.status, 401);
    });

    await test('setup recusa token inválido e aceita o válido', async () => {
      const bad = await request('/api/setup', { method: 'POST', body: { token: 'errado', name: 'Admin', email: 'admin@companion.test', password: 'senha-super-segura-1' } });
      assert.equal(bad.status, 403);
      const ok = await request('/api/setup', { method: 'POST', body: { token: SETUP_TOKEN, name: 'Admin Geral', email: 'admin@companion.test', password: 'senha-super-segura-1' } });
      assert.equal(ok.status, 201, JSON.stringify(ok.data));
      const again = await request('/api/setup', { method: 'POST', body: { token: SETUP_TOKEN, name: 'Outro', email: 'x@companion.test', password: 'senha-super-segura-2' } });
      assert.equal(again.status, 409);
    });

    let adminToken;
    await test('login do administrador geral', async () => {
      const r = await request('/api/auth/login', { method: 'POST', body: { email: 'admin@companion.test', password: 'senha-super-segura-1' } });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      assert.equal(r.data.user.role, 'platform_admin');
      adminToken = r.data.token;
    });

    await test('senha errada é recusada', async () => {
      const r = await request('/api/auth/login', { method: 'POST', body: { email: 'admin@companion.test', password: 'errada-123456' } });
      assert.equal(r.status, 401);
    });

    let planId;
    await test('administrador cria plano', async () => {
      const r = await request('/api/admin/plans', {
        method: 'POST', token: adminToken,
        body: { name: 'Operação', priceCents: 0, period: 'month', seatsLimit: 25, features: ['Jornada', 'Escalas'], active: true },
      });
      assert.equal(r.status, 201, JSON.stringify(r.data));
      planId = r.data.id;
    });

    await test('site público expõe o plano criado', async () => {
      const r = await request('/api/site');
      assert.equal(r.status, 200);
      assert.ok(r.data.plans.some((p) => p.id === planId));
    });

    let companyA;
    let adminAToken;
    await test('empresa A é criada com administrador', async () => {
      const r = await request('/api/admin/companies', {
        method: 'POST', token: adminToken,
        body: { name: 'Rede Aurora', slug: 'rede-aurora', planId, seatsLimit: 5, adminName: 'Gestora A', adminEmail: 'gestora@aurora.test', adminPassword: 'senha-aurora-12345' },
      });
      assert.equal(r.status, 201, JSON.stringify(r.data));
      companyA = r.data.id;
      const login = await request('/api/auth/login', { method: 'POST', body: { email: 'gestora@aurora.test', password: 'senha-aurora-12345' } });
      assert.equal(login.status, 200);
      adminAToken = login.data.token;
    });

    await test('gerente de outra empresa não acessa a administração geral', async () => {
      const r = await request('/api/admin/orders', { token: adminAToken });
      assert.equal(r.status, 403);
    });

    let employeeA;
    await test('empresa A cadastra funcionário com PIN', async () => {
      const r = await request('/api/manager/employees', {
        method: 'POST', token: adminAToken,
        body: { name: 'Ana Souza', matricula: '100001', pin: '4321', role: 'employee' },
      });
      assert.equal(r.status, 201, JSON.stringify(r.data));
      employeeA = r.data.id;
    });

    await test('matrícula duplicada na mesma empresa é recusada', async () => {
      const r = await request('/api/manager/employees', {
        method: 'POST', token: adminAToken,
        body: { name: 'Outra Ana', matricula: '100001', pin: '9999' },
      });
      assert.equal(r.status, 409);
    });

    let employeeToken;
    await test('login de funcionário exige PIN correto', async () => {
      const bad = await request('/api/auth/employee', { method: 'POST', body: { company: 'rede-aurora', matricula: '100001', pin: '0000' } });
      assert.equal(bad.status, 401);
      const ok = await request('/api/auth/employee', { method: 'POST', body: { company: 'rede-aurora', matricula: '100001', pin: '4321' } });
      assert.equal(ok.status, 200, JSON.stringify(ok.data));
      employeeToken = ok.data.token;
      assert.equal(ok.data.employee.role, 'employee');
    });

    await test('funcionário não acessa rotas de gestão', async () => {
      const r = await request('/api/manager/employees', { token: employeeToken });
      assert.equal(r.status, 403);
    });

    let taskA;
    await test('gestão cria tarefa e ela aparece na lista', async () => {
      const created = await request('/api/manager/tasks', {
        method: 'POST', token: adminAToken,
        body: { title: 'Conferir validade', assigneeId: employeeA },
      });
      assert.equal(created.status, 201, JSON.stringify(created.data));
      taskA = created.data.id;
      const list = await request('/api/manager/tasks', { token: adminAToken });
      assert.ok(list.data.tasks.some((t) => t.id === taskA));
    });

    let companyB;
    let adminBToken;
    await test('empresa B é criada', async () => {
      const r = await request('/api/admin/companies', {
        method: 'POST', token: adminToken,
        body: { name: 'Rede Boreal', slug: 'rede-boreal', planId, seatsLimit: 5, adminName: 'Gestor B', adminEmail: 'gestor@boreal.test', adminPassword: 'senha-boreal-12345' },
      });
      assert.equal(r.status, 201, JSON.stringify(r.data));
      companyB = r.data.id;
      const login = await request('/api/auth/login', { method: 'POST', body: { email: 'gestor@boreal.test', password: 'senha-boreal-12345' } });
      adminBToken = login.data.token;
    });

    await test('isolamento: empresa B não vê equipe da empresa A', async () => {
      const r = await request('/api/manager/employees', { token: adminBToken });
      assert.equal(r.status, 200);
      assert.equal(r.data.employees.length, 0);
    });

    await test('isolamento: empresa B não altera funcionário da empresa A', async () => {
      const r = await request('/api/manager/employees/' + employeeA, {
        method: 'PUT', token: adminBToken,
        body: { name: 'Invasão', matricula: '999999', role: 'manager_superior' },
      });
      assert.equal(r.status, 404);
    });

    await test('isolamento: empresa B não altera tarefa da empresa A', async () => {
      const r = await request('/api/manager/tasks/' + taskA, {
        method: 'PUT', token: adminBToken, body: { title: 'Alterada', status: 'concluida' },
      });
      assert.equal(r.status, 200); // update filtra por company_id: 0 linhas, sem efeito
      const check = await request('/api/manager/tasks', { token: adminAToken });
      assert.equal(check.data.tasks.find((t) => t.id === taskA).title, 'Conferir validade');
    });

    await test('pedido público é registrado com protocolo único', async () => {
      const r = await request('/api/orders', {
        method: 'POST',
        body: { companyName: 'Mercado Teste', contactName: 'Carlos', email: 'carlos@teste.test', phone: '21999990000', employees: '31 a 80', segment: 'Varejo em geral', message: 'Quero demonstração' },
      });
      assert.equal(r.status, 201, JSON.stringify(r.data));
      assert.match(r.data.protocol, /^CMP-\d{6}-[A-Z0-9]{4}$/);
    });

    await test('pedido aparece no painel administrativo e muda de status', async () => {
      const list = await request('/api/admin/orders', { token: adminToken });
      assert.equal(list.status, 200);
      assert.ok(list.data.orders.length >= 1);
      const order = list.data.orders[0];
      const patch = await request('/api/admin/orders/' + order.id, {
        method: 'PATCH', token: adminToken, body: { status: 'em_negociacao', note: 'Contato feito' },
      });
      assert.equal(patch.status, 200);
      const detail = await request('/api/admin/orders/' + order.id, { token: adminToken });
      assert.equal(detail.data.order.status, 'em_negociacao');
      assert.equal(detail.data.notes.length, 1);
    });

    await test('conteúdo do site é editável e refletido na API pública', async () => {
      const r = await request('/api/admin/content', {
        method: 'PUT', token: adminToken,
        body: { hero: { title: 'Título novo', subtitle: 'Subtítulo novo', eyebrow: 'Selo' }, whatsapp: '5521985167098', contactEmail: 'contato@companion.test', notice: 'Aviso de teste' },
      });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      const site = await request('/api/site');
      assert.equal(site.data.content.hero.title, 'Título novo');
      assert.equal(site.data.content.contact.whatsapp, '5521985167098');
      assert.equal(site.data.content.notice, 'Aviso de teste');
    });

    await test('limite de assentos do plano é aplicado', async () => {
      // Empresa A tem limite 5; cria até bater.
      for (let i = 0; i < 4; i++) {
        const r = await request('/api/manager/employees', {
          method: 'POST', token: adminAToken,
          body: { name: `Pessoa ${i}`, matricula: `20000${i}`, pin: '1234' },
        });
        assert.equal(r.status, 201, JSON.stringify(r.data));
      }
      const over = await request('/api/manager/employees', {
        method: 'POST', token: adminAToken, body: { name: 'Excedente', matricula: '200009', pin: '1234' },
      });
      assert.equal(over.status, 402);
    });

    await test('gerente altera a própria matrícula com confirmação de senha', async () => {
      const bad = await request('/api/manager/me/matricula', { method: 'POST', token: adminAToken, body: { matricula: '770001', password: 'errada' } });
      assert.equal(bad.status, 403);
      const ok = await request('/api/manager/me/matricula', { method: 'POST', token: adminAToken, body: { matricula: '770001', password: 'senha-aurora-12345' } });
      assert.equal(ok.status, 200, JSON.stringify(ok.data));
      assert.equal(ok.data.role, 'company_admin');
    });

    await test('tema inválido é recusado e válido é gravado', async () => {
      const bad = await request('/api/manager/theme', { method: 'PUT', token: adminAToken, body: { theme: 'tema-inexistente' } });
      assert.equal(bad.status, 422);
      const ok = await request('/api/manager/theme', { method: 'PUT', token: adminAToken, body: { theme: 'verde-fresco' } });
      assert.equal(ok.status, 200);
      const me = await request('/api/auth/me', { token: adminAToken });
      assert.equal(me.data.user.theme, 'verde-fresco');
    });

    await test('auditoria registra ações administrativas', async () => {
      const r = await request('/api/admin/audit', { token: adminToken });
      assert.equal(r.status, 200);
      assert.ok(r.data.audit.some((row) => row.action === 'company.created'));
      assert.ok(r.data.audit.some((row) => row.action === 'employee.created'));
    });

    await test('notificação de pedido fica pendente (sem fingir envio)', async () => {
      const r = await request('/api/admin/notifications', { token: adminToken });
      assert.equal(r.status, 200);
      assert.ok(r.data.notifications.some((n) => n.kind === 'pedido' && n.status === 'pending'));
    });

    await test('CORS libera a origem do site e recusa origem estranha', async () => {
      const ok = await request('/api/site', { headers: { origin: 'https://orenandnv.github.io' } });
      assert.equal(ok.headers.get('access-control-allow-origin'), 'https://orenandnv.github.io');
      const bad = await request('/api/site', { headers: { origin: 'https://evil.example' } });
      assert.equal(bad.headers.get('access-control-allow-origin'), 'null');
    });
  } finally {
    dev.kill('SIGTERM');
    await sleep(800);
    if (!dev.killed) dev.kill('SIGKILL');
  }

  console.log(`\n${passed} testes passaram, ${failures.length} falharam.`);
  if (failures.length) {
    for (const f of failures) console.error(`\n${f.name}\n${f.error.stack}`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
