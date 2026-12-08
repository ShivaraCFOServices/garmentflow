/* Screens 1 — login, first-run setup, home (control tower), adde, adda detail, quick actions (bheja / mila / PR / cutting / finish / scan). */
window.Screens = {};
(function () {
  var h = UI.h;
  function nav(hash) { if (location.hash === hash) App.render(); else location.hash = hash; }
  function reload() { App.render(); }
  Screens.nav = nav;

  // ---------- login ----------
  Screens.login = function () {
    var b = API.brand, user = h('input', { placeholder: T('Username ya mobile number'), value: API.lastUser(), autocomplete: 'username', autocapitalize: 'none' }), pass = h('input', { type: 'password', placeholder: T('Password / PIN'), autocomplete: 'current-password' });
    var go = UI.btn(T('Login'), 'gold', function () { return API.login(user.value.trim(), pass.value).then(function () { location.hash = API.isKarigar() ? '#/k' : '#/home'; App.render(); }); });
    pass.addEventListener('keydown', function (e) { if (e.key === 'Enter') go.click(); });
    var langs = h('div', { class: 'lang' }, [['hinglish', 'Hinglish'], ['hi', 'हिंदी'], ['en', 'English']].map(function (l) { return h('span', { class: API.lang() === l[0] ? 'on' : '', onClick: function () { API.setLang(l[0]); App.render(); } }, l[1]); }));
    var demo = API.state.demo ? h('div', { class: 'note' }, [h('div', { class: 'b' }, 'DEMO — ' + T('sab data sirf isi browser mein hai')), h('div', { class: 'chips mt' }, (API.cfg.DEMO_LOGINS || []).map(function (d) { return h('button', { class: 'chip', onClick: function () { user.value = d[1]; pass.value = d[2]; go.click(); } }, d[0]); })), h('div', { class: 'xs mute mt' }, [T('Naya data chahiye?') + ' ', h('a', { href: 'javascript:void 0', class: 'blue', onClick: function () { UI.confirm(T('Demo data mita kar naya banayein?')).then(function (y) { if (y) { DemoBackend.reset(); location.reload(); } }); } }, T('Demo reset'))])]) : null;
    return h('div', { class: 'login' }, [h('div', { class: 'hero' }, [h('img', { src: b.logo, alt: '', class: 'brandlogo' }), h('h1', null, b.name), h('div', { class: 'small', style: { color: '#c9cbd6', textAlign: 'center' } }, b.tagline || b.product)]),
      h('div', { class: 'panel' }, [UI.field(T('Username / Mobile'), user), UI.field(T('Password / PIN'), pass), go, langs, UI.installRow(true), demo, h('div', { class: 'xs mute center' }, b.product + ' · v' + API.cfg.APP_VERSION)])]);
  };

  // ---------- first-run setup: bas garment type batao ----------
  Screens.setup = function () {
    var pg = UI.page(T('Shuruaat'), T('Bas ye batao kya banate ho — baaki sab apne-aap'), {}), s = API.state.settings, chosen = {};
    var name = UI.input(s.shop_name), city = UI.input(s.shop_city), list = h('div', { class: 'grid2' });
    API.masters().then(function (m) {
      (m.templates || []).forEach(function (t) {
        var el = h('div', { class: 'gt', onClick: function () { chosen[t.code] = !chosen[t.code]; el.classList.toggle('on', !!chosen[t.code]); } }, [h('div', { class: 'ck' }, UI.icon('check', 16)), h('div', { class: 'grow' }, [h('div', { class: 'b' }, API.lang() === 'hi' ? t.name_hi : t.name), h('div', { class: 'xs mute' }, t.route.split(',').length + ' ' + T('process') + ' · ' + t.unit + (t.components ? ' · ' + t.components.split(',').length + '-pc' : ''))])]);
        list.appendChild(el);
      });
    });
    pg.body.appendChild(h('div', null, [h('div', { class: 'card' }, [UI.field(T('Dukaan / firm ka naam'), name), UI.field(T('Sheher'), city)]), UI.sec(T('Aap kya banate ho? (ek ya zyada chuniye)')), list,
      h('div', { class: 'note mt' }, T('Chunte hi process, size, rate, set ke hisse — sab apne-aap aa jaayenge. Baad mein Settings se kuch bhi badal sakte ho.')),
      h('div', { class: 'mt' }, UI.btn(T('Shuru karein'), 'gold', function () { var codes = Object.keys(chosen).filter(function (k) { return chosen[k]; }); if (!codes.length) throw new Error(T('Kam se kam ek garment type chuniye')); return API.call('setup.apply', { garment_types: codes, settings: { shop_name: name.value.trim(), shop_city: city.value.trim() } }).then(function () { API.invalidateMasters(); return API.refreshMe(); }).then(function () { return API.loadBrand(); }).then(function () { UI.toast(T('Sab taiyaar ✔'), 'ok'); nav('#/home'); }); }))]));
    return pg.el;
  };

  // ---------- home ----------
  function topRight() {
    var bell = h('a', { href: '#/inbox', class: 'iconbtn', 'aria-label': 'Inbox' }, UI.icon('bell'));
    API.call('inbox.list', { limit: 1 }).then(function (r) { if (r.unread) bell.appendChild(h('span', { class: 'badge', style: { position: 'absolute', marginTop: '-18px', marginLeft: '14px' } }, r.unread > 99 ? '99+' : r.unread)); }).catch(function () { });
    return h('div', { style: { display: 'flex' } }, [bell, h('a', { href: '#/more', class: 'iconbtn', 'aria-label': 'Menu' }, UI.icon('more'))]);
  }
  Screens.topRight = topRight;
  Screens.home = function () {
    var pg = UI.page(API.brand.name, T('Control Tower'), { logo: true, tab: 'home', right: topRight() });
    pg.body.appendChild(UI.spinner());
    API.fast('reports.dashboard').then(function (d) {
      var t = d.tiles, tiles = [
        [t.active_adde, T('Active') + ' ' + API.term('Adde'), '', '#/adde'], [t.pcs_out, T('Market mein pcs'), '', '#/adde'],
        [t.overdue, T('Overdue'), t.overdue ? 'warn' : '', '#/adde?flag=overdue'], [t.ready, T('Taiyaar — uthana hai'), t.ready ? 'ok' : '', '#/adde?flag=ready'],
        [t.disputed_pcs, T('Kam mile (dispute) pcs'), t.disputed_pcs ? 'warn' : '', '#/approvals'], [UI.short(t.payable), T('Job-work dena hai'), 'gold', '#/outstanding'],
        API.on('debit_mode') ? [UI.short(t.naam_pe), T('Naam pe fabric'), 'gold', '#/fabric?tab=debit'] : null, API.on('external_fabric') ? [UI.short(t.fabric_out_value), T('Bahar pada fabric'), '', '#/fabric?tab=out'] : null,
        [t.pcs_shop, T('Dukaan par pcs (WIP)'), '', '#/adde?flag=shop'], [t.finished_pcs, T('Finished stock'), '', '#/finished'],
        API.on('sales') ? [UI.short(t.receivable), T('Customer se lena'), '', '#/outstanding'] : null, t.transit ? [t.transit, T('Raaste mein pcs'), '', '#/mila'] : null
      ].filter(Boolean);
      pg.body.innerHTML = '';
      if (d.licence && d.licence.read_only) pg.body.appendChild(h('div', { class: 'note red mb' }, T('Plan khatam ho gaya hai — abhi sirf dekh sakte hain.')));
      if (API.on('sahayak') && Screens.sahayak) pg.body.appendChild(h('a', { class: 'sahayak-bar', href: '#/sahayak' }, [h('div', { class: 'ic' }, UI.icon('send', 20)), h('div', { class: 'grow' }, [h('div', { class: 't' }, T('Sahayak')), h('div', { class: 's' }, T('likho, bolo ya photo bhejo — entry taiyaar'))]), UI.icon('chev', 18)]));
      pg.body.appendChild(h('div', { class: 'tiles4' }, tiles.map(function (x) { return h('a', { class: 'st ' + x[2], href: x[3] }, [h('div', { class: 'v' }, String(x[0])), h('div', { class: 'k' }, x[1])]); })));
      pg.body.appendChild(UI.sec(T('Dhyaan do'), d.attention.length ? UI.tag(String(d.attention.length), 'r') : null));
      pg.body.appendChild(d.attention.length ? h('div', { class: 'card pad0 list' }, d.attention.slice(0, 12).map(function (a) { return h('a', { class: 'item click', href: a.link }, [h('div', { class: 'grow' }, [h('div', { class: 't' }, a.title), h('div', { class: 's' }, a.sub)]), UI.tag({ dispute: T('Dispute'), stale: T('Chup'), parchi: T('Parchi'), sample: T('Sample'), overdue: T('Late'), transit: T('Raasta'), rate: T('Rate'), unverified: '?', debit: T('Due') }[a.kind] || a.kind, a.sev >= 3 ? 'r' : (a.sev === 2 ? 'y' : 'k'))]); })) : h('div', { class: 'note green' }, T('Sab theek chal raha hai ✔')));
      if (d.by_process.length) { var mx = Math.max.apply(null, d.by_process.map(function (p) { return p.pcs; })); pg.body.appendChild(UI.sec(T('Kis kaam mein kitne pcs'))); pg.body.appendChild(h('div', { class: 'card' }, d.by_process.map(function (p) { return h('a', { class: 'barrow', href: '#/adde?process=' + p.code }, [h('span', { class: 'nm' }, API.procName(p.code)), h('span', { class: 'br' }, h('i', { style: { width: Math.max(4, Math.round(p.pcs * 100 / mx)) + '%' } })), h('span', { class: 'n' }, String(p.pcs))]); }))); }
      if (d.by_holder.length) { var mh = d.by_holder[0].pcs || 1; pg.body.appendChild(UI.sec(T('Kiske paas kitna'))); pg.body.appendChild(h('div', { class: 'card' }, d.by_holder.map(function (p) { return h('a', { class: 'barrow', href: '#/karigar/' + p.id }, [h('span', { class: 'nm' }, p.name), h('span', { class: 'br' }, h('i', { style: { width: Math.max(4, Math.round(p.pcs * 100 / mh)) + '%' } })), h('span', { class: 'n' }, String(p.pcs))]); }))); }
    }).catch(function (e) { pg.body.innerHTML = ''; pg.body.appendChild(h('div', { class: 'note red' }, e.message)); });
    return pg.el;
  };

  // ---------- adde ----------
  function badges(a) {
    var out = [];
    if (a.urgent && a.status !== 'closed') out.push(UI.tag(T('Urgent'), 'r'));
    if (a.disputed) out.push(UI.tag(a.disputed + ' ' + T('kam'), 'r'));
    if (a.overdue) out.push(UI.tag(T('Late'), 'y'));
    if ((a.bundles || []).some(function (b) { return b.stale; })) out.push(UI.tag(T('Chup'), 'k'));
    if (a.issue_mode === 'debit') out.push(UI.tag(T('Naam pe'), 'p'));
    if (a.status === 'closed') out.push(UI.tag(T('Band'), 'g'));
    return out;
  }
  function whereLine(b) { return (b.component ? b.component + ' · ' : '') + b.qty + ' · ' + (b.custody === 'transit' ? '→ ' : '') + b.holder_name + (b.holder_id !== 'SHOP' || b.custody === 'transit' ? ' · ' + API.procName(b.process) : '') + (b.custody === 'transit' ? ' (' + T('raaste mein') + ')' : (b.work === 'ready' && b.holder_id !== 'SHOP' ? ' ✔' : '')) + ' · ' + b.days + T('d'); }
  Screens.adde = function (p) {
    var pg = UI.page(API.term('Adde'), T('Kahan hai kya'), { tab: 'box', right: topRight() }), flag = p.flag || '', q = h('input', { placeholder: T('Number, design, karigar, colour…'), value: p.q || '' }), list = h('div');
    var scanBtn = API.on('qr') ? h('button', { class: 'scan', 'aria-label': 'Scan', onClick: function () { Screens.scan(); } }, UI.icon('scan')) : null;
    var flags = [['', T('Sab')], ['urgent', T('Urgent')], ['ready', T('Taiyaar')], ['disputed', T('Dispute')], ['stale', T('Chup')], ['overdue', T('Late')], ['shop', T('Dukaan par')], ['closed', T('Band')]];
    function load() {
      list.innerHTML = ''; list.appendChild(UI.spinner());
      var prm = { q: q.value.trim(), process: p.process || '', holder_id: p.holder_id || '' }; if (flag === 'closed') prm.status = 'closed'; else prm.flag = flag;
      (prm.q ? API.call : API.fast)('adda.list', prm).then(function (rows) {
        list.innerHTML = '';
        if (!rows.length) return list.appendChild(UI.empty(T('Koi adda nahi mila') + (flag || q.value ? '' : ' — ' + T('+ dabakar "Fabric diya" se shuru karein'))));
        rows.forEach(function (a) {
          list.appendChild(h('a', { class: 'acard', href: '#/adda/' + a.id }, [a.photo ? h('img', { class: 'ph', src: a.photo, alt: '' }) : h('div', { class: 'ph' }, a.code.replace(/\D/g, '')), h('div', { class: 'grow' }, [h('div', { class: 't' }, a.code + ' · ' + a.design_name), h('div', { class: 's' }, (a.colour ? a.colour + ' · ' : '') + a.sets + ' ' + T('pcs') + ' · ' + a.days + ' ' + T('din')), a.bundles.slice(0, 4).map(function (b) { return h('div', { class: 'bl' }, [h('span', null, whereLine(b))]); }), a.bundles.length > 4 ? h('div', { class: 'xs mute' }, '+' + (a.bundles.length - 4) + ' ' + T('aur')) : null, h('div', { class: 'tags' }, badges(a))])]));
        });
      }).catch(function (e) { list.innerHTML = ''; list.appendChild(h('div', { class: 'note red' }, e.message)); });
    }
    var tmr; q.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(load, 350); });
    pg.body.appendChild(h('div', null, [h('div', { class: 'search mb' }, [UI.icon('search'), q, scanBtn]), p.process ? h('div', { class: 'note mb' }, [T('Process') + ': ' + API.procName(p.process) + ' ', h('a', { href: '#/adde', class: 'blue' }, '✕')]) : null, UI.chips(flags, flag, function (v) { flag = v; load(); }), h('div', { class: 'mt' }, list)]));
    load();
    return pg.el;
  };

  Screens.adda = function (p, rest) {
    var id = rest[0], pg = UI.page(API.term('Adda'), '', { back: '#/adde' });
    pg.body.appendChild(UI.spinner());
    API.call('adda.get', { id: id }).then(function (d) {
      var a = d.adda, live = d.bundles.filter(function (b) { return b.status === 'active' && b.qty > 0; }), atShop = live.filter(function (b) { return b.holder_id === 'SHOP' && b.custody === 'at'; });
      pg.el.querySelector('.title').textContent = a.code + ' · ' + a.design_name; pg.el.querySelector('.grow').appendChild(h('div', { class: 'sub' }, (a.colour ? a.colour + ' · ' : '') + a.sets + ' ' + T('pcs') + ' · ' + UI.fdate(a.date)));
      pg.body.innerHTML = '';
      var sizes = a.size_json ? JSON.parse(a.size_json) : null;
      pg.body.appendChild(h('div', { class: 'card' }, [d.photo ? h('img', { class: 'photo mb', src: d.photo, alt: '' }) : null, h('div', { class: 'tags mb' }, badges(Object.assign({ bundles: live, disputed: d.shortages.filter(function (s) { return s.status === 'open'; }).reduce(function (s, x) { return s + Number(x.qty); }, 0) }, a))),
        UI.kv(T('Kate the'), a.sets + ' ' + T('pcs') + (a.components ? ' (' + a.components + ')' : '')), sizes ? UI.kv(T('Size'), Object.keys(sizes).map(function (k) { return k + ':' + sizes[k]; }).join('  ')) : null, UI.kv(T('Finished'), (Number(a.finished_a) + Number(a.finished_b)) + (Number(a.finished_b) ? ' (B: ' + a.finished_b + ')' : '')), Number(a.lost) ? UI.kv(T('Kam / kharab'), a.lost, 'red') : null, a.required_by ? UI.kv(T('Kab tak chahiye'), UI.fdate(a.required_by)) : null, d.pr ? UI.kv('PR', h('a', { href: '#/pr/' + d.pr.id, class: 'blue' }, d.pr.code + ' · ' + d.pr.holder_name)) : null, d.cutting && Number(d.cutting.avg_actual) ? UI.kv(T('Fabric average'), d.cutting.avg_actual + ' (' + T('std') + ' ' + d.cutting.avg_std + ')', Number(d.cutting.excess_qty) > 0 ? 'red' : 'green') : null, a.notes ? h('div', { class: 'xs mute mt' }, a.notes) : null]));
      // bundles
      pg.body.appendChild(UI.sec(T('Abhi kahan hai')));
      if (!live.length) pg.body.appendChild(h('div', { class: 'note green' }, T('Koi pcs baaki nahi')));
      live.forEach(function (b) {
        var acts = [];
        if (a.status !== 'closed') {
          if (b.custody === 'transit') acts.push(h('button', { class: 'btn gold sm', onClick: function () { Screens.mila({ bundle_id: b.id }); } }, T('Mila')));
          else { acts.push(h('button', { class: 'btn black sm', onClick: function () { Screens.bheja(b, a); } }, T('Bheja'))); if (b.holder_id !== 'SHOP' && b.work !== 'ready') acts.push(h('button', { class: 'btn ghost sm', onClick: function () { API.cmd('move.ready', { bundle_id: b.id }).then(function (r) { UI.toast(r.message, 'ok'); reload(); }, UI.err); } }, T('Kaam poora'))); if (b.qty > 1) acts.push(h('button', { class: 'btn ghost sm', onClick: function () { Screens.split(b); } }, T('Split'))); }
        }
        pg.body.appendChild(h('div', { class: 'line', style: { borderLeftColor: b.custody === 'transit' ? 'var(--gold)' : (b.holder_id === 'SHOP' ? 'var(--green)' : 'var(--blue)') } }, [h('div', { class: 'row' }, [h('div', null, [h('div', { class: 'b' }, b.code), h('div', { class: 'small mute' }, whereLine(b))]), h('div', { style: { flex: '0 0 auto' } }, [b.stale ? UI.tag(T('Chup'), 'k') : null, b.work === 'ready' && b.holder_id !== 'SHOP' ? UI.tag(T('Taiyaar'), 'g') : null])]), acts.length ? h('div', { class: 'row', style: { flexWrap: 'wrap' } }, acts) : null]));
      });
      if (atShop.length && a.status !== 'closed') pg.body.appendChild(UI.btn(T('Finished stock mein lo'), 'gold', function () { Screens.finish(a, atShop); }, 'check'));
      // actions
      var acts2 = [];
      if (a.status !== 'closed') {
        if (API.on('urgent') && live.some(function (b) { return b.holder_id !== 'SHOP'; })) acts2.push(h('button', { class: 'btn red sm', onClick: function () { Screens.urgent(a); } }, T('Urgent maango')));
        if (API.on('qr')) acts2.push(h('button', { class: 'btn ghost sm', onClick: function () { Print.labels({ adda_id: a.id }); } }, [UI.icon('print', 16), T('QR label')]));
        if (live.length > 1) acts2.push(h('button', { class: 'btn ghost sm', onClick: function () { Screens.merge(live); } }, T('Milao (merge)')));
        if (API.can('approve')) acts2.push(h('button', { class: 'btn ghost sm', onClick: function () { API.call('adda.close', { id: a.id }).then(function () { UI.toast(T('Band ho gaya')); reload(); }, UI.err); } }, T('Band karo')));
      } else if (API.can('approve') && !d.archived) acts2.push(h('button', { class: 'btn ghost sm', onClick: function () { API.call('adda.close', { id: a.id, reopen: true }).then(reload, UI.err); } }, T('Dobara kholo')));
      if (API.on('whatsapp_share')) acts2.push(h('button', { class: 'btn ghost sm', onClick: function () { UI.waShare(a.code + ' · ' + a.design_name + (a.colour ? ' · ' + a.colour : '') + '\n' + live.map(whereLine).join('\n')); } }, [UI.icon('wa', 16), 'WhatsApp']));
      pg.body.appendChild(h('div', { class: 'row mt acts2' }, acts2));
      // shortages
      if (d.shortages.length) { pg.body.appendChild(UI.sec(T('Kami (shortage)'))); pg.body.appendChild(h('div', { class: 'card pad0 list' }, d.shortages.map(function (s) { return h('a', { class: 'item click', href: '#/approvals' }, [h('div', { class: 'grow' }, [h('div', { class: 't' }, s.qty + ' ' + T('pcs') + ' · ' + s.sender_name + ' → ' + s.receiver_name), h('div', { class: 's' }, Screens.shortStatus(s))]), s.amount ? h('div', { class: 'amt' }, UI.money(s.amount)) : null]); }))); }
      // timeline
      pg.body.appendChild(UI.sec(T('Safar (kab, kisne)')));
      var tl = h('div', { class: 'tl' });
      if (d.cutting) tl.appendChild(h('div', { class: 'ev' }, [h('b', null, T('Cutting')), ' · ' + a.sets + ' ' + T('pcs') + (Number(d.cutting.fabric_used) ? ' · ' + d.cutting.fabric_used + ' ' + T('fabric') : ''), h('div', { class: 'xs mute' }, UI.fdate(a.date))]));
      var viaIcon = { app: '📱', assisted: '📝', karigar: '👷', telegram: '✈️', qr: '🔳', unverified: '❓' };
      d.handovers.forEach(function (x) {
        var cls = x.status === 'void' ? 'vd' : (x.status === 'disputed' ? 'dis' : (x.status === 'transit' ? 'tr' : ''));
        tl.appendChild(h('div', { class: 'ev ' + cls }, [h('div', null, [h('b', null, x.from_name + ' → ' + x.to_name), ' · ' + x.qty_sent + (x.status !== 'transit' && x.status !== 'void' && Number(x.qty_received) !== Number(x.qty_sent) ? ' → ' + x.qty_received + ' ' + T('mile') : '') + (x.status === 'transit' ? ' · ' + T('raaste mein') : '')]), h('div', { class: 'xs mute' }, x.code + ' · ' + UI.fdt(x.sent_at) + ' · ' + T('bheja') + ' ' + (viaIcon[x.sent_via] || '') + ' ' + x.sent_by + (x.recv_at ? ' · ' + T('mila') + ' ' + (viaIcon[x.recv_via] || '') + ' ' + x.recv_by : '') + (x.challan_no ? ' · ' + x.challan_no : '') + (x.process && x.process !== 'shop' ? ' · ' + API.procName(x.process) : '')),
          h('div', { class: 'row mt', style: { justifyContent: 'flex-start' } }, [x.status !== 'void' ? h('a', { href: 'javascript:void 0', class: 'xs blue', style: { flex: '0 0 auto' }, onClick: function () { Print.challan(x, a); } }, T('Parchi / challan print')) : null, (x.status !== 'void' && DocActions.has('doc_cancel') && !d.archived) ? h('a', { href: 'javascript:void 0', class: 'xs red', style: { flex: '0 0 auto' }, onClick: function () { UI.prompt(T('Entry cancel'), T('Kaaran')).then(function (r) { if (r === null) return; API.cmd('move.void', { id: x.id, reason: r }).then(function () { UI.toast(T('Cancel ho gayi')); reload(); }, UI.err); }); } }, T('Cancel')) : null])]));
      });
      pg.body.appendChild(tl);
      // costing
      if (d.costing && API.can('reports')) { var c = d.costing; pg.body.appendChild(UI.sec(T('Costing (abhi tak)'))); pg.body.appendChild(h('div', { class: 'card' }, [UI.kv(T('Fabric'), UI.money(c.fabric) + ' · ' + UI.money(c.fabric_per_pc) + '/pc'), Object.keys(c.jobwork_by_process).map(function (k) { return UI.kv(API.procName(k), UI.money(c.jobwork_by_process[k])); }), c.parchi ? UI.kv(T('Parchi / saamaan'), UI.money(c.parchi)) : null, c.overhead ? UI.kv(T('Overhead'), UI.money(c.overhead)) : null, UI.kv(T('Kul'), UI.money(c.total)), UI.kv(T('Per pc') + ' (' + c.good_pcs + ')', UI.money(c.cost_per_pc), 'goldc'), c.loss_value ? UI.kv(T('Kami ka nuksaan (alag)'), UI.money(c.loss_value), 'red') : null, c.margin_pct !== '' ? UI.kv(T('Margin') + ' @' + UI.money(c.sale_price), c.margin_pct + '%', c.margin_pct >= 0 ? 'green' : 'red') : null])); }
    }).catch(function (e) { pg.body.innerHTML = ''; pg.body.appendChild(h('div', { class: 'note red' }, e.message)); });
    return pg.el;
  };
  Screens.shortStatus = function (s) { return ({ open: T('Faisla baaki'), physical_done: T('Zimmedaar') + ': ' + s.responsible_name + ' — ' + T('paisa tay karein'), charged: s.responsible_name + ' ' + T('ke naam') + (s.objection === 'no' ? ' — ' + T('aapatti hai') : ''), waived: s.decision === 'debit_mode' ? T('Naam-pe: fabricator ki apni') : T('Maaf / kisi ka dosh nahi'), reversed: T('Mil gaye / theek ho gaya'), void: T('Cancel') })[s.status] || s.status; };

  // ---------- quick action sheet ----------
  Screens.quick = function () {
    var items = [['send', T('Bheja'), function () { Screens.bheja(); }, 'g'], ['inbox', T('Mila'), function () { Screens.mila(); }, 'g'], API.can('fabric') ? ['roll', T('Fabric diya (PR)'), function () { Screens.prNew(); }] : null, ['cut', T('Cutting / ginti'), function () { Screens.cutting(); }],
      API.on('qr') ? ['scan', T('Scan QR'), function () { Screens.scan(); }] : null, API.on('parchi') ? ['file', T('Parchi'), function () { Screens.parchiNew(); }] : null, API.can('purchase') ? ['box', T('Fabric kharida'), function () { nav('#/purchase'); }] : null, API.can('money') ? ['wallet', T('Payment'), function () { Screens.pay(); }] : null, (API.on('sales') && API.can('sale')) ? ['tag', T('Bill banao'), function () { nav('#/sale'); }] : null].filter(Boolean);
    var s = UI.sheet(T('Kya karna hai?'), h('div', { class: 'qgrid' }, items.map(function (it) { return h('button', { class: 'qbtn ' + (it[3] || ''), onClick: function () { s.close(); it[2](); } }, [h('span', { class: 'ic' }, UI.icon(it[0], 24)), it[1]]); })));
  };

  function bundleItems() {
    return API.call('adda.list', { no_photo: true }).then(function (rows) {
      var out = []; rows.forEach(function (a) { a.bundles.forEach(function (b) { if (b.custody === 'at') out.push({ id: b.id, title: b.code + ' · ' + a.design_name, sub: b.qty + ' ' + T('pcs') + ' · ' + b.holder_name + (a.colour ? ' · ' + a.colour : ''), right: String(b.qty), b: b, a: a }); }); });
      return out;
    });
  }
  function holderItems(excludeId) {
    return Promise.all([API.call('reports.karigars'), API.masters()]).then(function (r) {
      var out = excludeId === 'SHOP' ? [] : [{ id: 'SHOP', title: '🏬 ' + T('Dukaan (wapas aaya)'), sub: '' }];
      r[0].forEach(function (k) { if (k.id !== excludeId) out.push({ id: k.id, title: k.name, sub: (k.processes ? k.processes.split(',').map(API.procName).join(', ') + ' · ' : '') + k.pcs + ' ' + T('pcs pade') + (k.score !== '' ? ' · ⭐' + k.score : ''), k: k }); });
      return out;
    });
  }
  function newKarigar(name) { return Quick.party('Karigar')(name); }

  // ---------- BHEJA ----------
  Screens.bheja = function (bundle, adda) {
    var cur = bundle ? { id: bundle.id, title: bundle.code + (adda ? ' · ' + adda.design_name : ''), sub: bundle.qty + ' ' + T('pcs') + ' · ' + bundle.holder_name, b: bundle } : null;
    var qty = UI.input(bundle ? bundle.qty : '', { type: 'number' }), both = h('input', { type: 'checkbox' }), procSel = h('select', null, [h('option', { value: '' }, T('Apne-aap (agla kaam)'))]);
    API.masters().then(function (m) { m.processes.forEach(function (p) { if (p.code !== 'cutting') procSel.appendChild(h('option', { value: p.code }, API.procName(p.code))); }); });
    var toF = UI.pickField(T('Kisko bheja?'), T('Karigar / dukaan chuniye'), function () { return holderItems(bF.get() ? bF.get().b.holder_id : ''); }, { create: Quick.can('Karigar'), onCreate: newKarigar, onChange: function (it) { both.checked = !!(it && it.id === 'SHOP'); procRow.style.display = it && it.id !== 'SHOP' ? '' : 'none'; } });
    var bF = UI.pickField(API.term('Adda') + ' / bundle', T('Kaunsa maal?'), bundleItems, { value: cur, onChange: function (it) { if (it) qty.value = it.b.qty; } });
    var procRow = UI.field(T('Kis kaam ke liye'), procSel), note = UI.input('', { ph: T('Note (optional)') });
    var rateIn = UI.input('', { type: 'number', ph: T('khaali = rate card wala') }), rateRow = API.can('rates') ? UI.field(T('Is adde ka rate ₹ / pc (sirf is baar alag ho to)'), rateIn) : null;
    var s = UI.sheet(T('Bheja'), h('div', null, [bF, toF, UI.field(T('Kitne pcs'), qty), procRow, rateRow, h('label', { class: 'row mb', style: { justifyContent: 'flex-start', gap: '10px' } }, [both, h('span', { style: { flex: '1' } }, T('Maal pahunch bhi gaya (dono taraf ki entry abhi)'))]), UI.field('', note),
      UI.btn(T('Save'), 'gold', function () {
        var b = bF.get(), to = toF.get(); if (!b) throw new Error(T('Maal chuniye')); if (!to) throw new Error(T('Kisko bheja — chuniye'));
        return API.cmd('move.dispatch', { bundle_id: b.id, to_holder: to.id, qty: UI.num(qty.value), process: procSel.value, received_too: both.checked, notes: note.value, rate: rateRow && to.id !== 'SHOP' && UI.num(rateIn.value) > 0 ? UI.num(rateIn.value) : undefined }).then(function (r) {
          s.close(); if (rateRow && UI.num(rateIn.value) > 0) API.invalidateMasters(); if (r.queued) { UI.toast(r.message); return; }
          var hd = r.handover, text = (API.brand.name + '\n' + r.adda_code + ' · ' + r.design_name + '\n' + hd.qty_sent + ' pcs → ' + hd.to_name + (hd.process && hd.process !== 'shop' ? ' (' + API.procName(hd.process) + ')' : '') + '\n' + hd.code + (hd.challan_no ? ' · ' + hd.challan_no : ''));
          var rs = UI.sheet('✔ ' + T('Darj ho gaya'), h('div', null, [h('div', { class: 'note green mb' }, r.message + (r.received ? ' · ' + T('mil bhi gaya') : '')), h('div', { class: 'row' }, [h('button', { class: 'btn ghost', onClick: function () { Print.challan(hd, { code: r.adda_code, design_name: r.design_name }); } }, [UI.icon('print', 18), T('Parchi')]), API.on('whatsapp_share') ? h('button', { class: 'btn ghost', onClick: function () { var pt = API.state.masters && API.state.masters.partyById[hd.to_holder]; UI.waShare(text, pt && pt.mobile); } }, [UI.icon('wa', 18), 'WhatsApp']) : null]), h('div', { class: 'mt' }, h('button', { class: 'btn gold', onClick: function () { rs.close(); } }, 'OK'))]), { onClose: reload });
        });
      })]));
    procRow.style.display = 'none';
  };

  // ---------- MILA ----------
  Screens.mila = function (pre) {
    var box = h('div', null, UI.spinner()), s = UI.sheet(T('Mila'), box);
    API.call('move.transit').then(function (rows) {
      box.innerHTML = '';
      var mine = pre && pre.bundle_id ? rows.filter(function (r) { return r.bundle_id === pre.bundle_id; }) : rows;
      if (!mine.length) { box.appendChild(UI.empty(T('Abhi koi maal raaste mein nahi hai. Bina "Bheja" ke maal aaya ho to pehle "Bheja" mein "pahunch bhi gaya" tick karein.'))); return; }
      if (mine.length === 1) return form(mine[0]);
      box.appendChild(h('div', { class: 'card pad0 list' }, mine.map(function (r) { return h('div', { class: 'item click', onClick: function () { form(r); } }, [h('div', { class: 'grow' }, [h('div', { class: 't' }, r.adda_code + ' · ' + r.design_name), h('div', { class: 's' }, r.from_name + ' → ' + r.to_name + ' · ' + UI.fdate(r.date) + (r.days >= 2 ? ' · ' + r.days + ' ' + T('din') : ''))]), h('div', { class: 'amt' }, String(r.qty_sent))]); })));
      function form(r) {
        var qty = UI.input(r.qty_sent, { type: 'number' }), rej = UI.input('', { type: 'number', ph: '0' }), rew = UI.input('', { type: 'number', ph: '0' }), later = h('input', { type: 'checkbox' }), lateRow = h('label', { class: 'row mb', style: { justifyContent: 'flex-start', gap: '10px', display: 'none' } }, [later, h('span', { style: { flex: '1' } }, T('Baaki baad mein aayenge (abhi kami mat likho)'))]), warn = h('div', { class: 'note red mb', style: { display: 'none' } });
        qty.addEventListener('input', function () { var short = Number(r.qty_sent) - UI.num(qty.value); lateRow.style.display = short > 0 ? 'flex' : 'none'; warn.style.display = short > 0 ? '' : 'none'; warn.textContent = short + ' ' + T('pcs kam — maalik ke paas faisle ke liye jaayega'); });
        box.innerHTML = '';
        box.appendChild(h('div', null, [h('div', { class: 'card mb' }, [h('div', { class: 'b' }, r.adda_code + ' · ' + r.design_name), h('div', { class: 'small mute' }, r.from_name + ' → ' + r.to_name + ' · ' + T('bheje') + ' ' + r.qty_sent + ' · ' + r.code)]), UI.field(T('Kitne mile'), qty), warn, lateRow, h('div', { class: 'grid2' }, [UI.field(T('Reject / B-grade'), rej), UI.field(T('Alter (rework)'), rew)]),
          UI.btn(T('Save'), 'gold', function () { return API.cmd('move.receive', { handover_id: r.id, qty: UI.num(qty.value), reject: UI.num(rej.value), rework: UI.num(rew.value), final: !later.checked }).then(function (x) { s.close(); UI.toast(x.message || T('Darj ho gaya'), x.shortage ? '' : 'ok'); reload(); }); })]));
      }
    }).catch(function (e) { box.innerHTML = ''; box.appendChild(h('div', { class: 'note red' }, e.message)); });
  };

  // ---------- split / merge / urgent / finish ----------
  Screens.split = function (b) {
    var inp = UI.input('', { ph: '80, 70, 50' });
    var s = UI.sheet(T('Bundle todna') + ' — ' + b.code, h('div', null, [h('div', { class: 'note mb' }, T('Kul') + ' ' + b.qty + ' ' + T('pcs. Tukde comma se likhein, total barabar hona chahiye.')), UI.field(T('Tukde'), inp), UI.btn(T('Split'), 'gold', function () { var parts = inp.value.split(/[,\s+]+/).map(UI.num).filter(function (x) { return x > 0; }); return API.call('bundle.split', { bundle_id: b.id, parts: parts }).then(function () { s.close(); UI.toast(T('Ho gaya'), 'ok'); reload(); }); })]));
  };
  Screens.merge = function (live) {
    var sel = {}, s = UI.sheet(T('Bundle milana'), h('div', null, [h('div', { class: 'card pad0 list mb' }, live.filter(function (b) { return b.custody === 'at'; }).map(function (b) { var cb = h('input', { type: 'checkbox', onChange: function () { sel[b.id] = cb.checked; } }); return h('label', { class: 'item' }, [cb, h('div', { class: 'grow' }, [h('div', { class: 't' }, b.code + ' · ' + b.qty), h('div', { class: 's' }, b.holder_name + ' · ' + API.procName(b.process))])]); })), UI.btn(T('Milao'), 'gold', function () { return API.call('bundle.merge', { bundle_ids: Object.keys(sel).filter(function (k) { return sel[k]; }) }).then(function () { s.close(); reload(); }); })]));
  };
  Screens.urgent = function (a) {
    var qty = UI.input('', { type: 'number', ph: T('Sab') }), dt = h('input', { type: 'date', value: a.required_by || '' });
    var s = UI.sheet(T('Urgent maango') + ' — ' + a.code, h('div', null, [UI.field(T('Kitne pcs'), qty), UI.field(T('Kab tak'), dt), h('div', { class: 'note mb' }, T('Jis karigar ke paas maal hai use turant sandesh jaayega — wo "ho jaayega / time lagega" bolega.')), UI.btn(T('Bhejo'), 'gold', function () { return API.call('request.create', { adda_id: a.id, qty: UI.num(qty.value), required_by: dt.value }).then(function () { s.close(); UI.toast(T('Bhej diya'), 'ok'); reload(); }); })]));
  };
  Screens.finish = function (a, atShop) {
    var comps = a.components ? a.components.split(',') : [''], avail = Math.min.apply(null, comps.map(function (c) { return atShop.filter(function (b) { return (b.component || '') === c; }).reduce(function (s, b) { return s + Number(b.qty); }, 0); }));
    var qa = UI.input(avail, { type: 'number' }), qb = UI.input('', { type: 'number', ph: '0' }), sizes = a.size_json ? JSON.parse(a.size_json) : null, szIn = {}, szBox = null;
    if (sizes && API.on('size_wise')) szBox = h('div', { class: 'sizes mb' }, Object.keys(sizes).map(function (k) { szIn[k] = UI.input('', { type: 'number', ph: String(sizes[k]) }); return h('div', { class: 'sz' }, [h('label', null, k), szIn[k]]); }));
    var s = UI.sheet(T('Finished stock mein lo') + ' — ' + a.code, h('div', null, [h('div', { class: 'note mb' }, T('Dukaan par') + ' ' + avail + ' ' + (comps.length > 1 ? T('poore set') : T('pcs')) + ' ' + T('hain')), h('div', { class: 'grid2' }, [UI.field(T('A-grade (sahi)'), qa), UI.field(T('B-grade (reject)'), qb)]), szBox ? h('div', null, [h('label', { class: 'lbl' }, T('Size-wise A-grade (optional)')), szBox]) : null,
      UI.btn(T('Save'), 'gold', function () { var sj = null; if (szBox) { var any = false; sj = {}; Object.keys(szIn).forEach(function (k) { var v = UI.num(szIn[k].value); if (v) { sj[k] = v; any = true; } }); if (!any) sj = null; } return API.call('finish.create', { adda_id: a.id, qty_a: UI.num(qa.value), qty_b: UI.num(qb.value), size_json: sj }).then(function () { s.close(); UI.toast(T('Finished mein aa gaya'), 'ok'); reload(); }); })]));
  };

  // ---------- Naya PR (fabric diya) ----------
  Screens.prNew = function (opt) {
    opt = opt || {};
    var m = API.state.masters, st = API.state.settings, mode = st.default_issue_mode || 'custody', lotRate = 0, unit = '';
    var qty = UI.input('', { type: 'number' }), dq = UI.input('', { type: 'number' }), dr = UI.input('', { type: 'number' }), exp = UI.input('', { type: 'number', ph: T('pata nahi') }), smp = h('input', { type: 'checkbox' }), notes = UI.input('', { ph: T('Note (optional)') });
    var settle = UI.select([['jobwork_rate', T('Job-work rate (per pc)')], ['net_rate', T('Net rate (fabric kaat ke)')]], st.debit_settle_basis || 'jobwork_rate');
    var gtSel = UI.select([['', T('— baad mein —')]].concat(m.garment_types.map(function (g) { return [g.code, API.lang() === 'hi' ? g.name_hi : g.name]; })), m.garment_types.length === 1 ? m.garment_types[0].code : '');
    var debitBox = h('div', { class: 'card mb', style: { borderColor: 'var(--gold)', background: 'var(--gold-t)', display: 'none' } }, [h('div', { class: 'grid2' }, [UI.field(T('Naam pe kitna chadhega'), dq), UI.field(T('Rate'), dr)]), UI.field(T('Pcs aane par hisaab'), settle), h('div', { class: 'xs', id: 'dsum' })]);
    function upd() { var q = UI.num(qty.value), up = Number(st.debit_uplift_pct || 0); if (!dq._touched) dq.value = q ? Math.round(q * (1 + up / 100) * 100) / 100 : ''; if (!dr._touched && lotRate) dr.value = lotRate; var el = debitBox.querySelector('#dsum'); el.textContent = UI.num(dq.value) && UI.num(dr.value) ? UI.num(dq.value) + ' ' + unit + ' × ' + UI.money(UI.num(dr.value)) + ' = ' + UI.money(UI.num(dq.value) * UI.num(dr.value)) + ' ' + T('karigar ke khaate mein chadhega') : ''; }
    dq.addEventListener('input', function () { dq._touched = true; upd(); }); dr.addEventListener('input', function () { dr._touched = true; upd(); }); qty.addEventListener('input', upd);
    var modeSeg = UI.seg([['custody', T('Apna maal')], ['debit', T('Naam pe')]], mode, function (v) { mode = v; debitBox.style.display = v === 'debit' ? '' : 'none'; upd(); }), modeRow = UI.field(T('Kaise diya'), modeSeg);
    var lotF = UI.pickField(T('Kaunsa fabric'), T('Godown se lot chuniye'), function () { return API.call('fabric.overview').then(function (ov) { return ov.godown.map(function (l) { return { id: l.lot_id, title: l.lot_code + ' · ' + l.item_name + (l.shade ? ' · ' + l.shade : ''), sub: UI.qty(l.qty) + ' ' + l.unit + ' · ' + UI.money(l.rate) + '/' + l.unit, l: l }; }); }); }, { empty: T('Godown mein fabric nahi hai — pehle "Fabric kharida" karein'), onChange: function (it) { if (it) { lotRate = it.l.rate; unit = it.l.unit; qtyF.querySelector('.lbl').textContent = T('Kitna') + ' (' + unit + ')'; upd(); } } });
    var toF = UI.pickField(T('Kisko diya'), T('Chuniye'), function () { return holderItems('').then(function (rows) { rows[0] = { id: 'SHOP', title: '🏬 ' + T('Apne yahan (in-house cutting)'), sub: '' }; return rows; }); }, { create: Quick.can('Karigar'), onCreate: newKarigar, value: opt.to || null, onChange: function (it) { var isShop = !it || it.id === 'SHOP'; modeRow.style.display = (!isShop && API.on('debit_mode')) ? '' : 'none'; if (isShop) { mode = 'custody'; debitBox.style.display = 'none'; } else if (it.k && it.k.issue_mode) { mode = it.k.issue_mode; Array.prototype.forEach.call(modeSeg.children, function (c, i) { c.className = (i === (mode === 'debit' ? 1 : 0)) ? 'on' : ''; }); debitBox.style.display = mode === 'debit' && API.on('debit_mode') ? '' : 'none'; } } });
    var qtyF = UI.field(T('Kitna'), qty), dsg = UI.pickField(T('Design (pata ho to)'), T('— baad mein —'), function () { return Promise.resolve(m.designs.map(function (d) { return { id: d.id, title: d.code + ' · ' + d.name, sub: d.garment_type }; })); }, { create: Quick.can('design'), onCreate: Quick.design() });
    modeRow.style.display = 'none';
    var s = UI.sheet(T('Fabric diya (naya PR)'), h('div', null, [lotF, qtyF, toF, modeRow, debitBox, UI.field(T('Kya banega'), gtSel), dsg, UI.field(T('Kitne pcs banne chahiye'), exp), API.on('sampling') ? h('label', { class: 'row mb', style: { justifyContent: 'flex-start', gap: '10px' } }, [smp, h('span', { style: { flex: '1' } }, T('Pehle sample banega'))]) : null, UI.field('', notes),
      UI.btn(T('Save'), 'gold', function () {
        var lot = lotF.get(), to = toF.get(); if (!lot) throw new Error(T('Fabric chuniye')); if (!to) throw new Error(T('Kisko diya — chuniye'));
        var d = { lot_id: lot.id, qty: UI.num(qty.value), to_holder: to.id, mode: mode, garment_type: gtSel.value, design_id: dsg.get() ? dsg.get().id : '', expected_pcs: exp.value, sample_required: smp.checked, notes: notes.value };
        if (mode === 'debit') { d.debit_qty = UI.num(dq.value); d.debit_rate = UI.num(dr.value); d.settle_basis = settle.value; }
        return API.call('fabric.issue', d).then(function (r) { s.close(); UI.toast(r.pr.code + ' ' + T('ban gaya') + ' ✔', 'ok'); nav('#/pr/' + r.pr.id); });
      })]));
  };

  // ---------- Cutting / ginti → adda ----------
  Screens.cutting = function (prId) {
    var box = h('div', null), s = UI.sheet(T('Cutting / ginti'), box), m = API.state.masters;
    var prF = UI.pickField('PR (' + T('fabric kisko diya tha') + ')', T('PR chuniye'), function () { return API.call('pr.list', { status: 'open' }).then(function (rows) { return rows.map(function (r) { return { id: r.id, title: r.code + ' · ' + r.holder_name, sub: UI.qty(r.fabric_left) + ' ' + T('fabric bacha') + ' · ' + UI.fdate(r.date) + (r.issue_mode === 'debit' ? ' · ' + T('Naam pe') : '') + (r.design_name ? ' · ' + r.design_name : ''), r: r }; }); }); }, { empty: T('Koi khula PR nahi — pehle "Fabric diya" karein'), onChange: function (it) { if (it) loadPr(it.id); } });
    var rest = h('div');
    box.appendChild(prF); box.appendChild(rest);
    function loadPr(id) {
      rest.innerHTML = ''; rest.appendChild(UI.spinner());
      API.call('pr.get', { id: id }).then(function (d) {
        var pr = d.pr, design = pr.design_id ? m.designById[pr.design_id] : null, lotIn = {}, szIn = {}, sets = UI.input('', { type: 'number' }), colour = UI.input('', { ph: T('Maroon, Blue…') }), nb = UI.input('', { type: 'number', ph: '1' }), recv = h('input', { type: 'checkbox' }), avgOut = h('div', { class: 'note', style: { display: 'none' } }), szBox = h('div');
        var dsg = UI.pickField(T('Design'), T('Design chuniye ya naya naam likhein'), function () { return Promise.resolve(m.designs.filter(function (x) { return !pr.garment_type || x.garment_type === pr.garment_type; }).map(function (x) { return { id: x.id, title: x.code + ' · ' + x.name, sub: T('std average') + ' ' + x.std_avg, d: x }; })); }, { create: Quick.can('design'), onCreate: Quick.design(function () { return pr.garment_type; }), value: design ? { id: design.id, title: design.code + ' · ' + design.name, d: design } : null, onChange: function (it) { drawSizes(it && it.d); calc(); } });
        function drawSizes(dd) { szBox.innerHTML = ''; szIn = {}; if (!dd || !API.on('size_wise')) return; var gt = m.gtByCode[dd.garment_type]; if (!gt || String(gt.size_mode) === 'false' || !dd.size_set) return; szBox.appendChild(h('label', { class: 'lbl' }, T('Size-wise ginti (total apne-aap banega)'))); szBox.appendChild(h('div', { class: 'sizes mb' }, String(dd.size_set).split(',').map(function (k) { k = k.trim(); szIn[k] = UI.input('', { type: 'number', ph: '0', onInput: function () { var tt = 0; Object.keys(szIn).forEach(function (z) { tt += UI.num(szIn[z].value); }); if (tt) sets.value = tt; calc(); } }); return h('div', { class: 'sz' }, [h('label', null, k), szIn[k]]); }))); }
        function calc() { var used = 0; Object.keys(lotIn).forEach(function (k) { used += UI.num(lotIn[k].used.value); }); var n = UI.num(sets.value), dd = dsg.get() && dsg.get().d; if (used > 0 && n > 0) { var avg = Math.round(used / n * 1000) / 1000, std = dd ? Number(dd.std_avg) : 0; avgOut.style.display = ''; avgOut.className = 'note ' + (std && avg > std ? 'red' : 'green'); avgOut.textContent = T('Average') + ': ' + avg + (std ? ' · ' + T('std') + ' ' + std + (avg > std ? ' · ' + T('zyada laga') + ' ' + Math.round((avg - std) * n * 100) / 100 : ' ✔') : ''); } else avgOut.style.display = 'none'; }
        sets.addEventListener('input', calc);
        rest.innerHTML = '';
        rest.appendChild(h('div', null, [d.stock.length ? h('div', null, [h('label', { class: 'lbl' }, T('Kitna fabric laga') + ' (' + pr.holder_name + ')'), d.stock.map(function (l) { lotIn[l.lot_id] = { used: UI.input('', { type: 'number', ph: T('laga'), onInput: calc }), scrap: UI.input('', { type: 'number', ph: T('katran') }) }; return h('div', { class: 'card mb' }, [h('div', { class: 'small b' }, l.lot_code + ' · ' + l.item_name + ' · ' + T('bacha') + ' ' + UI.qty(l.qty) + ' ' + l.unit), h('div', { class: 'grid2 mt' }, [lotIn[l.lot_id].used, lotIn[l.lot_id].scrap])]); })]) : h('div', { class: 'note mb' }, pr.issue_mode === 'debit' ? T('Naam-pe PR: fabric ka hisaab fabricator ka — sirf pcs likhein.') : T('Is PR mein fabric bacha nahi hai.')),
          dsg, UI.field(T('Colour'), colour), szBox, UI.field(T('Kul pcs / set kate'), sets), avgOut, h('div', { class: 'grid2 mt' }, [UI.field(T('Kitne bundle banane hain'), nb)]), pr.holder_id !== 'SHOP' ? h('label', { class: 'row mb', style: { justifyContent: 'flex-start', gap: '10px' } }, [recv, h('span', { style: { flex: '1' } }, T('Ye pcs ban kar dukaan aa bhi gaye (seedha "mila")'))]) : null,
          UI.btn(T('Save — adda banao'), 'gold', function () {
            var it = dsg.get(); if (!it) throw new Error(T('Design chuniye'));
            var n = UI.num(sets.value), k = Math.max(1, Math.round(UI.num(nb.value)) || 1), bq = []; if (k > 1) { var each = Math.floor(n / k); for (var i = 0; i < k; i++) bq.push(i === k - 1 ? n - each * (k - 1) : each); }
            var sj = null; Object.keys(szIn).forEach(function (z) { var v = UI.num(szIn[z].value); if (v) { sj = sj || {}; sj[z] = v; } });
            return API.call('cutting.create', { pr_id: pr.id, design_id: it.id, colour: colour.value.trim(), sets: n, size_json: sj, bundle_qtys: bq, received_now: recv.checked, lots: Object.keys(lotIn).map(function (lid) { return { lot_id: lid, used: UI.num(lotIn[lid].used.value), scrap: UI.num(lotIn[lid].scrap.value) }; }) }).then(function (r) {
              s.close();
              var rs = UI.sheet('✔ ' + r.adda.code + ' ' + T('ban gaya'), h('div', null, [h('div', { class: 'note ' + (r.excess_qty > 0 ? 'red' : 'green') + ' mb' }, r.avg_actual ? T('Average') + ' ' + r.avg_actual + ' (' + T('std') + ' ' + r.avg_std + ')' + (r.excess_qty > 0 ? ' — ' + r.excess_qty + ' ' + T('zyada laga') + ' ≈ ' + UI.money(r.excess_cost) : ' ✔') : r.adda.sets + ' ' + T('pcs darj')), h('div', { class: 'row' }, [API.on('qr') ? h('button', { class: 'btn ghost', onClick: function () { Print.labels({ adda_id: r.adda.id }); } }, [UI.icon('print', 18), T('QR label')]) : null, h('button', { class: 'btn gold', onClick: function () { rs.close(); nav('#/adda/' + r.adda.id); } }, T('Adda kholo'))])]));
            });
          })]));
        drawSizes(design);
      }).catch(function (e) { rest.innerHTML = ''; rest.appendChild(h('div', { class: 'note red' }, e.message)); });
    }
    if (prId) API.call('pr.list', {}).then(function (rows) { var r = rows.filter(function (x) { return x.id === prId; })[0]; if (r) prF.set({ id: r.id, title: r.code + ' · ' + r.holder_name, sub: '' }); });
  };

  // ---------- Scan QR ----------
  Screens.scan = function (onText) {
    var video = h('video', { playsinline: '', muted: '' }), status = h('div', { class: 'small mute center mt' }, T('Label ko dabbe ke andar laayein')), manual = UI.input('', { ph: 'ADDA-0001/B1' }), stream = null, stop = false, bulk = [], bulkBox = h('div');
    var s = UI.sheet(T('Scan QR'), h('div', null, [h('div', { class: 'scanbox' }, [video, h('div', { class: 'aim' })]), status, bulkBox, h('div', { class: 'row mt' }, [manual, h('button', { class: 'btn black sm', style: { flex: '0 0 auto' }, onClick: function () { if (manual.value.trim()) got(manual.value.trim()); } }, T('Kholo'))])]), { onClose: function () { stop = true; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); } });
    var lastTxt = '', lastAt = 0;
    function got(text) {
      if (text === lastTxt && Date.now() - lastAt < 4000) return; lastTxt = text; lastAt = Date.now();
      if (onText) { s.close(); return onText(text); }
      status.textContent = T('Dhoondh raha hoon…');
      API.call('scan.resolve', { text: text }).then(function (r) {
        if (navigator.vibrate) navigator.vibrate(60);
        var b = r.bundle;
        if (b && b.custody === 'transit' && b.holder_id === 'SHOP') { if (!bulk.some(function (x) { return x.id === b.id; })) bulk.push(b); drawBulk(); status.textContent = b.code + ' ✔ — ' + T('agla scan karein ya "Mila" dabayein'); return; }
        s.close(); act(r);
      }, function (e) { status.textContent = e.message; });
    }
    function drawBulk() { bulkBox.innerHTML = ''; if (!bulk.length) return; bulkBox.appendChild(h('div', { class: 'card mt' }, [h('div', { class: 'small b' }, bulk.length + ' bundle · ' + bulk.reduce(function (t, x) { return t + Number(x.qty); }, 0) + ' ' + T('pcs dukaan aa rahe hain')), bulk.map(function (x) { return h('div', { class: 'bl' }, [h('span', null, x.code), h('span', null, String(x.qty))]); }), h('div', { class: 'mt' }, UI.btn(T('Sab "Mila" (poore)'), 'gold', function () { return bulk.reduce(function (pp, x) { return pp.then(function () { return API.cmd('move.receive', { bundle_id: x.id }); }); }, Promise.resolve()).then(function () { s.close(); UI.toast(bulk.length + ' bundle ' + T('mil gaye') + ' ✔', 'ok'); reload(); }); }))])); }
    function act(r) {
      var a = r.adda, b = r.bundle;
      if (!b) return nav('#/adda/' + a.id);
      var as = UI.sheet(b.code + ' · ' + a.design_name, h('div', null, [h('div', { class: 'card mb' }, [h('div', { class: 'b' }, b.qty + ' ' + T('pcs') + ' · ' + (b.custody === 'transit' ? '→ ' : '') + b.holder_name), h('div', { class: 'small mute' }, API.procName(b.process) + ' · ' + b.days + ' ' + T('din'))]), h('div', { class: 'kbig' }, [b.custody === 'transit' ? h('button', { class: 'btn gold', onClick: function () { as.close(); Screens.mila({ bundle_id: b.id }); } }, T('Mila')) : h('button', { class: 'btn black', onClick: function () { as.close(); Screens.bheja(b, a); } }, T('Bheja')), h('button', { class: 'btn ghost', onClick: function () { as.close(); nav('#/adda/' + a.id); } }, T('Poora adda dekho'))])]));
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { status.textContent = T('Camera nahi mila — neeche number likhkar kholo'); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (st) {
      stream = st; video.srcObject = st; video.play();
      var det = ('BarcodeDetector' in window) ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null, cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
      (function tick() {
        if (stop) return;
        if (video.readyState >= 2 && video.videoWidth) {
          if (det) det.detect(video).then(function (codes) { if (codes && codes[0]) got(codes[0].rawValue); }).catch(function () { });
          else if (window.jsQR) { var w = Math.min(640, video.videoWidth), hh = Math.round(w * video.videoHeight / video.videoWidth); cv.width = w; cv.height = hh; cx.drawImage(video, 0, 0, w, hh); var res = window.jsQR(cx.getImageData(0, 0, w, hh).data, w, hh); if (res && res.data) got(res.data); }
        }
        setTimeout(tick, 280);
      })();
    }).catch(function () { status.textContent = T('Camera ki ijaazat nahi mili — neeche number likhkar kholo'); });
  };
})();
