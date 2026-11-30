/* AUTO-COPIED from backend/Qr.gs by build/build-demo.js */
/**
 * ============================================================
 *  Qr.gs — QR code generator (pure Apps Script, no external service)
 *  Why it is needed: JavaScript does NOT run inside PDF `newBlob(html).getAs('pdf')`,
 *  so the QR is rendered to PNG on the server and embedded as a base64 data URI
 *  (exactly like the logo).
 *  Client invoice data never goes to any third-party site.
 *
 *  Public:
 *    qrDataUri_(text, opts)  -> 'data:image/png;base64,...'  ('' agar text khali)
 *    qrEncode_(text, ecName) -> { size, modules, version }
 * ============================================================
 */

// ---------- Spec tables (from QR ISO/IEC 18004, generated — not typed by hand) ----------
var QR_RS_BLOCK_TABLE = [[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]];

var QR_PATTERN_POSITION_TABLE = [[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]];

var QR_G15 = 1335, QR_G18 = 7973, QR_G15_MASK = 21522;

// ECC: bits = the 2-bit indicator from the QR spec, off = offset into RS_BLOCK_TABLE
var QR_EC = { L:{bits:1, off:0}, M:{bits:0, off:1}, Q:{bits:3, off:2}, H:{bits:2, off:3} };

// ---------- GF(256) ----------
var QR_EXP = [], QR_LOG = [];
(function(){
  for (var i=0;i<256;i++){ QR_EXP.push(0); QR_LOG.push(0); }
  for (var i=0;i<8;i++) QR_EXP[i] = 1 << i;
  for (var i=8;i<256;i++) QR_EXP[i] = QR_EXP[i-4] ^ QR_EXP[i-5] ^ QR_EXP[i-6] ^ QR_EXP[i-8];
  for (var i=0;i<255;i++) QR_LOG[QR_EXP[i]] = i;
})();
function qrGlog_(n){ if (n < 1) throw new Error('QR glog('+n+')'); return QR_LOG[n]; }
function qrGexp_(n){ while (n < 0) n += 255; while (n >= 256) n -= 255; return QR_EXP[n]; }

// ---------- Polynomial ----------
function qrPoly_(num, shift){
  var offset = 0;
  while (offset < num.length && num[offset] === 0) offset++;
  var r = [];
  for (var i=0;i<num.length-offset;i++) r.push(num[offset+i]);
  for (var i=0;i<shift;i++) r.push(0);
  return r;
}
function qrPolyMul_(a, b){
  var r = [];
  for (var i=0;i<a.length+b.length-1;i++) r.push(0);
  for (var i=0;i<a.length;i++)
    for (var j=0;j<b.length;j++)
      r[i+j] ^= qrGexp_(qrGlog_(a[i]) + qrGlog_(b[j]));
  return qrPoly_(r, 0);
}
function qrPolyMod_(a, e){
  if (a.length - e.length < 0) return a;
  var ratio = qrGlog_(a[0]) - qrGlog_(e[0]);
  var num = a.slice(0);
  for (var i=0;i<e.length;i++) num[i] ^= qrGexp_(qrGlog_(e[i]) + ratio);
  return qrPolyMod_(qrPoly_(num, 0), e);
}
function qrRsPoly_(ecLen){
  var a = [1];
  for (var i=0;i<ecLen;i++) a = qrPolyMul_(a, [1, qrGexp_(i)]);
  return a;
}

// ---------- RS blocks ----------
function qrRsBlocks_(version, ecName){
  var off = QR_EC[ecName].off;
  var raw = QR_RS_BLOCK_TABLE[(version-1)*4 + off];
  var blocks = [];
  for (var i=0;i<raw.length;i+=3){
    var count = raw[i], total = raw[i+1], data = raw[i+2];
    for (var j=0;j<count;j++) blocks.push({ total:total, data:data });
  }
  return blocks;
}

// ---------- Bit buffer ----------
function QrBits_(){ this.buf = []; this.len = 0; }
QrBits_.prototype.putBit = function(b){
  var i = Math.floor(this.len / 8);
  if (this.buf.length <= i) this.buf.push(0);
  if (b) this.buf[i] |= (0x80 >>> (this.len % 8));
  this.len++;
};
QrBits_.prototype.put = function(num, len){
  for (var i=0;i<len;i++) this.putBit(((num >>> (len-i-1)) & 1) === 1);
};

// ---------- Data + ECC ----------
function qrLenBits_(version){ return version < 10 ? 8 : 16; }

function qrCreateData_(version, ecName, bytes){
  var rsBlocks = qrRsBlocks_(version, ecName);
  var buf = new QrBits_();
  buf.put(4, 4);                              // mode: 8-bit byte
  buf.put(bytes.length, qrLenBits_(version)); // char count
  for (var i=0;i<bytes.length;i++) buf.put(bytes[i], 8);

  var totalData = 0;
  for (var i=0;i<rsBlocks.length;i++) totalData += rsBlocks[i].data;
  if (buf.len > totalData * 8) return null; // will not fit in this version

  if (buf.len + 4 <= totalData * 8) buf.put(0, 4);   // terminator
  while (buf.len % 8 !== 0) buf.putBit(false);
  while (true){
    if (buf.buf.length >= totalData) break;
    buf.buf.push(0xEC);
    if (buf.buf.length >= totalData) break;
    buf.buf.push(0x11);
  }
  return qrCreateBytes_(buf, rsBlocks);
}

function qrCreateBytes_(buf, rsBlocks){
  var offset = 0, maxDc = 0, maxEc = 0, dcdata = [], ecdata = [];
  for (var r=0;r<rsBlocks.length;r++){
    var dcCount = rsBlocks[r].data, ecCount = rsBlocks[r].total - dcCount;
    maxDc = Math.max(maxDc, dcCount); maxEc = Math.max(maxEc, ecCount);
    var dc = [];
    for (var i=0;i<dcCount;i++) dc.push(0xff & buf.buf[i+offset]);
    offset += dcCount;
    dcdata.push(dc);
    var rsPoly = qrRsPoly_(ecCount);
    var modPoly = qrPolyMod_(qrPoly_(dc, rsPoly.length-1), rsPoly);
    var ec = [];
    for (var i=0;i<rsPoly.length-1;i++){
      var idx = i + modPoly.length - (rsPoly.length-1);
      ec.push(idx >= 0 ? modPoly[idx] : 0);
    }
    ecdata.push(ec);
  }
  var total = 0;
  for (var r=0;r<rsBlocks.length;r++) total += rsBlocks[r].total;
  var data = [];
  for (var i=0;i<maxDc;i++) for (var r=0;r<rsBlocks.length;r++) if (i < dcdata[r].length) data.push(dcdata[r][i]);
  for (var i=0;i<maxEc;i++) for (var r=0;r<rsBlocks.length;r++) if (i < ecdata[r].length) data.push(ecdata[r][i]);
  return data;
}

// ---------- BCH ----------
function qrBchDigit_(data){ var d = 0; while (data !== 0){ d++; data >>>= 1; } return d; }
function qrBchTypeInfo_(data){
  var d = data << 10;
  while (qrBchDigit_(d) - qrBchDigit_(QR_G15) >= 0) d ^= (QR_G15 << (qrBchDigit_(d) - qrBchDigit_(QR_G15)));
  return ((data << 10) | d) ^ QR_G15_MASK;
}
function qrBchTypeNumber_(data){
  var d = data << 12;
  while (qrBchDigit_(d) - qrBchDigit_(QR_G18) >= 0) d ^= (QR_G18 << (qrBchDigit_(d) - qrBchDigit_(QR_G18)));
  return (data << 12) | d;
}

// ---------- Mask ----------
function qrMask_(p, i, j){
  switch(p){
    case 0: return (i+j) % 2 === 0;
    case 1: return i % 2 === 0;
    case 2: return j % 3 === 0;
    case 3: return (i+j) % 3 === 0;
    case 4: return (Math.floor(i/2) + Math.floor(j/3)) % 2 === 0;
    case 5: return (i*j)%2 + (i*j)%3 === 0;
    case 6: return ((i*j)%2 + (i*j)%3) % 2 === 0;
    case 7: return ((i*j)%3 + (i+j)%2) % 2 === 0;
  }
  throw new Error('QR mask '+p);
}

// ---------- Matrix build ----------
function qrBuild_(version, ecName, data, maskPattern){
  var size = version*4 + 17;
  var m = [];
  for (var r=0;r<size;r++){ var row=[]; for (var c=0;c<size;c++) row.push(null); m.push(row); }

  function probe(row, col){
    for (var r=-1;r<=7;r++){
      if (row+r <= -1 || size <= row+r) continue;
      for (var c=-1;c<=7;c++){
        if (col+c <= -1 || size <= col+c) continue;
        m[row+r][col+c] = (0<=r&&r<=6&&(c===0||c===6)) || (0<=c&&c<=6&&(r===0||r===6)) || (2<=r&&r<=4&&2<=c&&c<=4);
      }
    }
  }
  probe(0,0); probe(size-7,0); probe(0,size-7);

  var pos = QR_PATTERN_POSITION_TABLE[version-1];
  for (var i=0;i<pos.length;i++) for (var j=0;j<pos.length;j++){
    var row = pos[i], col = pos[j];
    if (m[row][col] !== null) continue;
    for (var r=-2;r<=2;r++) for (var c=-2;c<=2;c++)
      m[row+r][col+c] = (r===-2||r===2||c===-2||c===2||(r===0&&c===0));
  }

  for (var r=8;r<size-8;r++) if (m[r][6] === null) m[r][6] = (r % 2 === 0);
  for (var c=8;c<size-8;c++) if (m[6][c] === null) m[6][c] = (c % 2 === 0);

  var ti = qrBchTypeInfo_((QR_EC[ecName].bits << 3) | maskPattern);
  for (var i=0;i<15;i++){
    var mod = ((ti >> i) & 1) === 1;
    if (i < 6) m[i][8] = mod; else if (i < 8) m[i+1][8] = mod; else m[size-15+i][8] = mod;
    if (i < 8) m[8][size-i-1] = mod; else if (i < 9) m[8][15-i-1+1] = mod; else m[8][15-i-1] = mod;
  }
  m[size-8][8] = true; // fixed dark module

  if (version >= 7){
    var vn = qrBchTypeNumber_(version);
    for (var i=0;i<18;i++){
      var mod = ((vn >> i) & 1) === 1;
      m[Math.floor(i/3)][i%3 + size-8-3] = mod;
      m[i%3 + size-8-3][Math.floor(i/3)] = mod;
    }
  }

  // data mapping (zig-zag)
  var inc = -1, row = size-1, bitIndex = 7, byteIndex = 0;
  for (var col = size-1; col > 0; col -= 2){
    if (col === 6) col--;
    while (true){
      for (var c=0;c<2;c++){
        if (m[row][col-c] === null){
          var dark = false;
          if (byteIndex < data.length) dark = (((data[byteIndex] >>> bitIndex) & 1) === 1);
          if (qrMask_(maskPattern, row, col-c)) dark = !dark;
          m[row][col-c] = dark;
          bitIndex--;
          if (bitIndex === -1){ byteIndex++; bitIndex = 7; }
        }
      }
      row += inc;
      if (row < 0 || size <= row){ row -= inc; inc = -inc; break; }
    }
  }
  return m;
}

// ---------- Mask penalty ----------
function qrLostPoint_(m, size){
  var lost = 0, r, c;
  for (r=0;r<size;r++) for (c=0;c<size;c++){
    var same = 0, dark = m[r][c];
    for (var dr=-1;dr<=1;dr++){
      if (r+dr < 0 || size <= r+dr) continue;
      for (var dc=-1;dc<=1;dc++){
        if (c+dc < 0 || size <= c+dc) continue;
        if (dr === 0 && dc === 0) continue;
        if (dark === m[r+dr][c+dc]) same++;
      }
    }
    if (same > 5) lost += (3 + same - 5);
  }
  for (r=0;r<size-1;r++) for (c=0;c<size-1;c++){
    var cnt = 0;
    if (m[r][c]) cnt++; if (m[r+1][c]) cnt++; if (m[r][c+1]) cnt++; if (m[r+1][c+1]) cnt++;
    if (cnt === 0 || cnt === 4) lost += 3;
  }
  for (r=0;r<size;r++) for (c=0;c<size-6;c++)
    if (m[r][c] && !m[r][c+1] && m[r][c+2] && m[r][c+3] && m[r][c+4] && !m[r][c+5] && m[r][c+6]) lost += 40;
  for (c=0;c<size;c++) for (r=0;r<size-6;r++)
    if (m[r][c] && !m[r+1][c] && m[r+2][c] && m[r+3][c] && m[r+4][c] && !m[r+5][c] && m[r+6][c]) lost += 40;
  var darkCount = 0;
  for (c=0;c<size;c++) for (r=0;r<size;r++) if (m[r][c]) darkCount++;
  var ratio = Math.floor(Math.abs(100 * darkCount / size / size - 50) / 5); // spec: 5% ke integer steps
  lost += ratio * 10;
  return lost;
}

// ---------- UTF-8 bytes ----------
function qrUtf8_(str){
  var out = [];
  for (var i=0;i<str.length;i++){
    var c = str.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800){ out.push(0xC0 | (c>>6), 0x80 | (c & 0x3F)); }
    else if (c < 0xD800 || c >= 0xE000){ out.push(0xE0 | (c>>12), 0x80 | ((c>>6)&0x3F), 0x80 | (c&0x3F)); }
    else { // surrogate pair
      i++;
      var c2 = 0x10000 + (((c & 0x3FF) << 10) | (str.charCodeAt(i) & 0x3FF));
      out.push(0xF0 | (c2>>18), 0x80 | ((c2>>12)&0x3F), 0x80 | ((c2>>6)&0x3F), 0x80 | (c2&0x3F));
    }
  }
  return out;
}

// ---------- Public: encode ----------
function qrEncode_(text, ecName){
  ecName = ecName || 'M';
  if (!QR_EC[ecName]) throw new Error('Invalid QR ECC level: '+ecName);
  var bytes = qrUtf8_(String(text));
  for (var version=1; version<=40; version++){
    var data = qrCreateData_(version, ecName, bytes);
    if (!data) continue; // did not fit in this version, try the next one
    var best = null, bestScore = -1;
    for (var mask=0; mask<8; mask++){
      var m = qrBuild_(version, ecName, data, mask);
      var score = qrLostPoint_(m, version*4+17);
      if (bestScore < 0 || score < bestScore){ bestScore = score; best = m; }
    }
    return { size: version*4+17, modules: best, version: version, ec: ecName };
  }
  return null; // did not fit even in v40
}

// ---------- PNG writer (1-bit grayscale, stored deflate — no library) ----------
var QR_CRC_TABLE = null;
function qrCrcTable_(){
  if (QR_CRC_TABLE) return QR_CRC_TABLE;
  QR_CRC_TABLE = [];
  for (var n=0;n<256;n++){
    var c = n;
    for (var k=0;k<8;k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    QR_CRC_TABLE.push(c >>> 0);
  }
  return QR_CRC_TABLE;
}
function qrCrc32_(bytes){
  var t = qrCrcTable_(), c = 0xFFFFFFFF;
  for (var i=0;i<bytes.length;i++) c = t[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function qrAdler32_(bytes){
  var a = 1, b = 0;
  for (var i=0;i<bytes.length;i++){ a = (a + bytes[i]) % 65521; b = (b + a) % 65521; }
  return ((b << 16) | a) >>> 0;
}
function qrU32_(n){ return [(n>>>24)&0xFF, (n>>>16)&0xFF, (n>>>8)&0xFF, n&0xFF]; }
function qrChunk_(type, data){
  var out = qrU32_(data.length);
  var td = [];
  for (var i=0;i<type.length;i++) td.push(type.charCodeAt(i));
  var body = td.concat(data);
  out = out.concat(body);
  return out.concat(qrU32_(qrCrc32_(body)));
}
function qrZlib_(raw){
  var out = [0x78, 0x01], i = 0;
  if (raw.length === 0) out = out.concat([1, 0, 0, 0xFF, 0xFF]);
  while (i < raw.length){
    var n = Math.min(65535, raw.length - i);
    var last = (i + n >= raw.length) ? 1 : 0;
    var nl = (~n) & 0xFFFF;
    out.push(last, n & 0xFF, (n>>8) & 0xFF, nl & 0xFF, (nl>>8) & 0xFF);
    for (var k=0;k<n;k++) out.push(raw[i+k]);
    i += n;
  }
  return out.concat(qrU32_(qrAdler32_(raw)));
}
function qrPngBytes_(modules, size, scale, quiet){
  var dim = (size + quiet*2) * scale;
  var rowBytes = Math.ceil(dim / 8);
  var raw = [];
  for (var y=0;y<dim;y++){
    raw.push(0); // filter type 0 (None)
    var rb = [];
    for (var i=0;i<rowBytes;i++) rb.push(0xFF); // 1 = white
    var my = Math.floor(y/scale) - quiet;
    if (my >= 0 && my < size){
      for (var x=0;x<dim;x++){
        var mx = Math.floor(x/scale) - quiet;
        if (mx >= 0 && mx < size && modules[my][mx]) rb[x >> 3] &= ~(0x80 >> (x & 7)); // 0 = black
      }
    }
    raw = raw.concat(rb);
  }
  var png = [0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A];
  var ihdr = qrU32_(dim).concat(qrU32_(dim)).concat([1, 0, 0, 0, 0]); // bitdepth 1, grayscale
  png = png.concat(qrChunk_('IHDR', ihdr));
  png = png.concat(qrChunk_('IDAT', qrZlib_(raw)));
  png = png.concat(qrChunk_('IEND', []));
  return png;
}

/**
 * QR PNG data URI for the text. opts: { ec:'M', scale:3, quiet:4 }
 * empty text -> '' (so nothing is printed in the PDF)
 */
function qrDataUri_(text, opts){
  opts = opts || {};
  if (!text || !String(text).length) return '';
  try {
    var q = qrEncode_(String(text), opts.ec || 'M');
    if (!q) q = qrEncode_(String(text), 'L'); // if it is very long, lower the ECC
    if (!q) return '';
    var bytes = qrPngBytes_(q.modules, q.size, opts.scale || 3, (opts.quiet === undefined ? 4 : opts.quiet));
    var signed = [];
    for (var i=0;i<bytes.length;i++) signed.push(bytes[i] > 127 ? bytes[i] - 256 : bytes[i]); // GAS Byte[] -128..127
    return 'data:image/png;base64,' + (function(b){return btoa(String.fromCharCode.apply(null,b));})(signed);
  } catch(e){
    return ''; // a QR failure must not fail the invoice
  }
}
