/* extras.js — (1) Apne shabd: dukaan ke apne naam poore app mein   (2) Shortcut key: Tally wali + aasaan wali, side ki patti, F1 list, print */
(function () {
  var h = UI.h;

  // =====================================================================================
  // 1) APNE SHABD
  // The list of words comes from the server (API.state.words). What the shop typed is in settings (term_adda, term_karigar, words_json).
  // Every sentence the app shows goes through T(); we swap the base word for the shop's word right after translation.
  // Names, codes and numbers are data — they never pass through T(), so they are never touched.
  // =====================================================================================
  var eng = { settings: null, lang: '', rx: null, map: null };
  function customWords() {
    var st = API.state, s = st.settings || {}, c = {}, j = {};
    try { j = JSON.parse(s.words_json || '{}') || {}; } catch (e) { j = {}; }
    (st.words || []).forEach(function (w) { var v = String((w.setting ? s[w.setting] : j[w.key]) || '').trim(); if (v && v.toLowerCase() !== w.base.toLowerCase()) c[w.key] = v; });
    return c;
  }
  function build(lang) {
    var c = customWords(), map = {}, forms = [];
    (API.state.words || []).forEach(function (w) { if (!c[w.key]) return; (w.f[lang] || []).concat(lang === 'en' ? [] : w.f.hinglish).forEach(function (x) {   // Hindi mein jo vaakya abhi Hinglish mein hain, unme bhi
      var k = x.toLowerCase(); if (!map[k]) { map[k] = c[w.key]; forms.push(x); } }); });
    forms.sort(function (a, b) { return b.length - a.length; });
    eng.map = map; eng.rx = null;
    if (forms.length) { try { eng.rx = new RegExp('(?<![\\p{L}\\p{M}\\p{N}])(' + forms.map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')(?![\\p{L}\\p{M}\\p{N}]|-\\d)', 'giu'); } catch (e) { eng.rx = null; } }
  }
  function shape(m, c) { if (m.length > 1 && m === m.toUpperCase() && m !== m.toLowerCase()) return c.toUpperCase(); if (/^[a-z]/.test(m) && /^[A-Z][a-z]+$/.test(c)) return c.toLowerCase(); return c; }
  function applyWords(s, lang) {
    if (!s || typeof s !== 'string' || !window.API || !API.state || !API.state.words) return s;
    lang = lang || API.lang();
    if (eng.settings !== API.state.settings || eng.lang !== lang) { eng.settings = API.state.settings; eng.lang = lang; build(lang); }
    if (!eng.rx) return s;
    eng.rx.lastIndex = 0;
    return s.replace(eng.rx, function (m) { var c = eng.map[m.toLowerCase()]; return c ? shape(m, c) : m; });
  }
  // Hinglish mein "main" shabd wahi jo bazaar / Tally mein chalte hain (Kharid -> Purchase, Bikri -> Sale, Khaata -> Ledger ...).
  // List build/hinglish-main-words.tsv se (python3 build/build-mainwords.py). Dukaan ka apna shabd pehle lagta hai, isliye wo jeetta hai.
  var MAIN = /*MAIN_WORDS*/[["khaata-bahi (accounts)","Accounts"],["munafa-nuksaan (p&l)","Profit & Loss"],["customer se lena","Receivable (Customer)"],["supplier ko dena","Payable (Supplier)"],["munafa-nuksaan","Profit & Loss"],["purana bakaya","Opening Balance"],["khaata-bahi","Accounts"],["lena / dena","Receivable / Payable"],["kul lena","Total Receivable"],["kul dena","Total Payable"],["khaaton","Ledgers"],["kharcha","Expense"],["kharche","Expense"],["nuksaan","Loss"],["aamdani","Income"],["kharid","Purchase"],["khaata","Ledger"],["khaate","Ledger"],["munafa","Profit"],["poonji","Capital"],["bakaya","Outstanding"],["bikri","Sale"],["rakam","Amount"],["wapsi","Return"],["byaaj","Interest"]]/*END_MAIN_WORDS*/, mainRx = null, mainMap = null;
  function mainWords(s) {
    if (!s || typeof s !== 'string' || !MAIN.length) return s;
    try {
      if (!mainRx) { mainMap = {}; MAIN.forEach(function (p) { mainMap[p[0]] = p[1]; }); mainRx = new RegExp('(?<![\\p{L}\\p{M}\\p{N}])(' + MAIN.map(function (p) { return p[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')(?![\\p{L}\\p{M}\\p{N}])', 'giu'); }
      mainRx.lastIndex = 0;
      return s.replace(mainRx, function (m) { return mainMap[m.toLowerCase()] || m; });
    } catch (e) { return s; }
  }
  var T0 = window.T;
  window.T = function (s) { return mainWords(applyWords(T0(s))); };
  window.MainWords = mainWords;
  window.Words = { apply: applyWords, custom: customWords, refresh: function () { eng.settings = null; } };

  Screens.words = function () {
    var pg = UI.page(T0('Apne shabd'), T0('jo naam aap bolte hain wahi software mein dikhe'), { back: '#/more' });
    var st = API.state, cur = customWords(), ins = {}, open = API.on('custom_words');
    pg.body.appendChild(h('div', { class: 'note mb' }, T0('Har shabd ke aage wo naam likhiye jo aapke yahan chalta hai. Khaali chhodenge to pehle wala naam rahega. Badla hua naam menu, button, report aur sandesh sab jagah dikhega.')));
    if (!open) pg.body.appendChild(h('div', { class: 'note red mb' }, T0('Ye suvidha abhi band hai. Shabd badalne ke liye apne software wale se baat karein.')));
    pg.body.appendChild(h('div', { class: 'card' }, (st.words || []).map(function (w) {
      var hiName = (w.f[API.lang()] || [])[0], label = T0(w.base) === w.base && API.lang() !== 'hinglish' && hiName ? hiName : T0(w.base);
      ins[w.key] = UI.input(cur[w.key] || '', { ph: w.base }); if (!open) ins[w.key].disabled = true;
      return h('div', { class: 'row', style: { alignItems: 'center', marginBottom: '8px' } }, [h('div', { style: { flex: '0 0 38%', fontWeight: 600 } }, label), h('div', { style: { flex: 1 } }, ins[w.key])]);
    })));
    if (open) {
      var send = function (words) { return API.call('words.save', { words: words }).then(function (s2) { API.state.settings = s2; UI.toast(T0('Save ho gaya'), 'ok'); App.render(); }); };
      pg.body.appendChild(h('div', { class: 'mt' }, UI.btn(T0('Save'), 'gold', function () { var d = {}; Object.keys(ins).forEach(function (k) { d[k] = ins[k].value; }); return send(d); })));
      pg.body.appendChild(h('div', { class: 'mt' }, UI.btn(T0('Sab wapas pehle jaisa'), 'ghost', function () { var d = {}; Object.keys(ins).forEach(function (k) { d[k] = ''; }); return send(d); })));
    }
    return pg.el;
  };

  // ---- Number ki series: har kaagaz ka aage-peeche ka hissa aur shuru ka number ----
  Screens.series = function () {
    var pg = UI.page(T('Number ki series'), T('bill, challan, parchi ka number apne hisaab se'), { back: '#/more' });
    function draw(d) {
      pg.body.innerHTML = '';
      pg.body.appendChild(h('div', { class: 'note mb' }, T('Aage ka hissa (prefix), peeche ka hissa (suffix), kitne ank aur agla number yahan se tay hota hai. {FY} likhne par saal apne aap aata hai. GST ke niyam se bill number 16 akshar tak ka aur sirf A-Z, 0-9, / aur - wala hona chahiye.') + ' (' + d.fy + ')'));
      pg.body.appendChild(h('div', { class: 'card pad0' }, h('div', { class: 'sw' }, [h('div', null, [h('div', { class: 'b small' }, T('Bina GST wale bill ki alag series')), h('div', { class: 'xs mute' }, T('Chalu: bina GST wala bill apni series se banega, tax invoice apni se. Band: dono ek hi series mein.'))]), UI.toggle(d.bill_separate, false, function (on) { API.call('series.save', { bill_separate: on }).then(function (x) { UI.toast(T('Save ho gaya'), 'ok'); draw(x); }, UI.err); })])));
      d.rows.filter(function (r) { return r.kind !== 'BILL' || d.bill_separate; }).forEach(function (r) {
        var pre = UI.input(r.prefix), suf = UI.input(r.suffix), pad = UI.input(r.pad, { type: 'number' }), nxt = UI.input(r.next_no, { type: 'number' }), sample = h('b', null, r.sample);
        var show = function () { var n = String(Math.max(1, Math.round(Number(nxt.value) || 1))), w = Math.round(Number(pad.value) || 4); while (n.length < w) n = '0' + n; sample.textContent = pre.value.split('{FY}').join(d.fy) + n + suf.value.split('{FY}').join(d.fy); };
        [pre, suf, pad, nxt].forEach(function (i) { i.addEventListener('input', show); });
        pg.body.appendChild(h('div', { class: 'card mt' }, [
          h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' } }, [h('div', { class: 'b' }, T(r.label)), h('span', { class: 'xs mute' }, [T('Agla number') + ': ', sample])]),
          h('div', { class: 'grid2' }, [UI.field(T('Aage (prefix)'), pre), UI.field(T('Peeche (suffix)'), suf)]),
          h('div', { class: 'grid2' }, [UI.field(T('Kitne ank'), pad), UI.field(T('Agla number'), nxt)]),
          r.yearly ? h('div', { class: 'xs mute mb' }, T('Ye series har 1 April se naye number se chalti hai aur yahi banawat rakhti hai.')) : null,
          UI.btn(T('Save'), 'gold sm', function () { return API.call('series.save', { kind: r.kind, prefix: pre.value, suffix: suf.value, pad: pad.value, next_no: nxt.value }).then(function (x) { UI.toast(T('Save ho gaya'), 'ok'); draw(x); }); })
        ]));
      });
    }
    pg.body.appendChild(UI.spinner());
    API.call('series.list', {}).then(draw, function (e) { pg.body.innerHTML = ''; pg.body.appendChild(h('div', { class: 'note red' }, e.message)); });
    return pg.el;
  };

  // ---- Partner ka munafa batwara: hissa %, poonji par byaaj, partner ki salary ----
  Screens.partners = function () {
    var pg = UI.page(T('Partner ka munafa batwara'), T('hissa, poonji par byaaj, salary'), { back: '#/more' });
    var from = UI.input(UI.today().slice(0, 4) + '-04-01', { type: 'date' }), to = UI.input(UI.today(), { type: 'date' }), profit = UI.input('', { type: 'number', ph: T('khaate se') }), out = h('div', null);
    if (UI.today().slice(5, 7) < '04') from.value = (Number(UI.today().slice(0, 4)) - 1) + '-04-01';
    function fail(e) { pg.body.innerHTML = ''; pg.body.appendChild(h('div', { class: 'note red' }, e.message)); }
    function addPartner() {
      var nm = UI.input(''), cap = UI.input('', { type: 'number' });
      var s = UI.sheet(T('Naya partner'), h('div', null, [UI.field(T('Partner ka naam'), nm), UI.field(T('Lagayi hui poonji'), cap, T('Baad mein aur poonji aaye ya nikle to Accounts mein partner ke khaate se entry karein.')), UI.btn(T('Save'), 'gold', function () { return API.call('partners.add', { name: nm.value.trim(), capital: UI.num(cap.value) }).then(function () { s.close(); UI.toast(T('Save ho gaya'), 'ok'); load(); }); })]));
    }
    function showPreview(v) {
      out.innerHTML = '';
      v.warnings.forEach(function (w) { out.appendChild(h('div', { class: 'note mb' }, T(w))); });
      out.appendChild(h('div', { class: 'card' }, [UI.kv(T('Munafa'), UI.money(v.net_profit)), v.typed ? UI.kv(T('Khaate ke hisaab se'), UI.money(v.books_profit)) : null, v.salary_on ? UI.kv(T('Partner ki salary') + ' (' + v.months + ' ' + T('mahine') + ')', UI.money(v.salary_total)) : null, v.interest_on ? UI.kv(T('Poonji par byaaj') + ' (' + v.interest_pct + '%)', UI.money(v.interest_total)) : null, UI.kv(T('Hissa se batne wala munafa'), UI.money(v.divisible)),
        h('div', null, v.rows.filter(function (r) { return r.share_pct || r.total; }).map(function (r) {
          return h('div', { style: { borderTop: '1px solid var(--line, #e6e2d6)', marginTop: '10px', paddingTop: '8px' } }, [h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: '8px' } }, [h('div', { class: 'b' }, r.name + ' · ' + r.share_pct + '%'), h('div', { class: 'b' }, UI.money(r.total))]),
            h('div', { class: 'small mute' }, [v.salary_on ? T('Salary') + ' ' + UI.money(r.salary) : '', v.interest_on ? T('Byaaj') + ' ' + UI.money(r.interest) : '', T('Hissa') + ' ' + UI.money(r.share)].filter(String).join('  ·  '))]);
        }))]));
      if (v.already) out.appendChild(h('div', { class: 'note red mt' }, T('Is dauraan ka batwara pehle ho chuka hai') + ' (' + UI.fdate(v.already.from) + ' - ' + UI.fdate(v.already.to) + ')'));
      else if (v.rows.length && Math.abs(v.share_total - 100) < 0.01) out.appendChild(h('div', { class: 'mt' }, UI.btn(T('Batwara pakka karo'), 'gold', function () { return UI.confirm(T('Ye rakam har partner ke Capital khaate mein jama ho jaayegi. Pakka karein?')).then(function (ok) { if (!ok) return; return API.call('partners.distribute', { from: v.from, to: v.to, net_profit: v.typed ? v.net_profit : '' }).then(function () { UI.toast(T('Batwara ho gaya'), 'ok'); load(); }); }); })));
    }
    function load() {
      Promise.all([API.call('partners.config', {}), API.call('partners.list', {})]).then(function (r) {
        var c = r[0], done = r[1], ins = {}, intOn = c.interest_on, salOn = c.salary_on, pct = UI.input(c.interest_pct, { type: 'number' });
        pg.body.innerHTML = ''; out.innerHTML = '';
        pg.body.appendChild(h('div', { class: 'note mb' }, T('Munafe mein se pehle partner ki salary aur poonji ka byaaj nikalta hai (agar chalu hain), phir bacha munafa hissa % se batta hai. Sab kuch partner ke Capital khaate mein jama hota hai. Dukaan ke kharche aur P&L par asar nahi padta.')));
        pg.body.appendChild(UI.sec(T('Partner aur hissa')));
        pg.body.appendChild(h('div', { class: 'card' }, c.partners.map(function (p) {
          ins[p.ledger_id] = { share: UI.input(p.share_pct || '', { type: 'number', ph: '%' }), sal: UI.input(p.salary_monthly || '', { type: 'number', ph: '0' }) };
          return h('div', { class: 'mb' }, [h('div', { style: { display: 'flex', justifyContent: 'space-between' } }, [h('div', { class: 'b' }, p.name), h('div', { class: 'small mute' }, T('Poonji') + ' ' + UI.money(p.capital))]), h('div', { class: 'grid2' }, [UI.field(T('Hissa %'), ins[p.ledger_id].share), UI.field(T('Salary har mahine'), ins[p.ledger_id].sal)])]);
        }).concat([
          h('div', { class: 'sw', style: { padding: '8px 0' } }, [h('div', { class: 'b small' }, T('Partner ki salary')), UI.toggle(salOn, false, function (on) { salOn = on; })]),
          h('div', { class: 'sw', style: { padding: '8px 0' } }, [h('div', { class: 'b small' }, T('Poonji par byaaj')), UI.toggle(intOn, false, function (on) { intOn = on; })]), UI.field(T('Byaaj') + ' ' + T('% saal ka'), pct),
          h('div', { class: 'row mt' }, [UI.btn(T('Save'), 'gold', function () { return API.call('partners.saveConfig', { partners: c.partners.map(function (p) { return { ledger_id: p.ledger_id, share_pct: UI.num(ins[p.ledger_id].share.value), salary_monthly: UI.num(ins[p.ledger_id].sal.value) }; }), interest_on: intOn, salary_on: salOn, interest_pct: UI.num(pct.value) }).then(function () { UI.toast(T('Save ho gaya'), 'ok'); load(); }); }), h('button', { class: 'btn ghost', onClick: addPartner }, T('Naya partner'))])
        ])));
        pg.body.appendChild(UI.sec(T('Batwara nikaalo')));
        pg.body.appendChild(h('div', { class: 'card' }, [h('div', { class: 'grid2' }, [UI.field(T('Kab se'), from), UI.field(T('Kab tak'), to)]), UI.field(T('Munafa (khaali chhodein to khaate se)'), profit, T('Khaate ka munafa stock adjust kiye bina hota hai. Final munafa pata ho to yahan likh dein.')), UI.btn(T('Hisaab dekho'), 'gold', function () { return API.call('partners.preview', { from: from.value, to: to.value, net_profit: profit.value }).then(showPreview); })]));
        pg.body.appendChild(h('div', { class: 'mt' }, out));
        if (done.length) {
          pg.body.appendChild(UI.sec(T('Ho chuke batware')));
          pg.body.appendChild(h('div', { class: 'card pad0 list' }, done.map(function (d) {
            return h('div', { class: 'item' }, [h('div', { class: 'grow' }, [h('div', { class: 't' }, UI.fdate(d.from_date) + ' - ' + UI.fdate(d.to_date) + ' · ' + UI.money(d.net_profit)), h('div', { class: 's', style: { whiteSpace: 'normal' } }, d.rows.filter(function (x) { return x.total; }).map(function (x) { return x.name + ' ' + UI.money(x.total); }).join(' · '))]),
              h('button', { class: 'btn red sm', onClick: function () { UI.prompt(T('Batwara hatao'), T('Kaaran')).then(function (why) { if (why === null) return; API.call('partners.cancel', { id: d.id, reason: why }).then(function () { UI.toast(T('Hata diya'), 'ok'); load(); }, UI.err); }); } }, T('Hatao'))]);
          })));
        }
      }, fail);
    }
    pg.body.appendChild(UI.spinner()); load();
    return pg.el;
  };

  // ---- Bill ka PDF (Drive) aur email ----
  window.BillPdf = {
    open: function (s) {
      UI.toast(T('PDF ban raha hai…'));
      return API.call('pdf.link', { id: s.id }).then(function (r) {
        var sh = UI.sheet(s.no + ' · PDF', h('div', null, [h('div', { class: 'note green mb' }, T('Bill ka PDF Drive mein ban gaya. Kholne par wahin se download ya print ho jaata hai.')),
          h('a', { class: 'btn gold', href: r.url, target: '_blank', rel: 'noopener' }, T('PDF kholo')), h('a', { class: 'btn ghost mt', href: r.download, target: '_blank', rel: 'noopener' }, T('Download')),
          h('div', { class: 'row mt' }, [h('button', { class: 'btn ghost sm', onClick: function () { UI.copy(r.url); } }, T('Link copy')), h('button', { class: 'btn ghost sm', onClick: function () { UI.waShare(s.no + ' · ' + UI.money(s.total) + '\n' + r.url, s.cust_mobile); } }, 'WhatsApp'), h('button', { class: 'btn ghost sm', onClick: function () { sh.close(); BillPdf.email(s); } }, 'Email'),
            h('button', { class: 'btn ghost sm', onClick: function () { sh.close(); UI.toast(T('PDF ban raha hai…')); API.call('pdf.link', { id: s.id, fresh: true }).then(function () { BillPdf.open(s); }, UI.err); } }, T('Dobara banao'))])]));
      }, UI.err);
    },
    email: function (s) {
      var to = UI.input('', { type: 'email', ph: 'naam@example.com' });
      var sh = UI.sheet(s.no + ' · Email', h('div', null, [UI.field(T('Kis email par bhejna hai'), to, T('Khaali chhodenge to dukaan ke email par jaayega. PDF saath mein laga hoga.')), UI.btn(T('Bhejo'), 'gold', function () { return API.call('pdf.email', { id: s.id, to: to.value.trim() }).then(function (r) { sh.close(); UI.toast(T('Email chala gaya') + ': ' + r.to, 'ok'); }); })]));
    }
  };

  // ---- Bane hue bill / voucher par EDIT · CANCEL · DELETE (sirf jise Super Admin ne ijaazat di ho) ----
  var Doc = window.DocActions = {
    has: function (k) { return API.can(k) && (API.on(k) || API.state.user.role === 'super_admin'); },
    any: function () { return ['doc_edit', 'doc_cancel', 'doc_delete'].some(Doc.has); },
    open: function (type, id, done) {
      done = done || function () { App.render(); };
      API.call('docs.get', { type: type, id: id }).then(function (g) {
        var sh, btns = [];
        if (g.can.edit) btns.push(h('button', { class: 'btn gold', onClick: function () { sh.close(); Doc.edit[type](g, done); } }, T('Edit karo (number wahi rahega)')));
        else if (g.no_payload && Doc.has('doc_edit')) btns.push(h('div', { class: 'note mb small' }, T('Ye kaagaz is suvidha ke aane se pehle ka hai, isliye seedha edit nahi hoga. Cancel karke naya bana lein.')));
        if (g.can.cancel) btns.push(h('button', { class: 'btn ghost mt', onClick: function () { UI.prompt(T('Cancel karna hai') + ' · ' + g.no, T('Kaaran')).then(function (why) { if (why === null) return; API.call('docs.cancel', { type: type, id: id, reason: why }).then(function () { UI.toast(g.no + ' cancel', 'ok'); sh.close(); done(); }, UI.err); }); } }, T('Cancel karo (number wapas nahi milega)')));
        if (g.can.remove) btns.push(h('button', { class: 'btn red mt', onClick: function () { UI.confirm(g.no + ': ' + T('ye poori tarah hat jaayega aur ye number agle kaagaz ko mil jaayega. Delete karein?')).then(function (ok) { if (!ok) return; API.call('docs.remove', { type: type, id: id }).then(function () { UI.toast(g.no + ' delete', 'ok'); sh.close(); done(); }, UI.err); }); } }, T('Delete karo (number wapas milega)')));
        else if (!g.last && Doc.has('doc_delete')) btns.push(h('div', { class: 'xs mute mt' }, T('Delete sirf series ke sabse aakhri number ka hota hai. Is ke baad aur number ban chuke hain.')));
        if (!btns.length) return UI.toast(T('Is kaagaz par abhi kuch nahi badla ja sakta'), 'err');
        sh = UI.sheet(g.no, h('div', null, btns));
      }, UI.err);
    },
    save: function (g, data, done, sh) { return API.call('docs.edit', { type: g.type, id: g.id, data: data }).then(function (r) { UI.toast(g.no + ' ✔', 'ok'); if (sh) sh.close(); API.invalidateMasters(); done(r); }); },
    lineRow: function (label, l, fields) { var ins = {}; fields.forEach(function (f) { ins[f[0]] = UI.input(l[f[0]] === undefined ? '' : l[f[0]], { type: f[2] || 'number', ph: f[1] }); }); var rm = h('input', { type: 'checkbox' }); return { ins: ins, rm: rm, src: l, el: h('div', { class: 'line' }, [h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: '8px' } }, [h('div', { class: 'b small' }, label), h('label', { class: 'xs mute', style: { display: 'flex', gap: '4px', alignItems: 'center' } }, [rm, T('Hatao')])]), h('div', { class: fields.length > 2 ? 'grid3' : 'grid2' }, fields.map(function (f) { return UI.field(f[1], ins[f[0]]); }))]) }; },
    edit: {
      sale: function (g, done) {
        var p = g.payload, m = API.state.masters, custs = m.parties.filter(function (x) { return x.type === 'Customer'; });
        Promise.all([API.call('sales.get', { id: g.id }), API.call('finished.stock', {})]).then(function (r) {
          var s = r[0], stock = r[1], dt = h('input', { type: 'date', value: String(s.date).slice(0, 10) }), tr = UI.input(s.transport || ''), cu = UI.select(custs.map(function (c) { return [c.id, c.name]; }), s.party_id), box = h('div'), rows = [];
          var add = function (l) { var d = m.designById[l.design_id] || {}; var row = Doc.lineRow((d.name || l.design_name || '') + (l.colour ? ' · ' + l.colour : '') + (l.size ? ' · ' + l.size : '') + (l.grade === 'B' ? ' · B' : ''), l, [['qty', T('Pcs')], ['rate', T('Rate')]]); rows.push(row); box.appendChild(row.el); };
          s.lines.forEach(function (l) { add({ design_id: l.design_id, design_name: l.design_name, colour: l.colour, size: l.size, grade: l.grade, qty: l.qty, rate: l.rate, disc_pct: l.disc_pct }); });
          var more = UI.select([['', T('Ek aur item jodein')]].concat(stock.map(function (x, i) { return [String(i), x.design_name + (x.colour ? ' · ' + x.colour : '') + (x.size ? ' · ' + x.size : '') + ' (' + x.qty + ')']; })), '', function (v) { if (v === '') return; var x = stock[Number(v)], d = m.designById[x.design_id] || {}; add({ design_id: x.design_id, design_name: x.design_name, colour: x.colour, size: x.size, grade: 'A', qty: '', rate: d.sale_price || '' }); more.value = ''; });
          var sh = UI.sheet(g.no + ' · ' + T('Bill edit'), h('div', null, [h('div', { class: 'note mb small' }, T('Number wahi rahega. Stock aur khaata naye bill ke hisaab se apne aap theek ho jaayega.')), UI.field(T('Customer'), cu), h('div', { class: 'grid2' }, [UI.field(T('Tareekh'), dt), UI.field(T('Transport'), tr)]), box, more,
            h('div', { class: 'mt' }, UI.btn(T('Save'), 'gold', function () { var ls = rows.filter(function (x) { return !x.rm.checked && UI.num(x.ins.qty.value) > 0; }).map(function (x) { var o = {}; Object.keys(x.src).forEach(function (k) { o[k] = x.src[k]; }); delete o.design_name; o.qty = UI.num(x.ins.qty.value); o.rate = UI.num(x.ins.rate.value); return o; }); if (!ls.length) throw new Error(T('Kam se kam ek item rakhein')); return Doc.save(g, { customer: { id: cu.value }, date: dt.value, transport: tr.value, notes: p.notes, lines: ls }, function (x) { nav('#/salev/' + x.id); App.render(); }, sh); }))]));
        }, UI.err);
      },
      purchase: function (g, done) {
        var p = g.payload, dt = h('input', { type: 'date', value: p.date || UI.today() }), bn = UI.input(p.bill_no || ''), box = h('div'), rows = [];
        (p.lines || []).forEach(function (l) { var it = l.item_id ? (API.state.masters.items || []).filter(function (x) { return x.id === l.item_id; })[0] : null; var row = Doc.lineRow((l.item_name || (it ? it.name : '') || T('Item')) + (l.shade ? ' · ' + l.shade : ''), l, [['qty', T('Qty')], ['rate', T('Rate')], ['gst_rate', 'GST %']]); rows.push(row); box.appendChild(row.el); });
        var sh = UI.sheet(g.no + ' · ' + T('Kharid edit'), h('div', null, [h('div', { class: 'note mb small' }, T('Number wahi rahega. Fabric ke lot naye code se dobara banenge, isliye jis kharid ka fabric aage ja chuka hai wo edit nahi hogi.')), h('div', { class: 'grid2' }, [UI.field(T('Tareekh'), dt), UI.field(T('Supplier ka bill no.'), bn)]), box,
          h('div', { class: 'mt' }, UI.btn(T('Save'), 'gold', function () { var ls = rows.filter(function (x) { return !x.rm.checked && UI.num(x.ins.qty.value) > 0; }).map(function (x) { var o = {}; Object.keys(x.src).forEach(function (k) { o[k] = x.src[k]; }); o.qty = UI.num(x.ins.qty.value); o.rate = UI.num(x.ins.rate.value); if (x.ins.gst_rate.value !== '') o.gst_rate = UI.num(x.ins.gst_rate.value); return o; }); if (!ls.length) throw new Error(T('Kam se kam ek item rakhein')); var d = {}; Object.keys(p).forEach(function (k) { d[k] = p[k]; }); d.date = dt.value; d.bill_no = bn.value; d.lines = ls; return Doc.save(g, d, done, sh); }))]));
      },
      payment: function (g, done) {
        var p = g.payload;
        API.call('ledgers.list', {}).then(function (ls) {
          var via = UI.select(ls.filter(function (l) { return l.group === 'Cash' || l.group === 'Bank'; }).map(function (l) { return [l.id, l.name]; }), p.ledger_id), dt = h('input', { type: 'date', value: p.date || UI.today() }), amt = UI.input(p.amount, { type: 'number' }), rf = UI.input(p.ref_no || ''), nt = UI.input(p.notes || '');
          var sh = UI.sheet(g.no + ' · ' + (p.kind === 'receipt' ? T('Receipt edit') : T('Payment edit')), h('div', null, [UI.field(T('Tareekh'), dt), UI.field(T('Amount'), amt), UI.field(T('Kahan se'), via), UI.field('Ref no.', rf), UI.field(T('Note'), nt), UI.btn(T('Save'), 'gold', function () { return Doc.save(g, { kind: p.kind, party_id: p.party_id, amount: UI.num(amt.value), ledger_id: via.value, date: dt.value, ref_no: rf.value, notes: nt.value }, done, sh); })]));
        }, UI.err);
      },
      voucher: function (g, done) {
        var p = g.payload;
        API.call('ledgers.list', {}).then(function (ls) {
          var opts = ls.map(function (l) { return [l.id, l.name]; }), dt = h('input', { type: 'date', value: p.date || UI.today() }), sh;
          if (!p.lines) {
            var ex = UI.select(opts, p.ledger_id), pf = UI.select(ls.filter(function (l) { return l.group === 'Cash' || l.group === 'Bank' || l.group === 'Capital'; }).map(function (l) { return [l.id, l.name]; }), p.paid_from), amt = UI.input(p.amount, { type: 'number' }), nt = UI.input(p.notes || '');
            sh = UI.sheet(g.no + ' · ' + T('Kharcha edit'), h('div', null, [UI.field(T('Tareekh'), dt), UI.field(T('Kis cheez ka'), ex), UI.field(T('Amount'), amt), UI.field(T('Kahan se'), pf), UI.field(T('Note'), nt), UI.btn(T('Save'), 'gold', function () { return Doc.save(g, { ledger_id: ex.value, paid_from: pf.value, amount: UI.num(amt.value), date: dt.value, notes: nt.value }, done, sh); })]));
            return;
          }
          var nar = UI.input(p.narration || ''), rows = p.lines.map(function (l) { return { led: UI.select(opts, l.ledger_id), dr: UI.input(l.dr || '', { type: 'number', ph: 'Dr' }), cr: UI.input(l.cr || '', { type: 'number', ph: 'Cr' }) }; });
          sh = UI.sheet(g.no + ' · ' + T('Voucher edit'), h('div', null, [UI.field(T('Tareekh'), dt), UI.field(T('Note'), nar)].concat(rows.map(function (r) { return h('div', { class: 'grid3', style: { marginBottom: '8px' } }, [r.led, r.dr, r.cr]); })).concat([UI.btn(T('Save'), 'gold', function () { return Doc.save(g, { vtype: p.vtype, date: dt.value, narration: nar.value, lines: rows.map(function (r) { return { ledger_id: r.led.value, dr: UI.num(r.dr.value), cr: UI.num(r.cr.value) }; }) }, done, sh); })])));
        }, UI.err);
      }
    }
  };

  // =====================================================================================
  // 2) SHORTCUT KEY
  // =====================================================================================
  function visible(el) { return !!(el && el.offsetParent !== null && !el.disabled); }
  function topSheet() { var all = document.querySelectorAll('#sheet-root .sheet-bg'); return all.length ? all[all.length - 1] : null; }
  function doSave() {
    var sh = topSheet(), scope = sh || document.getElementById('app');
    var list = Array.prototype.filter.call(scope.querySelectorAll('.btn.gold'), visible);
    var foot = sh ? null : Array.prototype.filter.call(document.querySelectorAll('.footbar .btn.gold'), visible)[0];
    var b = foot || (sh ? list[list.length - 1] : list[0]);
    if (b) b.click(); else UI.toast(T('Is screen par save karne ko kuch nahi hai'));
  }
  function doBack() { var sh = topSheet(); if (sh) { sh.dispatchEvent(new MouseEvent('click', { bubbles: false })); if (topSheet() === sh) { var x = sh.querySelector('.sheet .iconbtn, .sheet .x'); if (x) x.click(); } } else if (location.hash && location.hash !== '#/home' && location.hash !== '#/console') history.back(); }
  function doNew() {
    var p = Array.prototype.filter.call(document.querySelectorAll('#app .top .pillbtn'), function (b) { return visible(b) && /^\s*\+/.test(b.textContent); })[0];
    if (p) return p.click();
    var fab = document.querySelector('#app .fab'); if (visible(fab)) return fab.click();
    UI.toast(T('Is screen par naya banane ka button nahi hai'));
  }
  function doPrint() {
    var b = Array.prototype.filter.call((topSheet() || document.getElementById('app')).querySelectorAll('button, a.btn'), function (x) { return visible(x) && /print/i.test(x.textContent); })[0];
    if (b) b.click(); else window.print();
  }
  function doSearch() { var i = Array.prototype.filter.call(document.querySelectorAll('#app .search input, #app input[type=search]'), visible)[0]; if (i) { i.focus(); i.select(); } else UI.toast(T('Is screen par khojne ka khana nahi hai')); }
  function doDate() { var i = Array.prototype.filter.call((topSheet() || document.getElementById('app')).querySelectorAll('input[type=date]'), visible)[0]; if (i) { i.focus(); try { i.showPicker(); } catch (e) { } } }
  function go(hash) { return function () { UI.closeAllSheets(); if (location.hash === hash) App.render(); else location.hash = hash; }; }

  /** [key, label (Hinglish, goes through T), action, shown-when, group] */
  function list() {
    var master = API.brand.master && !API.state.demo, can = API.can, on = API.on;
    var L = [
      ['F1', 'Shortcut ki poori list', help, true, 'gen'],
      ['Ctrl+A', 'Save / pakka karo', doSave, true, 'gen'],
      ['Ctrl+S', 'Save (dusri key)', doSave, true, 'gen'],
      ['Esc', 'Peeche / band karo', doBack, true, 'gen'],
      ['Alt+C', 'Naya banao', doNew, true, 'gen'],
      ['Ctrl+P', 'Print', doPrint, true, 'gen'],
      ['F2', 'Tareekh badlo', doDate, true, 'gen'],
      ['/', 'Khojo', doSearch, true, 'gen']
    ];
    if (master) return L.concat([['Alt+H', 'Console (client ki list)', go('#/console'), true, 'go']]);
    return L.concat([
      ['F8', 'Bikri ka bill', go('#/sale'), on('sales') && can('sale'), 'tally'],
      ['F9', 'Kharid chadhao', go('#/purchase'), can('purchase'), 'tally'],
      ['F5', 'Payment (paisa diya)', go('#/payments'), can('money'), 'tally'],
      ['F6', 'Receipt (paisa aaya)', go('#/outstanding'), can('money'), 'tally'],
      ['F4', 'Contra (cash / bank)', go('#/accounts'), can('accounts'), 'tally'],
      ['F7', 'Journal / kharcha', go('#/accounts'), can('accounts'), 'tally'],
      ['Alt+H', 'Home', go('#/home'), true, 'go'],
      ['Alt+L', 'Adde ki list', go('#/adde'), true, 'go'],
      ['Alt+K', 'Karigar', go('#/karigar'), true, 'go'],
      ['Alt+B', 'Fabric', go('#/fabric'), true, 'go'],
      ['Alt+S', 'Stock (tayyar maal)', go('#/finished'), true, 'go'],
      ['Alt+R', 'Reports', go('#/reports'), can('reports'), 'go'],
      ['Alt+M', 'More (sab menu)', go('#/more'), true, 'go']
    ]).filter(function (x) { return x[3]; });
  }
  var GROUPS = [['tally', 'Tally wali key'], ['go', 'Seedha pahunchne ki key'], ['gen', 'Har screen par']];
  function keyOf(e) {
    var p = []; if (e.ctrlKey || e.metaKey) p.push('Ctrl'); if (e.altKey) p.push('Alt');
    var k = /^Key[A-Z]$/.test(e.code) ? e.code.slice(3) : (e.key === 'Escape' ? 'Esc' : e.key);
    if (k && k.length === 1) k = k.toUpperCase();
    p.push(k); return p.join('+');
  }
  function typing(e) { var t = e.target; return !!(t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)); }
  document.addEventListener('keydown', function (e) {
    if (!window.API || !API.state || !API.state.user || API.isKarigar()) return;
    var k = keyOf(e), plain = !(e.ctrlKey || e.metaKey || e.altKey) && !/^(F\d+|Esc)$/.test(k);
    if (plain && typing(e)) return;
    if (k === '?' && !typing(e)) { e.preventDefault(); return help(); }
    var hit = list().filter(function (x) { return x[0] === k; })[0];
    if (!hit) return;
    if (k === 'Esc' && !topSheet() && typing(e)) { e.target.blur(); return; }
    e.preventDefault(); e.stopPropagation();
    try { hit[2](); } catch (err) { console.error(err); }
  }, true);

  function rowsHtml(esc) {
    var L = list();
    return GROUPS.map(function (g) {
      var r = L.filter(function (x) { return x[4] === g[0]; }); if (!r.length) return '';
      return '<h3>' + esc(T(g[1])) + '</h3><table>' + r.map(function (x) { return '<tr><td class="k">' + esc(x[0]) + '</td><td>' + esc(T(x[1])) + '</td></tr>'; }).join('') + '</table>';
    }).join('');
  }
  function escH(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function printList() {
    var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
    var d = f.contentWindow.document;
    d.open(); d.write('<!doctype html><meta charset="utf-8"><title>Shortcut</title><style>body{font-family:Arial,Helvetica,sans-serif;font-size:13px;margin:14mm}h1{font-size:19px;margin:0 0 2px}h3{font-size:14px;margin:16px 0 6px;border-bottom:1px solid #999;padding-bottom:3px}table{border-collapse:collapse;width:100%}td{padding:5px 8px;border-bottom:1px solid #ddd}.k{width:90px;font-weight:700;font-family:monospace;font-size:13px}p{color:#555;margin:0}</style><h1>' + escH(API.brand.name || API.brand.product) + '</h1><p>' + escH(T('Shortcut key ki list')) + '</p>' + rowsHtml(escH) + '<p style="margin-top:14px">' + escH(T('Page refresh ke liye Ctrl+R dabayein (F5 yahan payment ki key hai).')) + '</p>'); d.close();
    setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { } setTimeout(function () { f.remove(); }, 2000); }, 200);
  }
  var helpOpen = null;
  function help() {
    if (helpOpen) { helpOpen.close(); helpOpen = null; return; }
    var box = h('div'); box.innerHTML = '<style>.kl h3{font-size:13px;margin:14px 0 6px;color:var(--mute);text-transform:uppercase;letter-spacing:.4px}.kl table{width:100%;border-collapse:collapse}.kl td{padding:7px 4px;border-bottom:1px solid var(--line);font-size:14px}.kl .k{width:84px;font-weight:800;font-family:ui-monospace,monospace}</style><div class="kl">' + rowsHtml(escH) + '</div>';
    box.appendChild(h('div', { class: 'xs mute mt' }, T('Page refresh ke liye Ctrl+R dabayein (F5 yahan payment ki key hai).')));
    box.appendChild(h('button', { class: 'btn ghost mt', onClick: printList }, T('Ye list print karo')));
    helpOpen = UI.sheet(T('Shortcut key'), box, { onClose: function () { helpOpen = null; } });
  }
  window.Keys = { help: help, list: list, print: printList };

  // ---- side patti (sirf computer par) ----
  var panel = null;
  function drawPanel() {
    var want = window.matchMedia && window.matchMedia('(min-width:1100px) and (hover:hover)').matches && API.state && API.state.user && !API.isKarigar() && localStorage.getItem('keys_panel') !== 'off';
    document.body.classList.toggle('haskeys', !!want);
    if (!panel) { panel = h('div', { id: 'keys-panel' }); document.body.appendChild(panel); }
    var tab = document.getElementById('keys-tab');
    if (!tab) { tab = h('button', { id: 'keys-tab', title: 'Shortcut (F1)', onClick: function () { localStorage.removeItem('keys_panel'); drawPanel(); } }, '⌨'); document.body.appendChild(tab); }
    var wide = window.matchMedia && window.matchMedia('(min-width:1100px) and (hover:hover)').matches && API.state && API.state.user && !API.isKarigar();
    tab.style.display = wide && !want ? 'block' : 'none';
    panel.style.display = want ? 'flex' : 'none';
    if (!want) return;
    var L = list(); panel.innerHTML = '';
    panel.appendChild(h('div', { class: 'kp-h' }, [h('span', null, T('Shortcut')), h('button', { title: T('Chhupao'), onClick: function () { localStorage.setItem('keys_panel', 'off'); drawPanel(); } }, '×')]));
    GROUPS.forEach(function (g) {
      var r = L.filter(function (x) { return x[4] === g[0] && x[0] !== 'Ctrl+S'; }); if (!r.length) return;
      panel.appendChild(h('div', { class: 'kp-g' }, T(g[1])));
      r.forEach(function (x) { panel.appendChild(h('button', { class: 'kp-r', onClick: function () { x[2](); } }, [h('b', null, x[0]), h('span', null, T(x[1]))])); });
    });
  }
  window.addEventListener('hashchange', function () { setTimeout(drawPanel, 60); });
  window.addEventListener('resize', drawPanel);
  Keys.panel = drawPanel;
  setTimeout(drawPanel, 800);
})();
