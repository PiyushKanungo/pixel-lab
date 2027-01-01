// A tiny pixel-art engine: materials with shade ramps, point/area lights, flat light steps, SVG output.
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const LEVELS = 9;
const SHADOW = hex('#0d1024');
const TINT = { n: hex('#b9c8e8'), w: hex('#ffb35c'), c: hex('#6fd6ff') };

// One colour for a material at a light level, with warm/cool light mixed in.
function tone(base, lv, warm, cool) {
  const t = Math.max(0, Math.min(1, lv / (LEVELS - 1)));
  let c = base.map(v => v * (0.2 + t * 0.95));
  c = mix(c, SHADOW, (1 - t) ** 1.6 * 0.6);
  c = mix(c, TINT.n, t * 0.06);
  c = mix(c, TINT.w, warm * t * 0.34);
  return toHex(mix(c, TINT.c, cool * t * 0.4));
}

export class Scene {
  constructor(w, h, mats) {
    this.w = w; this.h = h; this.lights = []; this.ambient = 2; this.layers = {};
    this.mats = Object.fromEntries(Object.entries(mats).map(([k, b]) => [k, hex(b)]));
    this.use('back');
  }
  use(name) { this.cur = this.layers[name] ??= new Array(this.w * this.h).fill(null); return this; }
  // m: material name or a literal '#rrggbb' (self-lit). b: shade offset.
  px(x, y, m, b = 0) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.cur[y * this.w + x] = m === null ? null : m[0] === '#' ? { e: m } : { m, b };
  }
  rect(x, y, w, h, m, b = 0) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, m, b); }
  // Solid object: lit top edge, shaded right and bottom edge.
  box(x, y, w, h, m, b = 0, k = 1) {
    this.rect(x, y, w, h, m, b);
    this.rect(x, y, w, 1, m, b + 1.3 * k); this.rect(x, y + h - 1, w, 1, m, b - 1.5 * k);
    this.rect(x + w - 1, y + 1, 1, h - 1, m, b - 0.9 * k); this.rect(x, y + 1, 1, h - 2, m, b + 0.4 * k);
  }
  shade(x, y, w, h, d) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const p = this.cur[j * this.w + i]; if (i >= 0 && i < this.w && p && !p.e) p.b += d; } }
  sprite(x, y, rows, key, flip = false) {
    rows.forEach((r, j) => [...r].forEach((ch, i) => { const k = key[ch]; if (k) this.px(x + (flip ? r.length - 1 - i : i), y + j, ...[].concat(k)); }));
  }
  line(x0, y0, x1, y1, m, b = 0) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) this.px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), m, b);
  }
  text(x, y, s, m, b = 0) { for (const [i, j] of glyphs(s)) this.px(x + i, y + j, m, b); }
  color(p, x, y) {
    if (p.e) return p.e;
    let lv = this.ambient + p.b, warm = 0, cool = 0;
    for (const l of this.lights) {
      const dx = Math.max(l.x - x, 0, x - (l.x + (l.w ?? 0))), dy = Math.max(l.y - y, 0, y - (l.y + (l.h ?? 0)));
      const d = Math.hypot(dx, dy * (l.squash ?? 1)) / l.r;
      if (d >= 1 || (l.mask && !l.mask(x, y))) continue;
      const v = l.power * (1 - d) ** 1.4; lv += v;
      if (l.tint === 'w') warm += v * (l.hue ?? 1); else if (l.tint === 'c') cool += v * (l.hue ?? 1);
    }
    // Flat steps instead of dithering: clean bands of light.
    const q = (v, n) => Math.round(v * n) / n, net = Math.max(-1, Math.min(1, (warm - cool) / 2.6));
    lv = q(Math.max(0, Math.min(LEVELS - 1, lv)), 2);
    const key = p.m + lv + '|' + q(net, 4);
    return (this.cache ??= {})[key] ??= tone(this.mats[p.m], lv, Math.max(0, q(net, 4)), Math.max(0, -q(net, 4)));
  }
  svg(name) {
    const { w, h } = this, grid = this.layers[name].map((p, i) => p && this.color(p, i % w, i / w | 0)), paths = {};
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = grid[y * w + x]; if (!c) continue;
      let n = 1; while (x + n < w && grid[y * w + x + n] === c) n++;
      let k = 1; grow: while (y + k < h) { for (let i = 0; i < n; i++) if (grid[(y + k) * w + x + i] !== c) break grow; k++; }
      for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) grid[(y + j) * w + x + i] = null;
      paths[c] = (paths[c] ?? '') + `M${x} ${y}h${n}v${k}h-${n}z`;
    }
    return Object.entries(paths).map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join('');
  }
}

// 5-pixel-high font, variable width.
const F = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011',
  H: '101101111101101', I: '1 1 1 1 1', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '1000111011101011000110001', N: '10011101101110011001',
  O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010',
  W: '1000110001101011101110001', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '110010010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110', '.': '0 0 0 0 1', ',': '0000000101', ':': '0 1 0 1 0',
  '-': '000000111000000', '+': '000010111010000', '/': '001001010100100', '%': '101001010100101', '$': '011110010011110', '#': '101111101111101', '>': '100010001010100', '~': '000001111100000', '&': '010101010101011', "'": '1 1 0 0 0',
  '(': '0110101001', ')': '1001010110', _: '000000000000111', '!': '1 1 1 0 1', '*': '000101010101000', '@': '010101111100011',
};
const clean = s => s.toUpperCase().normalize('NFKD').replace(/…/g, '').split('').map(c => (c === ' ' || F[c] ? c : '')).join('');
export function glyphs(s) {
  const out = []; let x = 0;
  for (const c of clean(s)) {
    if (c === ' ') { x += 2; continue; }
    const g = F[c].replace(/ /g, ''), w = g.length / 5;
    for (let i = 0; i < g.length; i++) if (g[i] === '1') out.push([x + i % w, i / w | 0]);
    x += w + 1;
  }
  out.width = x - 1; return out;
}
export const width = s => Math.max(0, glyphs(s).width);
export const fit = (s, max) => { s = clean(s).trim(); while (s && width(s) > max) s = s.slice(0, -1); return s.trim(); };
export const textPath = (x, y, s) => glyphs(s).map(([i, j]) => `M${x + i} ${y + j}h1v1h-1z`).join('');
