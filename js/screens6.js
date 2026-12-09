/* Screens 6 — Bank / GST milaan (v1.5.0): bank statement (CSV) ka milaan, GST 2B ka milaan, GSTR-1 ki JSON, har mahine ke kharche.
   Koi entry apne aap nahi banti. Bank ki nayi line "Apply" dabane par hi chadhti hai. */
(function () {
  var h = UI.h, T = window.T || function (s) { return s; };
  function rs(n) { return '₹' + (Math.round(Number(n || 0) * 100) / 100).toLocaleString('en-IN'); }
  function download(name, text, type) { var a = h('a', { href: URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })), download: name }); document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500); }
  function pickFile(accept, done) { var f = h('input', { type: 'file', accept: accept, style: { display: 'none' } }); document.body.appendChild(f); f.addEventListener('change', function () { var x = f.files && f.files[0]; f.remove(); if (!x) return; var rd = new FileReader(); rd.onload = function () { done(String(rd.result), x.name); }; rd.onerror = function () { UI.toast(T('File nahi khuli'), 'err'); }; rd.readAsText(x); }); f.click(); }
  function busy(btn, p) { btn.disabled = true; return p.then(function (r) { btn.disabled = false; return r; }, function (e) { btn.disabled = false; UI.toast(e.message, 'err'); throw e; }); }

  Screens.books = function () {
    var pg = UI.page(T('Bank / GST milaan'), T('statement, 2B, GSTR-1 · entry aap dekh kar hi banti hai'), { back: '#/more' });
    var bankBox = h('div'), gstBox = h('div'), recBox = h('div');

    // ───── bank statement ─────
    if (API.can('accounts')) {
      var up = h('button', { class: 'btn gold' }, [UI.icon('file', 20), ' ', T('Bank statement daalo (CSV)')]);
      up.addEventListener('click', function () { pickFile('.csv,.txt,text/csv', function (text) { busy(up, API.call('books.bankRead', { csv: text })).then(function (r) { drawBank(r); }).catch(function () { }); }); });
      pg.body.appendChild(UI.sec(T('Bank statement')));
      pg.body.appendChild(h('div', { class: 'card' }, [h('div', { class: 'small mute mb' }, T('Net banking se statement CSV mein download karein (Excel ho to "Save as CSV"). Jo line hamari entry se mil jaati hai wo ✔. Nayi line par dekh kar chuniye: kharcha, party, cash, ya chhodo.')), up, bankBox]));
    }
    function drawBank(r) {
      bankBox.innerHTML = '';
      var nw = r.rows.filter(function (x) { return x.status === 'new'; });
      bankBox.appendChild(h('div', { class: 'note mt small' }, r.ledger.name + ' · ' + r.rows.length + ' ' + T('line') + ' · ✔ ' + r.matched + ' ' + T('mili') + ' · ' + nw.length + ' ' + T('nayi') + ' · ' + T('aaya') + ' ' + rs(r.total_in) + ' · ' + T('gaya') + ' ' + rs(r.total_out)));
      if (!nw.length) { bankBox.appendChild(h('div', { class: 'small mt' }, '✔ ' + T('Sab line pehle se chadhi hui hain.'))); return; }
      API.call('masters.all', {}).catch(function () { return {}; }).then(function (m) {
        var parties = (m.parties || []).filter(function (p) { return String(p.active) !== 'false'; });
        nw.forEach(function (x) {
          var act = h('select', { class: 'input' }, [['ask', T('— chuniye —')], ['expense', T('Kharcha')], ['party', T('Party (paisa aaya / diya)')], ['cash', T('Cash jama / nikasi')], ['ignore', T('Chhodo')]].filter(function (o) { return !(o[0] === 'expense' && x.amount > 0); }).map(function (o) { return h('option', { value: o[0] }, o[1]); }));
          var head = h('input', { class: 'input', placeholder: T('Kharche ka head (jaise Bank Charges)'), value: x.ledger_name || '' });
          var pt = h('select', { class: 'input' }, [h('option', { value: '' }, T('— party —'))].concat(parties.map(function (p) { return h('option', { value: p.id }, p.name + ' (' + p.type + ')'); })));
          act.value = x.action === 'match' ? 'ask' : x.action; pt.value = x.party_id || '';
          var sync = function () { x.action = act.value; x.ledger_name = head.value.trim(); x.party_id = pt.value; head.style.display = act.value === 'expense' ? '' : 'none'; pt.style.display = act.value === 'party' ? '' : 'none'; };
          act.addEventListener('change', sync); head.addEventListener('input', sync); pt.addEventListener('change', sync); sync();
          bankBox.appendChild(h('div', { class: 'card mt', style: { padding: '10px 12px' } }, [
            h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: '8px' } }, [h('div', { class: 'small b' }, x.date), h('div', { class: 'b', style: { color: x.amount > 0 ? 'var(--green,#1a7f4b)' : 'var(--red,#c0392b)' } }, (x.amount > 0 ? '+' : '−') + rs(Math.abs(x.amount)))]),
            h('div', { class: 'xs mute', style: { wordBreak: 'break-word', margin: '4px 0 8px' } }, x.narration + (x.via === 'memory' ? ' · ' + T('pichhli baar jaisa') : '')), act, head, pt]));
        });
        var ap = h('button', { class: 'btn gold mt' }, [UI.icon('check', 20), ' ', T('Apply (chuni hui line chadhao)')]);
        ap.addEventListener('click', function () {
          var todo = nw.filter(function (x) { return x.action && x.action !== 'ask'; });
          if (!todo.length) return UI.toast(T('Pehle kisi line par chuniye'), 'err');
          if (todo.some(function (x) { return x.action === 'expense' && !x.ledger_name; })) return UI.toast(T('Kharche ka head likhiye'), 'err');
          if (todo.some(function (x) { return x.action === 'party' && !x.party_id; })) return UI.toast(T('Party chuniye'), 'err');
          busy(ap, API.call('books.bankApply', { ledger_id: r.ledger.id, lines: todo })).then(function (o) {
            UI.toast(o.done + ' ' + T('entry bani') + (o.errors.length ? ' · ' + o.errors.length + ' ' + T('mein dikkat') : ''), o.errors.length ? 'err' : 'ok', 6000);
            bankBox.innerHTML = ''; bankBox.appendChild(h('div', { class: 'note mt small' }, '✔ ' + o.done + ' ' + T('entry bani') + ' · ' + o.skipped + ' ' + T('chhodi') + (o.errors.length ? '\n' + o.errors.join('\n') : '')));
          }).catch(function () { });
        });
        bankBox.appendChild(ap);
      });
    }

    // ───── GST ─────
    if (API.on('gst') && API.can('gst')) {
      var mon = h('input', { class: 'input', type: 'month', value: (function () { var d = new Date(); d.setDate(0); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); })() });
      var g1 = h('button', { class: 'btn gold' }, [UI.icon('file', 20), ' ', T('GSTR-1 ki JSON banao')]);
      g1.addEventListener('click', function () { busy(g1, API.call('books.gstr1', { period: mon.value })).then(function (g) {
        gstBox.innerHTML = ''; var s = g.summary;
        gstBox.appendChild(h('div', { class: 'note mt small' }, 'GSTR-1 · ' + g.period + ' · ' + s.bills + ' bill (' + s.b2b + ' B2B) · Taxable ' + rs(s.taxable) + ' · Tax ' + rs(s.tax) + (g.warnings.length ? '\n⚠ ' + g.warnings.join('\n⚠ ') : '') + '\n' + T(g.note)));
        if (s.bills) download(g.file_name, g.json, 'application/json');
      }).catch(function () { }); });
      var b2 = h('button', { class: 'btn ghost mt' }, [UI.icon('file', 20), ' ', T('2B ki JSON daalo (milaan)')]);
      b2.addEventListener('click', function () { pickFile('.json,application/json', function (text) { busy(b2, API.call('books.twoB', { json: text })).then(function (r) {
        gstBox.innerHTML = '';
        gstBox.appendChild(h('div', { class: 'note mt small' }, 'GSTR-2B · ' + (r.period || '') + '\n✔ ' + r.matched.length + ' ' + T('bill mile') + ' · ≠ ' + r.mismatch.length + ' ' + T('rakam alag') + '\n' + T('Sirf 2B mein') + ': ' + r.only_2b.length + ' · ' + T('Sirf hamare paas') + ': ' + r.only_books.length + '\nITC: 2B ' + rs(r.itc_2b) + ' · ' + T('hamare bill') + ' ' + rs(r.itc_books) + '\n' + T(r.note)));
        [[T('Rakam alag'), r.mismatch], [T('Sirf 2B mein (hamare yahan chadhe nahi)'), r.only_2b], [T('Sirf hamare paas (supplier ne nahi dikhaya)'), r.only_books]].forEach(function (grp) {
          if (!grp[1].length) return;
          gstBox.appendChild(h('div', { class: 'small b mt' }, grp[0] + ' (' + grp[1].length + ')'));
          gstBox.appendChild(h('div', { class: 'card pad0 list' }, grp[1].slice(0, 60).map(function (x) { return h('div', { class: 'item' }, [h('div', { class: 'grow' }, [h('div', { class: 'small b' }, (x.name || x.gstin || '') + ' · ' + x.bill_no), h('div', { class: 'xs mute' }, (x.date || '') + ' · ' + (x.gstin || '') + (x.diff ? ' · tax ' + (x.diff > 0 ? '+' : '') + x.diff : ''))]), h('div', { class: 'small b' }, rs(x.total))]); })));
        });
      }).catch(function () { }); }); });
      pg.body.appendChild(UI.sec('GST'));
      pg.body.appendChild(h('div', { class: 'card' }, [h('div', { class: 'small mute mb' }, T('GSTR-1 ki file GST ke offline tool mein khol kar ank mila lein, phir portal par upload karein. 2B: portal ▸ Returns ▸ GSTR-2B ▸ Download JSON.')), mon, h('div', { class: 'mt' }, g1), b2, gstBox]));
    }

    // ───── har mahine ke kharche ─────
    if (API.can('accounts')) {
      pg.body.appendChild(UI.sec(T('Har mahine ke kharche (yaad)')));
      pg.body.appendChild(h('div', { class: 'card' }, [h('div', { class: 'small mute mb' }, T('Sahayak ya Telegram mein likhiye: "har mahine kiraya 15000 5 tarikh". Us din ke baad subah ke sandesh mein aata rahega jab tak chadh na jaaye. Hatane ke liye: "har mahine kiraya band".')), recBox]));
      API.call('books.recurring', {}).then(function (r) {
        recBox.innerHTML = '';
        if (!r.rows.length) { recBox.appendChild(h('div', { class: 'small' }, T('Abhi koi set nahi hai.'))); return; }
        recBox.appendChild(h('div', { class: 'card pad0 list' }, r.rows.map(function (x) { return h('div', { class: 'item' }, [h('div', { class: 'grow' }, [h('div', { class: 'small b' }, (x.done ? '✔ ' : (x.due ? '⏰ ' : '')) + x.name), h('div', { class: 'xs mute' }, x.day + ' ' + T('tarikh') + (x.done ? ' · ' + T('is mahine chadh gaya') : (x.due ? ' · ' + T('baaki hai') : '')))]), h('div', { class: 'small b' }, rs(x.amount))]); })));
      }).catch(function () { });
    }
    if (!API.can('accounts') && !(API.on('gst') && API.can('gst'))) pg.body.appendChild(h('div', { class: 'note' }, T('Ye screen accounts / GST wale login ke liye hai.')));
    return pg.el;
  };

  // ───────── Item aur Unit (Aur ▸ Item / Unit). Entry ke form mein bhi "+ Naya item" / "+ Naya unit" se yahi banta hai. ─────────
  Screens.items = function (p) {
    var wantUnit = p === 'unit';
    var pg = UI.page(wantUnit ? T('Unit') : T('Item'), wantUnit ? T('m, kg, pcs … aur apne unit') : T('kapda aur accessory · naam, unit, HSN, GST'), { back: '#/more' });
    var listBox = h('div'), unitBox = h('div'), canEdit = API.can('masters'), data = { items: [], units: [] };
    function load() { return API.call('masters.items', {}).then(function (r) { data = r; var m = API.state.masters; if (m) { m.units = r.units; m.items = r.items.filter(function (x) { return String(x.active) !== 'false'; }); } draw(); }).catch(function (e) { listBox.innerHTML = ''; listBox.appendChild(h('div', { class: 'note red' }, e.message)); }); }
    function editItem(it) {
      it = it || {};
      var name = UI.input(it.name || ''), cat = UI.select([['fabric', T('Fabric (kapda)')], ['accessory', T('Accessory (button, zip, dhaaga...)')]], it.category || 'fabric'), unit = Quick.unitSelect(it.unit || 'm'), hsn = UI.input(it.hsn || ''), gst = UI.input(it.gst_rate === undefined || it.gst_rate === '' ? '' : String(it.gst_rate), { type: 'number', ph: '5' });
      var act = UI.select([['true', T('Chalu')], ['false', T('Band (list mein nahi dikhega)')]], String(it.active) === 'false' ? 'false' : 'true');
      var s = UI.sheet(it.id ? T('Item badlo') : T('Naya item'), h('div', null, [
        UI.field(T('Naam'), name), h('div', { class: 'grid2' }, [UI.field(T('Kism'), cat), UI.field(T('Unit'), unit)]), h('div', { class: 'grid2' }, [UI.field('HSN', hsn), UI.field('GST %', gst)]),
        it.id ? UI.field(T('Haalat'), act) : null,
        it.id ? h('div', { class: 'xs mute mb' }, T('Naam ya unit badalne se purane bill nahi badalte: un par jo likha tha wahi rehta hai.')) : null,
        UI.btn(T('Save'), 'gold', function () {
          var n = name.value.trim(); if (!n) throw new Error(T('Naam zaroori hai'));
          var twin = data.items.filter(function (x) { return x.id !== it.id && String(x.name).toLowerCase().replace(/\s+/g, '') === n.toLowerCase().replace(/\s+/g, ''); })[0];
          if (twin) throw new Error('"' + twin.name + '" ' + T('pehle se hai.'));
          return API.call('masters.saveItem', { id: it.id || '', name: n, category: cat.value, unit: unit.value, hsn: hsn.value.trim(), gst_rate: gst.value === '' ? 0 : Number(gst.value), active: it.id ? act.value === 'true' : true }).then(function () { s.close(); UI.toast(T('Save ho gaya') + ' ✔', 'ok'); return load(); });
        })
      ]));
    }
    function addUnit() { Quick.unit()().then(function (u) { if (u) { UI.toast('"' + u.name + '" ' + T('unit ban gaya') + ' ✔', 'ok'); load(); } }); }
    function draw() {
      listBox.innerHTML = ''; unitBox.innerHTML = '';
      var BASE = { m: 1, kg: 1, pcs: 1, thaan: 1 }, usedBy = {};
      data.items.forEach(function (x) { var k = String(x.unit || '').toLowerCase(); usedBy[k] = (usedBy[k] || 0) + 1; });
      unitBox.appendChild(h('div', { class: 'card' }, [
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px' } }, data.units.map(function (u) {
          var k = String(u).toLowerCase(), n = usedBy[k] || 0, mine = !BASE[k];
          return h('span', { class: 'pill', style: { display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 12px', border: '1px solid var(--line)', borderRadius: '20px', fontWeight: '600' } }, [u, n ? h('span', { class: 'xs mute' }, '· ' + n) : null,
            (mine && !n && canEdit) ? h('button', { 'aria-label': 'Remove', style: { background: 'none', border: 'none', color: 'var(--red,#c0392b)', fontSize: '16px', padding: '0 2px' }, onClick: function () { UI.confirm('"' + u + '" ' + T('unit hata dein?'), T('Hatao')).then(function (ok) { if (ok) API.call('masters.saveUnit', { name: u, remove: true }).then(load).catch(function (e) { UI.toast(e.message, 'err', 7000); }); }); } }, '×') : null]);
        })),
        h('div', { class: 'xs mute mt' }, T('Ank = kitne item mein laga hai. m, kg, pcs, thaan pehle se bane hain. Apna unit tabhi hatta hai jab kisi item mein na laga ho.')),
        h('div', { class: 'mt' }, UI.btn('+ ' + T('Naya unit'), 'ghost', addUnit))
      ]));
      if (wantUnit) return;
      if (canEdit) listBox.appendChild(h('div', { class: 'mb' }, UI.btn('+ ' + T('Naya item'), 'gold', function () { editItem(null); })));
      if (!data.items.length) { listBox.appendChild(h('div', { class: 'note' }, T('Abhi koi item nahi hai. Kharid ka bill banate waqt bhi "+ Naya item" se ban jaata hai.'))); return; }
      var rows = data.items.slice().sort(function (a, b) { return (String(a.active) === 'false') - (String(b.active) === 'false') || String(a.name).localeCompare(String(b.name)); });
      listBox.appendChild(h('div', { class: 'card pad0 list' }, rows.map(function (x) {
        var off = String(x.active) === 'false';
        return h('div', { class: 'item' + (canEdit ? ' click' : ''), style: off ? { opacity: '.5' } : null, onClick: canEdit ? function () { editItem(x); } : null }, [
          h('div', { class: 'grow' }, [h('div', { class: 't' }, x.name + (off ? ' · ' + T('band') : '')), h('div', { class: 's' }, (x.category === 'accessory' ? T('Accessory') : T('Fabric')) + ' · ' + (x.unit || 'm') + (x.hsn ? ' · HSN ' + x.hsn : '') + (Number(x.gst_rate) ? ' · GST ' + x.gst_rate + '%' : ''))]),
          canEdit ? UI.icon('edit', 18) : null]);
      })));
    }
    if (!wantUnit) { pg.body.appendChild(listBox); pg.body.appendChild(UI.sec(T('Unit'))); }
    pg.body.appendChild(unitBox);
    listBox.appendChild(UI.spinner());
    (API.masters ? API.masters() : Promise.resolve()).then(load, load);
    return pg.el;
  };
})();
