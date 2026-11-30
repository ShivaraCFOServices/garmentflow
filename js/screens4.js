/* Screens 4 — Karigar app (login = mobile + PIN). Same things as Telegram / QR: Mila · Kaam poora · Bheja · Parchi · Hisaab. Big buttons, few words. */
(function () {
  var h = UI.h, nav = Screens.nav;
  function reload() { App.render(); }
  function done(r) { UI.toast(r.message || T('Darj ho gaya'), r.queued ? '' : 'ok'); reload(); }

  Screens.kHome = function () {
    var u = API.state.user, pg = UI.page(API.brand.name, u.name, { logo: true, tab: 'box', right: h('a', { href: '#/k/inbox', class: 'iconbtn', id: 'kbell' }, UI.icon('bell')) });
    pg.body.appendChild(UI.spinner());
    API.fast('kg.home').then(function (d) {
      pg.body.innerHTML = ''; var ob = pg.el.querySelector('#kbell .badge'); if (ob) ob.remove();
      if (d.unread) pg.el.querySelector('#kbell').appendChild(h('span', { class: 'badge', style: { position: 'absolute', marginTop: '-18px', marginLeft: '14px' } }, d.unread));
      d.requests.forEach(function (r) { pg.body.appendChild(h('div', { class: 'kcard', style: { borderLeftColor: 'var(--red)', background: 'var(--red-t)' } }, [h('div', { class: 't' }, '🔴 ' + r.adda_code + ' — ' + r.qty + ' ' + T('pcs') + (r.required_by ? ' · ' + UI.fdate(r.required_by) + ' ' + T('tak') : '')), h('div', { class: 's' }, T('Maalik ko jaldi chahiye')), h('div', { class: 'acts' }, [['ok', T('Ho jaayega')], ['delay', T('Time lagega')], ['partial', T('Aadha')]].map(function (o) { return h('button', { class: 'btn ' + (o[0] === 'ok' ? 'gold' : 'ghost'), onClick: function () { API.call('request.respond', { id: r.id, response: o[0] }).then(function () { UI.toast(T('Maalik ko bata diya'), 'ok'); reload(); }, UI.err); } }, o[1]); }))])); });
      d.shortages.forEach(function (s) { pg.body.appendChild(h('div', { class: 'kcard', style: { borderLeftColor: 'var(--red)' } }, [h('div', { class: 't' }, s.adda_code + ' · ' + s.qty + ' ' + T('pcs kami') + ' · ' + UI.money(s.amount)), h('div', { class: 's' }, T('Ye kami aapke naam darj hui hai. Aapatti?')), h('div', { class: 'acts' }, [h('button', { class: 'btn ghost', onClick: function () { API.call('shortage.objection', { id: s.id, objection: 'ok' }).then(done, UI.err); } }, T('Theek hai')), h('button', { class: 'btn red', onClick: function () { API.call('shortage.objection', { id: s.id, objection: 'no' }).then(done, UI.err); } }, T('Nahi, baat karni hai'))])])); });
      if (d.incoming.length) pg.body.appendChild(UI.sec(T('Aapke paas bheja gaya — mila?')));
      d.incoming.forEach(function (r) {
        pg.body.appendChild(h('div', { class: 'kcard in' }, [h('div', { class: 't' }, r.adda_code + ' · ' + r.qty + ' ' + T('pcs')), h('div', { class: 's' }, r.design_name + (r.colour ? ' · ' + r.colour : '') + ' · ' + r.from_name + ' ' + T('se') + ' · ' + r.process_name), h('div', { class: 'acts' }, [h('button', { class: 'btn gold', onClick: function () { API.cmd('move.receive', { handover_id: r.handover_id }).then(done, UI.err); } }, '✔ ' + r.qty + ' ' + T('mila')), h('button', { class: 'btn ghost', onClick: function () { less(r); } }, T('Kam mila'))])]));
      });
      pg.body.appendChild(UI.sec(T('Mere paas') + ' — ' + d.pcs + ' ' + T('pcs')));
      if (!d.mine.length) pg.body.appendChild(UI.empty(T('Abhi aapke paas koi maal darj nahi hai')));
      d.mine.forEach(function (r) {
        pg.body.appendChild(h('div', { class: 'kcard', style: r.work === 'ready' ? { borderLeftColor: 'var(--green)' } : null }, [h('div', { class: 'row' }, [h('div', null, [h('div', { class: 't' }, r.adda_code + (r.component ? ' / ' + r.component : '') + ' · ' + r.qty + ' ' + T('pcs')), h('div', { class: 's' }, r.design_name + (r.colour ? ' · ' + r.colour : '') + ' · ' + r.process_name + ' · ' + r.days + ' ' + T('din'))]), h('div', { style: { flex: '0 0 auto' } }, [r.urgent ? UI.tag(T('Urgent'), 'r') : null, r.work === 'ready' ? UI.tag(T('Taiyaar'), 'g') : null])]),
          h('div', { class: 'acts' }, [r.work !== 'ready' ? h('button', { class: 'btn ghost', onClick: function () { API.cmd('move.ready', { bundle_id: r.bundle_id }).then(done, UI.err); } }, T('Kaam poora')) : null, h('button', { class: 'btn black', onClick: function () { send(r); } }, T('Bheja'))])]));
      });
      if (d.fabric.length) { pg.body.appendChild(UI.sec(T('Kapda (fabric)'))); pg.body.appendChild(h('div', { class: 'card pad0 list' }, d.fabric.map(function (f) { return h('div', { class: 'item' }, [h('div', { class: 'grow' }, [h('div', { class: 't' }, f.lot_code + ' · ' + f.item_name), h('div', { class: 's' }, f.pr_code + ' · ' + f.days + ' ' + T('din') + (f.kind === 'debit' ? ' · ' + T('aapke naam') + (f.pcs_due !== '' ? ' · ' + f.pcs_received + ' ' + T('pcs aaye') + ', ~' + f.pcs_due + ' ' + T('baaki') : '') : ''))]), h('div', { class: 'amt' }, UI.qty(f.qty) + ' ' + f.unit)]); }))); }
    }).catch(function (e) { pg.body.innerHTML = ''; pg.body.appendChild(h('div', { class: 'note red' }, e.message)); });
    function less(r) {
      var q = UI.input('', { type: 'number' }), later = h('input', { type: 'checkbox' });
      var s = UI.sheet(r.adda_code + ' — ' + T('kitne mile?'), h('div', null, [h('div', { class: 'note mb' }, T('Bheje the') + ': ' + r.qty), UI.field(T('Kitne pcs mile'), q), h('label', { class: 'row mb', style: { justifyContent: 'flex-start', gap: '10px' } }, [later, h('span', { style: { flex: '1' } }, T('Baaki baad mein aayenge'))]), UI.btn(T('Save'), 'gold', function () { return API.cmd('move.receive', { handover_id: r.handover_id, qty: UI.num(q.value), final: !later.checked }).then(function (x) { s.close(); done(x); }); })]));
      setTimeout(function () { q.focus(); }, 80);
    }
    function send(r) {
      var q = UI.input(r.qty, { type: 'number' }), to = 'SHOP', box = h('div', { class: 'kbig mb' });
      API.call('kg.targets').then(function (ts) {
        var opts = [['SHOP', '🏬 ' + T('Dukaan')]].concat(ts.map(function (t) { return [t.id, t.name]; })), btns = [];
        opts.forEach(function (o, i) { var b = h('button', { class: 'btn ' + (i === 0 ? 'gold' : 'ghost'), style: { height: '50px' }, onClick: function () { to = o[0]; btns.forEach(function (x) { x.className = 'btn ghost'; }); b.className = 'btn gold'; } }, o[1]); btns.push(b); box.appendChild(b); });
      });
      var s = UI.sheet(r.adda_code + ' — ' + T('kisko bheja?'), h('div', null, [box, UI.field(T('Kitne pcs'), q), UI.btn(T('Bheja'), 'black', function () { return API.cmd('move.dispatch', { bundle_id: r.bundle_id, to_holder: to, qty: UI.num(q.value) }).then(function (x) { s.close(); done(x); }); })]));
    }
    return pg.el;
  };

  Screens.kHisaab = function () {
    var pg = UI.page(T('Mera hisaab'), '', { tab: 'wallet' }); pg.body.appendChild(UI.spinner());
    API.call('statement.get', {}).then(function (st) {
      pg.body.innerHTML = '';
      pg.body.appendChild(h('div', { class: 'card center' }, [h('div', { class: 'xs mute' }, st.payable >= 0 ? T('Aapka bakaya (milna hai)') : T('Aap par bakaya (dena hai)')), h('div', { class: 'xb', style: { fontSize: '32px', color: st.payable >= 0 ? 'var(--green)' : 'var(--red)' } }, UI.money(Math.abs(st.payable))), h('div', { class: 'xs mute' }, T('Kul kaam') + ': ' + st.totals.pcs + ' pcs · ' + UI.money(st.totals.jobwork) + (st.totals.shortage ? ' · ' + T('kami kati') + ' ' + UI.money(st.totals.shortage) : ''))]));
      pg.body.appendChild(UI.sec(T('Len-den')));
      pg.body.appendChild(st.rows.length ? h('div', { class: 'card pad0 list' }, st.rows.slice().reverse().map(function (r) { return h('div', { class: 'item' }, [h('div', { class: 'grow' }, [h('div', { class: 't', style: { whiteSpace: 'normal' } }, r.narration), h('div', { class: 's' }, UI.fdate(r.date))]), h('div', { class: 'amt ' + (r.cr ? 'green' : 'red') }, (r.cr ? '+' : '−') + UI.money(r.cr || r.dr))]); })) : UI.empty(T('Abhi koi len-den nahi')));
    }).catch(function (e) { pg.body.innerHTML = ''; pg.body.appendChild(h('div', { class: 'note red' }, e.message)); });
    return pg.el;
  };
  Screens.kScan = function () {
    var pg = UI.page('QR', T('Parchi / label scan karein'), { tab: 'scan' });
    function open() {
      Screens.scan(function (text) {
        var m = text.match(/[?&]b=([^&]+)/), code = m ? decodeURIComponent(m[1]) : text.trim();
        API.call('adda.get', { bundle_code: code }).then(function (d) {
          var b = d.bundles.filter(function (x) { return String(x.code).toUpperCase() === code.toUpperCase(); })[0] || d.bundles[0], a = d.adda;
          var acts = h('div', { class: 'kbig' });
          if (b.custody === 'transit') acts.appendChild(h('button', { class: 'btn gold', onClick: function () { API.cmd('move.receive', { bundle_id: b.id }).then(function (r) { s.close(); UI.toast(r.message, 'ok'); nav('#/k'); }, UI.err); } }, '✔ ' + b.qty + ' ' + T('mila')));
          else { if (b.work !== 'ready') acts.appendChild(h('button', { class: 'btn ghost', onClick: function () { API.cmd('move.ready', { bundle_id: b.id }).then(function (r) { s.close(); UI.toast(r.message, 'ok'); nav('#/k'); }, UI.err); } }, T('Kaam poora'))); acts.appendChild(h('button', { class: 'btn black', onClick: function () { API.cmd('move.dispatch', { bundle_id: b.id, to_holder: 'SHOP' }).then(function (r) { s.close(); UI.toast(r.message, 'ok'); nav('#/k'); }, UI.err); } }, T('Dukaan bheja'))); }
          var s = UI.sheet(b.code + ' · ' + a.design_name, h('div', null, [h('div', { class: 'note mb' }, b.qty + ' ' + T('pcs') + ' · ' + API.procName(b.process)), acts]));
        }, function () {
          // not with me yet → claim ("seedha mila")
          UI.confirm(code + ' — ' + T('ye maal aapke paas darj nahi hai. "Mujhe mila" darj karein?')).then(function (y) { if (y) API.cmd('move.claim', { bundle_code: code }).then(function (r) { UI.toast(r.message, 'ok'); nav('#/k'); }, UI.err); });
        });
      });
    }
    pg.body.appendChild(h('div', { class: 'kbig' }, [h('button', { class: 'btn gold', onClick: open }, [UI.icon('scan', 22), T('Scan shuru karo')]), h('div', { class: 'note' }, T('Parchi par bana QR camera ke saamne laayein. Maal mila ho to "mila", kaam ho gaya ho to "kaam poora".'))]));
    setTimeout(open, 150);
    return pg.el;
  };
  Screens.kInbox = function () { return Screens.inbox(); };
  Screens.kMore = function () {
    var u = API.state.user, pg = UI.page(T('Aur'), u.name, { tab: 'more' });
    var items = [API.on('parchi') ? h('button', { class: 'btn gold', onClick: function () { Screens.parchiNew(); } }, [UI.icon('camera', 20), T('Parchi bhejo (market se saamaan liya)')]) : null, API.on('parchi') ? h('a', { class: 'btn ghost', href: '#/k/parchi' }, T('Meri parchiyan')) : null, h('button', { class: 'btn ghost', onClick: Screens.langPick }, T('Bhasha') + ': ' + ({ hinglish: 'Hinglish', hi: 'हिंदी', en: 'English' }[API.lang()])), h('a', { class: 'btn ghost', href: '#/password' }, T('PIN badlo')), h('button', { class: 'btn ghost', onClick: function () { API.logout().then(function () { nav('#/login'); }); } }, T('Logout'))];
    pg.body.appendChild(UI.installRow()); pg.body.appendChild(UI.pushRow());
    pg.body.appendChild(h('div', { class: 'kbig' }, items));
    pg.body.appendChild(h('div', { class: 'xs mute center mt' }, API.brand.product + ' · v' + API.cfg.APP_VERSION));
    return pg.el;
  };
  Screens.kParchi = function () {
    var pg = UI.page(T('Meri parchiyan'), '', { back: '#/k/more' }); pg.body.appendChild(UI.spinner());
    API.call('parchi.list', {}).then(function (rows) { pg.body.innerHTML = ''; pg.body.appendChild(rows.length ? h('div', { class: 'card pad0 list' }, rows.map(function (r) { return h('div', { class: 'item' }, [h('div', { class: 'grow' }, [h('div', { class: 't' }, (r.supplier_name || '—') + ' · ' + UI.money(r.amount)), h('div', { class: 's' }, UI.fdate(r.date))]), UI.tag({ pending: T('Maalik dekh rahe'), approved: T('Manzoor'), rejected: T('Namanzoor') }[r.status] || r.status, { pending: 'y', approved: 'g', rejected: 'r' }[r.status])]); })) : UI.empty(T('Koi parchi nahi'))); }).catch(function (e) { pg.body.innerHTML = ''; pg.body.appendChild(h('div', { class: 'note red' }, e.message)); });
    return pg.el;
  };
})();
