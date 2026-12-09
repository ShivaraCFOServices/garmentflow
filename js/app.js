/* App shell: hash router, guards (login / karigar / first-run setup / modules), offline + queue bar, PWA update. */
window.App = (function () {
  var root = document.getElementById('app');
  var R = {
    login: function () { return Screens.login(); }, setup: function () { return Screens.setup(); }, home: function () { return Screens.home(); },
    adde: function (p) { return Screens.adde(p); }, adda: function (p, r) { return Screens.adda(p, r); }, prs: function (p) { return Screens.prs(p); }, pr: function (p, r) { return Screens.pr(p, r); },
    karigar: function (p, r) { return r[0] ? Screens.karigar(p, r) : Screens.karigars(); }, parties: function (p) { return Screens.parties(p); }, fabric: function (p) { return Screens.fabric(p); },
    purchase: function () { return Screens.purchase(); }, purchases: function () { return Screens.purchases(); }, approvals: function () { return Screens.approvals(); }, payments: function () { return Screens.payments(); },
    outstanding: function () { return Screens.outstanding(); }, inbox: function () { return Screens.inbox(); }, finished: function () { return Screens.finished(); }, designs: function () { return Screens.designs(); },
    more: function () { return Screens.more(); }, password: function () { return Screens.password(); }, sales: function () { return Screens.sales(); }, sale: function () { return Screens.sale(); }, salev: function (p, r) { return Screens.saleView(p, r); },
    reports: function () { return Screens.reports(); }, report: function (p, r) { return Screens.report(p, r); }, jobwork: function (p) { return Screens.jobwork(p); }, accounts: function () { return Screens.accounts(); },
    book: function (p) { return Screens.book(p); }, fin: function (p, r) { return Screens.fin(p, r); }, tally: function () { return Screens.tally(); }, gst: function () { return Screens.gst(); }, settings: function (p) { return Screens.settings(p); },
    users: function () { return Screens.users(); }, words: function () { return Screens.words(); }, series: function () { return Screens.series(); }, partners: function () { return Screens.partners(); }, 'import': function () { return Screens.importData(); }, audit: function () { return Screens.audit(); }, console: function () { return Screens.console(); },
    sahayak: function () { return Screens.sahayak(); },
    books: function () { return Screens.books(); },
    items: function (p, r) { return Screens.items(r && r[0]); },
    mila: function () { setTimeout(function () { Screens.mila(); }, 50); return Screens.home(); },
    k: function (p, r) { var s = r[0] || ''; return s === 'hisaab' ? Screens.kHisaab() : s === 'scan' ? Screens.kScan() : s === 'more' ? Screens.kMore() : s === 'inbox' ? Screens.kInbox() : s === 'parchi' ? Screens.kParchi() : Screens.kHome(); }
  };
  var MOD = { sales: 'sales', sale: 'sales', salev: 'sales', tally: 'tally', gst: 'gst', sahayak: 'sahayak' };
  function parse() {
    var hsh = location.hash.replace(/^#\/?/, '') || 'home', q = {}, qi = hsh.indexOf('?');
    if (qi >= 0) { hsh.slice(qi + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); hsh = hsh.slice(0, qi); }
    var parts = hsh.split('/');
    return { route: parts[0], params: q, rest: parts.slice(1) };
  }
  function render() {
    var r = parse(), u = API.state.user;
    if (!u && r.route !== 'login') { location.hash = '#/login'; return; }
    if (u && r.route === 'login') { location.hash = API.isKarigar() ? '#/k' : '#/home'; return; }
    if (u && API.isKarigar() && ['k', 'password', 'inbox'].indexOf(r.route) < 0) { location.hash = '#/k'; return; }
    if (u && !API.isKarigar() && r.route === 'k') { location.hash = '#/home'; return; }
    var consoleOnly = u && API.brand.master && !API.state.demo && !API.isKarigar();
    if (consoleOnly && ['console', 'password', 'users', 'audit', 'login'].indexOf(r.route) < 0) { location.hash = '#/console'; return; }
    if (!consoleOnly && u && !API.isKarigar() && API.state.settings.setup_done !== 'true' && API.can('settings') && r.route !== 'setup' && !(API.brand.master && API.can('console') && r.route === 'console')) { location.hash = '#/setup'; return; }
    if (MOD[r.route] && !API.on(MOD[r.route])) { location.hash = '#/home'; return; }
    var fn = R[r.route] || R.home;
    UI.closeAllSheets();
    var draw = function () {
      try { var el = fn(r.params, r.rest); root.innerHTML = ''; root.appendChild(el); window.scrollTo(0, 0); if (window.Keys) Keys.panel(); }
      catch (e) { console.error(e); root.innerHTML = ''; root.appendChild(UI.h('div', { class: 'content' }, [UI.h('div', { class: 'note red' }, e.message), UI.h('a', { class: 'btn ghost mt', href: '#/home' }, 'Home')])); }
    };
    if (u && !API.state.masters && r.route !== 'login') API.masters().then(draw, draw); else draw();
  }
  window.addEventListener('hashchange', render);
  // offline / queued-entries bar
  function bar() {
    var old = document.querySelector('.offl'); if (old) old.remove();
    var n = API.state.queue.length;
    if (API.state.online && !n) return;
    document.body.appendChild(UI.h('div', { class: 'offl' + (API.state.online ? ' q' : ''), onClick: function () { API.flushQueue(); } }, (API.state.online ? '' : T('Net nahi hai') + ' · ') + (n ? n + ' ' + T('entry phone mein ruki hai — net aate hi chali jaayegi') : T('entry phone mein save hoti rahegi'))));
  }
  document.addEventListener('queue-changed', bar);
  window.addEventListener('offline', function () { API.state.online = false; bar(); });
  function setupPwa() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:' || API.state.demo) return;
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      reg.addEventListener('updatefound', function () { var nw = reg.installing; nw && nw.addEventListener('statechange', function () { if (nw.state === 'installed' && navigator.serviceWorker.controller) { var b = UI.h('div', { class: 'updbar', onClick: function () { if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING'); else location.reload(); } }, T('Naya version aa gaya — yahan dabakar update karein')); document.body.appendChild(b); } }); });
      setInterval(function () { reg.update(); }, 10 * 60 * 1000);
    }).catch(function () { });
    var refreshing = false; navigator.serviceWorker.addEventListener('controllerchange', function () { if (refreshing) return; refreshing = true; location.reload(); });
  }
  /**
   * Install identity. Master link → the product's own manifest.json. A client's link (?shop=code) → that shop's name + logo:
   *   iPhone / iPad : Safari ignores our manifest tricks, so we take the manifest away — it then installs THIS address (with ?shop=code)
   *                   using the apple-touch-icon + title set below. That is the only fully reliable way on iOS.
   *   Android / PC  : manifests/<code>.webmanifest if that file was uploaded (best), else a manifest made on the spot.
   */
  function brandUi() {
    try {
      var b = API.brand; document.title = b.name;
      var m = document.querySelector('meta[name=apple-mobile-web-app-title]'); if (m) m.setAttribute('content', b.name);
      var custom = b.logo && b.logo !== API.cfg.PRODUCT_LOGO;
      document.querySelectorAll('link[rel=icon]').forEach(function (l) { l.href = b.logo; });
      document.querySelectorAll('link[rel=apple-touch-icon]').forEach(function (l) { l.href = custom ? b.logo : 'icons/apple-touch-icon.png'; });
      var tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.setAttribute('content', b.theme.dark);
      if (API.shopCode && !/[?&]shop=/.test(location.search)) { try { history.replaceState(null, '', location.pathname + '?shop=' + API.shopCode + location.hash); } catch (e) { } }   // keep the shop in the address → bookmarks and "Add to Home Screen" open the right shop
      var link = document.querySelector('link[rel=manifest]'); if (!link || !API.shopCode || location.protocol === 'file:') return;
      var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (ios) { link.remove(); return; }
      var base = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, ''), icon = /^data:/.test(b.logo) ? b.logo : base + b.logo, stat = 'manifests/' + API.shopCode + '.webmanifest';
      var dyn = function () { link.href = 'data:application/manifest+json,' + encodeURIComponent(JSON.stringify({ id: base + '?shop=' + API.shopCode, name: b.name, short_name: b.name.split(' ')[0], start_url: base + '?shop=' + API.shopCode, scope: base, display: 'standalone', background_color: b.theme.dark, theme_color: b.theme.dark, icons: custom ? [{ src: icon, sizes: '512x512', type: 'image/png', purpose: 'any' }] : [{ src: base + 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: base + 'icons/product.png', sizes: '512x512', type: 'image/png' }, { src: base + 'icons/product-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] })); };
      if ((API.cfg.SHOP_MANIFESTS || []).indexOf(API.shopCode) >= 0) link.href = stat; else dyn();
    } catch (e) { }
  }
  function boot() {
    Theme.apply(API.brand); brandUi(); setupPwa();
    var brandP = API.loadBrand().then(function () { Theme.apply(API.brand); brandUi(); });
    API.restore().then(function () { if (!location.hash) location.hash = API.state.user ? (API.isKarigar() ? '#/k' : '#/home') : '#/login'; render(); brandP.then(function () { if (/^#\/login/.test(location.hash)) render(); }); bar(); });
  }
  boot();
  return { render: render };
})();
