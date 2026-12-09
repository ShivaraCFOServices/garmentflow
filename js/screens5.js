/* Screens 5 — Sahayak: apne shabdon mein likho (ya bol kar, ya photo bhejo) → entry ka khaaka → Save.
   Server teen seedhi chalata hai: niyam → yaad → AI. Jo AI ne ek baar samjha aur aapne Save kiya, wo "Seekha hua" mein jaata hai aur agli baar bina AI ke chalta hai. */
(function () {
  var h = UI.h;
  var conv = { msgs: [], draft: null, busy: false };
  var KEY = 'gf_sahayak_draft';
  try { var saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (saved && saved.draft) { conv.draft = saved.draft; conv.msgs.push({ who: 'bot', res: saved }); } } catch (e) { }
  function keep(res) { try { if (res && res.draft) sessionStorage.setItem(KEY, JSON.stringify(res)); else sessionStorage.removeItem(KEY); } catch (e) { } }

  /** Photo chhoti karke: ek AI ke liye (lambi side 1500px), ek parchi ke saath rakhne ke liye (chhoti, ~35 KB). */
  function shrink(file, done) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var make = function (side, q) { var k = Math.min(1, side / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
      var big = make(1500, 0.85), small = make(520, 0.6); if (small.length > 46000) small = make(380, 0.5);
      URL.revokeObjectURL(url); done(big, small);
    };
    img.onerror = function () { URL.revokeObjectURL(url); done('', ''); };
    img.src = url;
  }
  function actionName(a) { return { send: T('Bheja'), receive: T('Mila'), ready: T('Kaam poora'), payment: T('Paisa diya'), receipt: T('Paisa aaya'), expense: T('Kharcha'), parchi: T('Parchi'), purchase: T('Fabric kharid') }[a] || a; }
  function viaTag(via) { return via === 'ai' ? UI.tag(T('AI se samjha'), 'p') : via === 'memory' ? UI.tag(T('yaad se · AI nahi'), 'g') : UI.tag(T('seedha samjha · AI nahi'), 'k'); }

  Screens.sahayak = function () {
    var memBtn = h('button', { class: 'pillbtn', onClick: function () { memorySheet(); } }, T('Seekha hua'));
    var pg = UI.page(T('Sahayak'), T('likho, bolo ya photo bhejo — entry taiyaar'), { back: '#/home', right: memBtn });
    pg.body.style.paddingBottom = '150px';
    var top = h('div'), thread = h('div', { class: 'chat' });
    pg.body.appendChild(top); pg.body.appendChild(thread);

    var picked = [], thumbs = h('div', { class: 'chat-thumbs' });
    var file = h('input', { type: 'file', accept: 'image/*', style: { display: 'none' } });
    var ta = h('textarea', { rows: 1, class: 'chat-ta', placeholder: T('Yahan likhiye…') });
    var sendBtn = h('button', { class: 'chat-send', 'aria-label': 'Send', onClick: send }, UI.icon('send', 20));
    var camBtn = h('button', { class: 'chat-cam', 'aria-label': 'Photo', onClick: function () { file.click(); } }, UI.icon('plus', 22));
    file.addEventListener('change', function () { var f = file.files && file.files[0]; file.value = ''; if (!f) return; shrink(f, function (big, small) { if (!big) return UI.toast(T('Photo nahi khuli'), 'err'); picked = [{ big: big, small: small }]; drawThumbs(); }); });
    ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 800) { e.preventDefault(); send(); } });
    /** Mic: phone ka apna 'bol kar likho' (muft, AI nahi). Jis browser mein na ho wahan button nahi dikhta, keyboard ka mic chalta hai. */
    function micBtn() {
      var R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return null;
      var rec = null, on = false;
      var b = h('button', { class: 'chat-cam', 'aria-label': 'Mic', title: T('Bol kar likho'), onClick: function () {
        if (on) { try { rec.stop(); } catch (e) { } return; }
        rec = new R(); rec.lang = (window.I18N && I18N.lang === 'en') ? 'en-IN' : 'hi-IN'; rec.interimResults = false; rec.maxAlternatives = 1;
        rec.onresult = function (ev) { var s = ''; for (var i = ev.resultIndex; i < ev.results.length; i++) s += ev.results[i][0].transcript; ta.value = (ta.value ? ta.value.replace(/\s+$/, '') + ' ' : '') + s.trim(); ta.dispatchEvent(new Event('input')); };
        rec.onend = function () { on = false; b.style.background = ''; b.style.color = ''; };
        rec.onerror = function (ev) { on = false; b.style.background = ''; b.style.color = ''; if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') UI.toast(T('Mic ki permission nahi mili. Keyboard ka mic bhi isi box mein chalta hai.'), 'err'); };
        try { rec.start(); on = true; b.style.background = '#c0392b'; b.style.color = '#fff'; } catch (e2) { }
      } }, h('span', { html: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>' }));
      return b;
    }
    function drawThumbs() { thumbs.innerHTML = ''; picked.forEach(function (p, i) { thumbs.appendChild(h('div', { class: 'chat-thumb' }, [h('img', { src: p.small }), h('button', { 'aria-label': 'Remove', onClick: function () { picked.splice(i, 1); drawThumbs(); } }, '×')])); }); }
    pg.el.appendChild(h('div', { class: 'footbar col chat-bar' }, [thumbs, h('div', { class: 'chat-row' }, [camBtn, ta, micBtn(), sendBtn]), file]));

    function scrollEnd() { setTimeout(function () { window.scrollTo(0, document.body.scrollHeight); }, 30); }
    function draw() {
      thread.innerHTML = ''; top.innerHTML = '';
      if (!conv.msgs.length) {
        var eg = function (s) { return h('button', { class: 'chat-eg', onClick: function () { ta.value = s; ta.focus(); } }, s); };
        thread.appendChild(h('div', { class: 'card', style: { padding: '16px' } }, [
          h('div', { class: 'b', style: { fontSize: '16px' } }, T('Jaise bolte ho waise likho')),
          h('div', { class: 'small mute mt' }, T('Software ka har kaam yahin se: maal bheja / mila, cutting, bill, paisa, kharcha, naya item / unit / design / user, report. Kuch bhi poochho: "unit kaise banaye". Pehle khaaka dikhega, phir Save.')),
          h('div', { class: 'mt' }, [eg('251 ke 200 pcs salim ko silai ke liye bheje'), eg('251 salim se 195 mila'), eg('salim ko 5000 diye cash'), eg('chai 120'), eg('251 kahan hai'), eg('naya unit dozen'), eg('fabric average'), eg('sale bill kaise cancel kare')]),
          h('div', { class: 'xs mute mt' }, T('Bol kar likhna ho to mic dabaiye. Parchi ya supplier ke bill ki photo ke liye ＋ dabaiye.'))]));
        return;
      }
      var last = -1; conv.msgs.forEach(function (m, i) { if (m.who === 'bot' && m.res && m.res.draft && !m.res.answer) last = i; });
      conv.msgs.forEach(function (m, i) {
        if (m.who === 'me') thread.appendChild(h('div', { class: 'bub me' }, [m.img ? h('img', { src: m.img, class: 'bub-img' }) : null, m.text ? h('div', null, m.text) : null]));
        else if (m.typing) thread.appendChild(h('div', { class: 'bub bot' }, [h('span', { class: 'spin' }), ' ', T('samajh raha hoon…')]));
        else if (m.res && m.res.answer) thread.appendChild(h('div', { class: 'bub bot' }, [h('div', { class: 'mb' }, viaTag(m.res.via)), h('div', null, m.res.answer)]));
        else if (m.res && m.res.draft) thread.appendChild(card(m.res, i === last && !!conv.draft));
        else {
        {
          var kids2 = [h('div', null, m.text)];
          if (m.file && m.file.text) kids2.push(h('button', { class: 'btn ghost mt', onClick: (function (f) { return function () { var a = h('a', { href: URL.createObjectURL(new Blob([f.text], { type: f.mime || 'text/plain' })), download: f.name || 'file.txt' }); document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500); }; })(m.file) }, [UI.icon('file', 18), ' ', m.file.name]));
          if (m.buttons && m.buttons.length && i === conv.msgs.length - 1) m.buttons.forEach(function (row) { kids2.push(h('div', { style: { display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' } }, row.map(function (b) { return h('button', { class: 'btn ' + (/\|save$/.test(b.data) ? 'gold' : 'ghost'), style: { flex: '1 1 auto', minHeight: '42px' }, onClick: function () { if (b.go) { location.hash = b.go; return; } pressKaam(b); } }, b.text); }))); });
          thread.appendChild(h('div', { class: 'bub bot' + (m.err ? ' err' : (m.ok ? ' ok' : '')) }, kids2));
        }
          // abhi ki entry galat ho gayi? yahin se wapas (sirf kuch minute tak; server hi tay karta hai)
          if (m.undo) thread.appendChild(h('div', { class: 'xs mute', style: { margin: '-4px 0 10px 6px' } }, [T('Galat ho gaya?') + ' ', h('a', { href: 'javascript:void 0', onClick: function () { UI.confirm(T('Ye entry wapas loon?')).then(function (yes) { if (!yes) return; API.call('sahayak.undo', { command_id: UI.uid() }).then(function (r) { delete m.undo; conv.msgs.push({ who: 'bot', ok: true, text: r.message }); if (API.clearFast) API.clearFast(); draw(); }).catch(function (e) { delete m.undo; UI.err(e); draw(); }); }); } }, T('Wapas lo'))]));
        }
      });
      scrollEnd();
    }
    function line(k, v) { return h('div', { class: 'dr-row' }, [h('div', { class: 'dr-k' }, k), h('div', { class: 'dr-v' }, v)]); }
    function card(res, live) {
      var v = res.view || {}, d = res.draft, rows = [], a = d.action;
      if (v.adda) rows.push(line(API.term('Adda'), [h('div', { class: 'b' }, v.adda + (v.bundle && v.bundle !== v.adda ? ' · ' + v.bundle.split('/').pop() : '')), v.design ? h('div', { class: 'xs mute' }, v.design) : null]));
      if (a === 'send') { rows.push(line(T('Kisko'), [h('div', { class: 'b' }, v.party || '—'), v.process ? h('div', { class: 'xs mute' }, v.process) : null])); if (v.from) rows.push(line(T('Kahan se'), v.from)); }
      if (a === 'receive' && v.from) rows.push(line(T('Kahan se'), [h('div', { class: 'b' }, v.from + ' → ' + (v.to || '')), h('div', { class: 'xs mute' }, v.mode === 'transit' ? T('raaste wala maal') : T('karigar se wapas'))]));
      if (a === 'ready' && v.party) rows.push(line(API.term('Karigar'), h('div', { class: 'b' }, v.party)));
      if (['send', 'receive', 'ready'].indexOf(a) >= 0 && v.qty !== undefined) rows.push(line(T('Kitne'), [h('span', { style: { fontSize: '20px', fontWeight: 800 } }, v.qty + ' ' + T('pcs')), v.have !== undefined && v.have !== v.qty ? h('span', { class: 'xs mute' }, ' / ' + v.have) : null]));
      if (a === 'payment' || a === 'receipt') { rows.push(line(a === 'payment' ? T('Kisko') : T('Kisse'), [h('div', { class: 'b' }, v.party || '—'), v.balance !== undefined ? h('div', { class: 'xs mute' }, T('Abhi tak') + ': ' + (Math.abs(v.balance) < 0.5 ? T('barabar') : (v.balance < 0 ? T('dena') : T('lena')) + ' ' + UI.money(Math.abs(v.balance)))) : null])); }
      if (a === 'expense') rows.push(line(T('Head'), h('div', { class: 'b' }, v.ledger || '—')));
      if (a === 'parchi') rows.push(line(T('Dukaan'), [h('div', { class: 'b' }, v.supplier || '—'), v.photo ? h('div', { class: 'xs mute' }, T('photo saath hai')) : null]));
      if (a === 'purchase') { rows.push(line(T('Supplier'), [h('div', { class: 'b' }, v.supplier || '—'), v.bill_no ? h('div', { class: 'xs mute' }, T('Bill') + ' ' + v.bill_no) : null])); (v.lines || []).forEach(function (l) { rows.push(line(T('Maal'), [h('div', { class: 'b' }, l.item_name), h('div', { class: 'xs mute' }, UI.qty(l.qty) + ' ' + l.unit + ' × ' + UI.money(l.rate) + ' = ' + UI.money(l.qty * l.rate))])); }); }
      if (['payment', 'receipt', 'expense', 'parchi'].indexOf(a) >= 0) rows.push(line(T('Rakam'), [h('span', { style: { fontSize: '20px', fontWeight: 800 } }, v.amount ? UI.money(v.amount) : '—'), v.via ? h('span', { class: 'xs mute' }, ' · ' + v.via) : null]));
      if (a === 'purchase' && v.total) rows.push(line(T('Total'), h('span', { style: { fontSize: '20px', fontWeight: 800 } }, UI.money(v.total))));
      if (v.rate && a === 'send') rows.push(line(T('Rate'), UI.money(v.rate)));
      if (v.date) rows.push(line(T('Tareekh'), UI.fdate(v.date)));
      var kids = [h('div', { class: 'dr-h' }, [h('span', null, actionName(a) || T('Khaaka')), viaTag(res.via)]), h('div', null, rows)];
      if (v.options && live) kids.push(h('div', { class: 'mt' }, v.options.map(function (o) { return h('button', { class: 'btn ghost mb', style: { height: '44px', fontSize: '13.5px' }, onClick: function () { var nd = Object.assign({}, res.draft); if (o.bundle_id) nd.bundle_id = o.bundle_id; if (o.handover_id) nd.handover_id = o.handover_id; if (o.adda_no !== undefined) { nd.adda_no = o.adda_no; nd.bundle_id = o.bundle_id || ''; } recheck(nd, res.via); } }, o.label); })));
      if (res.missing && res.missing.length) kids.push(h('div', { class: 'note red small mt' }, [h('div', { class: 'b' }, T('Ye bata do')), res.missing.map(function (x) { return h('div', null, '• ' + x); })]));
      if (res.warnings && res.warnings.length) kids.push(h('div', { class: 'note small mt' }, [h('div', { class: 'b' }, T('Ek baar dekh lo')), res.warnings.map(function (x) { return h('div', null, '• ' + x); })]));
      if (v.note) kids.push(h('div', { class: 'xs mute mt' }, '💬 ' + v.note));
      if (live) {
        var saveBtn = h('button', { class: 'btn gold', disabled: !res.ready, onClick: function () { doSave(saveBtn); } }, [UI.icon('check', 20), T('Save')]);
        kids.push(h('div', { class: 'chat-acts mt' }, [saveBtn, h('button', { class: 'btn ghost', onClick: function () { editSheet(res); } }, T('Badlo'))]));
        kids.push(h('button', { class: 'chat-link', onClick: function () { conv.draft = null; keep(null); conv.msgs.push({ who: 'bot', text: T('Theek hai, ye chhod diya.') }); draw(); } }, T('Ye chhodo')));
      }
      return h('div', { class: 'card dr' + (live ? '' : ' old') }, kids);
    }
    function take(res) {
      conv.msgs = conv.msgs.filter(function (m) { return !m.typing; });
      conv.kaam = res.kaam_st || null;
      if (res.other) conv.msgs.push({ who: 'bot', text: res.reply, buttons: res.buttons || [], file: res.file || null });
      else if (res.answer) conv.msgs.push({ who: 'bot', res: res });
      else { conv.draft = res.draft; keep(res); conv.msgs.push({ who: 'bot', res: res }); }
      draw();
    }
    /** Cutting, nayi party, cash-bank, kami ka faisla wale button (wahi jo Telegram par aate hain). */
    function pressKaam(b) {
      if (conv.busy) return; conv.busy = true;
      conv.msgs.push({ who: 'me', text: b.text }); conv.msgs.push({ who: 'bot', typing: true }); draw();
      API.call('sahayak.read', { press: String(b.data).replace(/^Z\|/, ''), kaam_st: conv.kaam }).then(function (res) { conv.busy = false; take(res); }).catch(fail);
    }
    function fail(e) { conv.busy = false; conv.msgs = conv.msgs.filter(function (m) { return !m.typing; }); conv.msgs.push({ who: 'bot', err: true, text: e.message }); draw(); }
    function send() {
      var text = ta.value.trim(), p = picked[0];
      if (conv.busy || (!text && !p)) return;
      conv.busy = true;
      conv.msgs.push({ who: 'me', text: text, img: p ? p.small : '' }); conv.msgs.push({ who: 'bot', typing: true });
      ta.value = ''; ta.style.height = 'auto'; picked = []; drawThumbs(); draw();
      API.call('sahayak.read', { text: text, images: p ? [{ data: p.big.replace(/^data:[^,]*,/, ''), mime: 'image/jpeg' }] : [], thumb: p ? p.small : '', draft: conv.draft, kaam_st: conv.kaam }).then(function (res) { conv.busy = false; take(res); }).catch(fail);
    }
    function recheck(d, via) { API.call('sahayak.check', { draft: d }).then(function (r) { r.via = via; take(r); }).catch(UI.err); }
    function doSave(btn) {
      if (conv.busy) return; conv.busy = true; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
      API.call('sahayak.save', { draft: conv.draft, command_id: UI.uid() }).then(function (r) {
        conv.busy = false; conv.draft = null; keep(null); if (API.clearFast) API.clearFast(); API.masters(true).catch(function () { });
        var n = (r.learnt ? r.learnt.alias + r.learnt.pattern : 0);
        conv.msgs.forEach(function (m) { delete m.undo; });
        conv.msgs.push({ who: 'bot', ok: true, undo: !!r.can_fix, text: r.message + (n ? '\n' + T('Yaad rakh liya: agli baar aisa sandesh bina AI ke samajh lunga.') : '') }); draw();
      }).catch(function (e) { conv.busy = false; UI.toast(e.message, 'err'); draw(); });
    }
    function editSheet(res) {
      var d = Object.assign({}, res.draft), a = d.action, m = API.state.masters || { parties: [], processes: [] }, kids = [];
      var types = a === 'receipt' ? ['Customer'] : (a === 'payment' ? ['Karigar', 'Supplier'] : ['Karigar']);
      var party = UI.select([['', T('Chuniye')]].concat(m.parties.filter(function (p) { return types.indexOf(p.type) >= 0 || p.id === d.party_id; }).map(function (p) { return [p.id, p.name]; })), d.party_id || '');
      var qty = UI.input(d.qty || '', { type: 'number' }), amt = UI.input(d.amount || '', { type: 'number' }), mode = d.mode || 'cash';
      var proc = UI.select([['', T('Agla kaam (apne aap)')]].concat((m.processes || []).map(function (p) { return [p.code, p.name]; })), d.process || '');
      if (['send', 'receive', 'ready', 'payment', 'receipt'].indexOf(a) >= 0) kids.push(UI.field(a === 'receipt' ? T('Kisse') : (a === 'payment' || a === 'send' ? T('Kisko') : API.term('Karigar')), party));
      if (a === 'send') kids.push(UI.field(T('Kaam'), proc));
      if (a === 'send' || a === 'receive') kids.push(UI.field(T('Kitne pcs'), qty));
      if (['payment', 'receipt', 'expense', 'parchi'].indexOf(a) >= 0) { kids.push(UI.field(T('Rakam') + ' ₹', amt)); if (a !== 'parchi') kids.push(UI.field(T('Kahan se / kahan'), UI.seg([['cash', 'Cash'], ['bank', 'Bank']], mode, function (x) { mode = x; }))); }
      kids.push(UI.btn(T('Theek hai'), 'gold', function () {
        if (party.value !== (d.party_id || '')) { d.party_id = party.value; d.bundle_id = ''; d.handover_id = ''; }
        if (a === 'send') d.process = proc.value;
        if (a === 'send' || a === 'receive') d.qty = UI.num(qty.value) || '';
        if (['payment', 'receipt', 'expense', 'parchi'].indexOf(a) >= 0) { d.amount = UI.num(amt.value) || ''; if (a !== 'parchi') d.mode = mode; }
        return API.call('sahayak.check', { draft: d }).then(function (r) { s.close(); r.via = res.via; conv.msgs.push({ who: 'me', text: T('(haath se badla)') }); take(r); });
      }));
      var s = UI.sheet(T('Khaaka badlo'), h('div', null, kids));
    }
    function memorySheet() {
      var box = h('div', null, UI.spinner());
      var s = UI.sheet(T('Seekha hua'), box);
      function fill(d) {
        box.innerHTML = '';
        var u = d.usage, total = u.rule + u.memory + u.ai;
        box.appendChild(h('div', { class: 'note small mb' }, [h('div', { class: 'b' }, T('Is mahine') + ': ' + total + ' ' + T('sandesh')), h('div', null, T('seedha samjha') + ' ' + u.rule + ' · ' + T('yaad se') + ' ' + u.memory + ' · AI ' + u.ai), h('div', { class: 'xs mute', style: { marginTop: '4px' } }, d.ai_ready ? T('AI chalu hai. Jo AI ek baar samajh le aur aap Save karo, wo yahan aa jaata hai aur agli baar AI nahi lagti.') : T('AI band hai. Seedhe shabd aur seekhi hui cheezein phir bhi chalti hain.'))]));
        if (!d.rows.length) box.appendChild(UI.empty(T('Abhi kuch seekha nahi. Jaise jaise aap likhoge, yahan judta jayega.')));
        else box.appendChild(h('div', { class: 'card pad0 list' }, d.rows.map(function (r) {
          var kind = r.kind === 'alias' ? T('shabd') : (r.kind === 'kpattern' ? T('karigar ka vaakya') : T('vaakya'));
          return h('div', { class: 'item' }, [h('div', { class: 'grow' }, [h('div', { class: 't', style: { whiteSpace: 'normal' } }, r.kind === 'alias' ? '"' + r.key + '" = ' + r.means : r.key), h('div', { class: 's' }, kind + (r.kind === 'alias' ? '' : ' → ' + actionName(r.means)) + ' · ' + r.hits + ' ' + T('baar kaam aaya') + (r.source === 'ai' ? ' · AI' : ''))]), API.can('settings') ? h('button', { class: 'iconbtn', style: { color: 'var(--red)' }, 'aria-label': 'Delete', onClick: function () { API.call('memory.remove', { id: r.id }).then(fill, UI.err); } }, UI.icon('x', 18)) : null]);
        })));
      }
      API.call('memory.list', {}).then(fill).catch(function (e) { box.innerHTML = ''; box.appendChild(h('div', { class: 'note red' }, e.message)); });
    }
    API.masters().catch(function () { });
    draw();
    return pg.el;
  };
})();
