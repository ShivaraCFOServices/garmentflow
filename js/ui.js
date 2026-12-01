/* UI helpers: tiny DOM builder, sheets, toasts, formatting, icons, form bits, pickers */
window.UI = (function () {
  function h(tag, attrs, children) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked' || k === 'disabled' || k === 'selected') el[k] = !!v;
      else el.setAttribute(k, v);
    });
    append(el, children);
    return el;
  }
  function append(el, children) {
    if (children === undefined || children === null || children === false) return;
    if (Array.isArray(children)) { children.forEach(function (c) { append(el, c); }); return; }
    if (children instanceof Node) { el.appendChild(children); return; }
    el.appendChild(document.createTextNode(String(children)));
  }
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n, noDec) {
    n = Math.round((Number(n) || 0) * 100) / 100;
    var neg = n < 0; n = Math.abs(n);
    var parts = (noDec || n % 1 === 0 ? String(Math.round(n)) : n.toFixed(2)).split('.');
    var x = parts[0], last3 = x.slice(-3), rest = x.slice(0, -3);
    if (rest) last3 = ',' + last3;
    return (neg ? '-' : '') + '₹' + rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + last3 + (parts[1] ? '.' + parts[1] : '');
  }
  function short(n) { n = Number(n) || 0; var a = Math.abs(n); if (a >= 10000000) return '₹' + (n / 10000000).toFixed(2) + ' Cr'; if (a >= 100000) return '₹' + (n / 100000).toFixed(2) + ' L'; if (a >= 10000) return '₹' + (n / 1000).toFixed(1) + 'k'; return money(n, true); }
  function qty(n) { n = Number(n) || 0; return (Math.round(n * 1000) / 1000).toLocaleString('en-IN'); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fdate(d) { if (!d) return ''; var p = String(d).slice(0, 10).split('-'); return p.length === 3 ? Number(p[2]) + ' ' + MON[Number(p[1]) - 1] + (p[0] !== String(new Date().getFullYear()) ? ' ' + p[0].slice(2) : '') : d; }
  function fdt(d) { if (!d) return ''; var s = String(d); return fdate(s) + (s.length > 10 ? ' ' + s.slice(11, 16) : ''); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function monthStart() { return today().slice(0, 8) + '01'; }
  function initials(name) { return String(name || '?').split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase(); }
  function num(v) { var n = parseFloat(String(v).replace(/[^\d.\-]/g, '')); return isNaN(n) ? 0 : n; }
  function uid() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }

  var toastT = null;
  function toast(msg, kind, ms) {
    var root = document.getElementById('toast-root'); root.innerHTML = '';
    var el = h('div', { class: 'toast ' + (kind || '') }, msg); root.appendChild(el);
    clearTimeout(toastT); toastT = setTimeout(function () { el.remove(); }, ms || (kind === 'err' ? 5000 : 2600));
  }
  function err(e) { toast((e && e.message) || String(e), 'err'); }

  var sheets = [];
  function sheet(title, body, opts) {
    opts = opts || {};
    var root = document.getElementById('sheet-root');
    var bg = h('div', { class: 'sheet-bg', onClick: function (e) { if (e.target === bg && !opts.sticky) close(); } });
    var closeBtn = h('button', { class: 'iconbtn', style: { color: '#6b6b70' }, 'aria-label': 'Close', onClick: function () { close(); } }, icon('x'));
    var box = h('div', { class: 'sheet' }, [h('div', { class: 'handle' }), title ? h('h3', null, [h('span', null, title), closeBtn]) : null, body]);
    bg.appendChild(box); root.appendChild(bg); sheets.push(bg);
    function close() { bg.remove(); sheets = sheets.filter(function (s) { return s !== bg; }); if (opts.onClose) opts.onClose(); }
    return { close: close, el: box };
  }
  function closeAllSheets() { sheets.forEach(function (s) { s.remove(); }); sheets = []; }
  function confirm(msg, okLabel) {
    return new Promise(function (resolve) {
      var s = sheet(null, h('div', null, [h('div', { class: 'b', style: { fontSize: '16px', marginBottom: '16px' } }, msg), h('div', { class: 'row' }, [h('button', { class: 'btn ghost', onClick: function () { s.close(); resolve(false); } }, T('Nahi')), h('button', { class: 'btn gold', onClick: function () { s.close(); resolve(true); } }, okLabel || T('Haan'))])]));
    });
  }
  function prompt(title, label, value, type) {
    return new Promise(function (resolve) {
      var inp = h('input', { value: value === undefined ? '' : value, type: type === 'number' ? 'text' : (type || 'text'), inputmode: type === 'number' ? 'decimal' : null });
      var s = sheet(title, h('div', null, [h('div', { class: 'field' }, [h('label', { class: 'lbl' }, label), inp]), h('div', { class: 'row' }, [h('button', { class: 'btn ghost', onClick: function () { s.close(); resolve(null); } }, T('Cancel')), h('button', { class: 'btn gold', onClick: function () { s.close(); resolve(inp.value); } }, 'OK')])]));
      setTimeout(function () { inp.focus(); inp.select && inp.select(); }, 60);
    });
  }

  var ICONS = {
    home: '<path d="M3 11l9-8 9 8v10H3z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-5-6"/>', more: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>', wallet: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    back: '<path d="M15 5l-7 7 7 7"/>', chev: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M5 9l7 7 7-7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', scan: '<path d="M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3"/><rect x="7" y="7" width="4" height="4"/><rect x="13" y="7" width="4" height="4"/><rect x="7" y="13" width="4" height="4"/><path d="M13 13h4v4"/>', check: '<path d="M20 6L9 17l-5-5"/>', bank: '<path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6"/>', print: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6z"/>', share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>', lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', edit: '<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M12 6l4 4"/>', camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="3.5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', logout: '<path d="M10 17l5-5-5-5M15 12H3M21 3v18"/>',
    send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>', inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5 5h14l3 7v7H2v-7z"/>', cut: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>', roll: '<path d="M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3v12c0 1.7-3.6 3-8 3s-8-1.3-8-3z"/><path d="M4 6c0 1.7 3.6 3 8 3s8-1.3 8-3"/>', bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/>', file: '<path d="M14 2H6v20h12V6z"/><path d="M14 2v4h4M8 13h8M8 17h8"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>', tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>', star: '<path d="M12 3l2.7 5.6 6.3.9-4.5 4.4 1 6.1L12 17.2 6.5 20l1-6.1L3 9.5l6.3-.9z"/>', wa: '<path d="M4 20l1.4-4.2A8 8 0 1 1 8.5 19z"/><path d="M9 9c0 3 3 6 6 6l1.5-1.5-2-1-1 1c-1-.5-2-1.500-2.500-2.500l1-1-1-2z"/>'
  };
  function icon(name, size) { var s = size || 22; var el = h('span', { html: '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>' }); el.style.display = 'inline-flex'; return el; }

  function topbar(title, sub, opts) {
    opts = opts || {};
    var left = opts.back ? h('a', { href: opts.back === true ? 'javascript:history.back()' : opts.back, class: 'iconbtn', 'aria-label': 'Back' }, icon('back')) : (opts.logo ? h('img', { src: API.brand.logo, alt: '', class: 'brandlogo', style: { width: '38px', height: '38px', borderRadius: '50%', boxShadow: '0 0 0 2px var(--gold)', background: '#fff', objectFit: 'cover' } }) : null);
    return h('div', { class: 'top' }, [h('div', { class: 'bar' }, [left, h('div', { class: 'grow' }, [h('div', { class: 'title' }, title), sub ? h('div', { class: 'sub' }, sub) : null]), opts.right || null]), opts.extra || null]);
  }
  /** Standard page shell → { el, body } */
  function page(title, sub, opts) {
    opts = opts || {};
    var body = h('div', { class: 'content' });
    var el = h('div', { style: { display: 'flex', flexDirection: 'column', minHeight: '100vh' } }, [topbar(title, sub, opts), body, opts.tab ? (API.isKarigar() ? ktabbar(opts.tab) : tabbar(opts.tab)) : null]);
    return { el: el, body: body };
  }
  function tabbar(active) {
    var tabs = [['#/home', 'home', T('Home')], ['#/adde', 'box', API.term('Adde')], ['fab'], ['#/karigar', 'users', API.term('Karigar')], ['#/fabric', 'roll', T('Fabric')]];
    return h('nav', { class: 'tabbar' }, tabs.map(function (tb) {
      if (tb[0] === 'fab') return h('a', { href: 'javascript:void 0', class: 'fab', 'aria-label': 'Quick', onClick: function () { Screens.quick(); } }, h('span', { class: 'c' }, icon('plus', 28)));
      return h('a', { href: tb[0], class: active === tb[1] ? 'on' : '' }, [icon(tb[1]), tb[2]]);
    }));
  }
  function ktabbar(active) {
    var tabs = [['#/k', 'box', T('Mera maal')], ['#/k/hisaab', 'wallet', T('Hisaab')], ['#/k/scan', 'scan', 'QR'], ['#/k/more', 'more', T('Aur')]];
    if (!API.on('qr')) tabs.splice(2, 1);
    return h('nav', { class: 'tabbar' }, tabs.map(function (tb) { return h('a', { href: tb[0], class: active === tb[1] ? 'on' : '' }, [icon(tb[1]), tb[2]]); }));
  }
  function spinner() { return h('div', { class: 'empty' }, [h('span', { class: 'spin' })]); }
  function empty(msg) { return h('div', { class: 'empty' }, msg); }
  function tag(text, kind) { return h('span', { class: 'tag ' + (kind || 'k') }, text); }
  function sec(title, right) { return h('div', { class: 'sec' }, [h('span', null, title), right || null]); }
  function kv(k, v, cls) { return h('div', { class: 'kv' }, [h('span', { class: 'mute' }, k), h('b', { class: cls || '' }, v)]); }
  function field(label, input, hint) { return h('div', { class: 'field' }, [label ? h('label', { class: 'lbl' }, label) : null, input, hint ? h('div', { class: 'xs mute' }, hint) : null]); }
  function input(value, opts) { opts = opts || {}; var a = { value: value === undefined || value === null ? '' : value, placeholder: opts.ph || '', type: opts.type === 'number' ? 'text' : (opts.type || 'text') }; if (opts.type === 'number') a.inputmode = 'decimal'; if (opts.onInput) a.onInput = opts.onInput; if (opts.disabled) a.disabled = true; if (opts.max) a.maxlength = opts.max; return h('input', a); }
  function select(options, value, onChange) { var s = h('select', { onChange: function () { if (onChange) onChange(s.value); } }, options.map(function (o) { var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return h('option', { value: v, selected: String(v) === String(value) }, l); })); return s; }
  function seg(options, value, onChange) {
    var el = h('div', { class: 'seg' }), cur = value;
    options.forEach(function (o) { var b = h('button', { type: 'button', class: o[0] === cur ? 'on' : '', onClick: function () { cur = o[0]; Array.prototype.forEach.call(el.children, function (c) { c.className = ''; }); b.className = 'on'; if (onChange) onChange(cur); } }, o[1]); el.appendChild(b); });
    el.get = function () { return cur; };
    return el;
  }
  function chips(options, value, onChange) {
    var el = h('div', { class: 'chips' }), cur = value;
    options.forEach(function (o) { var b = h('button', { type: 'button', class: 'chip' + (o[0] === cur ? ' on' : ''), onClick: function () { cur = o[0]; Array.prototype.forEach.call(el.children, function (c) { c.classList.remove('on'); }); b.classList.add('on'); if (onChange) onChange(cur); } }, o[1]); el.appendChild(b); });
    return el;
  }
  function toggle(on, locked, onChange) { var t = h('div', { class: 'tg' + (on ? ' on' : '') + (locked ? ' lk' : ''), role: 'switch', onClick: function () { if (locked) return; on = !on; t.classList.toggle('on', on); if (onChange) onChange(on); } }); return t; }
  /** Searchable picker in a sheet. items: [{id, title, sub, right}] → resolves the chosen item (or null). opts.create(text) adds "+ naya". */
  function pick(title, items, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var list = h('div', { class: 'card pad0 list', style: { maxHeight: '56vh', overflow: 'auto' } }), q = h('input', { placeholder: T('Dhoondo…') }), done = false;
      function draw() {
        var s = q.value.trim().toLowerCase(); list.innerHTML = '';
        var rows = items.filter(function (it) { return !s || (it.title + ' ' + (it.sub || '')).toLowerCase().indexOf(s) >= 0; }).slice(0, 80);
        rows.forEach(function (it) { list.appendChild(h('div', { class: 'item click', onClick: function () { done = true; sh.close(); resolve(it); } }, [h('div', { class: 'grow' }, [h('div', { class: 't' }, it.title), it.sub ? h('div', { class: 's' }, it.sub) : null]), it.right ? h('div', { class: 'amt' }, it.right) : null])); });
        if (opts.create) list.insertBefore(h('div', { class: 'item click', style: { background: 'var(--gold-t)' }, onClick: function () { done = true; sh.close(); resolve({ create: q.value.trim() }); } }, [h('div', { class: 'grow' }, [h('div', { class: 't goldc b' }, '+ ' + (s ? T('Naya') + ': "' + q.value.trim() + '"' : T('Naya banao'))), h('div', { class: 's' }, T('Yahin ban jaayega, wapas nahi jaana padega'))])]), list.firstChild);
        if (!rows.length && !opts.create) list.appendChild(empty(opts.empty || T('Kuch nahi mila')));
      }
      q.addEventListener('input', draw);
      var sh = sheet(title, h('div', null, [h('div', { class: 'search mb' }, [icon('search'), q]), list]), { onClose: function () { if (!done) resolve(null); } });
      draw(); if (items.length > 8 || opts.create) setTimeout(function () { q.focus(); }, 80);
    });
  }
  /** A tappable "select" row bound to a picker. get() → chosen item */
  function pickField(label, placeholder, loadItems, opts) {
    opts = opts || {};
    var cur = opts.value || null, t = h('div', { class: 't' }), s = h('div', { class: 's' });
    var box = h('div', { class: 'item click', style: { border: '1.5px solid var(--line)', borderRadius: '12px' }, onClick: function () { if (opts.disabled) return; Promise.resolve(loadItems()).then(function (items) { return pick(label, items, opts); }).then(function (it) { if (!it) return; if (it.create !== undefined && opts.onCreate) { Promise.resolve(opts.onCreate(it.create)).then(function (made) { if (made) set(made); }); return; } set(it); }); } }, [h('div', { class: 'grow' }, [t, s]), icon('down', 18)]);
    function set(it) { cur = it; t.textContent = it ? it.title : placeholder; t.style.color = it ? '' : 'var(--mute)'; s.textContent = it && it.sub ? it.sub : ''; s.style.display = it && it.sub ? '' : 'none'; if (opts.onChange) { if (init) { try { opts.onChange(it); } catch (e) { } } else opts.onChange(it); } }
    var init = true; set(cur); init = false;
    var el = field(label, box);
    el.get = function () { return cur; }; el.set = set;
    return el;
  }
  // ---- "App install karein": home-screen / desktop icon (PWA). Chrome / Edge give a real install prompt; iPhone and others get the 3 steps. ----
  var installEvt = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; document.dispatchEvent(new CustomEvent('install-ready')); });
  window.addEventListener('appinstalled', function () { installEvt = null; document.dispatchEvent(new CustomEvent('install-ready')); });
  function installed() { try { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch (e) { return false; } }
  function installHelp() {
    var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
    var steps = ios ? [T('Ye link Safari mein kholein (Chrome mein nahi).'), T('Neeche beech mein Share ka button (chaukor mein teer ↑) dabayein.'), T('"Add to Home Screen" chunein ▸ Add. Icon home screen par aa jaayega.')]
      : android ? [T('Chrome mein upar daayein ⋮ (teen bindu) dabayein.'), T('"Install app" ya "Add to Home screen" chunein.'), T('Install dabayein. Icon home screen par aa jaayega.')]
        : [T('Chrome / Edge mein address bar ke daayein kone mein install ka nishaan (⊕ ya screen-teer) dabayein.'), T('Na dikhe to ⋮ menu ▸ "Cast, save and share" ▸ "Install page as app".'), T('Install dabayein. Desktop par icon ban jaayega aur app apni khidki mein khulega.')];
    sheet(T('App install karein'), h('div', null, [h('div', { class: 'card' }, steps.map(function (t, i) { return h('div', { class: 'row', style: { alignItems: 'flex-start', padding: '8px 0' } }, [h('div', { class: 'tag k', style: { flex: '0 0 auto' } }, String(i + 1)), h('div', { class: 'grow' }, t)]); })),
      h('div', { class: 'xs mute mt' }, T('Install ke baad app bina address bar ke, apne icon se khulta hai. Naya version apne-aap aata hai.'))]));
  }
  function installRow(compact) {
    var box = h('div');
    function draw() {
      box.innerHTML = ''; if (installed()) return;
      box.appendChild(h('button', { class: 'btn ' + (compact ? 'ghost sm' : 'ghost') + ' mb', onClick: function () {
        if (installEvt) { var ev = installEvt; installEvt = null; ev.prompt(); (ev.userChoice || Promise.resolve()).then(draw, draw); } else installHelp();
      } }, [icon('box', 18), T('App install karein (home screen / desktop icon)')]));
    }
    document.addEventListener('install-ready', draw); draw();
    return box;
  }
  /** "Phone par notification" switch — hides itself where the phone cannot do it; tells iPhone users to add the app to the home screen first. */
  function pushRow() {
    var box = h('div');
    function draw() {
      API.pushState().then(function (st) {
        box.innerHTML = '';
        if (st === 'demo') return;
        if (st === 'unsupported') { var ios = /iPhone|iPad/.test(navigator.userAgent); if (ios) box.appendChild(h('div', { class: 'note mb' }, T('iPhone par notification ke liye: Share ▸ "Add to Home Screen" karke app wahan se kholein.'))); return; }
        if (st === 'denied') { box.appendChild(h('div', { class: 'note mb' }, T('Notification band hai — phone ki setting mein is site ke liye chalu karein.'))); return; }
        var b = h('button', { class: 'btn ' + (st === 'on' ? 'ghost' : 'gold') + ' mb', onClick: function () { b.disabled = true; (st === 'on' ? API.pushOff() : API.pushOn()).then(function (r) { toast(st === 'on' ? T('Notification band') : ((r && r.message) || T('Notification chalu')), 'ok'); draw(); }, function (e) { err(e); draw(); }); } }, [icon('bell', 20), st === 'on' ? T('Phone par notification: CHALU (band karne ke liye dabayein)') : T('Phone par notification chalu karein')]);
        box.appendChild(b);
      });
    }
    draw();
    return box;
  }
  /** Photo → resized JPEG data URL (≤ ~40 KB) so it fits in a sheet cell. */
  function photoInput(onDone, maxKb) {
    var inp = h('input', { type: 'file', accept: 'image/*', capture: 'environment', style: { display: 'none' } });
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var img = new Image(), url = URL.createObjectURL(f);
      img.onload = function () {
        var limit = (maxKb || 40) * 1024 * 1.37, side = 900, q = 0.72, out = '';
        for (var i = 0; i < 7; i++) { var sc = Math.min(1, side / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); if (out.length <= limit) break; side = Math.round(side * 0.78); q = Math.max(0.45, q - 0.07); }
        URL.revokeObjectURL(url); onDone(out);
      };
      img.onerror = function () { toast(T('Photo nahi khuli'), 'err'); };
      img.src = url;
    });
    document.body.appendChild(inp); inp.click(); setTimeout(function () { inp.remove(); }, 60000);
  }
  /** Busy button: disables while the promise runs, shows errors. */
  function busy(btn, fn) {
    return function () {
      if (btn.disabled) return; var label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
      var done = function () { btn.disabled = false; btn.innerHTML = label; };
      try { Promise.resolve(fn()).then(done, function (e) { done(); err(e); }); } catch (e) { done(); err(e); }
    };
  }
  function btn(label, cls, fn, ic) { var b = h('button', { type: 'button', class: 'btn ' + (cls || 'gold') }, [ic ? icon(ic, 18) : null, label]); b.addEventListener('click', busy(b, fn)); return b; }
  function table(cols, rows, opts) {
    opts = opts || {};
    var t = h('table', { class: 'tbl' }, [h('thead', null, h('tr', null, cols.map(function (c) { return h('th', { class: c.r ? 'r' : '' }, c.t); }))), h('tbody', null, rows.map(function (r) { return h('tr', { onClick: opts.onRow ? function () { opts.onRow(r); } : null, style: opts.onRow ? { cursor: 'pointer' } : null }, cols.map(function (c) { var v = typeof c.f === 'function' ? c.f(r) : r[c.f]; return h('td', { class: c.r ? 'r' : '' }, v === undefined || v === null ? '' : v); })); }))]);
    return h('div', { class: 'card pad0', style: { overflowX: 'auto' } }, rows.length ? t : empty(opts.empty || T('Koi entry nahi')));
  }
  function waShare(text, mobile) { var m = String(mobile || '').replace(/\D/g, ''); if (m.length === 10) m = '91' + m; var url = 'https://wa.me/' + (m || '') + '?text=' + encodeURIComponent(text); var a = h('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.appendChild(a); a.click(); a.remove(); }
  function copy(text) { try { navigator.clipboard.writeText(text).then(function () { toast(T('Copy ho gaya')); }, function () { prompt(T('Copy karein'), '', text); }); } catch (e) { prompt(T('Copy karein'), '', text); } }
  function dateRange(from, to, onChange) {
    var f = h('input', { type: 'date', value: from }), t = h('input', { type: 'date', value: to });
    function fire() { onChange(f.value, t.value); } f.addEventListener('change', fire); t.addEventListener('change', fire);
    return h('div', { class: 'row mb' }, [f, t]);
  }
  return { h: h, esc: esc, money: money, short: short, qty: qty, fdate: fdate, fdt: fdt, today: today, monthStart: monthStart, initials: initials, num: num, uid: uid, toast: toast, err: err, sheet: sheet, closeAllSheets: closeAllSheets, confirm: confirm, prompt: prompt, icon: icon, topbar: topbar, page: page, tabbar: tabbar, ktabbar: ktabbar, spinner: spinner, empty: empty, tag: tag, sec: sec, kv: kv, field: field, input: input, select: select, seg: seg, chips: chips, toggle: toggle, pick: pick, pickField: pickField, photoInput: photoInput, pushRow: pushRow, installRow: installRow, installed: installed, busy: busy, btn: btn, table: table, waShare: waShare, copy: copy, dateRange: dateRange };
})();
