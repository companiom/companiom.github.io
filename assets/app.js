/* Companion — site comercial */
(function () {
  'use strict';

  var cfg = window.COMPANION_CONFIG || {};
  var API = (cfg.apiBase || '').replace(/\/$/, '');
  var state = { whatsapp: '', email: '', content: null };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------------- personalização (white label) ---------------- */
  // Referências conceituais do ranking Merco Empresas Brasil 2026.
  // São apenas paletas de exemplo, sem vínculo, autorização ou uso de marcas.
  var IDENTITIES = [
    { id: 'natura', name: 'Natura', desc: 'terracota e verde em superfícies quentes e acolhedoras.', primary: '#a8552c', accent: '#2f6b4f', bg: '#fbf6f1', card: '#ffffff', ink: '#2b1a12', muted: '#7a6557', line: '#eedfd4', font: "Georgia, 'Times New Roman', serif", radius: '14' },
    { id: 'mercado-livre', name: 'Mercado Livre', desc: 'azul profundo com amarelo de alto contraste.', primary: '#2d3277', accent: '#f5c400', bg: '#f6f7fb', card: '#ffffff', ink: '#14163a', muted: '#5d6080', line: '#e2e4ef', font: "'Inter', sans-serif", radius: '8' },
    { id: 'boticario', name: 'Grupo Boticário', desc: 'verde profundo com rosa, elegante e próximo.', primary: '#0a6b4e', accent: '#e34f7a', bg: '#f2faf6', card: '#ffffff', ink: '#0c231a', muted: '#527365', line: '#d8eee2', font: "'Space Grotesk', sans-serif", radius: '16' },
    { id: 'itau', name: 'Itaú Unibanco', desc: 'laranja quente com azul institucional.', primary: '#ec7000', accent: '#003399', bg: '#fdf7f1', card: '#ffffff', ink: '#2a1a0c', muted: '#7d6a58', line: '#f2e2d3', font: "'Inter', sans-serif", radius: '8' },
    { id: 'ambev', name: 'Ambev', desc: 'azul firme com dourado, leitura direta e sólida.', primary: '#003b7a', accent: '#f2b705', bg: '#f4f8fd', card: '#ffffff', ink: '#0c1c2e', muted: '#5a6b7f', line: '#dbe6f2', font: "'Inter', sans-serif", radius: '10' },
    { id: 'toyota', name: 'Toyota', desc: 'vermelho preciso com grafite de apoio.', primary: '#d71920', accent: '#2f3542', bg: '#fdf6f6', card: '#ffffff', ink: '#2a1012', muted: '#7c5a5d', line: '#f0dcdd', font: "'Inter', sans-serif", radius: '6' },
    { id: 'nubank', name: 'Nubank', desc: 'roxo marcante com detalhe em turquesa.', primary: '#820ad1', accent: '#00b8a9', bg: '#faf5ff', card: '#ffffff', ink: '#230b33', muted: '#6f5a80', line: '#ecdcf7', font: "'Space Grotesk', sans-serif", radius: '18' },
    { id: 'magalu', name: 'Magazine Luiza', desc: 'azul vivo com magenta, próximo do público.', primary: '#0086ff', accent: '#ff4f9a', bg: '#f4f9ff', card: '#ffffff', ink: '#0a2233', muted: '#526f82', line: '#d9e9f4', font: "'Inter', sans-serif", radius: '14' },
    { id: 'coca-cola', name: 'Coca-Cola', desc: 'vermelho clássico sobre superfícies claras.', primary: '#e0201b', accent: '#ffffff', bg: '#fdf5f5', card: '#ffffff', ink: '#2a0d12', muted: '#7d5a60', line: '#f2dcdd', font: "'Inter', sans-serif", radius: '9' },
    { id: 'nestle', name: 'Nestlé', desc: 'azul escuro com marrom, sóbrio e tradicional.', primary: '#1b3c8c', accent: '#8b5a2b', bg: '#f4f6fb', card: '#ffffff', ink: '#101a30', muted: '#5a6a85', line: '#dde3ef', font: "'Inter', sans-serif", radius: '11' },
  ];

  var demoPalette = { bg: '#f7f9fe', card: '#ffffff', ink: '#0a1222', muted: '#5b6880', line: '#e6ebf5' };

  function luminance(hex) {
    var value = String(hex || '').replace('#', '');
    if (value.length === 3) value = value.split('').map(function (c) { return c + c; }).join('');
    if (value.length !== 6) return 0;
    var rgb = [0, 2, 4].map(function (i) {
      var c = parseInt(value.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }

  function inkOn(hex) { return luminance(hex) > 0.45 ? '#101828' : '#ffffff'; }

  function applyIdentityDemo() {
    var el = $('#themePreview');
    var primary = $('#idPrimary');
    var accent = $('#idAccent');
    if (!el || !primary || !accent) return;
    var dark = $('#idDark').checked;
    var palette = dark
      ? { bg: '#0b1425', card: '#16233b', ink: '#f3f6fc', muted: '#9fb0c9', line: '#26344f' }
      : demoPalette;
    el.classList.toggle('dark', dark);
    el.style.setProperty('--tp-primary', primary.value);
    el.style.setProperty('--tp-accent', accent.value);
    el.style.setProperty('--tp-on-primary', inkOn(primary.value));
    el.style.setProperty('--tp-on-accent', inkOn(accent.value));
    el.style.setProperty('--tp-bg', palette.bg);
    el.style.setProperty('--tp-card', palette.card);
    el.style.setProperty('--tp-ink', palette.ink);
    el.style.setProperty('--tp-muted', palette.muted);
    el.style.setProperty('--tp-line', palette.line);
    el.style.setProperty('--tp-font', $('#idFont').value);
    el.style.setProperty('--tp-radius', $('#idRadius').value + 'px');
    $('#idRadiusOut').textContent = $('#idRadius').value + ' px';
    var company = ($('#idCompany').value || 'Sua Empresa').trim().slice(0, 24) || 'Sua Empresa';
    $('#tpCompany').textContent = company;
    $('#tpInitial').textContent = company.charAt(0).toUpperCase();
  }

  function applyIdentity(identity) {
    $('#idPrimary').value = identity.primary;
    $('#idAccent').value = identity.accent;
    $('#idFont').value = identity.font;
    $('#idRadius').value = identity.radius;
    demoPalette = { bg: identity.bg, card: identity.card, ink: identity.ink, muted: identity.muted, line: identity.line };
    $$('.theme-chip').forEach(function (chip) {
      chip.setAttribute('aria-pressed', String(chip.dataset.identity === identity.id));
    });
    var note = $('#identityNote');
    if (note) note.textContent = 'Inspiração ' + identity.name + ': ' + identity.desc + ' Referência conceitual, sem vínculo com a empresa citada.';
    applyIdentityDemo();
  }

  function setupIdentityDemo() {
    var picker = $('#themePicker');
    if (!picker) return;
    picker.innerHTML = IDENTITIES.map(function (identity) {
      return '<button class="theme-chip" type="button" data-identity="' + identity.id + '" aria-pressed="false" title="Aplicar esta inspiração na prévia">' +
        '<i style="background:linear-gradient(135deg,' + identity.primary + ' 55%,' + identity.accent + ' 55%)"></i>' + identity.name + '</button>';
    }).join('');
    picker.addEventListener('click', function (event) {
      var chip = event.target.closest('.theme-chip');
      if (!chip) return;
      var identity = IDENTITIES.find(function (item) { return item.id === chip.dataset.identity; });
      if (identity) applyIdentity(identity);
    });
    ['idPrimary', 'idAccent', 'idFont', 'idRadius', 'idDark', 'idCompany'].forEach(function (id) {
      var field = document.getElementById(id);
      if (field) field.addEventListener('input', function () {
        $$('.theme-chip').forEach(function (chip) { chip.setAttribute('aria-pressed', 'false'); });
        applyIdentityDemo();
      });
    });
    applyIdentityDemo();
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

  setupIdentityDemo();
  setupNav();
  setupReveal();
  setupWhatsAppButton();
  setupForm();
  setupPhoneMask();
  setWhatsApp(cfg.whatsapp);
  loadSite();
})();
