/* API client. Real mode: POST to Apps Script. Demo mode: the real backend code runs in the browser (demo-backend.js).
   Movement commands carry a command_id and are queued offline — a retry can never create a second entry. */
window.API = (function () {
  var cfg = window.APP_CONFIG || {};
  var shopParam = (location.search.match(/[?&]shop=([a-z0-9-]+)/i) || [])[1];
  if (shopParam) localStorage.setItem('gf_shop', shopParam.toLowerCase());
  if (/[?&]shop=($|&)/.test(location.search)) localStorage.removeItem('gf_shop');
  var shopCode = localStorage.getItem('gf_shop') || '';
  if (/[?&]demo=1/.test(location.search)) localStorage.setItem('gf_demo', '1'); else if (/[?&]demo=0/.test(location.search)) localStorage.removeItem('gf_demo');
  var isDemo = !cfg.API_URL || localStorage.getItem('gf_demo') === '1';
  var KEY = 'gf_' + (isDemo ? 'demo_' : '') + (shopCode || 'master');
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(KEY + '_' + k); if (v === null) localStorage.removeItem(KEY + '_' + k); else localStorage.setItem(KEY + '_' + k, v); } catch (e) { return null; } }
  function lsj(k, fb) { try { var v = JSON.parse(ls(k) || 'null'); return v === null ? fb : v; } catch (e) { return fb; } }
  var state = { token: ls('token') || '', user: null, settings: lsj('settings', {}), profile: lsj('profile', {}), licence: {}, masters: null, demo: isDemo, queue: lsj('queue', []), online: true };
  var brand = { code: shopCode, master: !shopCode, product: cfg.PRODUCT_NAME, name: cfg.PRODUCT_NAME, tagline: cfg.PRODUCT_TAGLINE || '', logo: cfg.PRODUCT_LOGO, theme: Object.assign({}, cfg.PRODUCT_THEME), ui_language: 'hinglish', loaded: false };
  var cb = lsj('brand', null); if (cb && cb.name) Object.assign(brand, cb, { loaded: false });
  function applyBrand(b) {
    if (!b) return;
    brand.master = !!b.master; brand.name = b.name || cfg.PRODUCT_NAME; brand.tagline = b.tagline || ''; brand.product = b.product || cfg.PRODUCT_NAME; brand.logo = b.logo || cfg.PRODUCT_LOGO;
    brand.theme = Object.assign({}, cfg.PRODUCT_THEME, b.theme || {}); brand.ui_language = b.ui_language || 'hinglish'; brand.karigar_app = b.karigar_app; brand.setup_done = b.setup_done; brand.loaded = true;
    ls('brand', JSON.stringify({ master: brand.master, name: brand.name, tagline: brand.tagline, product: brand.product, logo: brand.logo, theme: brand.theme, ui_language: brand.ui_language }));
    if (window.Theme) Theme.apply(brand);
  }
  function loadBrand() { return call('brand.get').then(function (b) { applyBrand(b); return brand; }).catch(function () { return brand; }); }
  var device = (navigator.userAgent.indexOf('Mobile') >= 0 ? 'mobile' : 'desktop') + ' ' + (navigator.platform || '');
  var demoReady = null;
  function loadDemo() {
    if (demoReady) return demoReady;
    demoReady = new Promise(function (resolve, reject) {
      if (window.DemoBackend) return resolve();
      var s = document.createElement('script'); s.src = 'js/demo-backend.js'; s.onload = function () { resolve(); }; s.onerror = function () { reject(new Error('demo backend load nahi hua')); };
      document.head.appendChild(s);
    }).then(function () { window.DemoBackend.init('gf_demo'); });
    return demoReady;
  }
  function post_(body) {
    if (state.demo) return loadDemo().then(function () { return new Promise(function (r) { setTimeout(r, 60); }); }).then(function () { return JSON.parse(window.DemoBackend.doPost(body)); });
    return fetch(cfg.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, redirect: 'follow' }).then(function (r) { return r.json(); }, function (e) { var er = new Error(T('Internet nahi chal raha')); er.network = true; throw er; });
  }
  function call(action, data) {
    var body = JSON.stringify({ action: action, token: state.token, data: data || {}, device: device, shop: shopCode, lang: (window.API && API.lang) ? API.lang() : 'hinglish' });
    return post_(body).then(function (res) {
      setOnline(true);
      if (!res.ok) {
        if (res.code === 401 && action !== 'auth.login') { logoutLocal(); location.hash = '#/login'; }
        var err = new Error(res.error || T('Kuch gadbad ho gayi')); err.code = res.code; err.reason = res.reason; throw err;
      }
      return res.data;
    }, function (e) { if (e.network) setOnline(false); throw e; });
  }
  /**
   * fast() — for the screens people open all day (home, adde, karigar, fabric, karigar's "mera maal").
   * The last answer is shown at once from this phone; the fresh answer replaces it a moment later only if something changed.
   * So the app opens instantly however large the data behind it grows, and the main screens still open with no network.
   */
  function fast(action, data) {
    var key = 'f_' + (state.user ? state.user.id : '') + '_' + action + '_' + JSON.stringify(data || {}), raw = ls(key), cached = null, cbs = [], ecbs = [];
    if (raw) { try { cached = JSON.parse(raw); } catch (e) { cached = null; raw = null; } }
    var api = { then: function (cb) { cbs.push(cb); if (cached !== null) setTimeout(function () { try { cb(cached); } catch (e) { console.error(e); } }, 0); return api; }, 'catch': function (cb) { ecbs.push(cb); return api; } };
    call(action, data).then(function (d) {
      var s = JSON.stringify(d); if (s === raw) return;
      if (s.length < 250000) ls(key, s); else ls(key, null);
      cbs.forEach(function (cb) { cb(d); });
    }).catch(function (e) { if (cached === null || !e.network) ecbs.forEach(function (cb) { cb(e); }); });
    return api;
  }
  function clearFast() { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(KEY + '_f_') === 0) localStorage.removeItem(k); }); } catch (e) { } }
  // ---- offline queue for movement commands ----
  function saveQueue() { ls('queue', JSON.stringify(state.queue)); document.dispatchEvent(new CustomEvent('queue-changed')); }
  function setOnline(v) { if (state.online !== v) { state.online = v; document.dispatchEvent(new CustomEvent('queue-changed')); } }
  /** Like call(), but safe to retry: carries a command_id; if the network is down the entry waits in the queue. */
  function cmd(action, data) {
    data = Object.assign({}, data || {}); if (!data.command_id) data.command_id = UI.uid();
    return call(action, data).catch(function (e) {
      if (!e.network) throw e;
      state.queue.push({ action: action, data: data, at: Date.now(), label: data._label || action }); saveQueue();
      return { queued: true, message: T('Net nahi hai — entry phone mein save hai, net aate hi chali jaayegi') };
    });
  }
  var flushing = false;
  function flushQueue() {
    if (flushing || !state.queue.length || !state.token) return Promise.resolve();
    flushing = true;
    var step = function () {
      if (!state.queue.length) { flushing = false; return Promise.resolve(); }
      var it = state.queue[0];
      return call(it.action, it.data).then(function () { state.queue.shift(); saveQueue(); return step(); }, function (e) {
        if (e.network) { flushing = false; return; }
        state.queue.shift(); saveQueue(); UI.toast(T('Ruki hui entry nahi chadhi') + ': ' + e.message, 'err', 7000); return step();
      });
    };
    return step();
  }
  window.addEventListener('online', function () { flushQueue(); });
  setInterval(function () { if (state.queue.length) flushQueue(); }, 20000);

  // ---- phone notifications (Web Push). The push itself is empty; sw.js reads this note to fetch the newest message. ----
  function swNote() {
    try { if (state.demo || !('caches' in window)) return; caches.open('gf-auth').then(function (c) { return c.put('/__gf_auth', new Response(JSON.stringify({ api: cfg.API_URL, token: state.token, shop: shopCode, lang: lang(), name: brand.name, icon: brand.logo, karigar: isKarigar() }))); }).catch(function () { }); } catch (e) { }
  }
  function pushState() {
    if (state.demo) return Promise.resolve('demo');
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return Promise.resolve('unsupported');
    if (Notification.permission === 'denied') return Promise.resolve('denied');
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (s) { return s ? 'on' : 'off'; }, function () { return 'unsupported'; });
  }
  function b64uBytes(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var bin = atob(s), out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
  function pushOn() {
    return Notification.requestPermission().then(function (p) {
      if (p !== 'granted') throw new Error(T('Notification ki ijaazat nahi mili — phone ki setting mein is site ke liye chalu karein'));
      return Promise.all([navigator.serviceWorker.ready, call('push.key')]);
    }).then(function (r) { return r[0].pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uBytes(r[1].key) }); })
      .then(function (sub) { swNote(); return call('push.subscribe', { endpoint: sub.endpoint }); });
  }
  function pushOff() {
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (s) { if (!s) return; var ep = s.endpoint; return s.unsubscribe().then(function () { return call('push.unsubscribe', { endpoint: ep }).catch(function () { }); }); });
  }
  function boot_(d) {
    state.user = d.user; state.settings = d.settings || {}; state.profile = d.profile || {}; state.licence = d.licence || {}; if (d.words) state.words = d.words;
    ls('user', JSON.stringify(d.user)); ls('settings', JSON.stringify(state.settings)); ls('profile', JSON.stringify(state.profile));
    if (d.user && d.user.lang) ls('lang', d.user.lang);
    try { ls('words', d.words ? JSON.stringify(d.words) : null); } catch (e) { }
    swNote();
  }
  function login(username, password) {
    return call('auth.login', { username: username, password: password }).then(function (d) { state.token = d.token; ls('token', d.token); ls('lastuser', username); boot_(d); state.masters = null; return d; });
  }
  function restore() {
    if (!state.token) return Promise.resolve(null);
    state.user = lsj('user', null);
    // Tez khulna: is phone par pehle login ho chuka hai to screen turant khul jaati hai (pichhli baar ke naam / haq se),
    // aur login ki jaanch peechhe chalti rehti hai. Session khatam nikle to call() khud login par bhej deta hai (401).
    var before = JSON.stringify([state.user, state.profile, lsj('words', null)]);
    var check = call('auth.me').then(function (d) { boot_(d); flushQueue(); return d; });
    if (state.user && state.user.id && ls('profile')) {
      var w0 = lsj('words', null); if (w0) state.words = w0;
      check.then(function () { if (JSON.stringify([state.user, state.profile, state.words || null]) !== before) { try { window.dispatchEvent(new Event('hashchange')); } catch (e) { } } })
        .catch(function () { /* session khatam (401) ho to call() khud login par bhej deta hai. Net ya server ki koi aur dikkat par user ko bahar nahi nikaalna. */ });
      return Promise.resolve(state.user);
    }
    return check.catch(function (e) { if (e.network && state.user) return state.user; logoutLocal(); return null; });
  }
  function refreshMe() { return call('auth.me').then(function (d) { boot_(d); return d; }); }
  function logout() { return pushState().then(function (s) { if (s === 'on') return pushOff(); }).catch(function () { }).then(function () { return call('auth.logout'); }).catch(function () { }).then(logoutLocal); }
  function logoutLocal() { clearFast(); state.token = ''; state.user = null; state.masters = null; ls('token', null); ls('user', null); swNote(); }
  function can(perm) { var u = state.user; if (!u) return false; return u.role === 'super_admin' || (u.permissions || []).indexOf(perm) >= 0; }
  function on(mod) { var m = state.profile[mod]; return m ? !!m.on : true; }
  function isKarigar() { return !!(state.user && state.user.role === 'karigar'); }
  function lang() { return ls('lang') || (state.user && state.user.lang) || brand.ui_language || 'hinglish'; }
  function setLang(l) { ls('lang', l); swNote(); if (state.user) { state.user.lang = l; return call('auth.setLang', { lang: l }).catch(function () { }); } return Promise.resolve(); }
  /** Shop's own word for adda / karigar (Settings ▸ term_adda / term_karigar). */
  function term(w) {
    var a = state.settings.term_adda || 'Adda', k = state.settings.term_karigar || 'Karigar';
    if (w === 'Adda') return a; if (w === 'Adde') return a === 'Adda' ? T('Adde') : (a === 'Lot' ? 'Lots' : a);
    if (w === 'Karigar') return k === 'Karigar' ? T('Karigar') : k;
    return w;
  }
  function masters(force) {
    if (!force && state.masters) return Promise.resolve(state.masters);
    return call('masters.all').then(function (m) { state.masters = m; index_(m); return m; });
  }
  function index_(m) { m.partyById = {}; (m.parties || []).forEach(function (p) { m.partyById[p.id] = p; }); m.procByCode = {}; (m.processes || []).forEach(function (p) { m.procByCode[p.code] = p; }); m.designById = {}; (m.designs || []).forEach(function (d) { m.designById[d.id] = d; }); m.gtByCode = {}; (m.garment_types || []).forEach(function (g) { m.gtByCode[g.code] = g; }); }
  function invalidateMasters() { state.masters = null; }
  function procName(code) { if (code === 'shop' || !code) return T('Dukaan'); var p = state.masters && state.masters.procByCode[code]; if (!p) return code; var l = lang(); return (l === 'hi' ? p.name_hi : (l === 'en' ? p.name_en : p.name)) || p.name; }
  return { brand: brand, loadBrand: loadBrand, shopCode: shopCode, state: state, call: call, fast: fast, cmd: cmd, flushQueue: flushQueue, login: login, restore: restore, refreshMe: refreshMe, logout: logout, lastUser: function () { return ls('lastuser') || ''; }, can: can, on: on, isKarigar: isKarigar, lang: lang, setLang: setLang, pushState: pushState, pushOn: pushOn, pushOff: pushOff, term: term, masters: masters, invalidateMasters: invalidateMasters, procName: procName, KEY: KEY, cfg: cfg };
})();

/* Quick: kisi bhi voucher ke andar se "+ Naya" (party, item, design, khaata). Screen nahi badalti, chhota form upar khulta hai;
   save hote hi nayi cheez usi khaane mein chun li jaati hai aur voucher mein bhara hua kuch nahi chhedta. */
var Quick = (function () {
  var h = UI.h, NEW = '__new__';
  function key(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9ऀ-ॿ]/g, ''); }
  function any(list) { return list.some(function (k) { return API.can(k); }); }
  var RIGHTS = { Customer: ['sale', 'money', 'masters'], Supplier: ['purchase', 'fabric', 'money', 'masters'], Karigar: ['entry', 'fabric', 'money', 'masters'], item: ['purchase', 'fabric', 'masters'], design: ['entry', 'fabric', 'masters'] };
  function can(kind) { return any(RIGHTS[kind] || []); }
  function canLedger(expenseOnly) { return API.can('accounts') || (!!expenseOnly && API.can('money')); }
  /** Chhota form: resolve(made) save par, resolve(null) band karne par. */
  function form(title, body, save) {
    return new Promise(function (resolve) {
      var done = false, s;
      body.push(UI.btn(T('Bana do'), 'gold', function () { return Promise.resolve(save()).then(function (made) { if (!made) return; done = true; s.close(); resolve(made); }); }));
      s = UI.sheet(title, h('div', null, body), { onClose: function () { if (!done) resolve(null); } });
      var first = s.el ? s.el.querySelector('input') : null; if (first) setTimeout(function () { first.focus(); if (first.value) first.select(); }, 80);
    });
  }
  function partyItem(p) { return { id: p.id, title: p.name, name: p.name, sub: [p.city, p.gstin].filter(String).join(' · '), p: p }; }
  function remember(list, byId, rec) { var m = API.state.masters; if (!m) return; if (m[list] && !m[list].filter(function (x) { return x.id === rec.id; })[0]) m[list].push(rec); if (byId && m[byId]) m[byId][rec.id] = rec; }
  /** types: 'Customer' | 'Supplier' | 'Karigar' ya inki list (list ho to form mein chunne ko milta hai). */
  function party(types) {
    types = Array.isArray(types) ? types : [types || 'Customer'];
    return function (typed) {
      var m = API.state.masters || {}, type = types[0], name = UI.input(typed || ''), mob = UI.input('', { type: 'tel', max: 10 }), gstin = UI.input(''), city = UI.input(''), sel = {};
      var NAMES = { Customer: T('Customer'), Supplier: T('Supplier'), Karigar: API.term ? API.term('Karigar') : T('Karigar') };
      var gBox = UI.field('GSTIN', gstin, T('GST wala bill banana ho to bhar dein')), kBox = UI.field(T('Kya kaam karta hai'), h('div', { class: 'chips', style: { flexWrap: 'wrap' } }, (m.processes || []).map(function (pr) { var b = h('button', { type: 'button', class: 'chip', onClick: function () { sel[pr.code] = !sel[pr.code]; b.classList.toggle('on', sel[pr.code]); } }, API.procName ? API.procName(pr.code) : pr.name); return b; })));
      function show() { gBox.style.display = type === 'Karigar' ? 'none' : ''; kBox.style.display = type === 'Karigar' ? '' : 'none'; }
      show();
      return form(T('Naya') + ' — ' + (types.length > 1 ? T('party') : NAMES[type]), [
        types.length > 1 ? UI.field(T('Kaun hai'), UI.seg(types.map(function (t) { return [t, NAMES[t] || t]; }), type, function (v) { type = v; show(); })) : null,
        UI.field(T('Naam'), name), UI.field(T('Mobile'), mob), gBox, kBox, UI.field(T('Sheher'), city),
        h('div', { class: 'xs mute mb' }, T('Pata, purana bakaya aur baaki byora baad mein party ke panne se bhar sakte hain.'))
      ], function () {
        var n = name.value.trim(); if (!n) throw new Error(T('Naam zaroori hai'));
        var twin = (m.parties || []).filter(function (x) { return x.type === type && key(x.name) === key(n); })[0];
        if (twin) throw new Error('"' + twin.name + '" ' + T('pehle se hai. List se chuniye.'));
        return API.call('quick.party', { type: type, name: n, mobile: mob.value, gstin: gstin.value.trim(), city: city.value, processes: Object.keys(sel).filter(function (k) { return sel[k]; }) }).then(function (p) { remember('parties', 'partyById', p); return partyItem(p); });
      });
    };
  }
  function item(getUnit) {
    return function (typed) {
      var m = API.state.masters || {}, name = UI.input(typed || ''), cat = UI.select([['fabric', T('Fabric (kapda)')], ['accessory', T('Accessory (button, zip, dhaaga...)')]], 'fabric'), unit = unitSelect((getUnit && getUnit()) || 'm'), hsn = UI.input(''), gst = UI.select([['0', '0%'], ['5', '5%'], ['12', '12%'], ['18', '18%'], ['28', '28%']], '5');
      return form(T('Naya') + ' — ' + T('item'), [UI.field(T('Naam'), name), h('div', { class: 'grid2' }, [UI.field(T('Kism'), cat), UI.field(T('Unit'), unit)]), h('div', { class: 'grid2' }, [UI.field('HSN', hsn), UI.field('GST %', gst)])], function () {
        var n = name.value.trim(); if (!n) throw new Error(T('Naam zaroori hai'));
        var twin = (m.items || []).filter(function (x) { return key(x.name) === key(n); })[0];
        if (twin) throw new Error('"' + twin.name + '" ' + T('pehle se hai. List se chuniye.'));
        return API.call('quick.item', { name: n, category: cat.value, unit: unit.value, hsn: hsn.value.trim(), gst_rate: Number(gst.value) }).then(function (x) { remember('items', null, x); return { id: x.id, title: x.name, sub: x.category + ' · ' + x.unit, x: x }; });
      });
    };
  }
  function design(getType) {
    return function (typed) {
      var m = API.state.masters || {}, name = UI.input(typed || ''), gts = (m.garment_types || []).map(function (g) { return [g.code, g.name || g.code]; }), gt = UI.select(gts, (getType && getType()) || (gts[0] && gts[0][0]) || ''), price = UI.input('', { type: 'number', ph: '0' });
      function it(d) { return { id: d.id, title: (d.code ? d.code + ' · ' : '') + d.name, sub: d.garment_type || '', d: d }; }
      return form(T('Naya') + ' — ' + T('Design'), [UI.field(T('Design ka naam / number'), name), gts.length > 1 ? UI.field(T('Garment type'), gt) : null, UI.field(T('Bechne ka rate (₹, optional)'), price)], function () {
        var n = name.value.trim(); if (!n) throw new Error(T('Design ka naam / number likhein'));
        var twin = (m.designs || []).filter(function (x) { return key(x.name) === key(n); })[0];
        if (twin) throw new Error('"' + twin.name + '" ' + T('pehle se hai. List se chuniye.'));
        return API.call('quick.design', { name: n, garment_type: gt.value, sale_price: UI.num(price.value) }).then(function (d) { remember('designs', 'designById', d); return it(d); });
      });
    };
  }
  /** groups: is khaane mein kis group ke khaate chalte hain; list: abhi ke khaate (naya isi mein jud jaata hai). */
  function ledger(groups, list) {
    var NAMES = { 'Indirect Expenses': T('Kharcha (daftar / dukaan)'), 'Direct Expenses': T('Kharcha (maal par)'), 'Bank': 'Bank', 'Cash': 'Cash', 'Loans': 'Loan', 'Capital': T('Partner / capital'), 'Other Income': T('Aur aamdani'), 'Other Assets': T('Aur sampatti') };
    groups = (groups && groups.length ? groups : Object.keys(NAMES)).filter(function (g) { return NAMES[g]; });
    return function () {
      var name = UI.input(''), grp = UI.select(groups.map(function (g) { return [g, NAMES[g]]; }), groups[0]);
      return form(T('Naya khaata'), [UI.field(T('Naam'), name), groups.length > 1 ? UI.field(T('Kis kism ka'), grp) : null, h('div', { class: 'xs mute mb' }, T('Opening balance baad mein Accounts se bhar sakte hain.'))], function () {
        var n = name.value.trim(); if (!n) throw new Error(T('Naam zaroori hai'));
        var twin = (list || []).filter(function (x) { return key(x.name) === key(n); })[0]; if (twin) throw new Error('"' + twin.name + '" ' + T('pehle se hai. List se chuniye.'));
        return API.call('quick.ledger', { name: n, group: grp.value }).then(function (l) { if (list && !list.filter(function (x) { return x.id === l.id; })[0]) list.push(l); var m = API.state.masters; if (m && m.ledgers && !m.ledgers.filter(function (x) { return x.id === l.id; })[0]) m.ledgers.push(l); return l; });
      });
    };
  }
  /** Unit ki list: server se (pehle se bane + dukaan ke apne). */
  function units() { var m = API.state.masters || {}; return (m.units && m.units.length) ? m.units.slice() : ['m', 'kg', 'pcs', 'thaan']; }
  /** Naya unit banane ka chhota form → Promise({ id, name }). */
  function unit() {
    return function () {
      var name = UI.input('', { ph: T('jaise dozen, roll, gaz, box') });
      return form(T('Naya') + ' — ' + T('unit'), [UI.field(T('Unit ka naam'), name), h('div', { class: 'xs mute mb' }, T('Ek baar bana, phir har jagah list mein milega.'))], function () {
        var n = name.value.trim(); if (!n) throw new Error(T('Unit ka naam likhein'));
        return API.call('masters.saveUnit', { name: n }).then(function (r) { var m = API.state.masters; if (m) m.units = r.units; return { id: r.name, name: r.name }; });
      });
    };
  }
  /** Unit ka <select>: saare unit + aakhri line "+ Naya unit". value list mein na ho to bhi dikhta hai (purana data). */
  function unitSelect(value) {
    var list = units(); if (value && list.map(function (u) { return String(u).toLowerCase(); }).indexOf(String(value).toLowerCase()) < 0) list.push(value);
    var sel = UI.select(list.map(function (u) { return [u, u]; }), value || list[0]);
    return attach(sel, T('Naya unit'), unit());
  }
  /** Seedhe <select> mein aakhri line "+ Naya ..." jodta hai. create() → Promise({id, name}). */
  function attach(selEl, label, create) {
    if (!selEl || selEl.__quick) return selEl; selEl.__quick = true;
    var prev = selEl.value;
    selEl.appendChild(h('option', { value: NEW }, '+ ' + label));
    selEl.addEventListener('focus', function () { if (selEl.value !== NEW) prev = selEl.value; });
    selEl.addEventListener('change', function (e) {
      if (selEl.value !== NEW) { prev = selEl.value; return; }
      e.stopImmediatePropagation(); selEl.value = prev;
      Promise.resolve(create()).then(function (rec) {
        if (!rec || !rec.id) return;
        if (!Array.prototype.filter.call(selEl.options, function (o) { return o.value === String(rec.id); })[0]) selEl.insertBefore(h('option', { value: rec.id }, rec.name || rec.title), selEl.options[selEl.options.length - 1]);
        selEl.value = rec.id; prev = rec.id; selEl.dispatchEvent(new Event('change'));
      });
    }, true);
    return selEl;
  }
  return { party: party, item: item, design: design, ledger: ledger, attach: attach, can: can, canLedger: canLedger, unit: unit, units: units, unitSelect: unitSelect };
})();
