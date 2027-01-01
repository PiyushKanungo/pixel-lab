// The home-lab room. Everything that lights up is real GitHub data.
import { Scene, textPath, fit, width } from './engine.mjs';
const W = 320, H = 152, FLOOR = 118;

const MATS = {
  wall: '#5f8a8c', trim: '#c9b79a', floor: '#a9714a', rack: '#59627e', steel: '#98a3bd', dark: '#2c3148', wood: '#c07a45', oak: '#8f5a3a',
  rug: '#b5524f', rugB: '#e0b27a', cat: '#ec9a4c', catD: '#b8642f', cream: '#ffe9cf', leaf: '#5fae62', leafD: '#3b8058', pot: '#d2714f',
  chair: '#4d5a86', curtain: '#c9785e', red: '#d95763', blue: '#5b8fd6', yellow: '#f0c25a', mint: '#6fc9a5', white: '#e6e8f0', lamp: '#e9b44c',
};
const PHASES = {
  night: { sky: ['#0b1030', '#111942', '#1b2757', '#2b3a6e', '#45507f'], far: '#1c2650', near: '#121a3a', win: ['#ffd27a', '#ffb454', '#8fd3ff'], lit: 0.3, amb: 3.1, out: { power: 2.3, tint: 'c' } },
  dawn: { sky: ['#3c4a86', '#6f6aa6', '#b77fa6', '#f0a08c', '#ffc98f'], far: '#6b5f93', near: '#40406e', win: ['#ffe0a0', '#ffc37a'], lit: 0.14, amb: 3.8, out: { power: 2.3, tint: 'w' } },
  day: { sky: ['#4f9fe0', '#6cb4ea', '#8cc8f0', '#b0dcf5', '#d4ecf7'], far: '#9dbfd8', near: '#6f93b4', win: ['#cfe6f5', '#5d7f9f'], lit: 0.4, amb: 4.9, out: { power: 2.6, tint: 'n' } },
  dusk: { sky: ['#2b2b66', '#5a3f83', '#a04f84', '#e0705f', '#ffab5e'], far: '#5b3c70', near: '#2f2650', win: ['#ffd27a', '#ffb454'], lit: 0.26, amb: 3.4, out: { power: 2.4, tint: 'w' } },
};
const LED = ['#1a2036', '#1f7a5c', '#2fb37a', '#58e39a', '#c4ffd6'];
const LANG = { TypeScript: ['TS', '#5aa9ff'], JavaScript: ['JS', '#ffd95a'], Python: ['PY', '#7fd1ff'], Apex: ['APEX', '#4fd6c4'], CSS: ['CSS', '#c08bff'], HTML: ['HTML', '#ff8a5c'], Shell: ['SH', '#9be37f'], Go: ['GO', '#6fe0ef'], Rust: ['RUST', '#f0a577'], Java: ['JAVA', '#ff9f5a'] };

// Small repeatable random, so the same day always draws the same room.
const rng = seed => () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x6d2b79f5 | 0) >>> 0) / 4294967296;

export function phaseOf(date) {
  const h = (date.getUTCHours() + date.getUTCMinutes() / 60 + 5.5) % 24; // India time
  return h < 5.5 || h >= 19 ? 'night' : h < 7.5 ? 'dawn' : h < 17 ? 'day' : 'dusk';
}
export const moonAge = date => { const p = 29.530588853; return (((date / 864e5 - 10962.76) % p) + p) % p / p; }; // 0 new, .5 full

export function room(d, { date = new Date(), phase = phaseOf(date) } = {}) {
  const P = PHASES[phase], s = new Scene(W, H, MATS), r = rng(20270101), anim = [], css = [];
  s.ambient = P.amb;

  /* ---- wall and floor ---- */
  s.rect(0, 0, W, FLOOR, 'wall');
  for (let y = 0; y < FLOOR; y++) for (let x = 0; x < W; x++) if (y > 84) s.px(x, y, 'wall', -0.8 - (x % 20 === 0 ? 0.6 : 0)); // panelling
  s.rect(0, 83, W, 2, 'trim', -1.2); s.rect(0, 85, W, 1, 'wall', -2.4);
  s.rect(0, 0, W, 2, 'trim', -1.8); s.rect(0, 2, W, 1, 'wall', -2);
  s.rect(0, FLOOR - 5, W, 4, 'trim', -1.4); s.rect(0, FLOOR - 5, W, 1, 'trim', -0.2); s.rect(0, FLOOR - 1, W, 1, 'dark', -2);
  for (let y = FLOOR; y < H; y++) for (let x = 0; x < W; x++) {
    const k = (y - 40) / (FLOOR - 40), u = (x - 160) / k + 1600, board = Math.floor(u / 22), seam = u - board * 22 < 1 / k;
    s.px(x, y, 'floor', -0.3 - (seam ? 0.8 : 0));
  }

  /* ---- window: sky, moon, skyline, metro ---- */
  const wx = 82, wy = 15, ww = 74, wh = 58;
  s.rect(wx - 4, wy - 4, ww + 8, wh + 8, 'trim', 0); s.rect(wx - 4, wy - 4, ww + 8, 1, 'trim', 1.2);
  s.rect(wx - 4, wy + wh + 3, ww + 8, 1, 'trim', -1.6); s.rect(wx - 1, wy - 1, ww + 2, wh + 2, 'dark', -1);
  for (let y = 0; y < wh; y++) for (let x = 0; x < ww; x++) {
    const t = y / 50 * (P.sky.length - 1), i = Math.min(P.sky.length - 1, Math.floor(t)), dith = 0.5;
    s.px(wx + x, wy + y, P.sky[Math.min(P.sky.length - 1, i + (t - i > dith ? 1 : 0))]);
  }
  if (phase === 'night' || phase === 'dusk' || phase === 'dawn') {
    const age = moonAge(date), mx = wx + 55, my = wy + 13, R = 6;
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      if (x * x + y * y > R * R + 2) continue;
      const edge = Math.cos(age * 2 * Math.PI) * Math.sqrt(Math.max(0, R * R + 2 - y * y));
      const on = age < 0.5 ? x > edge : x < -edge, crater = (x === -2 && y === -1) || (x === 2 && y === 2) || (x === 1 && y === -3) || (x === -1 && y === 3) || (x === 3 && y === 2);
      s.px(mx + x, my + y, on ? (crater ? '#d9d2b8' : '#fff6da') : phase === 'night' ? '#1e2a58' : P.sky[1]);
    }
  }
  if (phase === 'night') for (let i = 0; i < 15; i++) {
    const x = wx + 1 + (r() * (ww - 2) | 0), y = wy + 1 + (r() * 28 | 0);
    if (Math.hypot(x - wx - 55, y - wy - 13) < 10) continue;
    if (i % 3) s.px(x, y, i % 2 ? '#8fa3d8' : '#dfe8ff'); else anim.push(['win', `<rect class="tw" style="animation-delay:-${(i * 0.7).toFixed(1)}s" x="${x}" y="${y}" width="1" height="1" fill="#fff"/>`]);
  }
  if (phase === 'day') for (const [cx, cy, n, t] of [[6, 8, 16, 60], [40, 18, 20, 85]]) anim.push(['win', `<g style="animation:drift ${t}s steps(${ww + 30}) infinite;animation-delay:-${t / 3}s"><path fill="#fff" d="M${wx + cx} ${wy + cy}h${n}v3h-${n}zM${wx + cx + 3} ${wy + cy - 2}h${n - 8}v2h-${n - 8}zM${wx + cx + 6} ${wy + cy - 4}h${n - 13}v2h-${n - 13}z"/><path fill="#e2eef7" d="M${wx + cx - 2} ${wy + cy + 3}h${n + 3}v1h-${n + 3}z"/></g>`]);
  const tower = (x, w, h, col, lit, step) => {
    const top = wy + wh - h; s.rect(wx + x, top, Math.min(w, ww - x), h, col);
    for (let j = 2; j < h - 8; j += step) for (let i = 1; i < w - 1; i += 3) if (x + i < ww && r() < lit) s.px(wx + x + i, top + j, P.win[r() * P.win.length | 0]);
  };
  [[0, 9, 30], [10, 7, 24], [18, 10, 35], [30, 8, 27], [40, 11, 31], [53, 7, 25], [61, 9, 33], [71, 3, 22]].forEach(([x, w, h]) => tower(x, w, h, P.far, P.lit * 0.5, 3));
  [[4, 10, 21], [16, 8, 17], [26, 12, 25], [41, 8, 18], [51, 12, 23], [66, 8, 19]].forEach(([x, w, h]) => tower(x, w, h, P.near, P.lit, 3));
  s.rect(wx + 31, wy + wh - 29, 1, 4, P.near); // mast
  if (phase !== 'day') anim.push(['win', `<rect class="bl" x="${wx + 31}" y="${wy + wh - 30}" width="1" height="1" fill="#ff5a5a"/>`]);
  const rail = wy + wh - 7; s.rect(wx, rail, ww, 2, '#0c1129'); s.rect(wx, rail, ww, 1, phase === 'day' ? '#5b7690' : '#3a4674');
  for (let x = 6; x < ww; x += 16) s.rect(wx + x, rail + 2, 3, 5, '#0c1129');
  s.rect(wx, wy + wh - 1, ww, 1, '#0a0e22');
  let train = `<path fill="#aebbd6" d="M0 0h38v5h-38z"/><path fill="#4fd6c4" d="M0 4h38v1h-38z"/><path fill="#fff1b8" d="`;
  for (let c = 0; c < 3; c++) for (let i = 0; i < 4; i++) train += `M${c * 13 + 1 + i * 3} 1h2v2h-2z`;
  anim.push(['win', `<g class="train"><g transform="translate(${wx - 40} ${rail - 5})">${train}"/><path fill="#6c789c" d="M12 0h1v5h-1zM25 0h1v5h-1z"/><path fill="#fff" d="M38 2h1v2h-1z"/></g></g>`]);
  // frame and curtains sit in front of the view
  s.use('front');
  s.rect(wx + 36, wy, 2, wh, 'trim', -0.5); s.rect(wx, wy + 27, ww, 2, 'trim', -0.5); s.rect(wx, wy + 29, ww, 1, 'dark', -1);
  s.rect(wx - 13, wy - 8, ww + 26, 2, 'oak', 0.6); s.rect(wx - 13, wy - 6, ww + 26, 1, 'oak', -1.6); s.rect(wx - 15, wy - 9, 2, 4, 'lamp'); s.rect(wx + ww + 13, wy - 9, 2, 4, 'lamp');
  for (const [cx, dir] of [[wx - 11, 1], [wx + ww - 1, -1]]) for (let y = 0; y < wh + 9; y++) {
    const cw = y < 41 ? Math.round(10 + 8 * (1 - (y / 41) ** 2.2)) : Math.round(10 + Math.min(3, (y - 41) * 0.35));
    for (let i = 0; i < cw; i++) { const x = dir > 0 ? cx + i : cx + 11 - i; s.px(x, wy - 6 + y, y === 41 || y === 42 ? 'lamp' : 'curtain', [0.5, 0.5, 0, 0, -0.7, -0.7][i % 6] - (y === wh + 8 ? 1 : 0)); }
  }
  s.rect(wx - 7, wy + wh + 4, ww + 14, 3, 'trim', 0.6); s.rect(wx - 7, wy + wh + 7, ww + 14, 1, 'trim', -2);
  s.use('back');

  /* ---- rack: 12 servers = 12 weeks, 7 drive bays = 7 days ---- */
  const rx = 12, ry = 20, rw = 54, rh = 112;
  s.shade(rx + rw, ry + 4, 4, FLOOR - ry - 4, -1.2); for (let i = 0; i < 5; i++) s.shade(rx - 2 - i, ry + rh - 2 + i, rw + 12, 1, -1.8 + i * 0.25);
  s.box(rx, ry, rw, rh, 'rack', 0.5); s.rect(rx + 3, ry + 4, rw - 6, rh - 9, 'dark', -2);
  s.rect(rx + 3, ry + rh, 5, 2, 'dark', -1); s.rect(rx + rw - 8, ry + rh, 5, 2, 'dark', -1);
  // network switch with patch leads
  const sw = ry + 5; s.box(rx + 4, sw, rw - 8, 7, 'steel', -0.2);
  for (let i = 0; i < 9; i++) { s.rect(rx + 8 + i * 4, sw + 3, 3, 3, 'dark', -2); anim.push(['fx', `<rect class="nt" style="animation-delay:-${(i * 0.37 % 1.3).toFixed(2)}s;animation-duration:${(0.7 + i % 4 * 0.23).toFixed(2)}s" x="${rx + 8 + i * 4}" y="${sw + 1}" width="1" height="1" fill="${i % 3 ? '#7dffb0' : '#ffc65a'}"/>`]); }
  const weeks = d.weeks.slice(-12); while (weeks.length < 12) weeks.unshift([]);
  const lastDate = d.weeks.flat().at(-1)?.date;
  weeks.forEach((week, n) => {
    const y = sw + 9 + n * 7; s.box(rx + 4, y, rw - 8, 6, 'steel', -1);
    s.rect(rx + 5, y + 2, 1, 2, 'dark', -1); s.px(rx + 7, y + 2, '#3fd0ff');
    for (let k = 0; k < 7; k++) {
      const day = week[k], x = rx + 10 + k * 5, lv = day?.level ?? 0;
      s.rect(x, y + 2, 4, 2, 'dark', -0.8);
      if (lv) { s.rect(x, y + 2, 4, 2, LED[lv]); s.px(x, y + 2, LED[Math.min(4, lv + 1)]); s.lights.push({ x, y: y + 2, w: 4, h: 2, r: 7 + lv, power: 0.35 + lv * 0.22, tint: 'n' }); }
      if (lv) { const now = day.date === lastDate; anim.push(['fx', `<rect class="${now ? 'now' : 'dr'}" style="animation-delay:-${(r() * 5).toFixed(1)}s" x="${x}" y="${y + 2}" width="4" height="2" fill="${now ? '#ffffff' : '#0f2a2c'}"/>`]); }
    }
  });
  // UPS
  const uy = sw + 94; s.box(rx + 4, uy, rw - 8, 8, 'dark', 1); s.rect(rx + 8, uy + 2, 15, 4, '#0b2a25');
  for (let i = 0; i < 5; i++) s.rect(rx + 9 + i * 3, uy + 3, 2, 2, '#4fe3a0'); 
  // on top of the rack: router
  s.box(rx + 8, ry - 5, 26, 5, 'white', -0.6); s.rect(rx + 11, ry - 14, 1, 9, 'dark'); s.rect(rx + 30, ry - 14, 1, 9, 'dark'); s.rect(rx + 20, ry - 12, 1, 7, 'dark');
  for (let i = 0; i < 4; i++) anim.push(['fx', `<rect class="nt" style="animation-delay:-${i * 0.3}s" x="${rx + 13 + i * 3}" y="${ry - 3}" width="1" height="1" fill="#3fd0ff"/>`]);

  /* ---- cabinet under the window: books, NAS, plant ---- */
  const cx = 86, cy = 94, cw = 54; for (let i = 0; i < 4; i++) s.shade(cx - 2, 128 + i, cw + 8, 1, -1.5 + i * 0.3);
  s.shade(cx + cw, cy + 3, 3, 24, -1);
  s.box(cx, cy, cw, 34, 'oak'); s.rect(cx - 1, cy - 1, cw + 2, 2, 'oak', 1.6); s.rect(cx - 1, cy + 1, cw + 2, 1, 'oak', -1.6);
  s.rect(cx + 3, cy + 4, 29, 26, 'dark', -1.6); s.rect(cx + 3, cy + 16, 29, 2, 'oak', 0.5); s.rect(cx + 3, cy + 18, 29, 1, 'dark', -2.4);
  s.box(cx + 35, cy + 4, 16, 12, 'oak', 0.4); s.box(cx + 35, cy + 18, 16, 12, 'oak', 0.4); s.rect(cx + 41, cy + 9, 4, 1, 'lamp', 0.4); s.rect(cx + 41, cy + 23, 4, 1, 'lamp', 0.4);
  let bx = cx + 4; for (const [w, h, m] of [[3, 10, 'red'], [2, 9, 'cream'], [4, 11, 'blue'], [3, 8, 'yellow'], [3, 10, 'mint'], [2, 11, 'pot'], [3, 9, 'steel']]) { s.box(bx, cy + 16 - h, w, h, m, -0.8, 0.7); if (w > 2) s.rect(bx + 1, cy + 18 - h, w - 2, 1, 'cream', -0.6); bx += w; }
  s.line(bx + 4, cy + 7, bx + 1, cy + 15, 'rugB', -1); s.line(bx + 5, cy + 7, bx + 2, cy + 15, 'red', -1); s.line(bx + 6, cy + 7, bx + 3, cy + 15, 'red', -1.6);
  s.box(cx + 5, cy + 21, 11, 9, 'cream', -1.8); s.rect(cx + 8, cy + 24, 5, 1, 'oak', -0.5); s.box(cx + 18, cy + 23, 12, 7, 'blue', -1.4); s.rect(cx + 22, cy + 25, 4, 1, 'cream', -0.8);
  // plant: one more leaf for every two days of streak
  s.use('front');
  const px0 = cx + 42, grow = Math.min(5, Math.floor(d.streak / 2));
  s.sprite(px0 - 5, cy - 9, ['ppppppppppp', 'hhhhhhhhhhd', '.ppppppppd.', '.ppppppppd.', '.ppppppppd.', '..ppppppd..', '..ppppppd..', '..dddddd...'], { p: ['pot', 0], h: ['pot', 1.2], d: ['pot', -1.4] });
  const LEAF = ['..ll....', '.lllmm..', 'llmmmmm.', 'lmmmddm.', '.mmdddd.', '..mddd..', '...dd...'], lk = { l: ['leaf', 1.2], m: ['leaf', 0], d: ['leafD', -0.8] };
  for (const [ax, ay, f] of [[-11, -17, 0], [4, -18, 1], [-4, -23, 0], [-14, -25, 0], [6, -26, 1], [-9, -32, 0], [1, -33, 1], [9, -34, 1]].slice(0, 3 + grow)) { s.line(px0, cy - 9, px0 + ax + 4, cy + ay + 4, 'leafD', 0.4); s.sprite(px0 + ax, cy + ay, LEAF, lk, !!f); }
  s.use('back');
  // small NAS
  s.box(cx + 5, cy - 13, 20, 12, 'dark', 1.6); for (let i = 0; i < 4; i++) { s.rect(cx + 7 + i * 4, cy - 11, 3, 7, 'dark', -1); s.rect(cx + 7 + i * 4, cy - 11, 3, 1, 'dark', 2.4); } s.px(cx + 22, cy - 3, '#3fd0ff'); s.px(cx + 20, cy - 3, '#7dffb0');

  /* ---- desk ---- */
  const dx = 166, dy = 94, dw = 146;
  s.shade(dx + 2, dy + 5, dw - 4, FLOOR - dy - 5, -1.1);
  for (let i = 0; i < 5; i++) s.shade(dx + 2, 127 + i, dw - 2, 1, -1.6 + i * 0.25); s.shade(dx + 6, FLOOR, dw - 12, 9, -0.9);
  s.box(dx + dw - 32, dy + 6, 27, 29, 'wood', -1.4); for (let i = 0; i < 3; i++) { s.box(dx + dw - 30, dy + 8 + i * 9, 23, 8, 'wood', -0.9); s.rect(dx + dw - 21, dy + 11 + i * 9, 5, 1, 'lamp', 0); }
  s.box(dx + 5, dy + 6, 5, 31, 'wood', -1.2);
  s.rect(dx, dy, dw, 3, 'wood', 1.2); s.rect(dx, dy, dw, 1, 'wood', 2); s.rect(dx, dy + 3, dw, 3, 'wood', -0.4); s.rect(dx, dy + 6, dw, 1, 'dark', -2);

  /* ---- main monitor: latest commits ---- */
  const mx = 188, my = 31, mw = 90, mh = 53, sx = mx + 3, sy = my + 3, sw2 = mw - 6, sh = mh - 7;
  s.shade(mx + 2, my + mh, mw, 2, -1); s.rect(mx + 41, my + mh, 10, 9, 'dark', 0.4); s.rect(mx + 41, my + mh, 3, 9, 'dark', 1.4); s.rect(mx + 31, dy - 2, 30, 2, 'dark', 1.4);
  s.box(mx, my, mw, mh, 'dark', 0.5); s.rect(sx, sy, sw2, sh, '#0c1426'); s.px(mx + mw - 5, my + mh - 2, '#7dffb0');
  s.rect(sx, sy, sw2, 7, '#1a2742'); s.rect(sx + 2, sy + 2, 2, 2, '#ff6b6b'); s.rect(sx + 5, sy + 2, 2, 2, '#ffd166'); s.rect(sx + 8, sy + 2, 2, 2, '#58e39a'); s.text(sx + 13, sy + 1, 'GIT LOG', '#8fa6d6');
  const COL = ['#58e39a', '#ffd166', '#6fc8ff', '#ff9d7a', '#c9a4ff', '#7de8dc'], repos = [...new Set(d.commits.map(c => c.repo))];
  const age = c => { const h = Math.max(0, (date - new Date(c.date)) / 36e5); return h < 1 ? 'NOW' : h < 24 ? `${h | 0}H` : h < 24 * 60 ? `${h / 24 | 0}D` : `${h / 730 | 0}MO`; };
  const words = (t, max) => { let o = ''; for (const w of t.split(/\s+/)) { const n = o ? o + ' ' + w : w; if (width(n) > max) break; o = n; } return (o || fit(t, max)).replace(/[,;:\s]+(and|with|the|a|of|to|on)?$/i, '').replace(/\s+(and|with|the|a|of|to|on)$/i, ''); };
  const title = (t, max) => { let w = t.replace(/[-_]/g, ' ').split(' '); while (w.length > 1 && width(w.join(' ')) > max) w = w.slice(1); return fit(w.join(' '), max); };
  const row = (c, y) => {
    const col = COL[repos.indexOf(c.repo) % COL.length], a = age(c);
    return `<path fill="${col}" d="M${sx + 2} ${y}h1v12h-1z${textPath(sx + 5, y, title(c.repo === d.login ? 'profile' : c.repo, sw2 - 9 - width(a)))}"/><path fill="#6d80ad" d="${textPath(sx + sw2 - 2 - width(a), y, a)}"/><path fill="#e3ebff" d="${textPath(sx + 5, y + 7, words(c.text, sw2 - 7))}"/>`;
  };
  const n = d.commits.length, view = 2, LH = 18;
  if (n) {
    const loop = n > view ? [...d.commits, ...d.commits.slice(0, view)] : d.commits;
    anim.push(['screen', `<g class="log">${loop.map((c, i) => row(c, sy + 12 + i * LH)).join('')}</g>`]);
    if (n > view) { const k = []; for (let i = 0; i < n; i++) k.push(`${(i / n * 100).toFixed(2)}%,${((i + 0.85) / n * 100).toFixed(2)}%{transform:translateY(${-i * LH}px)}`); css.push(`@keyframes log{${k.join('')}100%{transform:translateY(${-n * LH}px)}}.log{animation:log ${n * 2.8}s linear infinite}`); }
  }

  /* ---- side monitor: languages ---- */
  const vx = 282, vy = 38, vw = 31, vh = 46;
  s.rect(vx + 13, vy + vh, 5, 8, 'dark', 0.4); s.rect(vx + 7, dy - 2, 17, 2, 'dark', 1.4); s.box(vx, vy, vw, vh, 'dark', 0.5); s.rect(vx + 2, vy + 2, vw - 4, vh - 5, '#0c1426');
  const langs = d.languages.filter(l => l.name !== 'Jupyter Notebook').slice(0, 4), ls = langs.reduce((a, l) => a + l.share, 0) || 1;
  langs.forEach((l, i) => {
    const [name, col] = LANG[l.name] ?? [fit(l.name, 22), '#c8d3ec'], y = vy + 4 + i * 10, len = Math.max(1, Math.round(l.share / ls * 23));
    s.text(vx + 4, y, fit(name, 23), col); s.rect(vx + 4, y + 6, 23, 2, '#1d2a47'); s.rect(vx + 4, y + 6, len, 2, col);
  });

  /* ---- LED sign: streak and year total ---- */
  const gx = 190, gy = 12, gw = 80, gh = 13; s.shade(gx + 2, gy + gh, gw, 2, -1); s.box(gx, gy, gw, gh, 'dark', 0.2); s.rect(gx + 2, gy + 2, gw - 4, gh - 4, '#1a0f16');
  s.rect(gx + 12, 3, 1, 9, 'dark', -0.5); s.rect(gx + gw - 13, 3, 1, 9, 'dark', -0.5);
  const msgs = [`${d.total} CONTRIBUTIONS`, d.streak > 1 && `${d.streak} DAY STREAK`, d.today > 0 && `${d.today} TODAY`].filter(Boolean), m = msgs.length;
  msgs.forEach((t, i) => anim.push(['sign', `<path class="m${i}" fill="#ffbe55" d="${textPath(gx + Math.round((gw - width(t)) / 2), gy + 4, t)}"/>`]));
  if (m > 1) msgs.forEach((_, i) => css.push(`.m${i}{opacity:${i ? 0 : 1};animation:m${m} ${m * 3.5}s steps(1) ${(i - m) * 3.5}s infinite}`));
  if (m > 1) css.push(`@keyframes m${m}{0%{opacity:1}${(100 / m).toFixed(2)}%{opacity:0}}`);

  /* ---- desk things ---- */
  { const lx = 171; s.sprite(lx, dy - 30, ['.....hhhhh.....', '....hllllld....', '...hllllllld...', '..hllllllllld..', '.hllllllllllld.', 'hllllllllllllld', '.yyyyyyyyyyyyy.'], { h: ['lamp', 1.6], l: ['lamp', 0.2], d: ['lamp', -1.3], y: '#fff3c9' });
    s.rect(lx + 6, dy - 23, 2, 21, 'steel', -0.6); s.rect(lx + 6, dy - 23, 1, 21, 'steel', 0.6); s.rect(lx + 3, dy - 2, 8, 2, 'steel', 0); s.rect(lx + 3, dy - 2, 8, 1, 'steel', 1.4); s.rect(lx + 10, dy - 23, 1, 6, 'lamp', 0.6); }
  s.rect(213, dy - 2, 38, 3, 'dark', 1.8); for (let i = 0; i < 12; i++) s.rect(214 + i * 3, dy - 2, 2, 2, 'white', i % 5 === 2 ? 0 : -1); s.rect(255, dy - 2, 5, 3, 'white', -0.5);
  s.sprite(266, dy - 7, ['.rrrrrr..', '.hrrrrdkk', '.hrrrrd.k', '.hrwwrd.k', '.hrrrrdkk', '.hrrrrd..', '..rrrd...'], { r: ['red', 0.2], h: ['red', 1.6], d: ['red', -1.4], k: ['red', -0.6], w: ['cream', 0.6] });
  anim.push(['fx', '<g fill="#e8eefc">' + [0, 1, 2].map(i => `<path class="st" style="animation-delay:-${i * 1.1}s" d="M${268 + i * 2} ${dy - 10}h1v2h-1zM${269 + i * 2} ${dy - 12}h1v2h-1z"/>`).join('') + '</g>']);

  /* ---- rug, chair, sleeping cat ---- */
  for (let y = 0; y < 15; y++) { const hw = Math.round(50 * Math.sqrt(1 - ((y - 7) / 7.6) ** 2)); for (let x = -hw; x <= hw; x++) { const e = Math.hypot(x / 50, (y - 7) / 8); s.px(232 + x, 134 + y, e > 0.86 ? 'rugB' : e > 0.72 ? 'rug' : e > 0.62 ? 'rugB' : 'rug', 0); } }
  const hx = 212, o = 5; for (let i = 0; i < 3; i++) s.shade(hx + 7 - i * 2, 141 + i, 28 + i * 4, 1, -1.1);
  const back = ['.....kkkkkkkkkkkkkkkkkkkk.....', '...kkhhhhhhhhhhhhhhhhhhhhkk...', '..khhcccccccccccccccccccckkk..', '..khccccccccccccccccccccccdk..'];
  for (let i = 0; i < 20; i++) back.push(i % 6 === 4 ? '..khcddddddddddddddddddddcdk..' : '..khccccccccccccccccccccccdk..');
  s.sprite(hx + 6, 91 + o, back, { k: ['chair', -3], h: ['chair', 1.2], c: ['chair', -0.2], d: ['chair', -1.5] });
  s.box(hx + 2, 113 + o, 38, 7, 'chair', 0.6); s.rect(hx + 2, 113 + o, 38, 2, 'chair', 1.6); s.rect(hx + 3, 120 + o, 36, 1, 'dark', -2);
  for (const ax of [hx, hx + 37]) { s.box(ax, 104 + o, 5, 3, 'dark', 1.6); s.rect(ax + 1, 107 + o, 3, 8, 'dark', 0); }
  s.rect(hx + 19, 121 + o, 4, 9, 'steel', -0.8); s.rect(hx + 19, 121 + o, 1, 9, 'steel', 0.8); s.rect(hx + 8, 130 + o, 26, 2, 'dark', 1); s.rect(hx + 18, 130 + o, 6, 4, 'dark', 1);
  for (const ax of [hx + 6, hx + 18, hx + 31]) { s.rect(ax, 137 + (ax === hx + 18 ? 2 : 0), 5, 3, 'dark', -1); s.px(ax + 1, 137 + (ax === hx + 18 ? 2 : 0), 'dark', 1.6); }
  const ck = { k: ['catD', -2.2], o: ['cat', 1.3], l: ['cat', 2.5], d: ['catD', 0.9], w: ['cream', 1.4], p: ['red', 1], e: ['dark', -2] };
  s.sprite(hx + 6, 102 + o, [
    '..k...k.....................',
    '.kok.kok.....kkkkkkkk.......',
    '.kpokkpok..kklldlldllkk.....',
    '.koolllook.kloodooodoolkk...',
    'kooodoloookooodoooodoooodk..',
    'kooooooooookooodoooodoooodk.',
    'koeeooeeookoooooooooooooodk.',
    'kwoooppooowkooooooooooooodk.',
    'kwwwwwwwwwkoooooooooooooodok',
    '.kwwwwwwwkooooddkkkkkdddoodk',
    '..kkwwwkkwwwkddloodlooddoodk',
    '....kkkkkwwwkkkkkkkkkkkkkkk.'], ck);
  anim.push(['fx', `<g fill="#dfe8ff">${[0, 1, 2].map(i => `<path class="zz" style="animation-delay:-${i * 1.5}s" d="${textPath(hx + 2, 94 + o, 'Z')}"/>`).join('')}</g>`]);

  // tail hangs over the seat edge: two poses, swapped now and then
  const TAIL = { tailA: ['oo....', '.oo...', '.kod..', '..oo..', '..oo..', '..ow..', '...w..'], tailB: ['oo....', '.oo...', '.kodo.', '...ooo', '....ow', '.....w', '......'] };
  for (const [k, t] of Object.entries(TAIL)) { s.use(k); s.sprite(hx + 31, 112 + o, t, ck); } s.use('back');

  /* ---- cable from rack to desk, with packets ---- */
  const cab = [[rx + rw - 2, 124], [74, 124], [74, 131], [dx + 7, 131]];
  for (let i = 1; i < cab.length; i++) { s.line(...cab[i - 1], ...cab[i], 'mint', -1.4); }
  for (const t of [0, 1.7, 3.1]) anim.push(['fx', `<rect class="pk" style="animation-delay:-${t}s" width="2" height="1" fill="#d6fff0"/>`]);
  { let L = 0; const seg = cab.slice(1).map((p, i) => { const l = Math.abs(p[0] - cab[i][0]) + Math.abs(p[1] - cab[i][1]); L += l; return L; }); css.push(`@keyframes pk{0%{transform:translate(${cab[0][0]}px,${cab[0][1]}px)}${seg.map((l, i) => `${(l / L * 100).toFixed(2)}%{transform:translate(${cab[i + 1][0]}px,${cab[i + 1][1]}px)}`).join('')}}.pk{transform:translate(${cab[0][0]}px,${cab[0][1]}px);animation:pk 5s linear infinite}`); }

  /* ---- light ---- */
  const night = phase === 'night' || phase === 'dusk';
  s.lights.push(
    { x: 173, y: dy - 24, w: 11, h: 3, r: 84, power: night ? 3.6 : 1.7, tint: 'w' },
    { x: 222, y: 84, w: 30, h: 20, r: 62, power: night ? 1.5 : 0.8, tint: 'w', mask: (x, y) => y > dy + 1 },
    { x: sx, y: sy, w: sw2, h: sh, r: 34, power: night ? 1.7 : 0.8, tint: 'c' },
    { x: vx, y: vy, w: vw, h: vh, r: 20, power: night ? 0.9 : 0.5, tint: 'c' },
    { x: gx, y: gy, w: gw, h: gh, r: 15, power: 1.5, tint: 'w' },
    { x: wx, y: wy, w: ww, h: wh, r: 46, power: P.out.power, tint: P.out.tint },
    { x: 0, y: 0, r: 999, power: P.out.power * 0.8, tint: P.out.tint, hue: 3, mask: (x, y) => { const k = y - FLOOR, u = x - k * 1.3; return k > 11 && k < 32 && ((u > 88 && u < 118) || (u > 122 && u < 152)) && k !== 21; } });
  // corner vignette
  for (const name of Object.keys(s.layers)) s.layers[name].forEach((p, i) => { if (p?.m) { const x = i % W, y = i / W | 0; p.b -= Math.max(0, Math.hypot((x - 160) / 160, (y - 78) / 92) - 0.95) * 1.6; } });

  /* ---- output ---- */
  const pick = k => anim.filter(a => a[0] === k).map(a => a[1]).join('');
  const label = `Pixel-art home lab. The server rack shows the last 12 weeks of contributions, the monitor shows the latest public commits, and the sign shows ${d.total} contributions this year and a ${d.streak} day streak.`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 3}" height="${H * 3}" shape-rendering="crispEdges" role="img" aria-label="${label}"><style>
.tw{animation:tw 3.5s steps(3) infinite alternate}@keyframes tw{to{opacity:.15}}.bl{animation:bl 2.4s steps(1) infinite}@keyframes bl{50%{opacity:.1}}
.nt{animation:bl 1s steps(1) infinite}.dr{opacity:0;animation:dr 5s steps(1) infinite}@keyframes dr{0%{opacity:.55}4%{opacity:0}9%{opacity:.55}12%{opacity:0}}.now{animation:now 1.6s steps(4) infinite alternate}@keyframes now{0%{opacity:0}to{opacity:.75}}
.train{animation:train 26s linear infinite}@keyframes train{0%,35%{transform:translateX(0)}72%,to{transform:translateX(${ww + 44}px)}}@keyframes drift{0%{transform:translateX(-${ww}px)}to{transform:translateX(${ww + 30}px)}}
.ta{animation:ta 7s steps(1) infinite}.tb{opacity:0;animation:tb 7s steps(1) infinite}@keyframes ta{62%,70%,78%{opacity:0}66%,74%,84%{opacity:1}}@keyframes tb{0%,66%,74%,84%{opacity:0}62%,70%,78%{opacity:1}}
.st{opacity:0;animation:st 3.3s steps(6) infinite}@keyframes st{0%{opacity:0;transform:translateY(2px)}35%{opacity:.5}to{opacity:0;transform:translateY(-5px)}}
.zz{opacity:0;animation:zz 4.5s steps(9) infinite}@keyframes zz{0%{opacity:0;transform:translate(0,4px)}30%{opacity:.9}to{opacity:0;transform:translate(-5px,-9px)}}
${css.join('')}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<clipPath id="r"><rect width="${W}" height="${H}" rx="3"/></clipPath><clipPath id="w"><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}"/></clipPath><clipPath id="s"><rect x="${sx}" y="${sy + 8}" width="${sw2}" height="${sh - 8}"/></clipPath><clipPath id="g"><rect x="${gx + 2}" y="${gy + 2}" width="${gw - 4}" height="${gh - 4}"/></clipPath>
<g clip-path="url(#r)">${s.svg('back')}<g clip-path="url(#w)">${pick('win')}</g>${s.svg('front')}<g clip-path="url(#s)">${pick('screen')}</g><g clip-path="url(#g)">${pick('sign')}</g>${`<g class="ta">${s.svg('tailA')}</g><g class="tb">${s.svg('tailB')}</g>`}${pick('fx')}</g></svg>`;
}
