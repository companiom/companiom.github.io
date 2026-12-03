/* Companion — painéis web (administração geral e gestão da empresa) */
(function () {
  'use strict';

  var cfg = window.COMPANION_CONFIG || {};
  var API = (cfg.apiBase || '').replace(/\/$/, '');
  var MODE = document.body.dataset.mode || 'manager';
  var TOKEN_KEY = 'companion.session.' + MODE;
  var app = document.getElementById('app');
  var state = { user: null, view: '', data: {}, theme: 'aurora' };

  var THEMES = [
    { id: 'aurora', name: 'Aurora', primary: '#2b5ce6', accent: '#10b981', bg: '#f4f6fb', ink: '#0a1222', card: '#ffffff', line: '#e3e8f2' },
    { id: 'vermelho-vivo', name: 'Brasa', primary: '#d92d20', accent: '#f5b301', bg: '#fdf6f4', ink: '#2a1210', card: '#ffffff', line: '#f1ded9' },
    { id: 'azul-confianca', name: 'Atacado', primary: '#1256a0', accent: '#ffc400', bg: '#f4f8fd', ink: '#0c1c2e', card: '#ffffff', line: '#dbe6f2' },
    { id: 'verde-fresco', name: 'Jardim', primary: '#0f7b4f', accent: '#2b5ce6', bg: '#f2faf6', ink: '#0d231a', card: '#ffffff', line: '#d8eee2' },
    { id: 'roxo-varejo', name: 'Nobre', primary: '#7b1e4b', accent: '#c9a227', bg: '#fbf5f8', ink: '#241019', card: '#ffffff', line: '#efdde6' },
    { id: 'amarelo-energia', name: 'Magia', primary: '#3a1d8a', accent: '#ff4f9a', bg: '#f7f4fd', ink: '#1a1030', card: '#ffffff', line: '#e6ddf4' },
    { id: 'azul-noite', name: 'Casa', primary: '#123a8f', accent: '#e03c31', bg: '#f3f6fc', ink: '#0b1730', card: '#ffffff', line: '#dde5f3' },
    { id: 'vermelho-classico', name: 'Ponto', primary: '#c8102e', accent: '#ffd100', bg: '#fdf5f5', ink: '#2a0d12', card: '#ffffff', line: '#f2dcdd' },
    { id: 'laranja-impulso', name: 'Litoral', primary: '#0b6fb8', accent: '#ff7a1a', bg: '#f3f9fe', ink: '#0a2233', card: '#ffffff', line: '#d9e9f4' },
    { id: 'grafite-premium', name: 'Grafite', primary: '#2f3542', accent: '#d99a2b', bg: '#f6f6f8', ink: '#15181f', card: '#ffffff', line: '#e2e3e8' },
  ];

  var ICONS = {
    orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 13h5l2 3h2l2-3h5"/><path d="M5 5h14l2 8v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4l2-8Z"/></svg>',
    companies: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-5h6v5"/></svg>',
    plans: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M8 15h4"/></svg>',
    site: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z"/></svg>',
    licenses: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4Z"/><path d="m9 12 2 2 4-4"/></svg>',
    audit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h4M9 13h6M9 17h6"/></svg>',
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
    team: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17.5" cy="9.5" r="2.4"/><path d="M15 20a5 5 0 0 1 6-4.6"/></svg>',
    sectors: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
    tasks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 6h11M9 12h11M9 18h11M4 6l1.2 1.2L7 5M4 12l1.2 1.2L7 11M4 18l1.2 1.2L7 17"/></svg>',
    demands: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h16v12H4z"/><path d="M4 8h16M7 12h6"/></svg>',
    goals: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
    theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 0-4H13a2 2 0 0 1 0-4h4a4 4 0 0 0 4-4c0-3.3-4-6-9-6Z"/><circle cx="7.5" cy="10" r="1"/><circle cx="10" cy="6.8" r="1"/></svg>',
    account: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0"/></svg>',
  };

  /* ---------------- base ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function escapeHtml(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function money(cents) {
    if (cents === null || cents === undefined) return 'Sob consulta';
    return 'R$ ' + (Number(cents) / 100).toFixed(2).replace('.', ',');
  }
  function date(value) {
    if (!value) return '—';
    var d = new Date(value);
    if (isNaN(d)) return String(value).slice(0, 10);
    return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  function token() { return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || ''; }
  function setToken(value) { sessionStorage.setItem(TOKEN_KEY, value); localStorage.setItem(TOKEN_KEY, value); }
  function clearToken() { sessionStorage.removeItem(TOKEN_KEY); localStorage.removeItem(TOKEN_KEY); }

  function api(path, options) {
    options = options || {};
    if (!API || /SEU-SUBDOMINIO/.test(API)) {
      return Promise.reject(new Error('API ainda não configurada em assets/config.js.'));
    }
    var headers = { accept: 'application/json' };
    if (options.body) headers['content-type'] = 'application/json';
    var t = token();
    if (t) headers.authorization = 'Bearer ' + t;
    return fetch(API + path, {
      method: options.method || 'GET',
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (response.status === 401 && MODE !== 'login') { clearToken(); renderLogin('Sessão expirada. Entre novamente.'); }
        if (!response.ok) {
          var err = new Error((data.error && data.error.message) || 'Falha na requisição.');
          err.status = response.status;
          err.fields = data.error && data.error.fields;
          throw err;
        }
        return data;
      });
    });
  }

  var toastTimer;
  function toast(message, isError) {
    var el = $('#toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = message;
    el.className = 'toast show' + (isError ? ' error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 4200);
  }

  function applyTheme(id) {
    var theme = THEMES.find(function (t) { return t.id === id; }) || THEMES[0];
    state.theme = theme.id;
    var root = document.documentElement.style;
    root.setProperty('--c-brand', theme.primary);
    root.setProperty('--c-accent', theme.accent);
    root.setProperty('--c-bg', theme.bg);
    root.setProperty('--c-card', theme.card);
    root.setProperty('--c-ink', theme.ink);
    root.setProperty('--c-line', theme.line);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme.primary);
  }

  /* ---------------- login ---------------- */
  function renderLogin(message) {
    document.title = (MODE === 'admin' ? 'Administração' : 'Painel da empresa') + ' · Companion';
    app.innerHTML =
      '<div class="login-shell"><div class="login-card">' +
      '<div class="login-brand">' +
      '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#2b5ce6"/><path d="M41 21.5a13.5 13.5 0 1 0 0 21" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/><circle cx="44.5" cy="32" r="4.3" fill="#10b981"/></svg>' +
      '<div><b>Companion</b><small>' + (MODE === 'admin' ? 'Administração geral' : 'Painel da empresa') + '</small></div></div>' +
      '<h1>' + (MODE === 'admin' ? 'Acesso administrativo' : 'Acesso da gestão') + '</h1>' +
      '<p class="sub">Entre com o e-mail e a senha cadastrados no servidor.</p>' +
      '<div class="form-error' + (message ? ' show' : '') + '" id="loginError">' + escapeHtml(message || '') + '</div>' +
      '<form id="loginForm" novalidate>' +
      '<div class="field"><label for="loginEmail">E-mail</label><input id="loginEmail" type="email" autocomplete="username" required></div>' +
      '<div class="field"><label for="loginPassword">Senha</label><input id="loginPassword" type="password" autocomplete="current-password" required></div>' +
      '<button class="btn" type="submit" style="width:100%" id="loginBtn">Entrar</button>' +
      '</form>' +
      '<a class="muted-link" href="../index.html">← Voltar ao site</a>' +
      '</div></div>';

    $('#loginForm').addEventListener('submit', function (event) {
      event.preventDefault();
      var button = $('#loginBtn');
      button.disabled = true;
      button.textContent = 'Entrando…';
      api('/api/auth/login', {
        method: 'POST',
        body: { email: $('#loginEmail').value.trim(), password: $('#loginPassword').value },
      }).then(function (data) {
        if (MODE === 'admin' && data.user.role !== 'platform_admin') {
          clearToken();
          throw new Error('Esta conta não é administradora do Companion.');
        }
        if (MODE === 'manager' && !['company_admin', 'manager_superior', 'manager_sector'].includes(data.user.role)) {
          clearToken();
          throw new Error('Esta conta não tem acesso ao painel da empresa.');
        }
        setToken(data.token);
        state.user = data.user;
        boot();
      }).catch(function (error) {
        var box = $('#loginError');
        box.textContent = error.message;
        box.classList.add('show');
        button.disabled = false;
        button.textContent = 'Entrar';
      });
    });
  }

  /* ---------------- shell ---------------- */
  var ADMIN_NAV = [
    { group: 'Comercial', items: [
      { id: 'orders', label: 'Pedidos', icon: 'orders' },
      { id: 'companies', label: 'Empresas', icon: 'companies' },
      { id: 'plans', label: 'Planos', icon: 'plans' },
      { id: 'licenses', label: 'Licenças', icon: 'licenses' },
    ] },
    { group: 'Site e sistema', items: [
      { id: 'site', label: 'Conteúdo do site', icon: 'site' },
      { id: 'audit', label: 'Auditoria', icon: 'audit' },
    ] },
  ];

  var MANAGER_NAV = [
    { group: 'Operação', items: [
      { id: 'dashboard', label: 'Visão geral', icon: 'dashboard' },
      { id: 'employees', label: 'Equipe', icon: 'team' },
      { id: 'sectors', label: 'Setores e filiais', icon: 'sectors' },
      { id: 'tasks', label: 'Tarefas', icon: 'tasks' },
      { id: 'demands', label: 'Demandas', icon: 'demands' },
      { id: 'goals', label: 'Metas', icon: 'goals' },
    ] },
    { group: 'Configuração', items: [
      { id: 'theme', label: 'Aparência', icon: 'theme' },
      { id: 'account', label: 'Conta e matrícula', icon: 'account' },
    ] },
  ];

  function renderShell() {
    var nav = MODE === 'admin' ? ADMIN_NAV : MANAGER_NAV;
    var initials = (state.user.name || '?').split(' ').map(function (p) { return p[0]; }).slice(0, 2).join('').toUpperCase();
    app.innerHTML =
      '<div class="shell">' +
      '<aside class="side">' +
      '<a class="brand" href="../index.html"><svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#2b5ce6"/><path d="M41 21.5a13.5 13.5 0 1 0 0 21" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/><circle cx="44.5" cy="32" r="4.3" fill="#10b981"/></svg>' +
      '<div><b>Companion</b><small>' + (MODE === 'admin' ? 'Admin geral' : 'Gestão') + '</small></div></a>' +
      nav.map(function (section) {
        return '<div class="group">' + section.group + '</div>' + section.items.map(function (item) {
          return '<button class="nav-item" data-view="' + item.id + '">' + ICONS[item.icon] + item.label + '</button>';
        }).join('');
      }).join('') +
      '<div class="side-foot">' + escapeHtml(state.user.email || '') + '<a href="../index.html">Ver site</a><a href="#" id="logout">Sair</a></div>' +
      '</aside>' +
      '<main class="main">' +
      '<div class="topline"><div><h1 id="viewTitle">—</h1><p id="viewSub"></p></div><div class="spacer"></div>' +
      '<div class="user-chip"><span class="avatar">' + escapeHtml(initials) + '</span><span class="name">' + escapeHtml(state.user.name || '') + '</span></div></div>' +
      '<div id="view"></div>' +
      '</main></div>';

    $$('.nav-item').forEach(function (btn) {
      btn.addEventListener('click', function () { go(btn.dataset.view); });
    });
    $('#logout').addEventListener('click', function (event) {
      event.preventDefault();
      clearToken();
      renderLogin();
    });
  }

  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var VIEWS = {};
  function go(view) {
    $$('.nav-item').forEach(function (btn) { btn.setAttribute('aria-current', btn.dataset.view === view ? 'page' : 'false'); });
    state.view = view;
    var container = $('#view');
    container.innerHTML = '<div class="card"><div class="card-body"><div class="skeleton" style="width:40%;height:16px;margin-bottom:12px"></div><div class="skeleton" style="width:90%;margin-bottom:8px"></div><div class="skeleton" style="width:70%"></div></div></div>';
    var meta = VIEW_META[view] || { title: view, sub: '' };
    $('#viewTitle').textContent = meta.title;
    $('#viewSub').textContent = meta.sub;
    (VIEWS[view] || VIEWS.dashboard)(container).catch(function (error) {
      container.innerHTML = '<div class="card"><div class="card-body"><p style="margin:0;color:#9b2c2c">' + escapeHtml(error.message) + '</p></div></div>';
    });
  }

  var VIEW_META = MODE === 'admin' ? {
    orders: { title: 'Pedidos', sub: 'Solicitações de demonstração e contratação' },
    companies: { title: 'Empresas', sub: 'Clientes, limites e situação da assinatura' },
    plans: { title: 'Planos', sub: 'Preços, limites e recursos apresentados no site' },
    licenses: { title: 'Licenças', sub: 'Chaves de ativação por empresa' },
    site: { title: 'Conteúdo do site', sub: 'Textos, contato e avisos comerciais' },
    audit: { title: 'Auditoria', sub: 'Últimas ações registradas no sistema' },
  } : {
    dashboard: { title: 'Visão geral', sub: 'Resumo da empresa e pendências' },
    employees: { title: 'Equipe', sub: 'Cadastro, matrícula, PIN e permissões' },
    sectors: { title: 'Setores e filiais', sub: 'Estrutura da operação' },
    tasks: { title: 'Tarefas', sub: 'Distribuição e acompanhamento' },
    demands: { title: 'Demandas', sub: 'Solicitações da operação' },
    goals: { title: 'Metas', sub: 'Objetivos e progresso' },
    theme: { title: 'Aparência', sub: 'Tema aplicado ao painel e ao aplicativo' },
    account: { title: 'Conta e matrícula', sub: 'Segurança e identificação do gestor' },
  };

  /* ---------------- diálogo ---------------- */
  var dialogSubmit = null;
  function openDialog(title, bodyHtml, submitLabel, onSubmit) {
    var dlg = $('#dialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'dialog';
      dlg.innerHTML = '<div class="dialog-head"><h2 id="dlgTitle"></h2><div class="spacer"></div><button class="icon-btn" id="dlgClose" aria-label="Fechar">✕</button></div>' +
        '<form method="dialog" id="dlgForm"><div class="dialog-body" id="dlgBody"></div><div class="dialog-foot"><button type="button" class="btn ghost" id="dlgCancel">Cancelar</button><button type="submit" class="btn" id="dlgSubmit">Salvar</button></div></form>';
      document.body.appendChild(dlg);
      $('#dlgClose').addEventListener('click', function () { dlg.close(); });
      $('#dlgCancel').addEventListener('click', function () { dlg.close(); });
      $('#dlgForm').addEventListener('submit', function (event) {
        event.preventDefault();
        if (!dialogSubmit) return;
        var btn = $('#dlgSubmit');
        btn.disabled = true;
        var original = btn.textContent;
        btn.textContent = 'Salvando…';
        Promise.resolve(dialogSubmit(new FormData($('#dlgForm')))).then(function () {
          dlg.close();
        }).catch(function (error) {
          toast(error.message, true);
        }).finally(function () {
          btn.disabled = false;
          btn.textContent = original;
        });
      });
    }
    $('#dlgTitle').textContent = title;
    $('#dlgBody').innerHTML = bodyHtml;
    $('#dlgSubmit').textContent = submitLabel || 'Salvar';
    dialogSubmit = onSubmit;
    dlg.showModal();
    var first = dlg.querySelector('input, select, textarea');
    if (first) first.focus();
  }

  function field(label, name, value, type, attrs) {
    return '<div class="field"><label for="f_' + name + '">' + label + '</label>' +
      '<input id="f_' + name + '" name="' + name + '" type="' + (type || 'text') + '" value="' + escapeHtml(value == null ? '' : value) + '" ' + (attrs || '') + '></div>';
  }
  function selectField(label, name, value, options) {
    return '<div class="field"><label for="f_' + name + '">' + label + '</label><select id="f_' + name + '" name="' + name + '">' +
      options.map(function (opt) {
        return '<option value="' + escapeHtml(opt.value) + '"' + (String(opt.value) === String(value) ? ' selected' : '') + '>' + escapeHtml(opt.label) + '</option>';
      }).join('') + '</select></div>';
  }

  /* ---------------- admin views ---------------- */
  VIEWS.orders = function (container) {
    return api('/api/admin/orders').then(function (data) {
      var counts = {};
      (data.counts || []).forEach(function (row) { counts[row.status] = row.total; });
      var labels = { novo: 'Novo', em_analise: 'Em análise', em_negociacao: 'Em negociação', aprovado: 'Aprovado', recusado: 'Recusado', convertido: 'Convertido' };
      container.innerHTML =
        '<div class="cards-grid">' + ['novo', 'em_analise', 'em_negociacao', 'convertido'].map(function (status) {
          return '<div class="stat"><small>' + labels[status] + '</small><b>' + (counts[status] || 0) + '</b><span>pedidos</span></div>';
        }).join('') + '</div>' +
        '<div class="card"><div class="card-head"><h2>Todos os pedidos</h2><div class="spacer"></div><span class="tag gray">' + (data.orders || []).length + ' no total</span></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Protocolo</th><th>Empresa</th><th>Contato</th><th>Status</th><th>Recebido</th><th></th></tr></thead><tbody>' +
        ((data.orders || []).map(function (order) {
          return '<tr><td><strong>' + escapeHtml(order.protocol) + '</strong></td>' +
            '<td>' + escapeHtml(order.company_name) + '<br><small style="color:var(--c-muted)">' + escapeHtml(order.segment || '—') + '</small></td>' +
            '<td>' + escapeHtml(order.contact_name) + '<br><small style="color:var(--c-muted)">' + escapeHtml(order.phone) + '</small></td>' +
            '<td>' + statusTag(order.status) + '</td>' +
            '<td>' + date(order.created_at) + '</td>' +
            '<td class="cell-actions"><button class="btn small ghost" data-order="' + order.id + '">Abrir</button></td></tr>';
        }).join('') || '<tr><td colspan="6" class="empty">Nenhum pedido recebido ainda. O formulário do site grava aqui.</td></tr>') +
        '</tbody></table></div></div>';

      $$('[data-order]').forEach(function (btn) {
        btn.addEventListener('click', function () { openOrder(btn.dataset.order); });
      });
    });
  };

  function statusTag(status) {
    var map = { novo: 'blue', em_analise: 'amber', em_negociacao: 'amber', aprovado: 'green', recusado: 'red', convertido: 'green', active: 'green', suspended: 'red', aberta: 'blue', em_andamento: 'amber', concluida: 'green', ativa: 'green', encerrada: 'gray', trial: 'blue', past_due: 'amber', canceled: 'red' };
    var labels = { novo: 'Novo', em_analise: 'Em análise', em_negociacao: 'Em negociação', aprovado: 'Aprovado', recusado: 'Recusado', convertido: 'Convertido', active: 'Ativa', suspended: 'Suspensa', aberta: 'Aberta', em_andamento: 'Em andamento', concluida: 'Concluída', ativa: 'Ativa', encerrada: 'Encerrada', trial: 'Trial', past_due: 'Vencida', canceled: 'Cancelada' };
    return '<span class="tag ' + (map[status] || 'gray') + '">' + (labels[status] || status) + '</span>';
  }

  function openOrder(id) {
    api('/api/admin/orders/' + id).then(function (data) {
      var order = data.order;
      var notes = data.notes || [];
      var body =
        '<div style="font-size:13px;display:grid;gap:6px;margin-bottom:16px">' +
        '<div><strong>Protocolo:</strong> ' + escapeHtml(order.protocol) + '</div>' +
        '<div><strong>Empresa:</strong> ' + escapeHtml(order.company_name) + ' · ' + escapeHtml(order.segment || 'segmento não informado') + '</div>' +
        '<div><strong>Responsável:</strong> ' + escapeHtml(order.contact_name) + '</div>' +
        '<div><strong>Contato:</strong> <a href="mailto:' + escapeHtml(order.email) + '">' + escapeHtml(order.email) + '</a> · <a href="https://wa.me/' + escapeHtml(order.phone) + '" target="_blank" rel="noopener">' + escapeHtml(order.phone) + '</a></div>' +
        '<div><strong>Funcionários:</strong> ' + escapeHtml(order.employees || '—') + '</div>' +
        '<div><strong>Mensagem:</strong> ' + escapeHtml(order.message || '—') + '</div>' +
        '<div><strong>Recebido:</strong> ' + date(order.created_at) + '</div></div>' +
        selectField('Status', 'status', order.status, [
          { value: 'novo', label: 'Novo' }, { value: 'em_analise', label: 'Em análise' },
          { value: 'em_negociacao', label: 'Em negociação' }, { value: 'aprovado', label: 'Aprovado' },
          { value: 'recusado', label: 'Recusado' }, { value: 'convertido', label: 'Convertido em cliente' },
        ]) +
        '<div class="field"><label for="f_note">Observação interna</label><textarea id="f_note" name="note" placeholder="Registre o contato feito, proposta enviada…"></textarea></div>' +
        (notes.length ? '<div style="margin-top:8px"><strong style="font-size:12px">Histórico</strong>' + notes.map(function (n) {
          return '<div style="font-size:12px;border-top:1px solid var(--c-line);padding:8px 0"><span style="color:var(--c-muted)">' + date(n.created_at) + ' · ' + escapeHtml(n.author) + '</span><br>' + escapeHtml(n.body) + '</div>';
        }).join('') + '</div>' : '');

      openDialog('Pedido ' + order.protocol, body, 'Salvar', function (form) {
        var payload = { status: form.get('status'), note: form.get('note') };
        return api('/api/admin/orders/' + id, { method: 'PATCH', body: payload }).then(function () {
          toast('Pedido atualizado.');
          go('orders');
        });
      });
    }).catch(function (error) { toast(error.message, true); });
  }

  VIEWS.companies = function (container) {
    return api('/api/admin/companies').then(function (data) {
      container.innerHTML =
        '<div class="card"><div class="card-head"><h2>Empresas cadastradas</h2><div class="spacer"></div>' +
        '<button class="btn small" id="newCompany">Nova empresa</button></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Empresa</th><th>Plano</th><th>Equipe</th><th>Limite</th><th>Assinatura</th><th>Status</th><th></th></tr></thead><tbody>' +
        ((data.companies || []).map(function (c) {
          return '<tr><td><strong>' + escapeHtml(c.name) + '</strong><br><small style="color:var(--c-muted)">' + escapeHtml(c.slug) + '</small></td>' +
            '<td>' + escapeHtml(c.plan_name || '—') + '</td><td>' + (c.employees || 0) + '</td><td>' + c.seats_limit + '</td>' +
            '<td>' + statusTag(c.subscription_status) + '<br><small style="color:var(--c-muted)">' + (c.renews_at ? date(c.renews_at) : 'sem vencimento') + '</small></td>' +
            '<td>' + statusTag(c.status) + '</td>' +
            '<td class="cell-actions"><button class="btn small ghost" data-company="' + c.id + '">Editar</button>' +
            '<button class="btn small ' + (c.status === 'active' ? 'danger' : 'ghost') + '" data-toggle="' + c.id + '" data-status="' + c.status + '">' + (c.status === 'active' ? 'Suspender' : 'Reativar') + '</button></td></tr>';
        }).join('') || '<tr><td colspan="7" class="empty">Nenhuma empresa cadastrada.</td></tr>') +
        '</tbody></table></div></div>';

      $('#newCompany').addEventListener('click', function () {
        var body =
          field('Nome da empresa', 'name') + field('Identificador (slug)', 'slug', '', 'text', 'placeholder="ex.: rede-centro"') +
          field('Segmento', 'segment') + '<div class="row2">' + field('Limite de funcionários', 'seatsLimit', '10', 'number', 'min="1"') + field('Plano (id)', 'planId') + '</div>' +
          '<hr style="border:0;border-top:1px solid var(--c-line);margin:14px 0"><strong style="font-size:12.5px">Acesso do administrador da empresa (opcional)</strong>' +
          field('Nome do administrador', 'adminName') + field('E-mail', 'adminEmail', '', 'email') +
          field('Senha inicial (mín. 12 caracteres)', 'adminPassword', '', 'password', 'autocomplete="new-password"');
        openDialog('Nova empresa', body, 'Criar empresa', function (form) {
          return api('/api/admin/companies', {
            method: 'POST',
            body: {
              name: form.get('name'), slug: form.get('slug'), segment: form.get('segment'),
              seatsLimit: form.get('seatsLimit'), planId: form.get('planId'),
              adminName: form.get('adminName'), adminEmail: form.get('adminEmail'), adminPassword: form.get('adminPassword'),
            },
          }).then(function () { toast('Empresa criada.'); go('companies'); });
        });
      });

      $$('[data-company]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var company = (data.companies || []).find(function (c) { return c.id === btn.dataset.company; });
          var body = field('Nome', 'name', company.name) + field('Segmento', 'segment', company.segment) +
            '<div class="row2">' + field('Limite de funcionários', 'seatsLimit', company.seats_limit, 'number') +
            field('Vencimento', 'renewsAt', company.renews_at ? String(company.renews_at).slice(0, 10) : '', 'date') + '</div>' +
            selectField('Assinatura', 'subscriptionStatus', company.subscription_status, [
              { value: 'trial', label: 'Trial' }, { value: 'active', label: 'Ativa' },
              { value: 'past_due', label: 'Vencida' }, { value: 'canceled', label: 'Cancelada' },
            ]);
          openDialog('Editar empresa', body, 'Salvar', function (form) {
            return api('/api/admin/companies/' + company.id, {
              method: 'PATCH',
              body: {
                name: form.get('name'), segment: form.get('segment'), seatsLimit: form.get('seatsLimit'),
                renewsAt: form.get('renewsAt'), subscriptionStatus: form.get('subscriptionStatus'),
              },
            }).then(function () { toast('Empresa atualizada.'); go('companies'); });
          });
        });
      });

      $$('[data-toggle]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var next = btn.dataset.status === 'active' ? 'suspended' : 'active';
          api('/api/admin/companies/' + btn.dataset.toggle, { method: 'PATCH', body: { status: next } })
            .then(function () { toast(next === 'active' ? 'Empresa reativada.' : 'Empresa suspensa.'); go('companies'); })
            .catch(function (error) { toast(error.message, true); });
        });
      });
    });
  };

  VIEWS.plans = function (container) {
    return api('/api/admin/plans').then(function (data) {
      container.innerHTML =
        '<div class="card"><div class="card-head"><h2>Planos</h2><div class="spacer"></div><button class="btn small" id="newPlan">Novo plano</button></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Plano</th><th>Preço</th><th>Limite</th><th>Recursos</th><th>Site</th><th></th></tr></thead><tbody>' +
        ((data.plans || []).map(function (p) {
          return '<tr><td><strong>' + escapeHtml(p.name) + '</strong></td><td>' + money(p.price_cents) + (p.period === 'year' ? '/ano' : '/mês') + '</td>' +
            '<td>' + (p.seats_limit || '—') + '</td><td>' + (p.features || []).length + ' itens</td>' +
            '<td>' + (p.active ? '<span class="tag green">Visível</span>' : '<span class="tag gray">Oculto</span>') + '</td>' +
            '<td class="cell-actions"><button class="btn small ghost" data-plan="' + p.id + '">Editar</button></td></tr>';
        }).join('') || '<tr><td colspan="6" class="empty">Nenhum plano cadastrado. O site mostra "sob consulta" até você criar um.</td></tr>') +
        '</tbody></table></div></div>';

      function planDialog(plan) {
        var body = field('Nome do plano', 'name', plan ? plan.name : '') +
          '<div class="row2">' + field('Preço em centavos (vazio = sob consulta)', 'priceCents', plan && plan.price_cents != null ? plan.price_cents : '', 'number', 'min="0"') +
          selectField('Período', 'period', plan ? plan.period : 'month', [{ value: 'month', label: 'Mensal' }, { value: 'year', label: 'Anual' }]) + '</div>' +
          field('Limite de funcionários (vazio = conforme proposta)', 'seatsLimit', plan && plan.seats_limit != null ? plan.seats_limit : '', 'number', 'min="0"') +
          '<div class="field"><label for="f_features">Recursos (um por linha)</label><textarea id="f_features" name="features">' + escapeHtml(plan ? (plan.features || []).join('\n') : '') + '</textarea></div>' +
          selectField('Exibição no site', 'active', plan ? (plan.active ? '1' : '0') : '1', [{ value: '1', label: 'Visível' }, { value: '0', label: 'Oculto' }]);
        openDialog(plan ? 'Editar plano' : 'Novo plano', body, 'Salvar', function (form) {
          return api('/api/admin/plans' + (plan ? '/' + plan.id : ''), {
            method: plan ? 'PUT' : 'POST',
            body: {
              name: form.get('name'),
              priceCents: form.get('priceCents') === '' ? null : Number(form.get('priceCents')),
              period: form.get('period'),
              seatsLimit: form.get('seatsLimit') === '' ? null : Number(form.get('seatsLimit')),
              features: String(form.get('features') || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
              active: form.get('active') === '1',
            },
          }).then(function () { toast('Plano salvo.'); go('plans'); });
        });
      }

      $('#newPlan').addEventListener('click', function () { planDialog(null); });
      $$('[data-plan]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          planDialog((data.plans || []).find(function (p) { return p.id === btn.dataset.plan; }));
        });
      });
    });
  };

  VIEWS.site = function (container) {
    return Promise.all([api('/api/admin/content'), api('/api/admin/settings')]).then(function (results) {
      var content = results[0].content || {};
      var settings = results[1].settings || {};
      var hero = content.hero || {};
      var contact = content.contact || {};
      container.innerHTML =
        '<div class="card"><div class="card-head"><h2>Textos e contato</h2></div><div class="card-body">' +
        '<div class="field"><label for="heroEyebrow">Selo acima do título</label><input id="heroEyebrow" value="' + escapeHtml(hero.eyebrow || '') + '"></div>' +
        '<div class="field"><label for="heroTitle">Título principal</label><input id="heroTitle" value="' + escapeHtml(hero.title || '') + '"></div>' +
        '<div class="field"><label for="heroSubtitle">Subtítulo</label><textarea id="heroSubtitle">' + escapeHtml(hero.subtitle || '') + '</textarea></div>' +
        '<div class="row2"><div class="field"><label for="siteWhatsapp">WhatsApp do botão flutuante</label><input id="siteWhatsapp" value="' + escapeHtml(settings.whatsapp || contact.whatsapp || '') + '" inputmode="tel"><span class="hint">Somente números com DDI. Vazio oculta o botão.</span></div>' +
        '<div class="field"><label for="siteEmail">E-mail de contato</label><input id="siteEmail" type="email" value="' + escapeHtml(settings.contact_email || contact.email || '') + '"></div></div>' +
        '<div class="field"><label for="plansNote">Texto da seção de planos</label><input id="plansNote" value="' + escapeHtml(content.plansNote || '') + '"></div>' +
        '<div class="field"><label for="siteNotice">Aviso comercial no topo (vazio = sem aviso)</label><input id="siteNotice" value="' + escapeHtml(content.notice || '') + '"></div>' +
        '<button class="btn" id="saveSite">Salvar conteúdo</button>' +
        '<p class="hint" style="margin-top:10px">As alterações valem no próximo carregamento do site, sem novo commit.</p>' +
        '</div></div>';

      $('#saveSite').addEventListener('click', function () {
        var btn = this;
        btn.disabled = true;
        api('/api/admin/content', {
          method: 'PUT',
          body: {
            hero: { eyebrow: $('#heroEyebrow').value, title: $('#heroTitle').value, subtitle: $('#heroSubtitle').value },
            plansNote: $('#plansNote').value,
            notice: $('#siteNotice').value,
            whatsapp: $('#siteWhatsapp').value,
            contactEmail: $('#siteEmail').value,
          },
        }).then(function () { toast('Conteúdo atualizado.'); })
          .catch(function (error) { toast(error.message, true); })
          .finally(function () { btn.disabled = false; });
      });
    });
  };

  VIEWS.licenses = function (container) {
    return Promise.all([api('/api/admin/licenses'), api('/api/admin/companies')]).then(function (results) {
      var licenses = results[0].licenses || [];
      var companies = results[1].companies || [];
      container.innerHTML =
        '<div class="card"><div class="card-head"><h2>Licenças</h2><div class="spacer"></div><button class="btn small" id="newLicense">Gerar licença</button></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Empresa</th><th>Chave</th><th>Assentos</th><th>Validade</th><th>Status</th></tr></thead><tbody>' +
        (licenses.map(function (l) {
          return '<tr><td>' + escapeHtml(l.company_name) + '</td><td><code style="font-size:11.5px">' + escapeHtml(l.license_key) + '</code></td>' +
            '<td>' + l.seats + '</td><td>' + date(l.expires_at) + '</td><td>' + statusTag(l.status) + '</td></tr>';
        }).join('') || '<tr><td colspan="5" class="empty">Nenhuma licença gerada.</td></tr>') +
        '</tbody></table></div></div>';

      $('#newLicense').addEventListener('click', function () {
        var body = selectField('Empresa', 'companyId', '', companies.map(function (c) { return { value: c.id, label: c.name }; })) +
          '<div class="row2">' + field('Assentos', 'seats', '10', 'number', 'min="1"') + field('Validade', 'expiresAt', '', 'date') + '</div>';
        openDialog('Gerar licença', body, 'Gerar', function (form) {
          return api('/api/admin/licenses', { method: 'POST', body: { companyId: form.get('companyId'), seats: form.get('seats'), expiresAt: form.get('expiresAt') } })
            .then(function (data) { toast('Licença ' + data.licenseKey + ' gerada.'); go('licenses'); });
        });
      });
    });
  };

  VIEWS.audit = function (container) {
    return api('/api/admin/audit').then(function (data) {
      container.innerHTML =
        '<div class="card"><div class="card-head"><h2>Últimas ações</h2></div><div class="table-wrap"><table><thead><tr><th>Quando</th><th>Ator</th><th>Ação</th><th>Alvo</th></tr></thead><tbody>' +
        ((data.audit || []).map(function (row) {
          return '<tr><td>' + date(row.created_at) + '</td><td>' + escapeHtml(row.actor_email || '—') + '</td>' +
            '<td><code style="font-size:11.5px">' + escapeHtml(row.action) + '</code></td><td>' + escapeHtml(row.target || '—') + '</td></tr>';
        }).join('') || '<tr><td colspan="4" class="empty">Nenhum registro.</td></tr>') +
        '</tbody></table></div></div>';
    });
  };

  /* ---------------- manager views ---------------- */
  VIEWS.dashboard = function (container) {
    return api('/api/manager/dashboard').then(function (data) {
      var c = data.counts || {};
      var company = data.company || {};
      container.innerHTML =
        '<div class="hero-strip"><div><h2>' + escapeHtml(company.name || '') + '</h2>' +
        '<p>Plano ' + escapeHtml(company.plan_id || 'a definir') + ' · ' + statusTag(company.subscription_status) + ' · tema ' + escapeHtml(company.theme || 'aurora') + '</p></div>' +
        '<div class="spacer"></div><a class="btn ghost" href="../index.html#personalizacao">Ver personalização</a></div>' +
        '<div class="cards-grid">' +
        '<div class="stat"><small>Equipe ativa</small><b>' + (c.employees || 0) + '</b><span>de ' + (company.seats_limit || 0) + ' assentos</span></div>' +
        '<div class="stat"><small>Tarefas abertas</small><b>' + (c.open_tasks || 0) + '</b><span>em andamento</span></div>' +
        '<div class="stat"><small>Demandas abertas</small><b>' + (c.open_demands || 0) + '</b><span>aguardando</span></div>' +
        '<div class="stat"><small>Metas ativas</small><b>' + (c.active_goals || 0) + '</b><span>em acompanhamento</span></div>' +
        '</div>' +
        '<div class="card"><div class="card-head"><h2>Comece por aqui</h2></div><div class="card-body" style="display:flex;flex-wrap:wrap;gap:10px">' +
        '<button class="btn" data-go="employees">Cadastrar equipe</button>' +
        '<button class="btn ghost" data-go="sectors">Criar setores</button>' +
        '<button class="btn ghost" data-go="tasks">Distribuir tarefa</button>' +
        '<button class="btn ghost" data-go="theme">Escolher tema</button></div></div>';
      $$('[data-go]').forEach(function (btn) { btn.addEventListener('click', function () { go(btn.dataset.go); }); });
    });
  };

  VIEWS.employees = function (container) {
    return Promise.all([api('/api/manager/employees'), api('/api/manager/sectors')]).then(function (results) {
      var employees = results[0].employees || [];
      var sectors = results[1].sectors || [];
      container.innerHTML =
        '<div class="card"><div class="card-head"><h2>Equipe</h2><div class="spacer"></div><button class="btn small" id="newEmployee">Novo funcionário</button></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Nome</th><th>Matrícula</th><th>Perfil</th><th>Setor</th><th>Status</th><th></th></tr></thead><tbody>' +
        (employees.map(function (e) {
          return '<tr><td><strong>' + escapeHtml(e.name) + '</strong></td><td><code>' + escapeHtml(e.matricula) + '</code></td>' +
            '<td>' + roleLabel(e.role) + '</td><td>' + escapeHtml(e.sector_name || '—') + '</td>' +
            '<td>' + statusTag(e.status === 'active' ? 'active' : 'suspended') + '</td>' +
            '<td class="cell-actions"><button class="btn small ghost" data-employee="' + e.id + '">Editar</button></td></tr>';
        }).join('') || '<tr><td colspan="6" class="empty">Nenhum funcionário cadastrado. Cadastre a equipe e defina um PIN de acesso.</td></tr>') +
        '</tbody></table></div></div>';

      function employeeDialog(employee) {
        var body = '<div class="row2">' + field('Nome completo', 'name', employee ? employee.name : '') +
          field('Matrícula', 'matricula', employee ? employee.matricula : '') + '</div>' +
          '<div class="row2">' + selectField('Perfil', 'role', employee ? employee.role : 'employee', [
            { value: 'employee', label: 'Funcionário' }, { value: 'manager_sector', label: 'Gerente de setor' },
            { value: 'manager_superior', label: 'Gerente superior' },
          ]) +
          selectField('Setor', 'sectorId', employee ? employee.sector_id : '', [{ value: '', label: 'Sem setor' }].concat(sectors.map(function (s) { return { value: s.id, label: s.name }; }))) + '</div>' +
          field(employee ? 'Novo PIN (vazio mantém)' : 'PIN de acesso (4 a 8 dígitos)', 'pin', '', 'text', 'inputmode="numeric" autocomplete="off"') +
          (employee ? selectField('Situação', 'status', employee.status, [{ value: 'active', label: 'Ativo' }, { value: 'inactive', label: 'Inativo' }]) : '') +
          '<p class="hint">O PIN é gravado com hash no servidor. A matrícula é única dentro da empresa.</p>';
        openDialog(employee ? 'Editar funcionário' : 'Novo funcionário', body, 'Salvar', function (form) {
          return api('/api/manager/employees' + (employee ? '/' + employee.id : ''), {
            method: employee ? 'PUT' : 'POST',
            body: {
              name: form.get('name'), matricula: form.get('matricula'), pin: form.get('pin'),
              role: form.get('role'), sectorId: form.get('sectorId'), status: form.get('status') || 'active',
            },
          }).then(function () { toast('Equipe atualizada.'); go('employees'); });
        });
      }

      $('#newEmployee').addEventListener('click', function () { employeeDialog(null); });
      $$('[data-employee]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          employeeDialog(employees.find(function (e) { return e.id === btn.dataset.employee; }));
        });
      });
    });
  };

  function roleLabel(role) {
    return ({ employee: 'Funcionário', manager_sector: 'Gerente de setor', manager_superior: 'Gerente superior', company_admin: 'Administrador', platform_admin: 'Admin geral' })[role] || role;
  }

  VIEWS.sectors = function (container) {
    return Promise.all([api('/api/manager/sectors'), api('/api/manager/branches')]).then(function (results) {
      var sectors = results[0].sectors || [];
      var branches = results[1].branches || [];
      container.innerHTML =
        '<div class="card" style="margin-bottom:16px"><div class="card-head"><h2>Setores</h2><div class="spacer"></div><button class="btn small" id="newSector">Novo setor</button></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Setor</th><th>Funcionamento</th><th></th></tr></thead><tbody>' +
        (sectors.map(function (s) {
          return '<tr><td><strong>' + escapeHtml(s.name) + '</strong></td><td>' + escapeHtml((s.operating_start || '') + '–' + (s.operating_end || '')) + '</td>' +
            '<td class="cell-actions"><button class="btn small ghost" data-sector="' + s.id + '">Editar</button></td></tr>';
        }).join('') || '<tr><td colspan="3" class="empty">Nenhum setor. Crie ao menos um para organizar a equipe.</td></tr>') +
        '</tbody></table></div></div>' +
        '<div class="card"><div class="card-head"><h2>Filiais</h2><div class="spacer"></div><button class="btn small" id="newBranch">Nova filial</button></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Filial</th><th>Cidade</th><th></th></tr></thead><tbody>' +
        (branches.map(function (b) {
          return '<tr><td><strong>' + escapeHtml(b.name) + '</strong></td><td>' + escapeHtml(b.city || '—') + '</td>' +
            '<td class="cell-actions"><button class="btn small ghost" data-branch="' + b.id + '">Editar</button></td></tr>';
        }).join('') || '<tr><td colspan="3" class="empty">Nenhuma filial cadastrada.</td></tr>') +
        '</tbody></table></div></div>';

      function sectorDialog(sector) {
        openDialog(sector ? 'Editar setor' : 'Novo setor',
          field('Nome', 'name', sector ? sector.name : '') +
          '<div class="row2">' + field('Início', 'operatingStart', sector ? sector.operating_start : '07:00', 'time') +
          field('Fim', 'operatingEnd', sector ? sector.operating_end : '17:00', 'time') + '</div>',
          'Salvar', function (form) {
            return api('/api/manager/sectors' + (sector ? '/' + sector.id : ''), {
              method: sector ? 'PUT' : 'POST',
              body: { name: form.get('name'), operatingStart: form.get('operatingStart'), operatingEnd: form.get('operatingEnd') },
            }).then(function () { toast('Setor salvo.'); go('sectors'); });
          });
      }
      function branchDialog(branch) {
        openDialog(branch ? 'Editar filial' : 'Nova filial',
          field('Nome', 'name', branch ? branch.name : '') + field('Cidade', 'city', branch ? branch.city : ''),
          'Salvar', function (form) {
            return api('/api/manager/branches' + (branch ? '/' + branch.id : ''), {
              method: branch ? 'PUT' : 'POST', body: { name: form.get('name'), city: form.get('city') },
            }).then(function () { toast('Filial salva.'); go('sectors'); });
          });
      }
      $('#newSector').addEventListener('click', function () { sectorDialog(null); });
      $('#newBranch').addEventListener('click', function () { branchDialog(null); });
      $$('[data-sector]').forEach(function (btn) { btn.addEventListener('click', function () { sectorDialog(sectors.find(function (s) { return s.id === btn.dataset.sector; })); }); });
      $$('[data-branch]').forEach(function (btn) { btn.addEventListener('click', function () { branchDialog(branches.find(function (b) { return b.id === btn.dataset.branch; })); }); });
    });
  };

  function operationView(kind) {
    return function (container) {
      return Promise.all([api('/api/manager/' + kind), api('/api/manager/employees')]).then(function (results) {
        var items = results[0][kind] || [];
        var employees = results[1].employees || [];
        var label = kind === 'tasks' ? 'Tarefa' : kind === 'demands' ? 'Demanda' : 'Meta';
        container.innerHTML =
          '<div class="card"><div class="card-head"><h2>' + (kind === 'tasks' ? 'Tarefas' : kind === 'demands' ? 'Demandas' : 'Metas') + '</h2><div class="spacer"></div>' +
          '<button class="btn small" id="newItem">Nova ' + label.toLowerCase() + '</button></div>' +
          '<div class="table-wrap"><table><thead><tr><th>' + label + '</th><th>' + (kind === 'goals' ? 'Progresso' : 'Responsável') + '</th><th>Status</th><th></th></tr></thead><tbody>' +
          (items.map(function (item) {
            var middle = kind === 'goals'
              ? (item.progress || 0) + ' / ' + (item.target || 0)
              : escapeHtml(item.assignee_name || '—');
            return '<tr><td><strong>' + escapeHtml(item.title) + '</strong>' +
              (item.description ? '<br><small style="color:var(--c-muted)">' + escapeHtml(item.description).slice(0, 90) + '</small>' : '') + '</td>' +
              '<td>' + middle + '</td><td>' + statusTag(item.status) + '</td>' +
              '<td class="cell-actions"><button class="btn small ghost" data-item="' + item.id + '">Editar</button></td></tr>';
          }).join('') || '<tr><td colspan="4" class="empty">Nada aqui ainda.</td></tr>') +
          '</tbody></table></div></div>';

        function dialog(item) {
          var body = field('Título', 'title', item ? item.title : '') +
            (kind === 'goals'
              ? '<div class="row2">' + field('Indicador', 'metric', item ? item.metric : '') + field('Meta', 'target', item ? item.target : '', 'number', 'min="0"') + '</div>' +
                '<div class="row2">' + field('Progresso', 'progress', item ? item.progress : '0', 'number', 'min="0"') + field('Período', 'period', item ? item.period : '', 'text', 'placeholder="ex.: dezembro"') + '</div>'
              : '<div class="field"><label for="f_description">Descrição</label><textarea id="f_description" name="description">' + escapeHtml(item ? item.description : '') + '</textarea></div>' +
                selectField('Responsável', 'assigneeId', item ? item.assignee_id : '', [{ value: '', label: 'Sem responsável' }].concat(employees.map(function (e) { return { value: e.id, label: e.name }; })))) +
            (kind === 'demands' ? selectField('Prioridade', 'priority', item ? item.priority : 'normal', [{ value: 'baixa', label: 'Baixa' }, { value: 'normal', label: 'Normal' }, { value: 'alta', label: 'Alta' }]) : '') +
            selectField('Status', 'status', item ? item.status : (kind === 'goals' ? 'ativa' : 'aberta'),
              kind === 'goals' ? [{ value: 'ativa', label: 'Ativa' }, { value: 'encerrada', label: 'Encerrada' }]
                : [{ value: 'aberta', label: 'Aberta' }, { value: 'em_andamento', label: 'Em andamento' }, { value: 'concluida', label: 'Concluída' }]);
          openDialog((item ? 'Editar ' : 'Nova ') + label.toLowerCase(), body, 'Salvar', function (form) {
            var payload = { title: form.get('title'), status: form.get('status') };
            if (kind === 'goals') {
              payload.metric = form.get('metric'); payload.target = form.get('target');
              payload.progress = form.get('progress'); payload.period = form.get('period');
            } else {
              payload.description = form.get('description'); payload.assigneeId = form.get('assigneeId');
            }
            if (kind === 'demands') payload.priority = form.get('priority');
            return api('/api/manager/' + kind + (item ? '/' + item.id : ''), {
              method: item ? 'PUT' : 'POST', body: payload,
            }).then(function () { toast('Salvo.'); go(kind); });
          });
        }
        $('#newItem').addEventListener('click', function () { dialog(null); });
        $$('[data-item]').forEach(function (btn) {
          btn.addEventListener('click', function () { dialog(items.find(function (i) { return i.id === btn.dataset.item; })); });
        });
      });
    };
  }
  VIEWS.tasks = operationView('tasks');
  VIEWS.demands = operationView('demands');
  VIEWS.goals = operationView('goals');

  VIEWS.theme = function (container) {
    var company = null;
    return api('/api/manager/dashboard').then(function (data) {
      company = data.company;
      var current = company.theme || 'aurora';
      container.innerHTML =
        '<div class="card"><div class="card-head"><h2>Tema da empresa</h2></div><div class="card-body">' +
        '<p style="color:var(--c-muted);font-size:13.5px;margin-top:0">O tema escolhido vale para o painel e para o aplicativo da equipe. A estrutura do Companion não muda.</p>' +
        '<div class="theme-grid">' + THEMES.map(function (t) {
          return '<button class="theme-option" data-theme="' + t.id + '" aria-pressed="' + (t.id === current) + '">' +
            '<div class="theme-swatch"><i style="background:' + t.primary + '"></i><i style="background:' + t.accent + '"></i><i style="background:' + t.bg + '"></i></div>' +
            '<b>' + t.name + '</b><small>' + t.primary + '</small></button>';
        }).join('') + '</div>' +
        '<p id="themeHint" class="hint" style="margin-top:14px">Clique em um tema para pré-visualizar; depois confirme para aplicar à empresa.</p>' +
        '<button class="btn" id="applyTheme" style="margin-top:10px" disabled>Aplicar tema</button></div></div>';

      var pending = current;
      $$('.theme-option').forEach(function (btn) {
        btn.addEventListener('click', function () {
          pending = btn.dataset.theme;
          $$('.theme-option').forEach(function (other) { other.setAttribute('aria-pressed', String(other === btn)); });
          applyTheme(pending);
          $('#applyTheme').disabled = pending === current;
        });
      });
      $('#applyTheme').addEventListener('click', function () {
        var btn = this;
        btn.disabled = true;
        api('/api/manager/theme', { method: 'PUT', body: { theme: pending } })
          .then(function () { toast('Tema aplicado à empresa.'); go('theme'); })
          .catch(function (error) { toast(error.message, true); btn.disabled = false; });
      });
      applyTheme(current);
    });
  };

  VIEWS.account = function (container) {
    return api('/api/auth/me').then(function (data) {
      var user = data.user;
      container.innerHTML =
        '<div class="cards-grid" style="grid-template-columns:1fr 1fr">' +
        '<div class="card"><div class="card-head"><h2>Matrícula do gerente</h2></div><div class="card-body">' +
        '<p style="font-size:13px;color:var(--c-muted);margin-top:0">Sua autorização vem do perfil <strong>' + roleLabel(user.role) + '</strong> no servidor. Alterar a matrícula não muda o nível de acesso.</p>' +
        '<div class="field"><label for="newMatricula">Nova matrícula</label><input id="newMatricula" value="' + escapeHtml(user.matricula || '') + '"></div>' +
        '<div class="field"><label for="confirmPassword">Sua senha (confirmação)</label><input id="confirmPassword" type="password" autocomplete="current-password"></div>' +
        '<button class="btn" id="saveMatricula">Salvar matrícula</button></div></div>' +
        '<div class="card"><div class="card-head"><h2>Senha</h2></div><div class="card-body">' +
        '<div class="field"><label for="currentPassword">Senha atual</label><input id="currentPassword" type="password" autocomplete="current-password"></div>' +
        '<div class="field"><label for="newPassword">Nova senha (mín. 12 caracteres)</label><input id="newPassword" type="password" autocomplete="new-password"></div>' +
        '<button class="btn" id="savePassword">Trocar senha</button></div></div></div>' +
        '<div class="card"><div class="card-head"><h2>Sessão</h2></div><div class="card-body" style="font-size:13px;color:var(--c-muted)">' +
        'Conectado como <strong>' + escapeHtml(user.email) + '</strong>. <a href="#" id="logout2">Encerrar sessão</a>.</div></div>';

      $('#saveMatricula').addEventListener('click', function () {
        api('/api/manager/me/matricula', {
          method: 'POST',
          body: { matricula: $('#newMatricula').value, password: $('#confirmPassword').value },
        }).then(function () { toast('Matrícula atualizada.'); go('account'); })
          .catch(function (error) { toast(error.message, true); });
      });
      $('#savePassword').addEventListener('click', function () {
        api('/api/auth/password', {
          method: 'POST',
          body: { currentPassword: $('#currentPassword').value, newPassword: $('#newPassword').value },
        }).then(function () { toast('Senha alterada.'); $('#currentPassword').value = ''; $('#newPassword').value = ''; })
          .catch(function (error) { toast(error.message, true); });
      });
      $('#logout2').addEventListener('click', function (event) {
        event.preventDefault(); clearToken(); renderLogin();
      });
    });
  };

  function boot() {
    document.title = (MODE === 'admin' ? 'Administração' : 'Painel da empresa') + ' · Companion';
    return api('/api/auth/me').then(function (data) {
      state.user = data.user;
      if (MODE === 'admin' && data.user.role !== 'platform_admin') throw new Error('Acesso restrito ao administrador geral.');
      if (MODE === 'manager' && data.user.role === 'employee') throw new Error('Acesso restrito à gestão.');
      applyTheme(data.user.theme || 'aurora');
      renderShell();
      go(MODE === 'admin' ? 'orders' : 'dashboard');
    }).catch(function (error) {
      clearToken();
      renderLogin(error.status === 401 ? 'Sessão expirada. Entre novamente.' : error.message);
    });
  }

  if (!API || /SEU-SUBDOMINIO/.test(API)) {
    renderLogin('Configure o endereço da API em assets/config.js antes de acessar o painel.');
    return;
  }
  if (token()) boot(); else renderLogin();
})();
