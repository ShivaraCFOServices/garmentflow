/* QR page (k.html) — karigar scans the label on the bundle. No login, no install: the token inside the QR is the proof.
   He picks his name once (remembered on this phone), then one big button: Mila / Kaam poora / Aage bheja / Mere paas hai. */
(function () {
  var h = UI.h, root = document.getElementById('app');
  var q = {}; location.search.replace(/^\?/, '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
  var WHO = 'gf_k_who_' + (API.shopCode || 'master'), who = null, forced = null;
  try { who = JSON.parse(localStorage.getItem(WHO) || 'null'); } catch (e) { }
  try { forced = localStorage.getItem('gf_k_lang'); } catch (e) { }
  var shopLang = 'hinglish';
  API.lang = function () { return forced || shopLang; };
  function cid() { return 'qr-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
  function shell(shop, kids) {
    root.innerHTML = '';
    root.appendChild(h('div', null, [h('div', { class: 'top' }, [h('div', { class: 'bar' }, [h('div', { class: 'grow' }, [h('div', { class: 'title' }, shop || API.brand.name), h('div', { class: 'sub' }, who ? who.name : T('Maal ki entry'))]),
      h('button', { class: 'iconbtn', 'aria-label': 'Language', onClick: langPick }, '🌐')])]), h('div', { class: 'content' }, kids)]));
  }
  function langPick() {
    var s = UI.sheet('Bhasha / भाषा / Language', h('div', { class: 'card pad0 list' }, [['hinglish', 'Hinglish'], ['hi', 'हिंदी'], ['en', 'English']].map(function (l) { return h('div', { class: 'item click', onClick: function () { forced = l[0]; try { localStorage.setItem('gf_k_lang', forced); } catch (e) { } s.close(); load(); } }, [h('div', { class: 'grow' }, [h('div', { class: 't' }, l[1])])]); })));
  }
  function fail(msg) { shell('', [h('div', { class: 'note red' }, msg), h('div', { class: 'small mute mt' }, T('Label dobara scan karein ya dukaan par baat karein.'))]); }
  function load() {
    if (!q.b || !q.t) return fail(T('Ye link adhoora hai'));
    API.call('k.open', { b: q.b, t: q.t }).then(draw, function (e) { fail(e.message); });
  }
  function draw(d) {
    shopLang = d.lang || 'hinglish';
    var b = d.bundle, a = d.adda, kids = [];
    kids.push(h('div', { class: 'kcard' }, [h('div', { class: 't' }, b.code + ' · ' + b.qty + ' ' + T('pcs')), h('div', { class: 's' }, [a.design_name, a.colour, b.component].filter(Boolean).join(' · ')),
      h('div', { class: 's' }, b.custody === 'transit' && d.transit ? d.transit.from_name + ' → ' + d.transit.to_name + ' · ' + T('raaste mein') : T('Abhi') + ': ' + b.holder_name + (b.process ? ' · ' + b.process : '') + (b.work === 'ready' ? ' · ' + T('Taiyaar') : ''))]));
    if (b.status !== 'active') { kids.push(h('div', { class: 'note' }, T('Ye bundle ab band ho chuka hai.'))); return shell(d.shop, kids); }
    if (!who || !d.karigars.some(function (k) { return k.id === who.id; })) {
      who = null;
      kids.push(UI.sec(T('Aap kaun hain? (ek baar chuniye)')));
      kids.push(h('div', { class: 'card pad0 list' }, d.karigars.map(function (k) { return h('div', { class: 'item click', onClick: function () { who = k; try { localStorage.setItem(WHO, JSON.stringify(k)); } catch (e) { } draw(d); } }, [h('div', { class: 'grow' }, [h('div', { class: 't' }, k.name)])]); })));
      return shell(d.shop, kids);
    }
    var mine = String(b.holder_id) === String(who.id), qty = UI.input(b.qty, { type: 'number' });
    function act(action, extra, label) {
      return UI.btn(label, action === 'dispatch' ? 'black' : 'gold', function () {
        var data = Object.assign({ b: q.b, t: q.t, who: who.id, action: action, command_id: cid() }, extra ? extra() : {});
        return API.call('k.act', data).then(function (r) { done(d.shop, r.message || T('Darj ho gaya')); });
      });
    }
    if (b.custody === 'transit' && d.transit && String(d.transit.to_holder) === String(who.id)) {
      kids.push(UI.field(T('Kitne pcs mile? (gin kar likhein)'), qty));
      kids.push(act('receive', function () { return { qty: UI.num(qty.value), final: true }; }, '✔ ' + T('Mila')));
      kids.push(h('div', { class: 'xs mute mt' }, T('Kam mile to wahi ginti likhein — dukaan ko apne-aap pata chal jaayega.')));
    } else if (b.custody === 'transit') {
      kids.push(h('div', { class: 'note' }, T('Ye maal kisi aur ko bheja gaya hai') + (d.transit ? ': ' + d.transit.to_name : '')));
    } else if (mine) {
      if (b.work !== 'ready') kids.push(act('ready', null, '✔ ' + T('Kaam poora')));
      kids.push(h('div', { class: 'mt' }));
      var to = h('select', null, [h('option', { value: 'SHOP' }, '🏬 ' + T('Dukaan (wapas)'))].concat(d.karigars.filter(function (k) { return k.id !== who.id; }).map(function (k) { return h('option', { value: k.id }, k.name); })));
      kids.push(h('div', { class: 'card' }, [UI.field(T('Aage kisko bheja?'), to), UI.field(T('Kitne pcs'), qty), act('dispatch', function () { return { to_holder: to.value, qty: UI.num(qty.value) }; }, T('Bheja'))]));
      kids.push(h('div', { class: 'mt' })); kids.push(h('button', { class: 'btn ghost', onClick: function () { API.call('k.act', { b: q.b, t: q.t, who: who.id, action: 'confirm', command_id: cid() }).then(function (r) { done(d.shop, r.message || T('Theek hai')); }, UI.err); } }, T('Haan, abhi mere paas hi hai')));
    } else {
      kids.push(h('div', { class: 'note' }, T('Ye maal abhi') + ' ' + b.holder_name + ' ' + T('ke paas darj hai. Agar aapko mil gaya hai to neeche dabayein.')));
      kids.push(UI.field(T('Kitne pcs mile?'), qty));
      kids.push(act('receive', function () { return { qty: UI.num(qty.value), final: true }; }, '✔ ' + T('Mujhe mila')));
    }
    kids.push(h('a', { class: 'xs mute mt', style: { display: 'block', textAlign: 'center' }, href: 'javascript:void 0', onClick: function () { who = null; try { localStorage.removeItem(WHO); } catch (e) { } draw(d); } }, T('Main') + ' ' + who.name + ' ' + T('nahi hoon — naam badlo')));
    shell(d.shop, kids);
  }
  function done(shop, msg) { shell(shop, [h('div', { class: 'note green', style: { fontSize: '16px', fontWeight: '700' } }, '✔ ' + msg), h('button', { class: 'btn ghost mt', onClick: load }, T('Dobara dekho'))]); }
  Theme.apply(API.brand); API.loadBrand().then(function () { Theme.apply(API.brand); }); load();
})();
