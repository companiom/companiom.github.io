/* Companion — site comercial */
(function () {
  'use strict';

  var cfg = window.COMPANION_CONFIG || {};
  var API = (cfg.apiBase || '').replace(/\/$/, '');
  var state = { whatsapp: '', email: '', content: null };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------------- temas ---------------- */
  var THEMES = [
    { id: 'aurora', name: 'Aurora', desc: 'Azul de produto com esmeralda: a identidade padrão do Companion.', primary: '#2b5ce6', accent: '#10b981', bg: '#f5f7fc', card: '#ffffff', ink: '#0a1222', muted: '#5b6880', line: '#e3e8f2', font: "'Space Grotesk', sans-serif", radius: '12px' },
    { id: 'vermelho-vivo', name: 'Brasa', desc: 'Vermelho intenso com amarelo de apoio, para operações de alto ritmo.', primary: '#d92d20', accent: '#f5b301', bg: '#fdf6f4', card: '#ffffff', ink: '#2a1210', muted: '#7c5a55', line: '#f1ded9', font: "'Inter', sans-serif", radius: '10px' },
    { id: 'azul-confianca', name: 'Atacado', desc: 'Azul firme com amarelo, leitura rápida e foco em volume.', primary: '#1256a0', accent: '#ffc400', bg: '#f4f8fd', card: '#ffffff', ink: '#0c1c2e', muted: '#5a6b7f', line: '#dbe6f2', font: "'Inter', sans-serif", radius: '8px' },
    { id: 'verde-fresco', name: 'Jardim', desc: 'Verde e azul, sensação de frescor e cuidado com o detalhe.', primary: '#0f7b4f', accent: '#2b5ce6', bg: '#f2faf6', card: '#ffffff', ink: '#0d231a', muted: '#527365', line: '#d8eee2', font: "'Space Grotesk', sans-serif", radius: '14px' },
    { id: 'roxo-varejo', name: 'Nobre', desc: 'Vinho e dourado para uma apresentação mais sofisticada.', primary: '#7b1e4b', accent: '#c9a227', bg: '#fbf5f8', card: '#ffffff', ink: '#241019', muted: '#7a5a67', line: '#efdde6', font: "'Space Grotesk', sans-serif", radius: '12px' },
    { id: 'amarelo-energia', name: 'Magia', desc: 'Azul profundo com rosa vibrante, para marcas próximas do público.', primary: '#3a1d8a', accent: '#ff4f9a', bg: '#f7f4fd', card: '#ffffff', ink: '#1a1030', muted: '#675a85', line: '#e6ddf4', font: "'Inter', sans-serif", radius: '16px' },
    { id: 'azul-noite', name: 'Casa', desc: 'Azul escuro com vermelho, contraste alto e aparência sólida.', primary: '#123a8f', accent: '#e03c31', bg: '#f3f6fc', card: '#ffffff', ink: '#0b1730', muted: '#5b6a85', line: '#dde5f3', font: "'Inter', sans-serif", radius: '10px' },
    { id: 'vermelho-classico', name: 'Ponto', desc: 'Vermelho clássico com amarelo, familiar e direto.', primary: '#c8102e', accent: '#ffd100', bg: '#fdf5f5', card: '#ffffff', ink: '#2a0d12', muted: '#7d5a60', line: '#f2dcdd', font: "'Inter', sans-serif", radius: '9px' },
    { id: 'laranja-impulso', name: 'Litoral', desc: 'Azul claro com laranja, leveza e energia para o atendimento.', primary: '#0b6fb8', accent: '#ff7a1a', bg: '#f3f9fe', card: '#ffffff', ink: '#0a2233', muted: '#526f82', line: '#d9e9f4', font: "'Space Grotesk', sans-serif", radius: '14px' },
    { id: 'grafite-premium', name: 'Grafite', desc: 'Grafite e âmbar, interface discreta com foco no conteúdo.', primary: '#2f3542', accent: '#d99a2b', bg: '#f6f6f8', card: '#ffffff', ink: '#15181f', muted: '#626876', line: '#e2e3e8', font: "'Inter', sans-serif", radius: '10px' },
  ];

  function applyTheme(theme) {
    var el = $('#themePreview');
    if (!el) return;
    el.style.setProperty('--tp-primary', theme.primary);
    el.style.setProperty('--tp-accent', theme.accent);
    el.style.setProperty('--tp-bg', theme.bg);
    el.style.setProperty('--tp-card', theme.card);
    el.style.setProperty('--tp-ink', theme.ink);
    el.style.setProperty('--tp-muted', theme.muted);
    el.style.setProperty('--tp-line', theme.line);
    el.style.setProperty('--tp-font', theme.font);
    el.style.setProperty('--tp-radius', theme.radius);
    el.style.setProperty('--tp-on-primary', '#ffffff');
    el.style.setProperty('--tp-on-accent', '#12200f');
    $('#themeName').textContent = theme.name;
    $('#themeDesc').textContent = theme.desc;
    $('#themeMeta').innerHTML =
      '<span>Primária <code>' + theme.primary + '</code></span>' +
      '<span>Destaque <code>' + theme.accent + '</code></span>' +
      '<span>Cartões <code>' + theme.card + '</code></span>';
    $$('.theme-chip').forEach(function (chip) {
      chip.setAttribute('aria-pressed', String(chip.dataset.theme === theme.id));
    });
  }

  function renderThemes() {
    var picker = $('#themePicker');
    if (!picker) return;
    picker.innerHTML = THEMES.map(function (t) {
      return '<button class="theme-chip" type="button" data-theme="' + t.id + '" aria-pressed="false">' +
        '<i style="background:' + t.primary + '"></i>' + t.name + '</button>';
    }).join('');
    picker.addEventListener('click', function (event) {
      var chip = event.target.closest('.theme-chip');
      if (!chip) return;
      var theme = THEMES.find(function (t) { return t.id === chip.dataset.theme; });
      if (theme) applyTheme(theme);
    });
    applyTheme(THEMES[0]);
  }

  /* ---------------- whatsapp ---------------- */
  function waLink(number, text) {
    var digits = String(number || '').replace(/\D/g, '');
    if (digits.length < 10) return '';
    return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(text || cfg.whatsappMessage || 'Olá! Tenho interesse em conhecer o Companion.');
  }

  function setWhatsApp(number) {
    state.whatsapp = String(number || '').replace(/\D/g, '');
    var link = waLink(state.whatsapp);
    var float = $('#waFloat');
    var foot = $('#footWhats');
    if (link) {
      if (float) { float.href = link; float.classList.add('show'); }
      if (foot) foot.href = link;
    } else if (float) {
      float.classList.remove('show');
      float.removeAttribute('href');
    }
  }

  function fmtPhone(value) {
    var d = String(value || '').replace(/\D/g, '');
    if (d.length === 13) return '(' + d.slice(2, 4) + ') ' + d.slice(4, 9) + '-' + d.slice(9);
    if (d.length === 12) return '(' + d.slice(2, 4) + ') ' + d.slice(4, 8) + '-' + d.slice(8);
    return d;
  }

  /* ---------------- conteúdo dinâmico ---------------- */
  function applyContent(data) {
    var c = data.content || {};
    state.content = c;
    if (c.hero) {
      var h1 = $('.hero h1');
      if (c.hero.title && h1) h1.textContent = c.hero.title;
      var lead = $('.hero p.lead');
      if (c.hero.subtitle && lead) lead.textContent = c.hero.subtitle;
      var eyebrow = $('.eyebrow');
      if (c.hero.eyebrow && eyebrow) eyebrow.textContent = c.hero.eyebrow;
    }
    if (c.plansNote) $('#plansNote').textContent = c.plansNote;
    if (c.contact && c.contact.email) {
      state.email = c.contact.email;
      var mail = $('#contactEmail');
      if (mail) { mail.href = 'mailto:' + state.email; mail.textContent = state.email; }
      var footEmail = $('#footEmail');
      if (footEmail) { footEmail.href = 'mailto:' + state.email; footEmail.textContent = state.email; }
    }
    setWhatsApp((c.contact && c.contact.whatsapp) || cfg.whatsapp);
    if (c.notice) {
      var note = $('#siteNotice');
      if (!note) {
        note = document.createElement('div');
        note.id = 'siteNotice';
        note.style.cssText = 'background:#fff8e6;border-bottom:1px solid #f1e0b0;color:#6a4a00;font-size:13px;padding:9px 16px;text-align:center';
        document.body.insertBefore(note, document.body.firstChild.nextSibling);
      }
      note.textContent = c.notice;
    }
    renderPlans(data.plans || []);
  }

  function renderPlans(plans) {
    var grid = $('#plansGrid');
    var empty = $('#plansEmpty');
    if (!grid) return;
    if (!plans.length) {
      grid.innerHTML = '';
      grid.hidden = true;
      empty.hidden = false;
      return;
    }
    grid.hidden = false;
    empty.hidden = true;
    grid.innerHTML = plans.map(function (plan, index) {
      var price = plan.priceCents === null || plan.priceCents === undefined
        ? 'Sob consulta'
        : 'R$ ' + (plan.priceCents / 100).toFixed(2).replace('.', ',') + '<small> /' + (plan.period === 'year' ? 'ano' : 'mês') + '</small>';
      var seats = plan.seatsLimit ? 'Até ' + plan.seatsLimit + ' funcionários ativos' : 'Funcionários conforme proposta';
      var features = (plan.features || []).map(function (f) {
        return '<li><svg><use href="#i-check"/></svg>' + escapeHtml(f) + '</li>';
      }).join('');
      return '<article class="plan' + (index === 1 ? ' highlight' : '') + ' reveal in">' +
        '<h3>' + escapeHtml(plan.name) + '</h3>' +
        '<div class="price">' + price + '</div>' +
        '<span class="seats">' + seats + '</span>' +
        '<ul>' + features + '</ul>' +
        '<a class="btn ' + (index === 1 ? '' : 'ghost') + '" href="#contratar">Solicitar proposta</a>' +
        '</article>';
    }).join('');
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function loadSite() {
    if (!API || /SEU-SUBDOMINIO/.test(API)) {
      setWhatsApp(cfg.whatsapp);
      renderPlans([]);
      return;
    }
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 7000);
    fetch(API + '/api/site', { signal: controller.signal, headers: { accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (data) { if (data && data.ok) applyContent(data); })
      .catch(function () {
        setWhatsApp(cfg.whatsapp);
        renderPlans([]);
      })
      .finally(function () { clearTimeout(timer); });
  }

  /* ---------------- botão de whatsapp ---------------- */
  function setupWhatsAppButton() {
    var float = $('#waFloat');
    if (!float) return;
    var release = function () { float.classList.remove('is-pressed'); };
    float.addEventListener('pointerdown', function () { float.classList.add('is-pressed'); });
    ['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach(function (name) {
      float.addEventListener(name, release);
    });
    float.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') float.classList.add('is-pressed');
    });
    float.addEventListener('keyup', release);
    float.addEventListener('click', function () {
      release();
      float.classList.add('is-opening');
      setTimeout(function () { float.classList.remove('is-opening'); }, 600);
    });
  }

  /* ---------------- formulário ---------------- */
  function validate(data) {
    var errors = {};
    if (!data.companyName || data.companyName.trim().length < 2) errors.companyName = 'Informe o nome da empresa.';
    if (!data.contactName || data.contactName.trim().length < 2) errors.contactName = 'Informe o responsável.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email || '')) errors.email = 'E-mail inválido.';
    var phone = String(data.phone || '').replace(/\D/g, '');
    if (phone.length < 10 || phone.length > 13) errors.phone = 'Telefone inválido.';
    return errors;
  }

  function showErrors(errors) {
    $$('.err').forEach(function (el) { el.textContent = ''; });
    Object.keys(errors).forEach(function (field) {
      var el = $('.err[data-for="' + field + '"]');
      if (el) el.textContent = errors[field];
    });
  }

  function orderMessage(data) {
    return 'Olá! Tenho interesse no Companion.\n' +
      'Empresa: ' + data.companyName + '\n' +
      'Responsável: ' + data.contactName + '\n' +
      'E-mail: ' + data.email + '\n' +
      'Telefone: ' + data.phone +
      (data.employees ? '\nFuncionários: ' + data.employees : '') +
      (data.segment ? '\nSegmento: ' + data.segment : '') +
      (data.message ? '\nMensagem: ' + data.message : '');
  }

  function setupForm() {
    var form = $('#orderForm');
    if (!form) return;
    var status = $('#formStatus');
    var button = $('#submitBtn');

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      status.className = 'form-status';
      status.textContent = '';
      var data = {};
      new FormData(form).forEach(function (value, key) { data[key] = String(value); });
      var errors = validate(data);
      if (Object.keys(errors).length) {
        showErrors(errors);
        status.className = 'form-status error';
        status.textContent = 'Revise os campos destacados.';
        return;
      }
      showErrors({});
      button.disabled = true;
      button.textContent = 'Enviando…';

      var payload = {
        companyName: data.companyName, contactName: data.contactName, email: data.email,
        phone: data.phone, employees: data.employees, segment: data.segment,
        message: data.message, website: data.website,
      };

      var fallback = function (why) {
        var link = waLink(state.whatsapp, orderMessage(data));
        status.className = 'form-status error';
        if (link) {
          status.innerHTML = 'Não foi possível registrar pelo site agora. ' +
            '<a href="' + link + '" target="_blank" rel="noopener">Envie os mesmos dados pelo WhatsApp</a> para não perder o contato.';
        } else {
          status.textContent = 'Não foi possível enviar agora. Tente novamente em instantes.';
        }
        button.disabled = false;
        button.textContent = 'Solicitar demonstração';
        if (window.console) console.warn('order fallback', why);
      };

      if (!API || /SEU-SUBDOMINIO/.test(API)) return fallback('api_not_configured');

      fetch(API + '/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(payload),
      }).then(function (response) {
        return response.json().then(function (json) { return { status: response.status, json: json }; });
      }).then(function (result) {
        if (result.status === 201 && result.json.ok) {
          form.reset();
          status.className = 'form-status ok';
          status.textContent = 'Solicitação registrada. Protocolo ' + result.json.protocol + '. Entraremos em contato pelos dados informados.';
          return;
        }
        if (result.status === 422 && result.json.error && result.json.error.fields) {
          showErrors(result.json.error.fields);
          status.className = 'form-status error';
          status.textContent = 'Revise os campos destacados.';
          return;
        }
        if (result.status === 429) {
          status.className = 'form-status error';
          status.textContent = 'Muitas solicitações em pouco tempo. Aguarde alguns minutos.';
          return;
        }
        fallback('http_' + result.status);
      }).catch(function (error) {
        fallback(error && error.message);
      }).finally(function () {
        button.disabled = false;
        if (button.textContent === 'Enviando…') button.textContent = 'Solicitar demonstração';
      });
    });
  }

  /* ---------------- navegação ---------------- */
  function setupNav() {
    var toggle = $('#menuBtn');
    var nav = $('#nav');
    var topbar = $('#topbar');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      });
      nav.addEventListener('click', function (event) {
        if (event.target.tagName === 'A') {
          nav.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });
    }
    var onScroll = function () {
      if (topbar) topbar.classList.toggle('scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var year = $('#year');
    if (year) year.textContent = new Date().getFullYear();
  }

  function setupReveal() {
    if (!('IntersectionObserver' in window)) {
      $$('.reveal').forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    $$('.reveal').forEach(function (el) { observer.observe(el); });
  }

  function setupPhoneMask() {
    var phone = $('#phone');
    if (!phone) return;
    phone.addEventListener('input', function () {
      var d = phone.value.replace(/\D/g, '').slice(0, 13);
      if (d.length <= 10) {
        phone.value = d.replace(/(\d{0,2})(\d{0,4})(\d{0,4}).*/, function (_, a, b, c) {
          return [a ? '(' + a : '', b ? ') ' + b : '', c ? '-' + c : ''].join('');
        });
      } else {
        phone.value = d.replace(/(\d{2})(\d{5})(\d{4}).*/, '($1) $2-$3');
      }
    });
  }

  renderThemes();
  setupNav();
  setupReveal();
  setupWhatsAppButton();
  setupForm();
  setupPhoneMask();
  setWhatsApp(cfg.whatsapp);
  loadSite();
})();
