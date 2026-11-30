/* Theme — turns a shop's brand colours into CSS variables. Loaded before api.js/app.js. */
window.Theme = (function () {
  function hex(c) { c = String(c || '').trim(); if (/^#[0-9a-f]{3}$/i.test(c)) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; return /^#[0-9a-f]{6}$/i.test(c) ? c.toUpperCase() : ''; }
  function rgb(c) { c = hex(c); return c ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)] : [0, 0, 0]; }
  function toHex(r) { return '#' + r.map(function (x) { x = Math.max(0, Math.min(255, Math.round(x))); return (x < 16 ? '0' : '') + x.toString(16); }).join('').toUpperCase(); }
  function mix(c, target, t) { var a = rgb(c), b = rgb(target); return toHex([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); }
  function lum(c) { var r = rgb(c).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]; }
  function onColor(c) { return lum(c) > 0.4 ? '#111111' : '#FFFFFF'; }

  var DEFAULT = { primary: '#D4A017', dark: '#14213D', accent: '#1B9AAA', mode: 'light' };
  function vars(theme) {
    theme = theme || {};
    var primary = hex(theme.primary) || DEFAULT.primary, dark = hex(theme.dark) || DEFAULT.dark, accent = hex(theme.accent) || DEFAULT.accent, mode = theme.mode === 'dark' ? 'dark' : 'light';
    var v = {
      '--gold': primary, '--gold-d': mix(primary, '#000000', 0.28), '--gold-t': mix(primary, '#FFFFFF', 0.86), '--on-gold': onColor(primary),
      '--black': dark, '--black-2': mix(dark, '#FFFFFF', 0.1), '--on-black': onColor(dark), '--blue': accent, '--blue-t': mix(accent, '#FFFFFF', 0.86)
    };
    if (mode === 'dark') Object.assign(v, { '--bg': '#121212', '--card': '#1C1C1E', '--ink': '#F2F2F2', '--mute': '#A5A5A8', '--line': '#2E2E31', '--soft': '#242427', '--input-bg': '#1C1C1E' });
    else Object.assign(v, { '--bg': '#f6f5f1', '--card': '#fff', '--ink': '#17171a', '--mute': '#6b6b70', '--line': '#e5e2d9', '--soft': '#f3f2ee', '--input-bg': '#fff' });
    return v;
  }
  function apply(brand) {
    var v = vars(brand && brand.theme), root = document.documentElement;
    Object.keys(v).forEach(function (k) { root.style.setProperty(k, v[k]); });
    root.setAttribute('data-mode', brand && brand.theme && brand.theme.mode === 'dark' ? 'dark' : 'light');
  }
  /** Preview on an element only (settings screen live preview). */
  function applyTo(el, theme) { var v = vars(theme); Object.keys(v).forEach(function (k) { el.style.setProperty(k, v[k]); }); }
  return { apply: apply, applyTo: applyTo, vars: vars, hex: hex, mix: mix, onColor: onColor, DEFAULT: DEFAULT };
})();
