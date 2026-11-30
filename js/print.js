/* Print — everything prints from the browser (Print ▸ "Save as PDF" also works): QR labels (A4 sheet / thermal 50×30 / 75×50),
   handover parchi / job-work challan, sale invoice, party statement. QR is generated here (qr.js) — nothing is sent to any outside site. */
window.Print = (function () {
  var h = UI.h, esc = UI.esc;
  function qrSvg(text) {
    var q = qrEncode_(text, 'M'), n = q.size, m = q.modules, d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) d += 'M' + c + ' ' + r + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" shape-rendering="crispEdges"><rect x="-2" y="-2" width="' + (n + 4) + '" height="' + (n + 4) + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }
  function show(html, pageCss) {
    var root = document.getElementById('print-root');
    root.innerHTML = (pageCss ? '<style>@page{' + pageCss + '}</style>' : '<style>@page{size:A4;margin:8mm}</style>') + html;
    setTimeout(function () { try { window.print(); } catch (e) { UI.toast(T('Print yahan nahi chal raha — browser ke menu se Print karein'), 'err'); } }, 120);
  }
  /** Sharten: har line ek point. */
  function points(text) { var ls = String(text || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(String); return ls.length ? '<div style="font-size:10.5px;margin-top:6px">' + (ls.length > 1 ? '<b>Terms</b><br>' : '') + ls.map(function (x, i) { return (ls.length > 1 ? (i + 1) + '. ' : '') + esc(x); }).join('<br>') + '</div>' : ''; }
  /** Chhape kaagaz par bhi dukaan ke apne shabd (kanooni title jaise TAX INVOICE / DELIVERY CHALLAN nahi badalte). */
  function W(s) { return window.Words ? Words.apply(s, 'hinglish') : s; }
  function shopHead(title) {
    var s = API.state.settings;
    return '<div class="hd"><div><h1>' + esc(s.shop_name || API.brand.name) + '</h1><div>' + esc([s.shop_address, s.shop_city].filter(String).join(', ')) + '</div><div>' + (s.shop_phone ? 'Ph: ' + esc(s.shop_phone) + ' ' : '') + (s.shop_gstin ? ' GSTIN: ' + esc(s.shop_gstin) : '') + '</div></div><div style="text-align:right"><h2>' + esc(title) + '</h2></div></div>';
  }
  function labelHtml(l) { return '<div class="qlbl">' + qrSvg(l.url) + '<div class="tx"><b>' + esc(l.code) + '</b>' + esc(l.shop_name) + '<br>' + esc(l.design_name) + (l.colour ? ' · ' + esc(l.colour) : '') + (l.component ? ' · ' + esc(l.component) : '') + '<br>' + l.qty + ' pcs · ' + esc(UI.fdate(l.date)) + '</div></div>'; }
  /** p: { adda_id } or { bundle_ids } → asks format, then prints. */
  function labels(p) {
    API.call('labels.get', p).then(function (ls) {
      var prev = h('div', { class: 'card mb', html: '<div class="qlbl" style="border:0">' + qrSvg(ls[0].url) + '<div class="tx" style="font-size:12px"><b style="font-size:15px">' + esc(ls[0].code) + '</b>' + esc(ls[0].design_name) + '<br>' + ls[0].qty + ' pcs</div></div>' });
      var s = UI.sheet(ls.length + ' ' + T('QR label'), h('div', null, [prev, h('div', { class: 'kbig' }, [
        h('button', { class: 'btn gold', onClick: function () { s.close(); show('<div class="labels">' + ls.map(labelHtml).join('') + '</div>', 'size:A4;margin:6mm'); } }, 'A4 sheet (3 × n)'),
        h('button', { class: 'btn ghost', onClick: function () { s.close(); show('<div class="labels thermal">' + ls.map(labelHtml).join('') + '</div>', 'size:50mm 30mm;margin:0'); } }, 'Thermal 50 × 30 mm'),
        h('button', { class: 'btn ghost', onClick: function () { s.close(); show('<div class="labels thermal big">' + ls.map(labelHtml).join('') + '</div>', 'size:75mm 50mm;margin:0'); } }, 'Thermal 75 × 50 mm'),
        API.on('whatsapp_share') ? h('button', { class: 'btn ghost', onClick: function () { UI.waShare(ls.map(function (l) { return l.code + ' · ' + l.design_name + ' · ' + l.qty + ' pcs\n' + l.url; }).join('\n\n')); } }, [UI.icon('wa', 18), T('Link WhatsApp karo (bina printer)')]) : null])]));
    }, UI.err);
  }
  /** Handover parchi; becomes a Rule-55 style job-work challan when a challan number exists. */
  function challan(hd, adda) {
    var s = API.state.settings, isCh = !!hd.challan_no, pt = API.state.masters && API.state.masters.partyById[hd.to_holder], pf = API.state.masters && API.state.masters.partyById[hd.from_holder];
    var body = shopHead(isCh ? 'DELIVERY CHALLAN (Job Work)' : W('MAAL PARCHI')) +
      '<table><tr><th>' + (isCh ? 'Challan No.' : W('Parchi No.')) + '</th><td>' + esc(hd.challan_no || hd.code) + '</td><th>Date</th><td>' + esc(UI.fdate(hd.date)) + '</td></tr>' +
      '<tr><th>From</th><td>' + esc(hd.from_name) + (pf && pf.gstin ? '<br>GSTIN: ' + esc(pf.gstin) : '') + '</td><th>To</th><td>' + esc(hd.to_name) + (pt ? '<br>' + esc([pt.address, pt.city].filter(String).join(', ')) + (pt.gstin ? '<br>GSTIN: ' + esc(pt.gstin) : '') : '') + '</td></tr></table>' +
      '<table><tr><th>#</th><th>Description</th><th>' + esc(API.term('Adda')) + ' / Bundle</th><th>Process</th><th class="r">Qty (pcs)</th></tr><tr><td>1</td><td>' + esc(adda.design_name || '') + (isCh ? ' — cut pieces for job work (not for sale)' : '') + '</td><td>' + esc((adda.code || '') + ' · ' + hd.bundle_code) + '</td><td>' + esc(hd.process === 'shop' ? 'Return to shop' : API.procName(hd.process)) + '</td><td class="r"><b>' + hd.qty_sent + '</b></td></tr></table>' +
      (isCh ? '<p style="font-size:10.5px;margin-top:6px">Goods sent for job work under Sec. 143 of the CGST Act; GST not payable on this movement. To be returned within one year.</p>' : '') +
      (hd.notes ? '<p>Note: ' + esc(hd.notes) + '</p>' : '') + points(s.challan_terms) + '<div class="sign"><div>Bhejne wale ke sign</div><div>Paane wale ke sign / ginti: ________</div></div>';
    if (API.on('qr')) {
      API.call('labels.get', { bundle_ids: [hd.bundle_id] }).then(function (ls) { show('<div class="pr">' + body + '<div style="margin-top:10mm;display:flex;gap:6mm;align-items:center"><div style="width:30mm">' + qrSvg(ls[0].url) + '</div><div style="font-size:11px">Karigar: phone ke camera se ye QR scan karein →<br><b>मिला / काम पूरा / भेजा</b> ek button mein.</div></div></div>'); }, function () { show('<div class="pr">' + body + '</div>'); });
    } else show('<div class="pr">' + body + '</div>');
  }
  function invoice(s) {
    var st = API.state.settings, gst = s.doc_type === 'invoice' || (s.doc_type === 'credit_note' && (Number(s.cgst) + Number(s.igst)) > 0), title = s.doc_type === 'credit_note' ? 'CREDIT NOTE' : (gst ? 'TAX INVOICE' : 'BILL / ESTIMATE');
    var rows = s.lines.map(function (l, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(l.design_name) + [l.colour, l.size, l.grade === 'B' ? 'B-grade' : ''].filter(String).map(function (x) { return ' · ' + esc(x); }).join('') + '</td>' + (gst ? '<td>' + esc(l.hsn || '') + '</td>' : '') + '<td class="r">' + l.qty + '</td><td class="r">' + Number(l.rate).toFixed(2) + '</td>' + (gst ? '<td class="r">' + l.gst_rate + '%</td>' : '') + '<td class="r">' + Number(l.amount).toFixed(2) + '</td></tr>'; }).join('');
    var tot = '<tr><th colspan="' + (gst ? 6 : 4) + '" class="r">Taxable</th><td class="r">' + Number(s.taxable).toFixed(2) + '</td></tr>' + (Number(s.cgst) ? '<tr><th colspan="6" class="r">CGST</th><td class="r">' + Number(s.cgst).toFixed(2) + '</td></tr><tr><th colspan="6" class="r">SGST</th><td class="r">' + Number(s.sgst).toFixed(2) + '</td></tr>' : '') + (Number(s.igst) ? '<tr><th colspan="6" class="r">IGST</th><td class="r">' + Number(s.igst).toFixed(2) + '</td></tr>' : '') + (Number(s.round_off) ? '<tr><th colspan="' + (gst ? 6 : 4) + '" class="r">Round off</th><td class="r">' + Number(s.round_off).toFixed(2) + '</td></tr>' : '') + '<tr><th colspan="' + (gst ? 6 : 4) + '" class="r">TOTAL</th><td class="r"><b>' + UI.money(s.total) + '</b></td></tr>';
    show('<div class="pr">' + shopHead(title) + '<table><tr><th>No.</th><td>' + esc(s.no) + '</td><th>Date</th><td>' + esc(UI.fdate(s.date)) + '</td></tr><tr><th>Buyer</th><td colspan="3"><b>' + esc(s.cust_name) + '</b>' + (s.cust_address ? '<br>' + esc(s.cust_address) : '') + (s.cust_mobile ? '<br>Ph: ' + esc(s.cust_mobile) : '') + (s.cust_gstin ? '<br>GSTIN: ' + esc(s.cust_gstin) : '') + '</td></tr>' + (s.transport ? '<tr><th>Transport</th><td colspan="3">' + esc(s.transport) + '</td></tr>' : '') + '</table>' +
      '<table><tr><th>#</th><th>Item</th>' + (gst ? '<th>HSN</th>' : '') + '<th class="r">Pcs</th><th class="r">Rate</th>' + (gst ? '<th class="r">GST</th>' : '') + '<th class="r">Amount</th></tr>' + rows + tot + '</table>' +
      (st.bank_account ? '<p style="margin-top:6px">Bank: ' + esc(st.bank_name) + ' · A/c ' + esc(st.bank_account) + ' · IFSC ' + esc(st.bank_ifsc) + (st.upi_id ? ' · UPI ' + esc(st.upi_id) : '') + '</p>' : '') + points(st.invoice_terms) + '<div class="sign"><div>Receiver</div><div>For ' + esc(st.shop_name || API.brand.name) + '</div></div></div>');
  }
  function statement(st) {
    var rows = st.rows.map(function (r) { return '<tr><td>' + esc(UI.fdate(r.date)) + '</td><td>' + esc(r.vno) + '</td><td>' + esc(r.narration) + '</td><td class="r">' + (r.dr ? Number(r.dr).toFixed(2) : '') + '</td><td class="r">' + (r.cr ? Number(r.cr).toFixed(2) : '') + '</td><td class="r">' + Math.abs(r.balance).toFixed(2) + (r.balance < 0 ? ' Cr' : ' Dr') + '</td></tr>'; }).join('');
    show('<div class="pr">' + shopHead('STATEMENT') + '<p><b>' + esc(st.party.name) + '</b> · ' + esc(UI.fdate(st.from)) + ' – ' + esc(UI.fdate(st.to)) + '</p><table><tr><th>Date</th><th>Voucher</th><th>Particulars</th><th class="r">Debit</th><th class="r">Credit</th><th class="r">Balance</th></tr><tr><td colspan="5">Opening</td><td class="r">' + Math.abs(st.opening).toFixed(2) + (st.opening < 0 ? ' Cr' : ' Dr') + '</td></tr>' + rows + '<tr><th colspan="5" class="r">Closing — ' + (st.closing < 0 ? 'payable to party' : 'receivable from party') + '</th><td class="r"><b>' + UI.money(Math.abs(st.closing)) + '</b></td></tr></table>' + points(API.state.settings.statement_note) + '</div>');
  }
  return { labels: labels, challan: challan, invoice: invoice, statement: statement, qrSvg: qrSvg };
})();
