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
    swNote();
  }
  function login(username, password) {
    return call('auth.login', { username: username, password: password }).then(function (d) { state.token = d.token; ls('token', d.token); ls('lastuser', username); boot_(d); state.masters = null; return d; });
  }
  function restore() {
    if (!state.token) return Promise.resolve(null);
    state.user = lsj('user', null);
    return call('auth.me').then(function (d) { boot_(d); flushQueue(); return d; }).catch(function (e) { if (e.network && state.user) return state.user; logoutLocal(); return null; });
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
