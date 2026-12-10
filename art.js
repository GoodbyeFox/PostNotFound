/* 《查无此帖》美术：全部为返回内联 SVG 字符串的函数（A.wall 返回 CSS background 字符串）。
   纯矢量；每次调用 defs id 前缀唯一；不引用外部资源。 */
(function(){
'use strict';
const CW = window.CW = window.CW || {};
const A = CW.art = {};

/* ---------- 基础工具 ---------- */
let seq = 0;
const uid = () => 'cwa' + (++seq).toString(36) + '-';
const SONG = "SimSun, 'Songti SC', 'Noto Serif SC', serif";
const HEI = "SimHei, 'Microsoft YaHei', 'Heiti SC', 'Noto Sans SC', 'WenQuanYi Zen Hei', sans-serif";
const KAI = "KaiTi, STKaiti, 'KaiTi_GB2312', 'AR PL UKai CN', SimSun, serif";
const MONO = "'Courier New', Consolas, 'Lucida Console', monospace";
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const R = n => Math.round(n * 10) / 10;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" style="width:100%;height:auto;display:block">${body}</svg>`;
const stops = st => st.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}"${s[2] != null ? ` stop-opacity="${s[2]}"` : ''}/>`).join('');
const lg = (id, x1, y1, x2, y2, st) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(st)}</linearGradient>`;
const rg = (id, cx, cy, r, st) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(st)}</radialGradient>`;
const rgU = (id, cx, cy, r, st) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}">${stops(st)}</radialGradient>`;
const lgU = (id, x1, y1, x2, y2, st) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(st)}</linearGradient>`;
/* 噪点：c=[r,g,b] 0~1；alpha = k*noise + off */
const noise = (id, w, h, f, seed, c, k, off) => `<filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="2" seed="${seed}"/><feColorMatrix type="matrix" values="0 0 0 0 ${c[0]} 0 0 0 0 ${c[1]} 0 0 0 0 ${c[2]} ${k} 0 0 0 ${off}"/></filter>`;
const nrect = (id, w, h, op) => `<rect width="${w}" height="${h}" filter="url(#${id})" opacity="${op}"/>`;
/* 手抖：位移滤镜 */
const wob = (id, w, h, f, sc, seed) => `<filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="2" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${sc}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
const blur = (id, sd) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${sd}"/></filter>`;
const T = (x, y, s, size, fill, o) => {
  o = o || {};
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="${o.f || SONG}"${o.a ? ` text-anchor="${o.a}"` : ''}${o.w ? ` font-weight="${o.w}"` : ''}${o.ls != null ? ` letter-spacing="${o.ls}"` : ''}${o.o != null ? ` opacity="${o.o}"` : ''}${o.x ? ' ' + o.x : ''}>${esc(s)}</text>`;
};
/* 竖排字：逐字输出 */
const VT = (x, y, s, size, fill, o, gap) => {
  o = Object.assign({ a: 'middle' }, o || {});
  return Array.from(String(s)).map((ch, i) => T(x, R(y + i * (size + (gap || 0))), ch, size, fill, o)).join('');
};
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const poly = (pts, fill, extra) => `<polygon points="${pts.map(q => R(q[0]) + ',' + R(q[1])).join(' ')}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
const rect = (x, y, w, h, fill, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
const scanPat = (id, gap, col, op) => `<pattern id="${id}" width="4" height="${gap}" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="${col}" opacity="${op}"/></pattern>`;
/* 像手写的看不清的一行字 */
const scrib = (x, y, w, h, rnd) => {
  let d = '', cx = x;
  while (cx < x + w) {
    const cw = h * (0.6 + rnd() * 0.5);
    const n = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const x1 = cx + rnd() * cw, y1 = y - rnd() * h, x2 = cx + rnd() * cw, y2 = y - rnd() * h;
      d += `M${R(x1)},${R(y1)}L${R(x2)},${R(y2)}`;
    }
    cx += cw + h * 0.28;
  }
  return d;
};
const spiral = (cx, cy, r0, r1, turns, a0) => {
  let d = '';
  const n = Math.ceil(turns * 28);
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = (a0 || 0) + t * turns * Math.PI * 2, r = r0 + (r1 - r0) * t;
    d += (i ? 'L' : 'M') + R(cx + Math.cos(a) * r) + ',' + R(cy + Math.sin(a) * r);
  }
  return d;
};
/* 圆形印章：环形文字 + 五角星 */
const star = (cx, cy, r, fill) => {
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.4 : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return poly(pts, fill);
};
const seal = (p, cx, cy, r, text, sub, col, op) => {
  col = col || '#c8201c';
  const id = p + 'sealp' + Math.round(cx) + Math.round(cy), rr = r * 0.74;
  const fs = Math.min(r * 0.3, (Math.PI * 1.5 * rr) / Math.max(1, Array.from(text).length) * 0.92);
  return `<g opacity="${op == null ? 0.82 : op}"><defs><path id="${id}" d="M${R(cx - rr * 0.707)},${R(cy + rr * 0.707)} A${rr},${rr} 0 1 1 ${R(cx + rr * 0.707)},${R(cy + rr * 0.707)}"/></defs>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-width="${R(r * 0.07)}"/>` +
    `<text font-size="${R(fs)}" fill="${col}" font-family="${SONG}" font-weight="bold" text-anchor="middle"><textPath href="#${id}" startOffset="50%">${esc(text)}</textPath></text>` +
    star(cx, cy - r * 0.05, r * 0.3, col) +
    (sub ? T(cx, R(cy + r * 0.62), sub, R(r * 0.2), col, { a: 'middle', w: 'bold' }) : '') + `</g>`;
};

/* ---------- 标志 ---------- */
const qyMark = (gid) => `<path d="M0,-58 C22,-24 38,-5 38,17 A38,38 0 1 1 -38,17 C-38,-5 -22,-24 0,-58Z" fill="url(#${gid})"/>` +
  `<path d="${spiral(0, 17, 3, 25, 2.1, 0.6)}" fill="none" stroke="#fff" stroke-width="5.2" stroke-linecap="round" opacity=".95"/>` +
  `<circle cx="0" cy="17" r="4.2" fill="#fff"/>`;
A.logoQY = function(size){
  const p = uid(); size = size || 32;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle"><defs>${lg(p + 'g', 0, 0, 0, 1, [[0, '#59c2ff'], [1, '#0a56b4']])}</defs><g transform="translate(32,35) scale(.52)">${qyMark(p + 'g')}</g></svg>`;
};
const qmMark = () => {
  let rays = '';
  for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8; rays += `<path d="M${R(Math.cos(a) * 25)},${R(2 + Math.sin(a) * 25)} L${R(Math.cos(a) * 33)},${R(2 + Math.sin(a) * 33)}" stroke="#ff9a1a" stroke-width="3.4" stroke-linecap="round"/>`; }
  return `<path d="M-20,2 A20,20 0 0 1 20,2 Z" fill="#ffb020"/><path d="M-14,2 A14,14 0 0 1 14,2 Z" fill="#ffd24a"/>${rays}` +
    `<path d="M-36,4 H36" stroke="#2f8f3a" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M0,30 V6" stroke="#2f8f3a" stroke-width="3.4" stroke-linecap="round"/>` +
    `<path d="M0,18 C-4,6 -16,4 -22,8 C-18,18 -8,22 0,18Z" fill="#46b34f"/><path d="M0,14 C4,2 16,0 22,4 C18,14 8,18 0,14Z" fill="#2f9a3c"/>`;
};
A.logoQM = function(size){
  size = size || 32;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle"><circle cx="32" cy="32" r="30" fill="#fff" stroke="#e8541a" stroke-width="2.5"/><g transform="translate(32,32) scale(.66)">${qmMark()}</g></svg>`;
};

/* ---------- 锦旗 ---------- */
A.banner = function(text, sub){
  const p = uid(), W = 300, H = 420;
  text = String(text || '再造之恩'); sub = sub == null ? '学员家长 敬赠' : String(sub);
  const chars = Array.from(text);
  const cols = chars.length > 5 ? 2 : 1, per = Math.ceil(chars.length / cols);
  const fs = Math.min(cols === 1 ? 62 : 50, Math.floor(250 / per) - 6);
  let big = '';
  for (let c = 0; c < cols; c++) {
    const col = chars.slice(c * per, (c + 1) * per);
    const cx = cols === 1 ? 150 : (c === 0 ? 150 + fs * 0.62 : 150 - fs * 0.62);
    const y0 = 208 - (col.length * (fs + 6)) / 2 + fs * 0.86;
    big += VT(R(cx), R(y0), col.join(''), fs, '#ffe04a', { f: KAI, w: 'bold' }, 6);
  }
  let fringe = '';
  for (let x = 40; x <= 260; x += 5) fringe += `<path d="M${x},352 q${x % 2 ? 1 : -1},10 0,${20 + (x * 7 % 5)}" stroke="#e8b83a" stroke-width="2.2" fill="none"/>`;
  const tassel = x => `<path d="M${x},46 V118" stroke="#e8b83a" stroke-width="2.5"/><circle cx="${x}" cy="122" r="6" fill="#f0c64a"/><path d="M${x - 5},126 L${x - 7},168 M${x - 2},127 L${x - 3},172 M${x + 2},127 L${x + 3},172 M${x + 5},126 L${x + 7},168 M${x},127 V174" stroke="#e8b83a" stroke-width="2.4" fill="none"/>`;
  return svg(W, H, `<defs>${lg(p + 'red', 0, 0, 1, 0, [[0, '#8e0f12'], [0.2, '#c2171b'], [0.5, '#d42024'], [0.8, '#bd1519'], [1, '#860d10']])}<clipPath id="${p}cl"><rect x="40" y="40" width="220" height="314"/></clipPath>${lg(p + 'rod', 0, 0, 0, 1, [[0, '#f8e08a'], [0.5, '#b8860b'], [1, '#6b4a05']])}${noise(p + 'n', W, H, 0.9, 7, [0, 0, 0], 2.4, -1.1)}</defs>` +
    `<path d="M150,8 L60,34 M150,8 L240,34" stroke="#b08a2a" stroke-width="1.6" fill="none"/><circle cx="150" cy="8" r="3.5" fill="#777"/>` +
    rect(40, 40, 220, 314, `url(#${p}red)`) +
    `<rect x="48" y="52" width="204" height="292" fill="none" stroke="#f0c64a" stroke-width="2"/><rect x="53" y="57" width="194" height="282" fill="none" stroke="#f0c64a" stroke-width=".8"/>` +
    big +
    VT(228, 86, '赠：启明青少年成长指导中心', 12.5, '#f6d560', { f: KAI }, 1.5) +
    VT(72, 338 - Array.from(sub).length * 14.5 + 12, sub, 13, '#f6d560', { f: KAI }, 1.5) +
    fringe + `<g clip-path="url(#${p}cl)">${nrect(p + 'n', W, H, 0.12)}</g>` +
    `<rect x="24" y="32" width="252" height="12" rx="6" fill="url(#${p}rod)"/><circle cx="22" cy="38" r="9" fill="#e8b83a"/><circle cx="278" cy="38" r="9" fill="#e8b83a"/>` +
    tassel(30) + tassel(270));
};

/* ---------- 壁纸（CSS background 字符串） ---------- */
A.wall = function(){
  const p = uid(), W = 1600, H = 1000;
  let rings = '';
  for (let i = 1; i <= 14; i++) rings += `<circle cx="800" cy="372" r="${i * 62}" fill="none" stroke="#9fd0ff" stroke-width="1" opacity="${R(0.085 - i * 0.005)}"/>`;
  let ticks = '';
  for (let i = 0; i < 41; i++) ticks += `<rect x="${400 + i * 20}" y="${i % 5 ? 742 : 738}" width="1" height="${i % 5 ? 6 : 10}" fill="#bfe0ff" opacity=".28"/>`;
  const s = svg(W, H, `<defs>${lg(p + 'bg', 0, 0, 0, 1, [[0, '#081a33'], [0.45, '#11355f'], [0.75, '#0e2a4e'], [1, '#07162b']])}${rg(p + 'gl', 0.5, 0.37, 0.5, [[0, '#3f8fd8', 0.55], [0.5, '#1c5594', 0.18], [1, '#0a1f3c', 0]])}${lg(p + 'dr', 0, 0, 0, 1, [[0, '#8fdcff'], [1, '#1f79d8']])}${lg(p + 'ln', 0, 0, 1, 0, [[0, '#fff', 0], [0.5, '#fff', 0.55], [1, '#fff', 0]])}${rg(p + 'vg', 0.5, 0.5, 0.72, [[0.55, '#000', 0], [1, '#000', 0.55]])}</defs>` +
    rect(0, 0, W, H, `url(#${p}bg)`) + rect(0, 0, W, H, `url(#${p}gl)`) + rings +
    `<g transform="translate(800,360) scale(1.9)">${qyMark(p + 'dr')}</g>` +
    T(800, 478, 'QINGYUAN  NETWORK', 15, '#bfe0ff', { a: 'middle', f: 'Arial, Helvetica, sans-serif', ls: 9, o: 0.55 }) +
    rect(400, 520, 800, 1, `url(#${p}ln)`) +
    T(809, 628, '还网络一片清朗', 84, '#ffffff', { a: 'middle', f: HEI, w: 'bold', ls: 18 }) +
    rect(400, 676, 800, 1, `url(#${p}ln)`) +
    T(800, 722, '清源网络 · 夜班请勿关闭员工守护', 23, '#cfe6ff', { a: 'middle', f: SONG, ls: 5, o: 0.72 }) + ticks +
    rect(0, 0, W, H, `url(#${p}vg)`))
    .replace(' style="width:100%;height:auto;display:block"', '').replace('xMidYMid meet', 'xMidYMid slice');
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}") center/cover no-repeat, #0f2540`;
};

/* ---------- 二饼（方舟的画） ---------- */
const INK = '#27348f', PENCIL = '#4a4a4e';
const notebook = (p, W, H, tint) => ({
  defs: lg(p + 'pp', 0, 0, 1, 1, [[0, tint || '#f7f2e2'], [0.6, '#f1ead6'], [1, '#e6dcc2']]) + noise(p + 'pn', W, H, 0.8, 11, [0.35, 0.28, 0.15], 3, -1.45) + rg(p + 'pv', 0.5, 0.5, 0.75, [[0.6, '#5a4520', 0], [1, '#5a4520', 0.3]]),
  bg: (() => {
    let s = rect(0, 0, W, H, `url(#${p}pp)`);
    for (let y = 58; y < H - 10; y += 26) s += `<rect x="0" y="${y}" width="${W}" height="1" fill="#7fa6cf" opacity=".5"/>`;
    s += `<rect x="60" y="0" width="1.2" height="${H}" fill="#d9706c" opacity=".6"/>`;
    for (const y of [70, H / 2, H - 70]) s += `<circle cx="26" cy="${y}" r="8" fill="#2a2620"/><circle cx="26.8" cy="${y + 0.8}" r="8" fill="none" stroke="#b3a887" stroke-width="1"/>`;
    return s;
  })(),
  fg: nrect(p + 'pn', W, H, 0.2) + rect(0, 0, W, H, `url(#${p}pv)`)
});
const sketch = (p, body, ink, sw) => {
  const g = `<g fill="none" stroke="${ink}" stroke-width="${sw || 2}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
  return `<g filter="url(#${p}w1)">${g}</g><g filter="url(#${p}w2)" opacity=".42">${g}</g>`;
};
const scrawl = (x, y, str, size, ink, seed, step) => {
  const rnd = rng(seed);
  return Array.from(str).map((ch, i) => {
    const cx = x + i * (step || size * 1.05), cy = y + (rnd() - 0.5) * size * 0.3, rot = (rnd() - 0.5) * 22, sz = size * (0.86 + rnd() * 0.3);
    return `<text x="${R(cx)}" y="${R(cy)}" font-size="${R(sz)}" font-family="${KAI}" fill="${ink}" stroke="none" text-anchor="middle" transform="rotate(${R(rot)} ${R(cx)} ${R(cy)})">${esc(ch)}</text>`;
  }).join('');
};
/* 正面的头：脸颊两个同心圆斑（二饼） */
const dogHead = (ink, o) => {
  o = o || {};
  const ex = o.ex || 0, ey = o.ey || 0;
  let m = '<path d="M0,6 Q-4,13 -9,9 M0,6 Q4,13 9,9"/>';
  if (o.m === 'o') m = '<ellipse cx="0" cy="12.5" rx="4" ry="5"/>';
  if (o.m === 'bun') m = `<path d="M-13,18 Q-13,5 0,4 Q13,5 13,18 Z" fill="#f7f2e2"/><path d="M-4,8 L0,4 L4,8 M0,4 V10"/>`;
  if (o.m === 'tongue') m += `<path d="M-2,10 Q0,20 5,10"/>`;
  if (o.m === 'full') m = '<path d="M-6,10 Q0,12 6,10"/><path d="M-22,4 Q-30,10 -22,15 M22,4 Q30,10 22,15"/>';
  return `<path d="M-19,-15 Q-41,-22 -39,5 Q-33,12 -25,1"/><path d="M19,-15 Q41,-22 39,5 Q33,12 25,1"/>` +
    `<ellipse cx="0" cy="0" rx="26" ry="22"/>` +
    `<circle cx="${-9 + ex}" cy="${-6 + ey}" r="2.5" fill="${ink}"/><circle cx="${9 + ex}" cy="${-6 + ey}" r="2.5" fill="${ink}"/>` +
    `<ellipse cx="0" cy="3" rx="4" ry="3" fill="${ink}"/>` +
    `<circle cx="-17" cy="5" r="5.6"/><circle cx="-17" cy="5" r="2.1"/><circle cx="17" cy="5" r="5.6"/><circle cx="17" cy="5" r="2.1"/>` + m;
};
const dogFront = (ink, x, y, s, o) => `<g transform="translate(${x},${y}) scale(${s})">` +
  `<path d="M-15,-34 Q-27,-8 -22,8 L22,8 Q27,-8 15,-34"/><path d="M-8,-18 L-8,8 M8,-18 L8,8"/><path d="M-22,8 q7,-7 14,0 M8,8 q7,-7 14,0"/><path d="M23,2 Q40,-4 35,-24"/>` +
  `<g transform="translate(0,-54)">${dogHead(ink, o)}</g></g>`;
/* 侧面蹲坐，朝右，仰头 */
const dogSide = (ink, x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">` +
  `<path d="M2,-42 Q-24,-20 -19,8 L22,8"/><path d="M22,-44 Q28,-22 17,8"/><path d="M12,-18 L12,8 M19,-16 L20,8"/><path d="M-19,8 Q-6,-18 8,6"/><path d="M-19,4 Q-36,4 -38,-12"/>` +
  `<g transform="rotate(-18 14 -58)"><circle cx="14" cy="-58" r="18"/><path d="M29,-66 Q48,-66 46,-55 Q40,-48 29,-50"/><ellipse cx="45" cy="-60" rx="3.2" ry="2.6" fill="${ink}"/>` +
  `<circle cx="22" cy="-64" r="2.2" fill="${ink}"/><path d="M4,-72 Q-12,-68 -6,-46 Q2,-43 5,-56"/>` +
  `<circle cx="11" cy="-63" r="4.6"/><circle cx="11" cy="-63" r="1.7"/><circle cx="15" cy="-51" r="4.6"/><circle cx="15" cy="-51" r="1.7"/></g></g>`;
const bun = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s || 1})"><path d="M-14,0 Q-15,-18 0,-20 Q15,-18 14,0 Z" fill="#f7f2e2"/><path d="M-5,-14 L0,-20 L5,-14 M0,-20 V-11"/></g>`;

A.erbing1 = function(){
  const p = uid(), W = 640, H = 480, nb = notebook(p, W, H);
  const fr = (x, y) => `<path d="M${x},${y + 2} L${x + 254},${y - 1} L${x + 256},${y + 181} L${x - 2},${y + 179} Z"/>`;
  const P1 = `<g transform="translate(84,64)">` +
    `<path d="M118,112 H250 M132,112 V176 M240,112 V176"/><ellipse cx="186" cy="110" rx="46" ry="7"/>` + bun(166, 106) + bun(192, 107) + bun(180, 92) +
    `<path d="M168,62 q5,-8 0,-15 q-5,-7 0,-14 M186,58 q5,-8 0,-15 q-5,-7 0,-14 M204,62 q5,-8 0,-15 q-5,-7 0,-14"/>` +
    dogFront(INK, 62, 158, 0.95, { ex: 2.5, ey: -1, m: 'tongue' }) + `<path d="M96,82 l14,-6 M98,92 l16,-2"/>` +
    scrawl(40, 34, '包子', 19, INK, 5) + scrawl(84, 38, '…', 16, INK, 6) + `</g>`;
  const P2 = `<g transform="translate(356,64)">` +
    `<path d="M150,120 H254 M166,120 V176"/><ellipse cx="206" cy="118" rx="42" ry="7"/>` + bun(194, 114) + bun(220, 114) +
    dogFront(INK, 92, 160, 1.25, { m: 'bun' }) +
    `<path d="M150,60 l16,-10 M156,76 l20,-4 M30,58 l-14,-10 M24,76 l-18,-4"/>` + scrawl(168, 40, '啊呜', 22, INK, 9) + scrawl(222, 38, '！', 22, INK, 2) + `</g>`;
  const P3 = `<g transform="translate(84,260)">` +
    `<path d="M196,0 L194,150 M226,0 L228,150"/><path d="M194,150 q-22,2 -22,14 q0,6 24,4 Z M228,150 q-20,2 -18,14 q4,6 30,3 q4,-12 -12,-17 Z"/>` +
    `<path d="M170,0 L168,60 L252,64"/>` +
    `<path d="M22,18 L40,8 L52,22 L74,6 L88,22 L118,8 L124,30 L150,34 L132,50 L146,68 L112,64 L96,80 L80,62 L48,76 L44,56 L14,54 L30,38 Z"/>` + scrawl(52, 48, '二饼', 26, INK, 14, 26) + scrawl(108, 48, '!!', 26, INK, 3, 12) +
    dogFront(INK, 96, 166, 0.92, { m: 'o', ex: 3 }) + `<path d="M150,84 l3,16 M154,106 v1"/>` +
    `<path d="M60,104 q-5,8 0,10 q5,-2 0,-10 M134,98 q-5,8 0,10 q5,-2 0,-10"/>` + bun(150, 172, 0.8) + `<path d="M164,160 l6,-8 M170,166 l10,-4"/></g>`;
  const P4 = `<g transform="translate(356,260)">` +
    `<ellipse cx="204" cy="164" rx="40" ry="7"/><path d="M186,162 l3,1 M200,160 l2,2 M214,163 l3,-1 M224,160 l1,2"/>` +
    dogFront(INK, 86, 166, 1.2, { m: 'full', ex: -3, ey: -2 }) + `<ellipse cx="86" cy="62" rx="24" ry="6"/>` +
    `<path d="M150,54 Q150,30 190,30 Q232,30 232,54 Q232,76 190,76 Q172,76 162,70 L146,82 L154,64 Q150,60 150,54 Z"/>` + scrawl(170, 60, '不是我', 19, INK, 21, 21) +
    
    `<path d="M130,138 l28,-8 M158,130 l-8,-2 M158,130 l-5,7"/>` + scrawl(172, 118, '包子', 13, INK, 8, 13) + scrawl(178, 134, '在这', 13, INK, 4, 13) + `</g>`;
  const nums = scrawl(96, 82, '1', 15, INK, 1) + scrawl(368, 82, '2', 15, INK, 2) + scrawl(96, 278, '3', 15, INK, 3) + scrawl(368, 278, '4', 15, INK, 4);
  return svg(W, H, `<defs>${nb.defs}${wob(p + 'w1', W, H, 0.03, 4.5, 3)}${wob(p + 'w2', W, H, 0.05, 6, 17)}</defs>${nb.bg}` +
    sketch(p, fr(84, 64) + fr(356, 64) + fr(84, 260) + fr(356, 260) + P1 + P2 + P3 + P4 + nums +
      scrawl(98, 46, '二饼偷包子', 22, INK, 31, 24) + `<path d="M84,54 q60,5 126,0"/>` + scrawl(520, 464, '方舟画', 15, INK, 12, 16) + scrawl(584, 464, '3.22', 13, INK, 6, 8), INK, 2) + nb.fg);
};

A.erbing2 = function(){
  const p = uid(), W = 640, H = 480, nb = notebook(p, W, H);
  const spokes = (cx, cy) => { let s = ''; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6 + 0.2; s += `M${R(cx - Math.cos(a) * 48)},${R(cy - Math.sin(a) * 48)}L${R(cx + Math.cos(a) * 48)},${R(cy + Math.sin(a) * 48)}`; } return `<circle cx="${cx}" cy="${cy}" r="50"/><circle cx="${cx}" cy="${cy}" r="45"/><path d="${s}" stroke-width="1"/>`; };
  const bike = `<g transform="translate(300,360)">` + spokes(-98, 0) + spokes(98, 0) +
    `<path d="M-98,0 L-28,-76 L52,-76 L-4,0 Z M-4,0 L-28,-76 M-28,-76 L-34,-92 M-48,-93 L-18,-92"/><path d="M98,0 L62,-104 M46,-112 L78,-100 M52,-76 L66,-92"/>` +
    `<circle cx="-4" cy="0" r="9"/><path d="M-4,0 L10,22 M2,24 L20,20"/>` +
    `<path d="M70,-142 L126,-146 L120,-104 L76,-100 Z M84,-143 L88,-101 M100,-144 L103,-102 M114,-145 L116,-103 M72,-128 L124,-132 M74,-114 L122,-118"/>` +
    /* 篮子里的二饼 */
    `<g transform="translate(98,-164) rotate(-6) scale(.95)">${dogHead(INK, { m: 'tongue' }).replace('M-19,-15 Q-41,-22 -39,5 Q-33,12 -25,1', 'M-19,-15 Q-46,-30 -56,-10 Q-44,-2 -26,-2').replace('M19,-15 Q41,-22 39,5 Q33,12 25,1', 'M15,-18 Q-6,-40 -24,-32 Q-14,-22 2,-21')}</g>` +
    `<path d="M76,-142 q4,-10 10,-2 M112,-145 q4,-9 9,-1"/>` +
    /* 哥：圆头、眼镜 */
    `<circle cx="-22" cy="-196" r="24"/><path d="M-44,-204 q4,-22 24,-20 q20,-2 22,18 M-40,-212 l-6,-8 M-28,-219 l-2,-10 M-14,-219 l4,-9 M-4,-212 l8,-6"/>` +
    `<rect x="-36" y="-202" width="14" height="11" rx="2"/><rect x="-14" y="-202" width="14" height="11" rx="2"/><path d="M-22,-197 h8 M-36,-198 l-9,-3 M0,-198 l2,-1"/><path d="M-24,-183 q6,6 14,0"/>` +
    `<path d="M-26,-172 L-34,-92 M-36,-160 L-18,-160 L-12,-98 M-36,-160 L-40,-96"/>` +
    `<path d="M-24,-152 L24,-124 L60,-110 M-30,-150 L14,-112 L56,-104"/>` +
    `<path d="M-34,-92 L8,-52 L4,-2 M-2,0 l18,2 M-30,-92 L-22,-40 L8,22 M2,24 l18,-3"/></g>`;
  const env = `<circle cx="556" cy="84" r="30"/><path d="M556,40 v-14 M556,128 v14 M512,84 h-14 M600,84 h14 M525,53 l-10,-10 M587,53 l10,-10 M525,115 l-10,10 M587,115 l10,10"/>` +
    `<path d="M86,426 Q200,416 320,424 T632,418"/><path d="M120,444 h34 M210,450 h26 M420,446 h40 M520,452 h22"/>` +
    `<path d="M100,250 h56 M92,276 h70 M112,302 h46 M86,330 h52"/>` +
    `<path d="M330,84 q8,-22 30,-12 q14,-18 32,-2 q22,-4 20,16 q-40,8 -82,-2 Z"/>` +
    `<path d="M556,74 v1 M546,74 v1 M542,90 q12,12 26,0"/>`;
  return svg(W, H, `<defs>${nb.defs}${wob(p + 'w1', W, H, 0.028, 5, 8)}${wob(p + 'w2', W, H, 0.05, 6.5, 23)}</defs>${nb.bg}` +
    sketch(p, env + bike + scrawl(96, 124, '哥和二饼', 38, INK, 77, 42) + `<path d="M78,142 q40,8 84,2 t76,2"/>` +
      scrawl(470, 250, '去江边', 17, INK, 5, 19) + `<path d="M528,246 l26,-4 M554,242 l-9,-5 M554,242 l-7,7"/>` + scrawl(520, 464, '方舟', 15, INK, 12, 16) + scrawl(566, 464, '08.8', 13, INK, 3, 8), INK, 2.1) + nb.fg);
};

A.erbing3 = function(){
  const p = uid(), W = 640, H = 480, nb = notebook(p, W, H);
  let bars = '';
  const rnd = rng(42);
  for (let i = 0; i < 12; i++) {
    const x = 300 + i * 24, done = i < 8;
    const top = 34 + (rnd() - 0.5) * 5, bot = done ? 418 : 418 - (i - 7) * 78 - rnd() * 20;
    bars += `<path d="M${x},${R(top)} L${R(x + (rnd() - 0.5) * 3)},${R(bot)}"${done ? '' : ` opacity="${R(0.75 - (i - 8) * 0.14)}"`}/>`;
    if (i < 10) bars += `<path d="M${x - 5},${R(top + 6)} L${x},${R(top - 12)} L${x + 5},${R(top + 6)}"${done ? '' : ' opacity=".6"'}/>`;
  }
  const gate = `<path d="M284,14 L286,420 M276,14 H296 M276,420 H296"/>` + bars +
    `<path d="M286,46 H500 M500,46 H566" /><path d="M286,58 H488"/><path d="M286,230 H470 M286,242 H452"/><path d="M286,404 H420"/>` +
    `<path d="M370,220 h30 v34 h-30 Z M378,220 q7,-20 14,0 M385,234 v8" stroke-width="2.6"/>` +
    `<path d="M352,236 q8,10 18,2 M400,238 q10,10 22,0 q8,-8 18,2" />` +
    /* 没写字的牌子、没画完的另一半 */
    `<path d="M228,60 L230,200 L262,200 L260,60 Z" opacity=".7"/>` +
    `<path d="M566,46 q30,-2 54,4" opacity=".4"/><path d="M572,20 L574,120" opacity=".35"/>`;
  const ground = `<path d="M70,420 Q170,414 276,420"/><path d="M96,436 h30 M170,440 h44"/>`;
  const dog = dogSide(PENCIL, 168, 410, 0.92);
  const smudge = `<ellipse cx="482" cy="300" rx="64" ry="38" fill="#8a8a8a" opacity=".1" filter="url(#${p}bl)"/><ellipse cx="150" cy="300" rx="40" ry="16" fill="#8a8a8a" opacity=".08" filter="url(#${p}bl)"/>`;
  return svg(W, H, `<defs>${nb.defs}${wob(p + 'w1', W, H, 0.03, 4.5, 51)}${wob(p + 'w2', W, H, 0.06, 6, 29)}${blur(p + 'bl', 9)}</defs>${nb.bg}${smudge}` +
    `<g opacity=".88">` + sketch(p, gate + ground + dog + `<path d="M150,300 q6,-6 12,0" opacity=".35"/>` + scrawl(566, 458, '4.10', 21, PENCIL, 9, 13), PENCIL, 1.8) + `</g>` + nb.fg);
};

/* ---------- 全家福 ---------- */
A.family = function(){
  const p = uid(), W = 640, H = 480;
  const fig = (x, hy, s, o) => {
    const k = n => R(n * s);
    let g = '';
    if (o.long) g += `<path d="M${x - k(20)},${hy - k(4)} Q${x - k(26)},${hy + k(30)} ${x - k(18)},${hy + k(40)} L${x + k(18)},${hy + k(40)} Q${x + k(26)},${hy + k(30)} ${x + k(20)},${hy - k(4)} Z" fill="${o.hair}"/>`;
    g += `<path d="M${x - k(40)},${hy + k(48)} Q${x - k(38)},${hy + k(29)} ${x - k(12)},${hy + k(26)} L${x + k(12)},${hy + k(26)} Q${x + k(38)},${hy + k(29)} ${x + k(40)},${hy + k(48)} L${x + k(44)},${hy + k(o.len || 150)} L${x - k(44)},${hy + k(o.len || 150)} Z" fill="${o.top}"/>`;
    g += `<rect x="${x - k(7)}" y="${hy + k(14)}" width="${k(14)}" height="${k(16)}" fill="${o.skin}"/>`;
    if (o.collar) g += `<path d="M${x - k(12)},${hy + k(26)} L${x},${hy + k(44)} L${x + k(12)},${hy + k(26)} L${x + k(6)},${hy + k(24)} L${x},${hy + k(34)} L${x - k(6)},${hy + k(24)} Z" fill="${o.collar}"/>`;
    g += `<ellipse cx="${x}" cy="${hy}" rx="${k(17)}" ry="${k(21)}" fill="${o.skin}"/>`;
    g += `<path d="M${x - k(18)},${hy - k(1)} Q${x - k(21)},${hy - k(27)} ${x},${hy - k(26)} Q${x + k(21)},${hy - k(27)} ${x + k(18)},${hy - k(1)} Q${x + k(13)},${hy - k(15)} ${x},${hy - k(14)} Q${x - k(13)},${hy - k(15)} ${x - k(18)},${hy - k(1)} Z" fill="${o.hair}"/>`;
    if (o.seat) {
      const ty = hy + k(132);
      g += `<path d="M${x - k(46)},${ty} L${x + k(46)},${ty} L${x + k(42)},${ty + k(34)} L${x + k(30)},${ty + k(104)} L${x + k(6)},${ty + k(104)} L${x},${ty + k(40)} L${x - k(6)},${ty + k(104)} L${x - k(30)},${ty + k(104)} L${x - k(42)},${ty + k(34)} Z" fill="${o.pants}"/>`;
      g += `<ellipse cx="${x - k(19)}" cy="${ty + k(108)}" rx="${k(15)}" ry="${k(7)}" fill="#1b1714"/><ellipse cx="${x + k(19)}" cy="${ty + k(108)}" rx="${k(15)}" ry="${k(7)}" fill="#1b1714"/>`;
      g += `<ellipse cx="${x - k(20)}" cy="${ty + k(8)}" rx="${k(10)}" ry="${k(7)}" fill="${o.skin}"/><ellipse cx="${x + k(20)}" cy="${ty + k(8)}" rx="${k(10)}" ry="${k(7)}" fill="${o.skin}"/>`;
    }
    if (o.legs) {
      const ty = hy + k(o.len || 150) - 2;
      g += `<path d="M${x - k(34)},${ty} L${x + k(34)},${ty} L${x + k(30)},${ty + k(88)} L${x + k(5)},${ty + k(88)} L${x},${ty + k(20)} L${x - k(5)},${ty + k(88)} L${x - k(30)},${ty + k(88)} Z" fill="${o.pants}"/>`;
      g += `<ellipse cx="${x - k(18)}" cy="${ty + k(92)}" rx="${k(15)}" ry="${k(7)}" fill="#e9e6dc"/><ellipse cx="${x + k(18)}" cy="${ty + k(92)}" rx="${k(15)}" ry="${k(7)}" fill="#e9e6dc"/>`;
    }
    return g;
  };
  const skin = '#d9a988';
  const lantern = x => `<path d="M${x},22 V44" stroke="#a8862a" stroke-width="2"/><ellipse cx="${x}" cy="66" rx="24" ry="22" fill="#b3221c"/><rect x="${x - 11}" y="42" width="22" height="5" fill="#c9a33a"/><rect x="${x - 11}" y="85" width="22" height="5" fill="#c9a33a"/><path d="M${x - 5},90 v22 M${x},90 v26 M${x + 5},90 v22" stroke="#c9a33a" stroke-width="2"/><path d="M${x - 10},48 Q${x - 16},66 ${x - 10},84 M${x + 10},48 Q${x + 16},66 ${x + 10},84 M${x},46 V86" stroke="#8a1612" stroke-width="1.5" fill="none"/>`;
  let sc = '';
  const rnd = rng(8);
  for (let i = 0; i < 7; i++) { const x = 40 + rnd() * 560, y = 30 + rnd() * 380; sc += `<path d="M${R(x)},${R(y)} q${R((rnd() - 0.5) * 30)},${R(rnd() * 40)} ${R((rnd() - 0.5) * 14)},${R(30 + rnd() * 60)}" stroke="#fff" stroke-width=".7" fill="none" opacity="${R(0.15 + rnd() * 0.25)}"/>`; }
  const body = `<defs>${lg(p + 'bd', 0, 0, 0, 1, [[0, '#3f5874'], [0.55, '#6d7f8f'], [0.8, '#8d8674'], [1, '#75624e']])}${rg(p + 'sp', 0.5, 0.42, 0.55, [[0, '#fff3d8', 0.4], [1, '#fff3d8', 0]])}${lg(p + 'fl', 0, 0, 0, 1, [[0, '#7a2a22'], [1, '#4d1814']])}${noise(p + 'n', W, H, 0.75, 4, [0.3, 0.22, 0.1], 3.2, -1.5)}${noise(p + 'n2', W, H, 0.012, 9, [0.95, 0.85, 0.6], 2.2, -1)}${rg(p + 'vg', 0.5, 0.5, 0.72, [[0.5, '#3a2408', 0], [1, '#3a2408', 0.62]])}${blur(p + 'b', 7)}${blur(p + 'b2', 1.6)}<clipPath id="${p}cl"><rect x="18" y="18" width="604" height="444"/></clipPath><filter id="${p}sep" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".62 .34 .1 0 .03  .3 .56 .1 0 .02  .2 .3 .34 0 0  0 0 0 1 0"/></filter></defs>` +
    rect(0, 0, W, H, '#ece3cc') +
    `<g clip-path="url(#${p}cl)"><g filter="url(#${p}sep)">` +
    rect(18, 18, 604, 444, `url(#${p}bd)`) +
    /* 影楼画布：罗马柱、假窗、云 */
    `<g filter="url(#${p}b)" opacity=".7"><rect x="60" y="70" width="46" height="330" fill="#c9c2ae"/><rect x="50" y="60" width="66" height="16" fill="#d6cfba"/><rect x="520" y="90" width="80" height="200" fill="#9db3c4"/><path d="M520,190 H600 M560,90 V290" stroke="#e6e0cc" stroke-width="6"/><ellipse cx="300" cy="120" rx="120" ry="30" fill="#b9c5cc" opacity=".6"/><ellipse cx="430" cy="170" rx="90" ry="22" fill="#b9c5cc" opacity=".5"/></g>` +
    rect(18, 18, 604, 444, `url(#${p}sp)`) +
    rect(18, 388, 604, 74, `url(#${p}fl)`) + `<rect x="18" y="386" width="604" height="4" fill="#2e211a" opacity=".5"/>` +
    lantern(96) + lantern(544) +
    `<g transform="translate(320,60) rotate(45)"><rect x="-22" y="-22" width="44" height="44" fill="#b3221c"/></g>` + T(320, 71, '福', 30, '#e0b84a', { a: 'middle', f: KAI, w: 'bold' }) +
    /* 塑料花 */
    `<g><rect x="548" y="340" width="34" height="50" fill="#5d4a3a"/><ellipse cx="565" cy="318" rx="34" ry="30" fill="#3f6a3c"/><circle cx="550" cy="306" r="8" fill="#c6504a"/><circle cx="574" cy="298" r="8" fill="#d8a13a"/><circle cx="582" cy="322" r="7" fill="#c6504a"/><circle cx="556" cy="330" r="6" fill="#e2c9c0"/></g>` +
    `<ellipse cx="320" cy="446" rx="250" ry="14" fill="#000" opacity=".28" filter="url(#${p}b)"/>` +
    /* 后排：哥哥 */
    fig(320, 122, 1.0, { skin, hair: '#1c1a19', top: '#27344f', collar: '#d9d5c8', len: 190 }) +
    /* 椅子 + 父母 */
    `<rect x="170" y="250" width="116" height="150" rx="6" fill="#4a2f1f"/><rect x="356" y="258" width="112" height="142" rx="6" fill="#4a2f1f"/>` +
    fig(226, 176, 1.06, { skin: '#c99a78', hair: '#262321', top: '#5a5148', collar: '#8a8474', seat: 1, pants: '#2a2c33' }) +
    fig(414, 188, 0.98, { skin, hair: '#1f1b1a', long: 1, top: '#a8261f', seat: 1, pants: '#33302f' }) +
    /* 前排：弟弟 */
    fig(320, 252, 0.84, { skin: '#dfb394', hair: '#1a1817', top: '#d9a11e', collar: '#2f4a8a', len: 118, legs: 1, pants: '#2f4a8a' }) +
    `</g>` +
    `<g opacity=".5" filter="url(#${p}b2)">${rect(18, 18, 604, 444, '#e7c46a', 'opacity=".28"')}</g>` +
    nrect(p + 'n2', W, H, 0.2) + nrect(p + 'n', W, H, 0.42) + rect(18, 18, 604, 444, `url(#${p}vg)`) + sc +
    `<path d="M18,300 Q200,292 400,304 T622,296" stroke="#fff6dd" stroke-width="1.4" fill="none" opacity=".28"/>` +
    `<g font-family="${MONO}" font-weight="bold" font-size="23" letter-spacing="2"><text x="596" y="440" text-anchor="end" fill="#ff7a14" filter="url(#${p}b2)" opacity=".9">2006 02 01</text><text x="596" y="440" text-anchor="end" fill="#ffb24a">2006 02 01</text></g>` +
    `</g>` +
    `<rect x="18" y="18" width="604" height="444" fill="none" stroke="#b7a98a" stroke-width="1"/>` +
    `<path d="M0,0 L34,0 L0,30 Z" fill="#d8cdb0" opacity=".8"/><path d="M640,480 L600,480 L640,446 Z" fill="#cfc3a4" opacity=".7"/>`;
  return svg(W, H, body);
};

/* ---------- 夜视宿舍监控 ---------- */
A.cam = function(state){
  state = state || 'sleep';
  const p = uid(), W = 640, H = 480;
  const th = 34 * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th), F = 335, C = [0, -0.6, 2.8];
  const P = (x, y, z) => { const dx = x - C[0], dy = y - C[1], dz = z - C[2]; const zc = Math.max(0.05, dy * cs - dz * sn), yc = dy * sn + dz * cs, k = F / zc; return [320 + dx * k, 232 - yc * k, k]; };
  const g = v => { v = Math.max(0, Math.min(255, v)); return `rgb(${Math.round(v * 0.22)},${Math.round(v)},${Math.round(v * 0.3)})`; };
  const q = (pts, v, extra) => poly(pts.map(a => P(a[0], a[1], a[2])), g(v), extra);
  const ln = (a, b, v, w) => { const A1 = P(a[0], a[1], a[2]), B1 = P(b[0], b[1], b[2]); return `<path d="M${R(A1[0])},${R(A1[1])}L${R(B1[0])},${R(B1[1])}" stroke="${g(v)}" stroke-width="${R(w * (A1[2] + B1[2]) / 2)}" stroke-linecap="round"/>`; };
  const XW = 2.4, YF = 5.25, ZH = 2.95, YN = -0.6;
  /* 盒子：顶面 + 朝过道的侧面 + 近端面 */
  const box = (x0, x1, y0, y1, z0, z1, v) => {
    const xi = Math.abs(x0) < Math.abs(x1) ? x0 : x1;
    return q([[xi, y0, z0], [xi, y1, z0], [xi, y1, z1], [xi, y0, z1]], v * 0.62) +
      q([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], v * 0.78) +
      q([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], v);
  };
  let s = '';
  /* 房间 */
  s += q([[-XW, YN, 0], [XW, YN, 0], [XW, YF, 0], [-XW, YF, 0]], 58);
  for (let y = 0; y < YF; y += 0.8) s += ln([-XW, y, 0], [XW, y, 0], 44, 0.012);
  for (let x = -1.6; x <= 1.61; x += 0.8) s += ln([x, YN, 0], [x, YF, 0], 44, 0.012);
  for (const sd of [-1, 1]) {
    s += q([[sd * XW, YN, 0], [sd * XW, YF, 0], [sd * XW, YF, 1.25], [sd * XW, YN, 1.25]], 50);
    s += q([[sd * XW, YN, 1.25], [sd * XW, YF, 1.25], [sd * XW, YF, ZH], [sd * XW, YN, ZH]], 82);
  }
  s += q([[-XW, YF, 0], [XW, YF, 0], [XW, YF, 1.25], [-XW, YF, 1.25]], 60);
  s += q([[-XW, YF, 1.25], [XW, YF, 1.25], [XW, YF, ZH], [-XW, YF, ZH]], 96);
  s += q([[-XW, YN, ZH], [XW, YN, ZH], [XW, YF, ZH], [-XW, YF, ZH]], 70);
  /* 远墙：铁栏窗、标语 */
  s += q([[-0.75, YF, 1.8], [0.75, YF, 1.8], [0.75, YF, 2.55], [-0.75, YF, 2.55]], 16, `stroke="${g(120)}" stroke-width="2"`);
  for (let x = -0.6; x <= 0.61; x += 0.2) s += ln([x, YF, 1.8], [x, YF, 2.55], 110, 0.022);
  s += ln([-0.75, YF, 2.18], [0.75, YF, 2.18], 110, 0.022);
  { const a = P(0, YF, 2.68); s += T(R(a[0]), R(a[1]), '感恩  服从  重生', R(0.25 * a[2]), g(26), { a: 'middle', f: HEI, w: 'bold', ls: 2 }); }
  /* 侧墙：铁皮柜、喇叭 */
  s += q([[-XW, 0.1, 0], [-XW, 0.7, 0], [-XW, 0.7, 1.8], [-XW, 0.1, 1.8]], 40);
  { const a = P(1.6, YF, 2.6), k = a[2]; s += `<rect x="${R(a[0] - 0.14 * k)}" y="${R(a[1] - 0.1 * k)}" width="${R(0.28 * k)}" height="${R(0.2 * k)}" fill="${g(40)}"/><circle cx="${R(a[0])}" cy="${R(a[1])}" r="${R(0.06 * k)}" fill="${g(20)}"/>`; }

  const allUp = state === 'stand' || state === 'look';
  /* 站成一排、面朝墙的人 */
  if (allUp) {
    const rnd = rng(19);
    let kids = '', shadows = '';
    for (let i = 0; i < 8; i++) {
      const x = -1.085 + i * 0.31, y = YF - 0.3, h = 1.52 + rnd() * 0.2;
      const f = P(x, y, 0), u = (f[1] - P(x, y, h)[1]) / 100, look = state === 'look' && i === 4;
      const sh = P(x, YF, 0);
      shadows += `<ellipse cx="${R(sh[0])}" cy="${R(sh[1] - 52 * u)}" rx="${R(15 * u)}" ry="${R(50 * u)}" fill="#000" opacity=".3"/>`;
      let k = `<g transform="translate(${R(f[0])},${R(f[1])}) scale(${R(u * 74) / 100},${R(u * 100) / 100})" stroke="#031006" stroke-width="1.3" stroke-linejoin="round">`;
      k += `<ellipse cx="0" cy="0" rx="15" ry="3.5" fill="#000" opacity=".45" stroke="none"/>`;
      k += `<path d="M-11,-44 L-10,-1 L-2.6,-1 L-1.6,-38 L1.6,-38 L2.6,-1 L10,-1 L11,-44 Z" fill="${g(112)}"/>`;
      k += `<rect x="-19.5" y="-79" width="6" height="38" rx="3" fill="${g(176)}"/><rect x="13.5" y="-79" width="6" height="38" rx="3" fill="${g(176)}"/>`;
      k += `<ellipse cx="-16.5" cy="-40" rx="3" ry="3.6" fill="${g(205)}"/><ellipse cx="16.5" cy="-40" rx="3" ry="3.6" fill="${g(205)}"/>`;
      k += `<path d="M-14,-78 Q-14,-83 -8,-83 L8,-83 Q14,-83 14,-78 L12.5,-42 L-12.5,-42 Z" fill="${g(190)}"/>`;
      k += `<rect x="-3" y="-87" width="6" height="5" fill="${g(205)}"/>`;
      if (look) {
        k += `<ellipse cx="1" cy="-93" rx="9.4" ry="8.8" fill="${g(150)}"/><path d="M-8.4,-94 Q-10,-103 1,-102.6 Q11.6,-103 10.4,-94 Q5,-98.5 -1,-97.6 Q-6,-97 -8.4,-94 Z" fill="${g(26)}"/>`;
        k += `<g stroke="none"><circle cx="-2" cy="-92.4" r="3.8" fill="#eaffea" opacity=".55" filter="url(#${p}gb)"/><circle cx="4.8" cy="-92.4" r="3.8" fill="#eaffea" opacity=".55" filter="url(#${p}gb)"/><circle cx="-2" cy="-92.4" r="1.9" fill="#fff"/><circle cx="4.8" cy="-92.4" r="1.9" fill="#fff"/></g>`;
      } else {
        k += `<ellipse cx="0" cy="-93" rx="9.4" ry="8.8" fill="${g(26)}"/><path d="M-5,-86.5 Q0,-83.5 5,-86.5 L4,-84.6 L-4,-84.6 Z" fill="${g(205)}"/>`;
      }
      kids += k + '</g>';
    }
    s += shadows + kids;
  }

  /* 床 */
  const XI = 1.26, XO = 2.12;
  const bed = (sd, y0, y1, zt, num, mode) => {
    const xa = sd * XI, xb = sd * XO, xc = sd * (XI + XO) / 2;
    let b = box(xa, xb, y0, y1, zt - 0.1, zt, 118);
    b += box(sd * (XI + 0.2), sd * (XO - 0.2), y0 + 0.07, y0 + 0.42, zt, zt + 0.07, 150);
    if (mode === 'sleep') {
      b += box(sd * (XI + 0.05), sd * (XO - 0.05), y0 + 0.5, y1 - 0.06, zt, zt + 0.12, 160) + box(xc - 0.13, xc + 0.13, y0 + 0.52, y1 - 0.2, zt + 0.12, zt + 0.19, 182);
      const hd = P(xc, y0 + 0.25, zt + 0.16);
      const hr = R(0.105 * hd[2]);
      b += `<circle cx="${R(hd[0])}" cy="${R(hd[1])}" r="${hr}" fill="${g(205)}" stroke="${g(20)}" stroke-width="1"/><path d="M${R(hd[0] - hr * 0.92)},${R(hd[1] + hr * 0.4)} A${hr},${hr} 0 0 0 ${R(hd[0] + hr * 0.92)},${R(hd[1] + hr * 0.4)} Q${R(hd[0])},${R(hd[1] - hr * 0.1)} ${R(hd[0] - hr * 0.92)},${R(hd[1] + hr * 0.4)} Z" fill="${g(22)}" transform="rotate(${sd * 12} ${R(hd[0])} ${R(hd[1])})"/>`;
      for (const o of [-0.21, 0.21]) {
        b += ln([xc + o, y0 + 0.52, zt + 0.15], [xc + o, y0 + 1.06, zt + 0.15], 236, 0.066);
        const hn = P(xc + o, y0 + 1.1, zt + 0.15);
        b += `<circle cx="${R(hn[0])}" cy="${R(hn[1])}" r="${R(0.045 * hn[2])}" fill="${g(250)}"/>`;
      }
    } else {
      b += box(sd * (XI + 0.2), sd * (XO - 0.2), y1 - 0.56, y1 - 0.14, zt, zt + 0.17, 232).replace(/<polygon /g, `<polygon stroke="${g(40)}" stroke-width="1" `);
    }
    b += ln([xa, y0, zt + 0.1], [xb, y0, zt + 0.1], 150, 0.03);
    /* 号牌 */
    const pl = P(xa, y0 + 0.3, zt - 0.06), k = pl[2], hot = num === 7;
    b += `<rect x="${R(pl[0] - 0.115 * k)}" y="${R(pl[1] - 0.085 * k)}" width="${R(0.23 * k)}" height="${R(0.17 * k)}" rx="${R(0.02 * k)}" fill="${hot ? '#f2fff2' : g(232)}" stroke="${g(20)}" stroke-width="${R(0.012 * k)}"/>` +
      T(R(pl[0]), R(pl[1] + 0.058 * k), num, R(0.16 * k), g(6), { a: 'middle', f: 'Arial, Helvetica, sans-serif', w: 'bold' });
    return b;
  };
  const bunk = (sd, y0, y1, nUp, nLo, mUp, mLo) => {
    const xa = sd * XI, xb = sd * XO;
    let b = ln([xb, y1, 0], [xb, y1, 1.98], 86, 0.035) + ln([xb, y0, 0], [xb, y0, 1.98], 86, 0.035);
    b += `<ellipse cx="${R(P(sd * 1.46, (y0 + y1) / 2, 0)[0])}" cy="${R(P(sd * 1.46, (y0 + y1) / 2, 0)[1])}" rx="${R(0.5 * P(sd * 1.46, (y0 + y1) / 2, 0)[2])}" ry="${R(0.62 * P(sd * 1.46, (y0 + y1) / 2, 0)[2] * sn)}" fill="#000" opacity=".4"/>`;
    b += bed(sd, y0, y1, 0.48, nLo, mLo);
    /* 床下的鞋，一双一双对齐 */
    for (const yy of [y0 + 0.75, y0 + 1.25]) for (const o of [0, 0.13]) { const e = P(sd * (XI - 0.12), yy + o, 0); b += `<ellipse cx="${R(e[0])}" cy="${R(e[1])}" rx="${R(0.11 * e[2])}" ry="${R(0.04 * e[2])}" fill="${g(170)}"/>`; }
    b += ln([xa, y1, 0], [xa, y1, 1.98], 132, 0.035);
    b += bed(sd, y0, y1, 1.58, nUp, mUp);
    b += ln([xa, y0 + 0.75, 1.9], [xa, y1, 1.9], 150, 0.022) + ln([xa, y0 + 0.75, 1.58], [xa, y0 + 0.75, 1.9], 150, 0.022) + ln([xa, (y0 + y1) / 2 + 0.4, 1.58], [xa, (y0 + y1) / 2 + 0.4, 1.9], 150, 0.022);
    b += ln([xa, y0, 0], [xa, y0, 1.98], 160, 0.04);
    return b;
  };
  const m = n => allUp ? 'tofu' : (state === 'empty7' && n === 7 ? 'tofu' : 'sleep');
  s += bunk(-1, 2.95, 4.8, 3, 4, m(3), m(4)) + bunk(1, 2.95, 4.8, 5, 6, m(5), m(6));
  s += bunk(-1, 0.85, 2.7, 1, 2, m(1), m(2)) + bunk(1, 0.85, 2.7, 7, 8, m(7), m(8));

  const osd = (x, y, t, a, size) => `<text x="${x}" y="${y}" font-size="${size || 17}" font-family="${HEI}" font-weight="bold" fill="#e9ffe9" stroke="#031006" stroke-width="3" paint-order="stroke" text-anchor="${a || 'start'}" letter-spacing="1">${esc(t)}</text>`;
  return svg(W, H, `<defs>${rgU(p + 'ir', 320, 250, 400, [[0, '#d8ffd8', 0.2], [0.45, '#000', 0], [1, '#000', 0.82]])}${noise(p + 'n', W, H, 0.85, state.length * 3 + 2, [0.75, 1, 0.75], 3.2, -1.45)}${noise(p + 'n2', W, H, 0.6, 31, [0, 0, 0], 3, -1.3)}${scanPat(p + 'sc', 3, '#000', 0.26)}${blur(p + 'gb', 2.2)}<filter id="${p}sf" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation=".5"/></filter><clipPath id="${p}cl"><rect width="${W}" height="${H}"/></clipPath></defs>` +
    `<g clip-path="url(#${p}cl)">` + rect(0, 0, W, H, '#020a04') + `<g filter="url(#${p}sf)">${s}</g>` +
    rect(0, 0, W, H, `url(#${p}ir)`) + nrect(p + 'n2', W, H, 0.24) + nrect(p + 'n', W, H, 0.22) + rect(0, 0, W, H, `url(#${p}sc)`) +
    `<rect x="0" y="${state === 'look' ? 301 : 132}" width="${W}" height="5" fill="#caffca" opacity=".07"/>` +
    osd(16, 30, '启明·3号宿舍 CAM-03') +
    `<circle cx="24" cy="456" r="6.5" fill="#ff3526"/>` + osd(38, 462, 'REC') +
    osd(624, 462, 'IR-ON  25fps', 'end', 12) + `</g>`);
};

/* ---------- 网吧门口的面包车 ---------- */
A.van = function(){
  const p = uid(), W = 640, H = 480;
  let bricks = '';
  for (let y = 44; y < 296; y += 14) bricks += `<rect x="0" y="${y}" width="640" height="1" fill="#000" opacity=".25"/>`;
  let shutter = '';
  for (let y = 132; y < 300; y += 9) shutter += `<rect x="30" y="${y}" width="210" height="1.5" fill="#0a0b0e" opacity=".8"/>`;
  const neon = (x, y, t, size, col, ls) => `<text x="${x}" y="${y}" font-size="${size}" font-family="${HEI}" font-weight="bold" fill="${col}" text-anchor="middle" letter-spacing="${ls}" filter="url(#${p}gl)" opacity=".95">${t}</text><text x="${x}" y="${y}" font-size="${size}" font-family="${HEI}" font-weight="bold" fill="${col}" text-anchor="middle" letter-spacing="${ls}" filter="url(#${p}gs)">${t}</text><text x="${x}" y="${y}" font-size="${size}" font-family="${HEI}" font-weight="bold" fill="#fff" text-anchor="middle" letter-spacing="${ls}" opacity=".85">${t}</text>`;
  const scene =
    rect(0, 0, W, H, '#06070b') +
    rect(0, 40, W, 262, '#17181f') + bricks + rect(0, 30, W, 12, '#0d0e12') +
    /* 左边关门的铺面 */
    rect(30, 128, 210, 174, '#23252b') + shutter + rect(24, 104, 222, 24, '#111217') + T(135, 121, '学院路文印  打字复印', 13, '#3a3c44', { a: 'middle', f: HEI }) +
    rect(96, 200, 60, 40, '#8d8a7c', 'opacity=".5"') + T(126, 218, '旺铺', 13, '#222', { a: 'middle', f: HEI, o: 0.7 }) + T(126, 234, '转让', 13, '#222', { a: 'middle', f: HEI, o: 0.7 }) +
    /* 网吧门脸 */
    rect(300, 120, 320, 182, '#0e1016') +
    rect(312, 136, 110, 166, `url(#${p}door)`) + rect(428, 136, 180, 166, `url(#${p}win)`) +
    `<path d="M367,136 V302 M428,136 V302 M518,136 V302" stroke="#0a0b0f" stroke-width="5"/><rect x="359" y="210" width="3" height="30" fill="#aab"/><rect x="372" y="210" width="3" height="30" fill="#aab"/>` +
    rect(440, 150, 66, 90, '#b23a2c', 'opacity=".55"') + T(473, 182, '包夜', 22, '#ffe9a8', { a: 'middle', f: HEI, w: 'bold', o: 0.8 }) + T(473, 212, '8元', 24, '#ffe9a8', { a: 'middle', f: HEI, w: 'bold', o: 0.8 }) + T(473, 232, '23:00-7:00', 9, '#ffe9a8', { a: 'middle', f: HEI, o: 0.7 }) +
    rect(530, 156, 66, 44, '#2a4c7a', 'opacity=".6"') + T(563, 176, '仙途OL', 13, '#dff', { a: 'middle', f: HEI, o: 0.75 }) + T(563, 192, '新区开放', 11, '#dff', { a: 'middle', f: HEI, o: 0.7 }) +
    rect(530, 210, 66, 30, '#e8e4d0', 'opacity=".35"') + T(563, 229, '未成年人禁入', 10, '#111', { a: 'middle', f: HEI, o: 0.7 }) +
    /* 霓虹招牌 */
    rect(304, 52, 312, 70, '#0a0a0e', `stroke="#22232a" stroke-width="2"`) +
    neon(446, 102, '极速网吧', 46, '#ff3b5c', 6) + neon(580, 70, '学院路店', 10, '#52c8ff', 1) +
    `<rect x="312" y="124" width="296" height="9" fill="#190808"/>` + T(460, 132, '24小时营业 · 光纤接入 · 空调开放 · 包夜送泡面', 8, '#ff5a3a', { a: 'middle', f: HEI, ls: 2 }) +
    /* 人行道、马路 */
    rect(0, 302, W, 38, '#2a2a2e') + rect(0, 338, W, 5, '#3a3a3d') + rect(0, 343, W, 137, '#0d0e12') +
    `<path d="M0,318 H640" stroke="#1d1d21" stroke-width="1"/>` +
    `<g filter="url(#${p}bw)" opacity=".5"><rect x="360" y="350" width="170" height="130" fill="#ff3b5c" opacity=".28"/><rect x="320" y="345" width="90" height="120" fill="#9fc0d8" opacity=".18"/></g>` +
    `<path d="M0,420 H110 M170,420 H280 M560,420 H640" stroke="#b9b39a" stroke-width="4" opacity=".25"/>` +
    /* 路灯 */
    `<rect x="54" y="20" width="7" height="320" fill="#1a1b1f"/><path d="M57,24 Q60,6 110,10" stroke="#1a1b1f" stroke-width="6" fill="none"/><ellipse cx="116" cy="13" rx="16" ry="6" fill="#2a2a2a"/>` +
    poly([[104, 16], [130, 16], [400, 480], [-80, 480]], `url(#${p}cone)`) + `<ellipse cx="117" cy="17" rx="12" ry="4" fill="#ffd9a0"/><ellipse cx="117" cy="18" rx="40" ry="18" fill="#ffb45a" opacity=".5" filter="url(#${p}bw)"/>` +
    `<ellipse cx="150" cy="420" rx="190" ry="46" fill="#ff9a3a" opacity=".1"/>` +
    /* 面包车：后 3/4 视角，没有牌照 */
    `<ellipse cx="330" cy="398" rx="210" ry="20" fill="#000" opacity=".75" filter="url(#${p}b3)"/>` +
    `<g>` +
    poly([[300, 228], [498, 247], [503, 352], [300, 376]], `url(#${p}side)`) +
    `<path d="M152,246 Q152,232 168,231 L286,226 Q300,226 300,238 L300,376 L152,384 Z" fill="url(#${p}rear)"/>` +
    `<path d="M168,231 L286,226 Q300,226 300,230 L498,247 L488,243 L300,221 Q292,219 280,220 L176,225 Z" fill="#8f918c"/>` +
    /* 后窗 */
    poly([[166, 250], [288, 245], [288, 296], [166, 301]], '#0b0d11') + poly([[170, 254], [220, 252], [196, 297], [170, 298]], '#2a2f38', 'opacity=".5"') +
    `<rect x="218" y="300" width="20" height="5" rx="2" fill="#3a3c3e"/>` +
    /* 尾灯（没亮） */
    poly([[154, 304], [166, 304], [166, 344], [154, 345]], '#5a1512') + poly([[288, 300], [299, 300], [299, 340], [288, 340]], '#5a1512') +
    /* 保险杠 + 空的牌照位 */
    poly([[150, 358], [301, 350], [301, 378], [150, 387]], '#2b2c2e') +
    `<rect x="192" y="316" width="70" height="30" fill="#191a1c" stroke="#6c6e6c" stroke-width="1.2" transform="skewY(-2.4) translate(0,9)"/><circle cx="204" cy="332" r="1.6" fill="#8a8a88"/><circle cx="251" cy="330" r="1.6" fill="#8a8a88"/>` +
    /* 侧窗 */
    poly([[310, 243], [368, 249], [368, 296], [310, 296]], '#0a0c10') + poly([[376, 250], [436, 256], [436, 297], [376, 296]], '#0a0c10') + poly([[452, 258], [490, 262], [494, 298], [452, 297]], '#0d1016') +
    /* 侧滑门：拉开一条缝 */
    `<path d="M372,247 L372,366 M300,318 L372,318" stroke="#5d5f5b" stroke-width="1.3" fill="none"/>` +
    poly([[436, 252], [451, 254], [452, 358], [436, 360]], '#020203') + poly([[436, 252], [439, 252.4], [439, 359.6], [436, 360]], '#b9bbb5') +
    `<path d="M380,318 H432" stroke="#6a6c68" stroke-width="2"/><rect x="418" y="306" width="12" height="5" fill="#2a2b2c"/>` +
    `<path d="M452,300 L500,302" stroke="#5d5f5b" stroke-width="1"/><rect x="494" y="262" width="9" height="12" fill="#1a1b1d"/>` +
    /* 轮子 */
    `<path d="M302,376 Q304,340 332,338 Q356,340 356,370 Z" fill="#0b0b0c"/><ellipse cx="330" cy="374" rx="21" ry="25" fill="#0a0a0b"/><ellipse cx="328" cy="374" rx="10" ry="13" fill="#4a4b4a"/>` +
    `<path d="M452,357 Q454,332 470,330 Q486,332 487,353 Z" fill="#0b0b0c"/><ellipse cx="470" cy="356" rx="14" ry="20" fill="#0a0a0b"/><ellipse cx="469" cy="356" rx="6.5" ry="10" fill="#444"/>` +
    `<ellipse cx="174" cy="382" rx="11" ry="16" fill="#0a0a0b"/>` +
    poly([[300, 228], [498, 247], [503, 352], [300, 376]], `url(#${p}sh)`) +
    `</g>` +
    /* 垃圾桶、电线 */
    `<path d="M0,64 Q200,96 304,60 M0,80 Q180,108 304,74" stroke="#000" stroke-width="1.4" fill="none"/>`;
  return svg(W, H, `<defs>${lg(p + 'door', 0, 0, 0, 1, [[0, '#7a93a6'], [1, '#3d5466']])}${lg(p + 'win', 0, 0, 0, 1, [[0, '#4d6c84'], [1, '#27394a']])}${lgU(p + 'cone', 117, 16, 150, 480, [[0, '#ffb964', 0.36], [0.6, '#ff9a3a', 0.1], [1, '#ff9a3a', 0.02]])}${lgU(p + 'side', 300, 0, 503, 0, [[0, '#b4b6b0'], [0.5, '#9c9e98'], [1, '#6d6f6b']])}${lgU(p + 'rear', 0, 226, 0, 384, [[0, '#d2cdbb'], [0.6, '#bdb6a2'], [1, '#8d8878']])}${lgU(p + 'sh', 0, 228, 0, 376, [[0, '#ff3b5c', 0.16], [0.5, '#000', 0], [1, '#000', 0.4]])}${blur(p + 'gl', 9)}${blur(p + 'gs', 2.5)}${blur(p + 'bw', 12)}${blur(p + 'b3', 6)}<filter id="${p}ph" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="1.1 .55"/></filter>${noise(p + 'n', W, H, 0.7, 5, [0.8, 0.75, 0.9], 3.2, -1.45)}${noise(p + 'n2', W, H, 0.9, 12, [0, 0, 0], 3, -1.25)}${rg(p + 'vg', 0.5, 0.5, 0.72, [[0.45, '#000', 0], [1, '#000', 0.78]])}<clipPath id="${p}cl"><rect width="${W}" height="${H}"/></clipPath></defs>` +
    `<g clip-path="url(#${p}cl)"><g filter="url(#${p}ph)"><g transform="rotate(-2.2 320 240) scale(1.06) translate(-18,-14)">${scene}</g></g>` +
    rect(0, 0, W, H, '#1a1030', 'opacity=".14"') + nrect(p + 'n', W, H, 0.26) + nrect(p + 'n2', W, H, 0.36) + rect(0, 0, W, H, `url(#${p}vg)`) + `</g>`);
};

/* ---------- 网吧内景 ---------- */
A.netbar = function(){
  const p = uid(), W = 640, H = 480;
  const crt = (x, y, w, h, screen) => {
    const sx = x + w * 0.1, sy = y + h * 0.09, sw = w * 0.8, sh = h * 0.7;
    return `<rect x="${R(x + w * 0.3)}" y="${R(y + h - 2)}" width="${R(w * 0.4)}" height="${R(h * 0.1)}" fill="#3b3a34"/><rect x="${R(x + w * 0.2)}" y="${R(y + h * 1.07)}" width="${R(w * 0.6)}" height="${R(h * 0.05)}" rx="3" fill="#4a4840"/>` +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${R(w * 0.05)}" fill="url(#${p}case)"/>` +
      `<rect x="${R(sx - 4)}" y="${R(sy - 4)}" width="${R(sw + 8)}" height="${R(sh + 8)}" rx="8" fill="#2c2b27"/>` +
      `<g transform="translate(${R(sx)},${R(sy)}) scale(${R(sw / 100 * 100) / 100},${R(sh / 75 * 100) / 100})">${screen}</g>` +
      `<rect x="${R(sx)}" y="${R(sy)}" width="${R(sw)}" height="${R(sh)}" rx="5" fill="url(#${p}glass)"/>` +
      `<circle cx="${R(x + w * 0.86)}" cy="${R(y + h * 0.9)}" r="${R(w * 0.014)}" fill="#3dff6a"/><rect x="${R(x + w * 0.42)}" y="${R(y + h * 0.87)}" width="${R(w * 0.16)}" height="${R(h * 0.05)}" rx="2" fill="#8f8a78"/>`;
  };
  /* 屏幕内容，本地坐标 100x75 */
  const game = `<rect width="100" height="75" fill="#18301f"/><rect y="0" width="100" height="30" fill="#2a4f6a"/><path d="M0,30 L20,18 L38,28 L60,12 L82,26 L100,20 V44 H0 Z" fill="#294a33"/><circle cx="48" cy="46" r="4" fill="#e9d48a"/><rect x="45" y="50" width="6" height="9" fill="#b23a2c"/><circle cx="66" cy="52" r="3" fill="#9ad"/><rect x="2" y="2" width="30" height="3" fill="#c33"/><rect x="2" y="7" width="22" height="3" fill="#36c"/><rect x="20" y="66" width="60" height="7" fill="#221a10" stroke="#a8862a" stroke-width=".6"/><rect x="2" y="50" width="26" height="22" fill="#000" opacity=".45"/>`;
  const chat = `<rect width="100" height="75" fill="#1d4f8f"/><rect x="52" y="4" width="44" height="66" fill="#eaf3ff"/><rect x="52" y="4" width="44" height="7" fill="#3b82d8"/><rect x="55" y="15" width="24" height="2" fill="#789"/><rect x="55" y="21" width="34" height="2" fill="#789"/><rect x="55" y="27" width="18" height="2" fill="#789"/><rect x="55" y="33" width="30" height="2" fill="#789"/><rect x="4" y="8" width="40" height="30" fill="#000"/><rect x="8" y="12" width="32" height="22" fill="#5a4636"/><rect x="0" y="69" width="100" height="6" fill="#245fbf"/><rect x="0" y="69" width="12" height="6" fill="#3a9a3a"/>`;
  const post = `<rect width="100" height="75" fill="#eef2f6"/><rect width="100" height="6" fill="#2f6bbd"/><rect x="2" y="1.5" width="26" height="3" fill="#cfe1f7"/><rect y="6" width="100" height="5" fill="#dfe7ef"/><rect x="3" y="7.5" width="50" height="2" fill="#7e93a8"/>` +
    `<rect x="3" y="14" width="94" height="12" fill="#fff" stroke="#c5d0db" stroke-width=".4"/><rect x="5" y="16" width="9" height="8" fill="#b8c6d4"/><rect x="17" y="16.5" width="52" height="1.6" fill="#555"/><rect x="17" y="20" width="64" height="1.6" fill="#555"/>` +
    `<rect x="3" y="28" width="94" height="10" fill="#fff" stroke="#c5d0db" stroke-width=".4"/><rect x="5" y="30" width="9" height="6" fill="#b8c6d4"/><rect x="17" y="31" width="38" height="1.6" fill="#555"/><rect x="17" y="34" width="20" height="1.6" fill="#555"/>` +
    `<text x="3" y="45.5" font-size="3.6" font-family="${HEI}" fill="#345">发表回复</text>` +
    `<rect x="3" y="47.5" width="94" height="17" fill="#fff" stroke="#6b8fc0" stroke-width=".8"/><rect x="5.5" y="50.5" width="36" height="2" fill="#222"/><rect x="5.5" y="54.5" width="17" height="2" fill="#222"/><rect x="23.6" y="53.8" width=".9" height="3.6" fill="#000"/>` +
    `<rect x="3" y="67" width="20" height="6" rx="1" fill="#e9e6da" stroke="#777" stroke-width=".4"/><text x="13" y="71.4" font-size="3.4" text-anchor="middle" font-family="${HEI}" fill="#111">发表帖子</text><rect x="26" y="69" width="16" height="1.6" fill="#99a"/>`;
  const head = (x, y, s, tint) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-74,200 L-70,60 Q-66,20 -30,14 L30,14 Q66,20 70,60 L74,200 Z" fill="#0b0b0e"/><path d="M-86,220 Q-80,96 -36,84 L36,84 Q80,96 86,220 Z" fill="#101116"/><ellipse cx="0" cy="40" rx="32" ry="38" fill="#08080a"/><path d="M-34,40 Q-36,-6 0,-6 Q36,-6 34,40" stroke="#1a1a1f" stroke-width="7" fill="none"/><rect x="-42" y="24" width="14" height="34" rx="6" fill="#15151a"/><rect x="28" y="24" width="14" height="34" rx="6" fill="#15151a"/><path d="M-30,22 Q0,-14 30,22" stroke="${tint}" stroke-width="2" fill="none" opacity=".55"/><path d="M-70,62 Q-64,24 -30,16" stroke="${tint}" stroke-width="2" fill="none" opacity=".35"/></g>`;
  let keys = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 15; c++) keys += `<rect x="${R(236 + c * 12.4 - r * 1.5)}" y="${R(318 + r * 6.6)}" width="${R(10 + r * 0.3)}" height="4.6" rx="1" fill="#3a3b40"/>`;
  return svg(W, H, `<defs>${lg(p + 'case', 0, 0, 0, 1, [[0, '#8d8774'], [0.5, '#6f6a5a'], [1, '#4c483d']])}${lg(p + 'glass', 0, 0, 1, 1, [[0, '#fff', 0.16], [0.4, '#fff', 0], [1, '#000', 0.22]])}${rgU(p + 'glow', 320, 240, 300, [[0, '#bcd4ff', 0.34], [0.5, '#6f8fd0', 0.1], [1, '#000', 0]])}${lg(p + 'desk', 0, 0, 0, 1, [[0, '#4a3d30'], [1, '#231c15']])}${blur(p + 'b', 10)}${blur(p + 'b2', 3)}${noise(p + 'n', W, H, 0.8, 6, [0.7, 0.75, 0.9], 3, -1.4)}${noise(p + 'hz', W, H, 0.008, 3, [0.7, 0.75, 0.85], 2.6, -1.1)}${rg(p + 'vg', 0.5, 0.5, 0.72, [[0.45, '#000', 0], [1, '#000', 0.8]])}<clipPath id="${p}cl"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#${p}cl)">` +
    rect(0, 0, W, H, '#0a0b10') +
    /* 后墙、隔板 */
    rect(0, 0, W, 190, '#14151c') + rect(0, 96, W, 3, '#0c0d12') +
    rect(40, 26, 92, 58, '#1d2c3a') + T(86, 52, '文明上网', 14, '#3d566b', { a: 'middle', f: HEI }) + T(86, 72, '禁止吸烟', 14, '#3d566b', { a: 'middle', f: HEI }) +
    rect(500, 20, 100, 66, '#2a1a1a') + T(550, 48, '包夜 8 元', 15, '#6b3a34', { a: 'middle', f: HEI }) + T(550, 70, '泡面 3 元', 15, '#6b3a34', { a: 'middle', f: HEI }) +
    rect(166, 100, 8, 220, '#1c1d24') + rect(466, 100, 8, 220, '#1c1d24') +
    `<ellipse cx="320" cy="210" rx="250" ry="150" fill="#8fb0ff" opacity=".12" filter="url(#${p}b)"/>` +
    /* 桌面 */
    poly([[0, 296], [640, 296], [640, 372], [0, 372]], `url(#${p}desk)`) + rect(0, 372, W, 108, '#15110d') + rect(0, 370, W, 4, '#5a4a3a') +
    /* 两侧显示器 */
    crt(-58, 142, 196, 156, game) + crt(502, 142, 196, 156, chat) +
    /* 中间显示器（没发出去的回复） */
    crt(206, 96, 228, 190, post) +
    T(416, 106, '17', 11, '#2a2a2a', { f: 'Arial, sans-serif', w: 'bold', x: `transform="rotate(4 416 106)"` }) +
    `<ellipse cx="320" cy="336" rx="170" ry="34" fill="#c9dcff" opacity=".22" filter="url(#${p}b)"/>` +
    /* 键盘、鼠标 */
    poly([[226, 312], [428, 312], [436, 348], [216, 348]], '#1d1e22') + keys + `<rect x="262" y="340" width="96" height="5" rx="1" fill="#3a3b40"/>` +
    `<ellipse cx="470" cy="340" rx="13" ry="9" fill="#26272c"/><path d="M470,332 Q476,318 468,300" stroke="#1a1a1e" stroke-width="2" fill="none"/>` +
    /* 泡面：盖子掀开一半，叉子插着 */
    `<g transform="translate(152,318)"><ellipse cx="2" cy="40" rx="46" ry="8" fill="#000" opacity=".5"/><path d="M-36,0 L-27,40 Q0,47 27,40 L36,0 Z" fill="#c2352a"/><path d="M-33,12 L-30,26 Q0,33 30,26 L33,12 Q0,20 -33,12 Z" fill="#f2ead2"/><ellipse cx="0" cy="0" rx="36" ry="9" fill="#e8dfc4"/><ellipse cx="0" cy="1" rx="31" ry="6.5" fill="#b9793a"/><path d="M-24,1 q8,-5 16,0 t16,0 t14,-1 M-20,4 q8,-4 16,0 t18,0" stroke="#e8c877" stroke-width="2" fill="none"/><path d="M-36,0 Q-30,-22 6,-26 Q30,-22 20,-9 Q-8,-10 -36,0 Z" fill="#ddd6c2"/><path d="M-30,-4 Q-20,-18 4,-21" stroke="#b9b29c" stroke-width="1" fill="none"/><path d="M14,0 L44,-44" stroke="#f4f1e6" stroke-width="3.4" stroke-linecap="round"/><path d="M41,-40 l6,-9 M44,-44 l8,-6" stroke="#f4f1e6" stroke-width="1.6"/></g>` +
    /* 烟灰缸、饮料瓶 */
    `<ellipse cx="520" cy="350" rx="22" ry="7" fill="#2f3238"/><ellipse cx="520" cy="348" rx="16" ry="4.5" fill="#15161a"/><path d="M512,347 l14,-5" stroke="#d8d2c0" stroke-width="2.4"/><circle cx="527" cy="342" r="1.6" fill="#ff7a3a"/>` +
    `<rect x="84" y="286" width="20" height="50" rx="5" fill="#2d6a3a" opacity=".8"/><rect x="88" y="278" width="12" height="10" fill="#d8d8d8" opacity=".7"/><rect x="84" y="302" width="20" height="14" fill="#e8e2c8" opacity=".75"/>` +
    rect(0, 0, W, H, `url(#${p}glow)`) +
    /* 两边还坐着人 */
    head(52, 300, 1.0, '#7fd08a') + head(606, 304, 1.0, '#8fb4ff') +
    /* 空椅子：歪着，还在转 */
    `<g transform="translate(372,418) rotate(24)"><path d="M-70,90 L-66,-66 Q-62,-98 -30,-102 L30,-102 Q62,-98 66,-66 L70,90 Z" fill="#0d0d11"/><path d="M-58,80 L-55,-62 Q-52,-88 -26,-91 L26,-91 Q52,-88 55,-62 L58,80 Z" fill="#17171d"/><path d="M-55,-62 Q-52,-88 -26,-91 L26,-91" stroke="#9fb6e6" stroke-width="2" fill="none" opacity=".5"/><path d="M-30,-70 H30 M-34,-40 H34" stroke="#0d0d11" stroke-width="3"/></g>` +
    `<path d="M262,474 Q300,452 352,460" stroke="#9fb6e6" stroke-width="1.5" fill="none" opacity=".16"/><path d="M448,372 Q486,392 492,440" stroke="#9fb6e6" stroke-width="1.5" fill="none" opacity=".16"/>` +
    nrect(p + 'hz', W, H, 0.2) + nrect(p + 'n', W, H, 0.24) + rect(0, 0, W, H, `url(#${p}vg)`) + `</g>`);
};

/* ---------- 启明大门 ---------- */
A.gate = function(){
  const p = uid(), W = 640, H = 480;
  let wins = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) {
    const x = 160 + c * 36, y = 106 + r * 40;
    wins += `<rect x="${x}" y="${y}" width="24" height="26" fill="#3c6fa8"/><rect x="${x}" y="${y}" width="24" height="9" fill="#7fb4e6" opacity=".6"/><path d="M${x + 6},${y} v26 M${x + 12},${y} v26 M${x + 18},${y} v26 M${x},${y + 13} h24" stroke="#e8eef2" stroke-width="1.2"/>`;
  }
  const tree = (x, y, s) => `<rect x="${x - 4 * s}" y="${y}" width="${8 * s}" height="${44 * s}" fill="#6a4a2a"/><circle cx="${x}" cy="${y - 10 * s}" r="${30 * s}" fill="#27a03a"/><circle cx="${x - 16 * s}" cy="${y + 6 * s}" r="${20 * s}" fill="#2fb244"/><circle cx="${x + 18 * s}" cy="${y + 4 * s}" r="${21 * s}" fill="#22943a"/><circle cx="${x - 8 * s}" cy="${y - 20 * s}" r="${12 * s}" fill="#58d064" opacity=".7"/>`;
  let lattice = '';
  for (let x = 244; x < 432; x += 13) lattice += `<path d="M${x},312 L${x + 13},368 M${x + 13},312 L${x},368" stroke="#cfd6da" stroke-width="2.2"/><rect x="${x - 1.5}" y="304" width="3" height="68" fill="#eef2f4"/><path d="M${x - 3},306 L${x},296 L${x + 3},306 Z" fill="#e8c23a"/>`;
  let fence = '';
  for (let x = 484; x < 640; x += 11) fence += `<rect x="${x}" y="268" width="3" height="76" fill="#1d2b3a"/><path d="M${x - 2.5},270 L${x + 1.5},258 L${x + 5.5},270 Z" fill="#1d2b3a"/>`;
  let pots = '';
  for (const x of [22, 62, 102, 142, 182, 498, 538, 578, 618]) pots += `<path d="M${x - 10},372 h20 l-3,16 h-14 Z" fill="#b5522a"/><circle cx="${x}" cy="366" r="10" fill="#2fa03c"/><circle cx="${x - 5}" cy="362" r="4" fill="#ff3b30"/><circle cx="${x + 5}" cy="364" r="4" fill="#ffd21f"/><circle cx="${x}" cy="358" r="4" fill="#ff3b30"/>`;
  let rays = '';
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; rays += `<path d="M${R(566 + Math.cos(a) * 44)},${R(62 + Math.sin(a) * 44)} L${R(566 + Math.cos(a) * 150)},${R(62 + Math.sin(a) * 150)}" stroke="#fff" stroke-width="${i % 2 ? 5 : 10}" opacity=".16" stroke-linecap="round"/>`; }
  const cloud = (x, y, s) => `<g fill="#fff"><ellipse cx="${x}" cy="${y}" rx="${46 * s}" ry="${15 * s}"/><ellipse cx="${x - 18 * s}" cy="${y - 10 * s}" rx="${22 * s}" ry="${15 * s}"/><ellipse cx="${x + 14 * s}" cy="${y - 14 * s}" rx="${26 * s}" ry="${18 * s}"/></g>`;
  const pillar = x => `<rect x="${x}" y="212" width="40" height="164" fill="url(#${p}pl)"/><rect x="${x - 4}" y="204" width="48" height="10" fill="#f4f1ea"/><rect x="${x - 4}" y="370" width="48" height="8" fill="#b9b3a6"/><circle cx="${x + 20}" cy="194" r="11" fill="#fff8e0" stroke="#d6cfa8" stroke-width="1.5"/>`;
  return svg(W, H, `<defs>${lg(p + 'sky', 0, 0, 0, 1, [[0, '#0f7bff'], [0.6, '#63bcff'], [1, '#d8f1ff']])}${rgU(p + 'sun', 566, 62, 230, [[0, '#fff', 1], [0.16, '#fffbd0', 0.95], [0.4, '#fff3a0', 0.35], [1, '#fff', 0]])}${lg(p + 'pl', 0, 0, 1, 0, [[0, '#fff'], [0.6, '#ece8de'], [1, '#c9c4b6']])}${lg(p + 'wl', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#e3e6e2']])}${lg(p + 'rd', 0, 0, 0, 1, [[0, '#b9bcc0'], [1, '#8f9296']])}${lg(p + 'bn', 0, 0, 0, 1, [[0, '#f0211a'], [1, '#c20f0a']])}${rgU(p + 'ov', 566, 62, 620, [[0, '#fff', 0.5], [0.5, '#fff', 0.1], [1, '#fff', 0]])}${blur(p + 'b', 5)}${noise(p + 'n', W, H, 0.9, 2, [1, 1, 1], 2.6, -1.3)}<clipPath id="${p}cl"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#${p}cl)">` +
    rect(0, 0, W, H, `url(#${p}sky)`) + rays + cloud(120, 70, 1.1) + cloud(330, 44, 0.8) + cloud(250, 96, 0.5) +
    /* 综合楼 */
    rect(140, 86, 350, 210, '#f6f4ee') + rect(140, 86, 350, 10, '#d43a2a') + rect(134, 80, 362, 8, '#e8e4da') + wins +
    T(315, 76, '启 明 中 心', 26, '#e0201a', { a: 'middle', f: HEI, w: 'bold', ls: 6 }) +
    `<rect x="538" y="96" width="3" height="200" fill="#c9ccd0"/><path d="M541,98 q18,-6 34,2 q-16,8 -34,18 Z" fill="#e8201a"/>` +
    tree(60, 226, 1.2) + tree(600, 230, 1.0) + tree(504, 250, 0.7) +
    /* 左墙 + 红字 */
    rect(0, 262, 216, 114, `url(#${p}wl)`) + rect(0, 256, 216, 8, '#c8402e') + rect(0, 352, 216, 24, '#9fb7c9') +
    T(97, 326, '感恩 服从 重生', 26, '#e0201a', { a: 'middle', f: HEI, w: 'bold' }) +
    /* 右侧：矮墙 + 铁栅栏 + 门卫室 */
    rect(476, 340, 164, 36, `url(#${p}wl)`) + fence + `<rect x="476" y="282" width="164" height="3" fill="#1d2b3a"/><rect x="476" y="330" width="164" height="3" fill="#1d2b3a"/>` +
    /* 路面 */
    rect(0, 376, W, 104, `url(#${p}rd)`) + poly([[236, 376], [440, 376], [560, 480], [116, 480]], '#a4a7ab') +
    `<path d="M338,392 V412 M338,428 V456 M338,470 V480" stroke="#ffd21f" stroke-width="4"/><rect x="0" y="376" width="640" height="3" fill="#fff" opacity=".6"/>` +
    /* 伸缩门 */
    `<rect x="236" y="366" width="204" height="6" fill="#8a8f94"/>` + lattice + `<rect x="236" y="310" width="198" height="3" fill="#f4f7f8"/><rect x="236" y="364" width="198" height="3" fill="#f4f7f8"/>` +
    `<rect x="418" y="300" width="22" height="74" fill="#dfe4e7" stroke="#9aa2a8" stroke-width="1"/><circle cx="429" cy="310" r="3.4" fill="#ff2a1a"/><rect x="422" y="322" width="14" height="20" fill="#2a3a48"/>` +
    pillar(196) + pillar(440) +
    /* 竖牌 */
    `<rect x="204" y="218" width="24" height="150" fill="#fff" stroke="#888" stroke-width="1"/>` + VT(216, 231.5, '启明青少年成长指导中心', 11.6, '#111', { f: HEI, w: 'bold' }, 0.9) +
    `<rect x="450" y="232" width="20" height="56" fill="#c9a33a"/>` + VT(460, 246, '文明单位', 10.5, '#7a1a10', { f: HEI, w: 'bold' }, 1.5) +
    /* 横幅 */
    `<path d="M40,150 L132,160 M508,160 L610,146" stroke="#555" stroke-width="1"/><path d="M132,146 Q320,156 508,146 L508,182 Q320,192 132,182 Z" fill="url(#${p}bn)"/>` +
    `<path id="${p}bp" d="M140,172 Q320,182 500,172" fill="none"/><text font-size="20.5" font-family="${HEI}" font-weight="bold" fill="#fff36a" text-anchor="middle" letter-spacing="2.4"><textPath href="#${p}bp" startOffset="50%">热烈欢迎澜州电视台《重生》摄制组</textPath></text>` +
    pots +
    `<g opacity=".35" filter="url(#${p}b)"><rect x="196" y="378" width="40" height="40" fill="#445"/><rect x="440" y="378" width="40" height="40" fill="#445"/></g>` +
    rect(0, 0, W, H, `url(#${p}sun)`) + rect(0, 0, W, H, `url(#${p}ov)`) + `<circle cx="372" cy="250" r="26" fill="#fff" opacity=".1"/><circle cx="262" cy="350" r="40" fill="#9ff" opacity=".07"/><circle cx="440" cy="186" r="10" fill="#ffd" opacity=".18"/>` +
    nrect(p + 'n', W, H, 0.1) + `</g>`);
};

/* ---------- 三楼：醒脑室 ---------- */
A.room3f = function(){
  const p = uid(), W = 640, H = 480;
  const L = 196, Rr = 444, Tp = 96, B = 372;
  /* 左右墙上按深度插值 */
  const wallPt = (side, t, v) => { /* t: 0 近 1 远; v: 0 顶 1 底 */
    const x = side < 0 ? L * t : W - (W - Rr) * t;
    const yt = Tp * t, yb = H - (H - B) * t;
    return [x, yt + (yb - yt) * v];
  };
  const wq = (side, t0, t1, v0, v1, fill, extra) => poly([wallPt(side, t0, v0), wallPt(side, t1, v0), wallPt(side, t1, v1), wallPt(side, t0, v1)], fill, extra);
  let tiles = '';
  for (let i = 1; i < 7; i++) { const t = 1 - Math.pow(0.62, i); const y = H - (H - B) * t; tiles += `<path d="M${R(L * t)},${R(y)} H${R(W - (W - Rr) * t)}" stroke="#0c1216" stroke-width="1" opacity=".6"/>`; }
  for (const fx of [0.2, 0.4, 0.6, 0.8]) tiles += `<path d="M${R(fx * W)},${H} L${R(L + (Rr - L) * fx)},${B}" stroke="#0c1216" stroke-width="1" opacity=".5"/>`;
  const chair = (t0, t1) => wq(1, t0, t1, 0.715, 0.8, '#2f4f6a') + wq(1, t0, t1, 0.8, 0.83, '#1f3447') + poly([wallPt(1, t0, 0.83), wallPt(1, t0 + 0.01, 0.83), wallPt(1, t0 + 0.01, 0.95), wallPt(1, t0, 0.95)], '#141c22');
  return svg(W, H, `<defs>${lg(p + 'fw', 0, 0, 0, 1, [[0, '#3c4a52'], [1, '#2b363d']])}${lg(p + 'lw', 0, 0, 1, 0, [[0, '#0d1317'], [1, '#2f3b43']])}${lg(p + 'rw', 1, 0, 0, 0, [[0, '#0d1317'], [1, '#2f3b43']])}${lg(p + 'ld', 0, 0, 1, 0, [[0, '#0a1410'], [1, '#22382f']])}${lg(p + 'rdd', 1, 0, 0, 0, [[0, '#0a1410'], [1, '#22382f']])}${lg(p + 'fl', 0, 1, 0, 0, [[0, '#090d10'], [1, '#27343b']])}${lg(p + 'cl', 0, 0, 0, 1, [[0, '#07090b'], [1, '#1d262c']])}${lg(p + 'dr', 0, 0, 1, 0, [[0, '#4d5a63'], [0.5, '#5d6b74'], [1, '#434f57']])}${lgU(p + 'sp', 0, B, 0, 478, [[0, '#f4fbff', 0.9], [0.25, '#cfe6f4', 0.34], [1, '#cfe6f4', 0]])}${rgU(p + 'red', 420, 196, 150, [[0, '#ff2a1a', 0.5], [0.4, '#ff2a1a', 0.14], [1, '#ff2a1a', 0]])}${blur(p + 'b', 6)}${blur(p + 'b2', 2)}${noise(p + 'n', W, H, 0.8, 14, [0.7, 0.85, 0.9], 3, -1.42)}${rg(p + 'vg', 0.5, 0.5, 0.72, [[0.4, '#000', 0], [1, '#000', 0.82]])}<clipPath id="${p}cp"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#${p}cp)">` +
    rect(0, 0, W, H, '#07090b') +
    poly([[0, 0], [W, 0], [Rr, Tp], [L, Tp]], `url(#${p}cl)`) +
    poly([[0, H], [W, H], [Rr, B], [L, B]], `url(#${p}fl)`) + tiles +
    wq(-1, 0, 1, 0, 1, `url(#${p}lw)`) + wq(1, 0, 1, 0, 1, `url(#${p}rw)`) +
    wq(-1, 0, 1, 0.62, 1, `url(#${p}ld)`) + wq(1, 0, 1, 0.62, 1, `url(#${p}rdd)`) +
    `<path d="M${wallPt(-1, 0, 0.62).map(R)} L${wallPt(-1, 1, 0.62).map(R)} M${wallPt(1, 0, 0.62).map(R)} L${wallPt(1, 1, 0.62).map(R)}" stroke="#516b5e" stroke-width="1.5" opacity=".6"/>` +
    /* 两侧关着的门、宣传栏 */
    wq(-1, 0.42, 0.66, 0.3, 1, '#161d22', 'stroke="#0b0f12" stroke-width="2"') + wq(-1, 0.47, 0.56, 0.38, 0.5, '#0a0d10') +
    wq(-1, 0.8, 0.93, 0.3, 1, '#1b242a', 'stroke="#0b0f12" stroke-width="1.5"') +
    wq(1, 0.3, 0.6, 0.26, 0.56, '#232c2a', 'stroke="#3a4640" stroke-width="2"') + wq(1, 0.33, 0.44, 0.3, 0.52, '#39443f') + wq(1, 0.46, 0.57, 0.3, 0.52, '#33403a') +
    chair(0.7, 0.78) + chair(0.79, 0.86) + chair(0.87, 0.93) +
    /* 天花板灯管（都灭着，只有一根发灰） */
    poly([[284, 22], [356, 22], [348, 40], [292, 40]], '#1a2126') + poly([[300, 62], [340, 62], [336, 76], [304, 76]], '#3a4850') +
    `<ellipse cx="320" cy="70" rx="46" ry="12" fill="#9fc0d0" opacity=".14" filter="url(#${p}b)"/>` +
    /* 尽头的墙 */
    rect(L, Tp, Rr - L, B - Tp, `url(#${p}fw)`) + rect(L, Tp + (B - Tp) * 0.62, Rr - L, (B - Tp) * 0.38, '#253a31') + `<rect x="${L}" y="${R(Tp + (B - Tp) * 0.62)}" width="${Rr - L}" height="1.5" fill="#516b5e" opacity=".7"/>` +
    /* 门 */
    rect(264, 148, 104, 226, '#141a1e') + rect(270, 154, 92, 218, `url(#${p}dr)`) +
    `<rect x="278" y="222" width="76" height="62" fill="none" stroke="#3a454c" stroke-width="1.5"/><rect x="278" y="296" width="76" height="62" fill="none" stroke="#3a454c" stroke-width="1.5"/>` +
    `<rect x="344" y="268" width="5" height="20" rx="2" fill="#aeb9bf"/><circle cx="346.5" cy="296" r="2.6" fill="#22292e"/>` +
    /* 门牌 */
    `<rect x="284" y="170" width="64" height="26" fill="#e9eef0" stroke="#7d8a91" stroke-width="1"/>` + T(316, 189.5, '醒脑室', 17, '#12181c', { a: 'middle', f: HEI, w: 'bold', ls: 2 }) +
    T(316, 138, '三楼 · 综合治疗区', 9, '#6f7f86', { a: 'middle', f: HEI, ls: 2, o: 0.7 }) +
    /* 门缝的光 */
    poly([[268, B], [364, B], [430, 478], [202, 478]], `url(#${p}sp)`, 'opacity=".5"') +
    `<rect x="268" y="${B - 3}" width="96" height="6" fill="#fff" filter="url(#${p}b2)"/><rect x="270" y="${B - 2}" width="92" height="3" fill="#fff"/>` +
    /* 使用中 灯箱 */
    rect(0, 0, W, H, `url(#${p}red)`) +
    `<circle cx="412" cy="170" r="14" fill="#ff2a1a" opacity=".55" filter="url(#${p}b)"/><circle cx="412" cy="170" r="6" fill="#ff5a48"/><circle cx="410.5" cy="168.5" r="2" fill="#ffd0c8"/>` +
    `<rect x="386" y="184" width="52" height="24" rx="2" fill="#1a0706" stroke="#0a0a0a" stroke-width="2"/><rect x="388" y="186" width="48" height="20" fill="#ff2a1a" opacity=".5" filter="url(#${p}b2)"/>` + T(412, 201.5, '使用中', 14, '#ff6a58', { a: 'middle', f: HEI, w: 'bold', ls: 1 }) + T(412, 201.5, '使用中', 14, '#fff', { a: 'middle', f: HEI, w: 'bold', ls: 1, o: 0.35 }) +
    `<ellipse cx="412" cy="392" rx="36" ry="8" fill="#ff2a1a" opacity=".16" filter="url(#${p}b)"/>` +
    /* 墙上的字、消防箱 */
    T(232, 190, '听话', 12, '#6b2a24', { a: 'middle', f: HEI, w: 'bold', o: 0.8 }) + T(232, 208, '感恩', 12, '#6b2a24', { a: 'middle', f: HEI, w: 'bold', o: 0.8 }) +
    rect(214, 290, 26, 36, '#4d1512', 'stroke="#1a0706" stroke-width="1"') +
    nrect(p + 'n', W, H, 0.2) + rect(0, 0, W, H, `url(#${p}vg)`) + `</g>`);
};

/* ---------- 深夜办公区 ---------- */
A.office = function(){
  const p = uid(), W = 640, H = 480, VX = 320, VY = 196;
  const rows = [5.2, 3.6, 2.6, 1.9, 1.38, 1];
  let s = '';
  /* 天花板 */
  let ceil = '';
  for (let i = -6; i <= 6; i++) ceil += `<path d="M${VX + i * 30},${VY - 38} L${VX + i * 190},0" stroke="#0b1524" stroke-width="1"/>`;
  for (const d of [4, 2.9, 2.1, 1.5, 1.1]) ceil += `<path d="M0,${R(VY - 190 / d)} H640" stroke="#0b1524" stroke-width="1"/>`;
  const lamp = (d, gx, on) => { const k = 1 / d, y = VY - 190 * k, x = VX + gx * 190 * k; return poly([[x - 40 * k, y], [x + 40 * k, y], [x + 40 * k * 1.18, y - 22 * k * 1.18], [x - 40 * k * 1.18, y - 22 * k * 1.18]], on ? '#2a3a50' : '#111c2c'); };
  ceil += lamp(1.4, -1.2) + lamp(1.4, 1.2) + lamp(2.2, -1.2) + lamp(2.2, 1.2, 1) + lamp(3.4, -1.2) + lamp(3.4, 1.2);
  /* 远处：窗 + 电梯间 */
  let far = rect(0, VY - 38, W, 88, '#0c1626');
  const rnd = rng(5);
  for (const [x0, x1] of [[20, 268], [372, 620]]) {
    far += rect(x0, VY - 30, x1 - x0, 62, '#0a1a33');
    for (let i = 0; i < 60; i++) far += `<rect x="${R(x0 + 4 + rnd() * (x1 - x0 - 8))}" y="${R(VY - 6 + rnd() * 34)}" width="${rnd() < 0.3 ? 2.4 : 1.4}" height="1.6" fill="${rnd() < 0.3 ? '#ffd9a0' : '#9fc4ff'}" opacity="${R(0.3 + rnd() * 0.6)}"/>`;
    far += `<path d="M${x0},${VY - 8} L${x0 + 30},${VY - 14} L${x0 + 70},${VY - 4} L${x0 + 120},${VY - 18} L${x0 + 160},${VY - 6} L${x1},${VY - 12} V${VY - 30} H${x0} Z" fill="#081326"/>`;
    for (let x = x0; x <= x1; x += 62) far += `<rect x="${x - 1.5}" y="${VY - 30}" width="3" height="62" fill="#111d30"/>`;
  }
  far += rect(280, VY - 34, 80, 78, '#1a1712') + rect(288, VY - 26, 64, 70, `url(#${p}lob)`) +
    rect(302, VY - 8, 17, 52, '#6f6a5c') + rect(321, VY - 8, 17, 52, '#676253') + `<rect x="319.5" y="${VY - 8}" width="1.5" height="52" fill="#1a1712"/>` +
    rect(312, VY - 18, 16, 7, '#150505') + T(320, VY - 12.2, '11', 6.5, '#ff4a3a', { a: 'middle', f: MONO, w: 'bold' }) +
    `<circle cx="344" cy="${VY + 20}" r="1.5" fill="#ffb24a"/>` +
    rect(306, VY - 34, 28, 7, '#0c3a1c') + T(320, VY - 28.4, '安全出口', 5, '#58ff8a', { a: 'middle', f: HEI }) +
    `<ellipse cx="320" cy="${VY + 52}" rx="60" ry="10" fill="#ffc98a" opacity=".3" filter="url(#${p}b)"/>`;
  s += far;
  /* 一排排工位（从远到近） */
  const LIT = { row: 4, col: 0, side: 1 };
  rows.forEach((d, ri) => {
    const k = 1 / d, yf = VY + 250 * k, ph = 118 * k, dw = 150 * k, ax = 78 * k;
    const dim = 0.42 + ri * 0.085;
    const c = (v) => { const a = Math.round(v * dim); return `rgb(${Math.round(a * 0.5)},${Math.round(a * 0.72)},${a})`; };
    for (const sd of [-1, 1]) {
      for (let ci = 0; ci < 3; ci++) {
        const x0 = VX + sd * (ax + ci * dw), x1 = VX + sd * (ax + (ci + 1) * dw), xa = Math.min(x0, x1), cx = (x0 + x1) / 2;
        if (xa > W || xa + dw < 0) continue;
        const lit = ri === LIT.row && ci === LIT.col && sd === LIT.side;
        /* 隔板 */
        s += `<rect x="${R(xa)}" y="${R(yf - ph)}" width="${R(dw)}" height="${R(ph)}" fill="${c(46)}"/><rect x="${R(xa)}" y="${R(yf - ph)}" width="${R(dw)}" height="${R(3 * k)}" fill="${c(86)}"/><rect x="${R(xa)}" y="${R(yf - ph)}" width="${R(1.6 * k + 0.5)}" height="${R(ph)}" fill="${c(24)}"/>`;
        /* 显示器 */
        const mw = 62 * k, mh = 48 * k, my = yf - ph - mh * 0.5;
        s += `<rect x="${R(cx - 6 * k)}" y="${R(my + mh - 2)}" width="${R(12 * k)}" height="${R(10 * k)}" fill="${c(30)}"/>`;
        s += `<rect x="${R(cx - mw / 2)}" y="${R(my)}" width="${R(mw)}" height="${R(mh)}" rx="${R(3 * k)}" fill="${lit ? '#1c2430' : c(34)}"/>`;
        if (lit) {
          s += `<ellipse cx="${R(cx)}" cy="${R(my + mh * 0.6)}" rx="${R(mw * 2.3)}" ry="${R(mh * 2.6)}" fill="url(#${p}mg)"/>`;
          s += `<rect x="${R(cx - mw / 2 + 4 * k)}" y="${R(my + 4 * k)}" width="${R(mw - 8 * k)}" height="${R(mh - 9 * k)}" fill="#dbe9ff"/>` +
            `<rect x="${R(cx - mw / 2 + 4 * k)}" y="${R(my + 4 * k)}" width="${R(mw - 8 * k)}" height="${R(5 * k)}" fill="#2a62c8"/>` +
            `<rect x="${R(cx - mw / 2 + 8 * k)}" y="${R(my + 14 * k)}" width="${R(mw * 0.5)}" height="${R(2.4 * k)}" fill="#6a7a94"/><rect x="${R(cx - mw / 2 + 8 * k)}" y="${R(my + 20 * k)}" width="${R(mw * 0.62)}" height="${R(2.4 * k)}" fill="#6a7a94"/><rect x="${R(cx - mw / 2 + 8 * k)}" y="${R(my + 26 * k)}" width="${R(mw * 0.36)}" height="${R(2.4 * k)}" fill="#6a7a94"/>` +
            `<rect x="${R(cx - mw / 2 + 4 * k)}" y="${R(my + mh - 10 * k)}" width="${R(mw - 8 * k)}" height="${R(5 * k)}" fill="#245fbf"/>`;
          s += `<rect x="${R(xa)}" y="${R(yf - ph)}" width="${R(dw)}" height="${R(ph * 0.5)}" fill="#9fc4ff" opacity=".12"/>`;
        } else {
          s += `<rect x="${R(cx - mw / 2 + 4 * k)}" y="${R(my + 4 * k)}" width="${R(mw - 8 * k)}" height="${R(mh - 9 * k)}" fill="${c(14)}"/><path d="M${R(cx - mw / 2 + 6 * k)},${R(my + mh - 8 * k)} L${R(cx - mw / 2 + 18 * k)},${R(my + 6 * k)}" stroke="${c(60)}" stroke-width="${R(1.2 * k)}" opacity=".5"/>`;
        }
        /* 椅背（亮着的那个工位椅子被拉开、空着） */
        const chx = cx + (lit ? 34 * k : (ci % 2 ? 6 : -8) * k), chy = yf - 6 * k;
        s += `<rect x="${R(chx - 3 * k)}" y="${R(chy - 30 * k)}" width="${R(6 * k)}" height="${R(34 * k)}" fill="${c(18)}"/>` +
          `<rect x="${R(chx - 26 * k)}" y="${R(chy - 92 * k)}" width="${R(52 * k)}" height="${R(62 * k)}" rx="${R(9 * k)}" fill="${lit ? '#1d2b42' : c(26)}"${lit ? ` transform="rotate(9 ${R(chx)} ${R(chy)})"` : ''}/>` +
          (lit ? `<rect x="${R(chx - 26 * k)}" y="${R(chy - 92 * k)}" width="${R(52 * k)}" height="${R(62 * k)}" rx="${R(9 * k)}" fill="none" stroke="#9fc4ff" stroke-width="${R(1.4 * k)}" opacity=".55" transform="rotate(9 ${R(chx)} ${R(chy)})"/>` : '') +
          `<ellipse cx="${R(chx)}" cy="${R(chy + 6 * k)}" rx="${R(24 * k)}" ry="${R(5 * k)}" fill="#02050a" opacity=".7"/>`;
        if (lit) s += T(R(xa + 12 * k), R(yf - ph + 20 * k), '03', R(11 * k), '#cfe0ff', { f: 'Arial, sans-serif', w: 'bold', o: 0.75 });
      }
    }
  });
  return svg(W, H, `<defs>${lg(p + 'bg', 0, 0, 0, 1, [[0, '#050a14'], [0.4, '#0b1626'], [1, '#060b14']])}${lg(p + 'lob', 0, 0, 0, 1, [[0, '#ffd9a0'], [1, '#c99a5a']])}${rg(p + 'mg', 0.5, 0.5, 0.5, [[0, '#a8c8ff', 0.8], [0.4, '#6f9be0', 0.26], [1, '#6f9be0', 0]])}${lgU(p + 'fl', 0, VY + 44, 0, H, [[0, '#0e1a2c'], [1, '#05080e']])}${lgU(p + 'ais', 0, VY + 50, 0, H, [[0, '#ffc98a', 0.3], [0.5, '#ffc98a', 0.05], [1, '#ffc98a', 0]])}${blur(p + 'b', 8)}${noise(p + 'n', W, H, 0.8, 21, [0.6, 0.7, 1], 3, -1.42)}${rg(p + 'vg', 0.5, 0.48, 0.72, [[0.4, '#000', 0], [1, '#000', 0.8]])}<clipPath id="${p}cp"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#${p}cp)">` +
    rect(0, 0, W, H, `url(#${p}bg)`) + ceil + rect(0, VY + 44, W, H - VY - 44, `url(#${p}fl)`) +
    poly([[296, VY + 46], [344, VY + 46], [420, H], [220, H]], `url(#${p}ais)`) +
    s +
    nrect(p + 'n', W, H, 0.22) + rect(0, 0, W, H, `url(#${p}vg)`) + `</g>`);
};

/* ---------- 奖状 ---------- */
A.cert = function(name){
  const p = uid(), W = 640, H = 480;
  name = name == null || name === '' ? '方野' : String(name);
  const wheat = flip => {
    let s = `<path d="M0,0 Q-34,-50 -22,-116" stroke="#c8961e" stroke-width="2.4" fill="none"/>`;
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = -34 * 2 * t * (1 - t) - 22 * t * t, y = -50 * 2 * t * (1 - t) - 116 * t * t, a = -70 + t * 34;
      s += `<ellipse cx="${R(x - 7)}" cy="${R(y - 3)}" rx="8" ry="3.4" fill="url(#${p}gd)" transform="rotate(${R(a - 55)} ${R(x - 7)} ${R(y - 3)})"/><ellipse cx="${R(x + 7)}" cy="${R(y - 5)}" rx="8" ry="3.4" fill="url(#${p}gd)" transform="rotate(${R(a + 30)} ${R(x + 7)} ${R(y - 5)})"/>`;
    }
    return `<g transform="translate(320,146) scale(${flip ? -1 : 1},1) translate(-40,0) scale(.72)">${s}</g>`;
  };
  let border = '';
  for (let x = 34; x < 606; x += 16) border += `<path d="M${x},27 l8,-6 l8,6 l-8,6 Z M${x},453 l8,-6 l8,6 l-8,6 Z" fill="#e7b93c"/>`;
  for (let y = 34; y < 446; y += 16) border += `<path d="M27,${y} l-6,8 l6,8 l6,-8 Z M613,${y} l-6,8 l6,8 l6,-8 Z" fill="#e7b93c"/>`;
  const corner = (x, y, sx, sy) => `<g transform="translate(${x},${y}) scale(${sx},${sy})"><path d="M0,0 H46 Q20,6 14,14 Q6,20 0,46 Z" fill="#e7b93c"/><path d="M6,6 Q26,8 30,30 Q8,26 6,6 Z" fill="#c21a14"/></g>`;
  const line2 = '在 2008 年第四季度工作中表现突出，处置及时，';
  return svg(W, H, `<defs>${lg(p + 'pp', 0, 0, 1, 1, [[0, '#fffaf0'], [0.5, '#fdf3dc'], [1, '#f4e4c0']])}${lg(p + 'gd', 0, 0, 0, 1, [[0, '#ffe58a'], [1, '#c8901a']])}${rg(p + 'ct', 0.5, 0.42, 0.6, [[0, '#fff', 0.7], [1, '#fff', 0]])}${noise(p + 'n', W, H, 0.9, 3, [0.5, 0.36, 0.14], 3, -1.5)}</defs>` +
    rect(0, 0, W, H, '#b8140f') + rect(10, 10, 620, 460, '#d21f18') + rect(14, 14, 612, 452, 'none', 'stroke="#f2cf5a" stroke-width="1.5"') + border +
    rect(40, 40, 560, 400, `url(#${p}pp)`) + rect(40, 40, 560, 400, `url(#${p}ct)`) + rect(46, 46, 548, 388, 'none', 'stroke="#d9a62a" stroke-width="1.2"') + rect(50, 50, 540, 380, 'none', 'stroke="#c21a14" stroke-width=".7"') +
    corner(40, 40, 1, 1) + corner(600, 40, -1, 1) + corner(40, 440, 1, -1) + corner(600, 440, -1, -1) +
    /* 水印 logo */
    `<g transform="translate(320,290) scale(1.9)" opacity=".06">${qyMark(p + 'gd')}</g>` +
    wheat(false) + wheat(true) + star(320, 84, 17, '#d21f18') + `<path d="M296,146 Q320,156 344,146" stroke="#c21a14" stroke-width="5" fill="none"/>` +
    T(322, 214, '奖  状', 58, '#d21f18', { a: 'middle', f: KAI, w: 'bold', ls: 12 }) +
    `<text x="92" y="262" font-size="21" font-family="${KAI}" fill="#1a1512"><tspan font-weight="bold" text-decoration="underline" font-size="24">${esc(name)}</tspan><tspan dx="6">同志：</tspan></text>` +
    T(134, 297, line2, 19.5, '#1a1512', { f: KAI }) +
    T(92, 330, '执行到位，特授予“季度优秀员工”称号。', 19.5, '#1a1512', { f: KAI }) +
    T(92, 362, '特发此状，以资鼓励。', 19.5, '#1a1512', { f: KAI }) +
    T(560, 392, '清源网络信息服务有限公司', 16, '#1a1512', { a: 'end', f: KAI }) + T(560, 416, '二〇〇九年一月十六日', 15, '#1a1512', { a: 'end', f: KAI }) +
    seal(p, 476, 384, 45, '清源网络信息服务有限公司', '行政人事部', '#d2201a', 0.78) +
    T(92, 416, '清源字〔2009〕第 0317 号', 10.5, '#8a7a5a', { f: SONG }) +
    nrect(p + 'n', W, H, 0.18));
};

/* ---------- 入学通知书（扫描件） ---------- */
A.admit = function(name){
  const p = uid(), W = 480, H = 640;
  name = name == null || name === '' ? '方野' : String(name);
  const row = (y, k, v, red) => T(86, y, k, 15, '#222', { f: SONG }) + `<path d="M150,${y + 5} H392" stroke="#333" stroke-width=".8"/>` + T(160, y, v, 16, red ? '#111' : '#111', { f: KAI, w: 'bold' });
  const paper =
    rect(34, 26, 412, 588, `url(#${p}pp)`) +
    /* 红头 */
    `<g transform="translate(92,82) scale(.5)"><circle r="30" fill="none" stroke="#c8201c" stroke-width="3"/><g transform="scale(.66)">${qmMark()}</g></g>` +
    T(258, 80, '启明青少年成长指导中心', 23, '#c8201c', { a: 'middle', f: SONG, w: 'bold', ls: 1.5 }) +
    T(258, 99, 'QIMING YOUTH GROWTH GUIDANCE CENTER', 7.5, '#c8201c', { a: 'middle', f: 'Arial, sans-serif', ls: 1.4 }) +
    `<rect x="66" y="112" width="348" height="2.6" fill="#c8201c"/><rect x="66" y="117" width="348" height=".9" fill="#c8201c"/>` +
    T(414, 134, '启明成字〔2009〕第 04 号', 10.5, '#333', { a: 'end', f: SONG }) +
    T(240, 180, '入 学 通 知 书', 30, '#111', { a: 'middle', f: SONG, w: 'bold', ls: 3 }) +
    T(240, 204, '（成人特训班）', 15, '#111', { a: 'middle', f: SONG }) +
    row(248, '学　　号', 'QM-A04') + row(282, '姓　　名', name) + row(316, '送 治 人', '梅红英（代）') + row(350, '入学日期', '2009 年 6 月 13 日') + row(384, '班　　别', '成人特训班（封闭期）') +
    T(100, 424, '经家属及用人单位申请、本中心评估，同意接收该学员', 12.6, '#222', { f: SONG }) +
    T(72, 445, '入学。封闭期内不得接触电子产品，谢绝探视与通讯。学员', 12.6, '#222', { f: SONG }) +
    T(72, 466, '在校期间的一切安排，由本中心统一负责。', 12.6, '#222', { f: SONG }) +
    T(240, 506, '请 家 属 放 心 。', 21, '#111', { a: 'middle', f: KAI, w: 'bold', ls: 2 }) +
    T(408, 548, '启明青少年成长指导中心', 13, '#222', { a: 'end', f: SONG }) + T(408, 568, '二〇〇九年六月十二日', 13, '#222', { a: 'end', f: SONG }) +
    `<g transform="rotate(-9 340 540)">${seal(p, 340, 540, 46, '启明青少年成长指导中心', '招生专用章', '#d0201a', 0.74)}</g>` +
    `<g transform="rotate(-4 120 556)" opacity=".72"><rect x="84" y="540" width="72" height="30" fill="none" stroke="#d0201a" stroke-width="2"/>` + T(120, 562, '郝启明', 20, '#d0201a', { a: 'middle', f: KAI, w: 'bold' }) + `</g>` +
    T(84, 536, '主任签章：', 11, '#333', { f: SONG }) +
    T(240, 598, '地址：澜州市城西区澜江路 188 号（原第三棉纺厂技校）　咨询热线见官网', 8.6, '#555', { a: 'middle', f: SONG }) +
    /* 装订孔、折痕 */
    `<circle cx="50" cy="200" r="5" fill="#16171a"/><circle cx="50" cy="440" r="5" fill="#16171a"/>` +
    `<rect x="34" y="318" width="412" height="1.2" fill="#000" opacity=".12"/><rect x="34" y="319.2" width="412" height="1" fill="#fff" opacity=".5"/>`;
  return svg(W, H, `<defs>${lg(p + 'pp', 0, 0, 1, 1, [[0, '#f3f1ea'], [0.5, '#ecebe4'], [1, '#dedcd2']])}${lg(p + 'bed', 0, 0, 0, 1, [[0, '#1b1c20'], [1, '#0e0f12']])}${lg(p + 'bar', 0, 0, 1, 0, [[0, '#000', 0.4], [0.06, '#000', 0], [0.9, '#000', 0], [1, '#000', 0.3]])}${noise(p + 'n', W, H, 0.9, 5, [0.1, 0.1, 0.1], 3.2, -1.5)}${noise(p + 'n2', W, H, 0.02, 8, [0.2, 0.2, 0.2], 2.4, -1.1)}${blur(p + 'b', 7)}<filter id="${p}ink" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation=".35"/></filter></defs>` +
    rect(0, 0, W, H, `url(#${p}bed)`) +
    `<g transform="rotate(1.7 240 320)"><rect x="40" y="34" width="412" height="588" fill="#000" opacity=".7" filter="url(#${p}b)"/><g filter="url(#${p}ink)">${paper}</g>` + rect(34, 26, 412, 588, `url(#${p}bar)`, 'opacity=".5"') + `</g>` +
    nrect(p + 'n2', W, H, 0.18) + nrect(p + 'n', W, H, 0.3) +
    `<rect x="0" y="412" width="${W}" height="1" fill="#000" opacity=".25"/><rect x="0" y="141" width="${W}" height=".8" fill="#fff" opacity=".18"/>` +
    T(12, 632, 'SCAN0004.JPG  300dpi', 8, '#6a6d74', { f: MONO }));
};

/* ---------- 查无此帖 ---------- */
A.nf404 = function(){
  const p = uid(), W = 640, H = 480;
  return svg(W, H, `<defs>${lg(p + 'hd', 0, 0, 0, 1, [[0, '#5a8fc8'], [1, '#2f62a0']])}${lg(p + 'bx', 0, 0, 0, 1, [[0, '#eaf0f6'], [1, '#d5dfe9']])}${lg(p + 'bg', 0, 0, 0, 1, [[0, '#eef0f1'], [1, '#d9dcde']])}${noise(p + 'n', W, H, 0.9, 9, [0.2, 0.22, 0.25], 3, -1.5)}${rg(p + 'vg', 0.5, 0.5, 0.75, [[0.5, '#1a2430', 0], [1, '#1a2430', 0.5]])}${scanPat(p + 'sc', 3, '#000', 0.05)}</defs>` +
    rect(0, 0, W, H, `url(#${p}bg)`) +
    /* 站头 */
    rect(0, 0, W, 44, '#f8f9fa') + rect(0, 44, W, 22, `url(#${p}hd)`) +
    T(20, 29, '澜州在线', 19, '#2f62a0', { f: HEI, w: 'bold' }) + T(102, 29, '百姓茶馆', 13, '#8a949e', { f: SONG }) + T(620, 28, '登录 | 注册 | 搜索 | 帮助', 11, '#8a949e', { a: 'end', f: SONG }) +
    T(20, 59.5, '论坛首页　　百姓茶馆　　澜州房产　　亲子教育　　二手市场', 11.5, '#e9f1fa', { f: SONG }) +
    T(20, 86, '澜州在线 » 百姓茶馆 » 提示信息', 11.5, '#5a6672', { f: SONG }) +
    /* 提示框 */
    rect(98, 120, 444, 252, '#b7c3cf') + rect(99, 121, 442, 250, '#fbfcfd') + rect(99, 121, 442, 26, `url(#${p}bx)`) + `<rect x="99" y="147" width="442" height="1" fill="#b7c3cf"/>` +
    T(112, 139, '提示信息', 12.5, '#2f4a66', { f: SONG, w: 'bold' }) +
    `<circle cx="140" cy="186" r="13" fill="#fff" stroke="#9aa8b6" stroke-width="1.5"/><rect x="138.4" y="183" width="3.2" height="10" fill="#7d8b99"/><circle cx="140" cy="179" r="2" fill="#7d8b99"/>` +
    T(164, 191, '抱歉，指定的主题不存在或已被删除。', 15, '#333c45', { f: SONG }) +
    `<rect x="120" y="214" width="400" height="1" fill="#dfe5eb"/>` +
    T(322, 292, '查无此帖', 62, '#3b444d', { a: 'middle', f: SONG, w: 'bold', ls: 10 }) +
    `<rect x="120" y="322" width="400" height="1" fill="#dfe5eb"/>` +
    T(320, 348, '[ 点击这里返回上一页 ]', 12, '#2f62a0', { a: 'middle', f: SONG }) +
    T(320, 410, 'Powered by LzBBS 6.1　© 2003-2009 澜州在线', 10.5, '#9aa2aa', { a: 'middle', f: 'Arial, SimSun, sans-serif' }) +
    T(320, 428, '澜ICP备05008873号　本站言论纯属发表者个人意见，与本站立场无关', 10.5, '#aab1b8', { a: 'middle', f: SONG }) +
    T(320, 452, 'Processed in 0.004127 second(s), 0 queries', 9.5, '#b7bdc3', { a: 'middle', f: 'Arial, sans-serif' }) +
    rect(0, 0, W, H, `url(#${p}sc)`) + nrect(p + 'n', W, H, 0.12) + rect(0, 0, W, H, `url(#${p}vg)`));
};

/* ---------- 天亮 ---------- */
A.dawn = function(){
  const p = uid(), W = 640, H = 480, HZ = 300;
  const rnd = rng(77);
  let farB = '', nearB = '', lights = '';
  let x = -10;
  while (x < 650) { const w = 18 + rnd() * 34, h = 26 + rnd() * 70; farB += `<rect x="${R(x)}" y="${R(HZ - h)}" width="${R(w)}" height="${R(h + 2)}"/>`; if (rnd() < 0.25) farB += `<rect x="${R(x + w / 2 - 1)}" y="${R(HZ - h - 14)}" width="2" height="14"/>`; x += w + rnd() * 6; }
  x = -10;
  while (x < 650) {
    const w = 30 + rnd() * 50, h = 30 + rnd() * 78, y = 372 - h;
    nearB += `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h + 60)}"/>`;
    if (rnd() < 0.4) nearB += `<rect x="${R(x + 6)}" y="${R(y - 8)}" width="${R(w * 0.4)}" height="8"/>`;
    for (let i = 0; i < 4; i++) if (rnd() < 0.5) lights += `<rect x="${R(x + 5 + Math.floor(rnd() * ((w - 10) / 7)) * 7)}" y="${R(y + 8 + Math.floor(rnd() * (h / 9)) * 9)}" width="3.4" height="4.4" fill="#ffd89a" opacity="${R(0.4 + rnd() * 0.5)}"/>`;
    x += w + 2 + rnd() * 8;
  }
  /* 澜江大桥：双塔斜拉 */
  let cables = '', lamps = '';
  for (const tx of [228, 438]) for (let i = 1; i <= 7; i++) cables += `M${tx},${HZ - 96} L${tx - i * 14},${HZ + 14} M${tx},${HZ - 96} L${tx + i * 14},${HZ + 14}`;
  for (let i = 0; i < 28; i++) lamps += `<circle cx="${40 + i * 21}" cy="${HZ + 11}" r="1.4" fill="#ffe2a8" opacity=".9"/>`;
  const bridge = `<g><path d="${cables}" stroke="#1d2a44" stroke-width=".8" opacity=".85"/><rect x="0" y="${HZ + 13}" width="640" height="5" fill="#16213a"/>` +
    [228, 438].map(tx => `<path d="M${tx - 7},${HZ + 40} L${tx - 2},${HZ - 100} L${tx + 2},${HZ - 100} L${tx + 7},${HZ + 40} Z" fill="#16213a"/><circle cx="${tx}" cy="${HZ - 102}" r="1.6" fill="#ff5a48"/>`).join('') +
    [80, 228, 438, 580].map(tx => `<rect x="${tx - 5}" y="${HZ + 18}" width="10" height="30" fill="#16213a"/>`).join('') + lamps + `</g>`;
  let ripples = '';
  for (let i = 0; i < 40; i++) { const y = HZ + 22 + rnd() * 48, xx = rnd() * 640; ripples += `<rect x="${R(xx)}" y="${R(y)}" width="${R(10 + rnd() * 40)}" height="1" fill="#ffe6c4" opacity="${R(0.08 + rnd() * 0.22)}"/>`; }
  /* 玻璃上映着的显示器 */
  const refl = `<g transform="translate(402,214) skewY(-3)" opacity=".5">` +
    `<rect x="-6" y="-6" width="172" height="130" rx="6" fill="#0c1220" opacity=".55"/>` +
    `<rect x="0" y="0" width="160" height="112" fill="url(#${p}mon)"/><rect x="0" y="0" width="160" height="10" fill="#3a78e0" opacity=".8"/>` +
    `<rect x="10" y="22" width="90" height="4" fill="#27406a" opacity=".6"/><rect x="10" y="34" width="120" height="4" fill="#27406a" opacity=".6"/><rect x="10" y="46" width="70" height="4" fill="#27406a" opacity=".6"/><rect x="10" y="64" width="140" height="26" fill="#fff" opacity=".5"/>` +
    `<rect x="0" y="102" width="160" height="10" fill="#2f66cc" opacity=".8"/><rect x="0" y="102" width="26" height="10" fill="#3fae4a" opacity=".8"/>` +
    `<rect x="64" y="124" width="32" height="16" fill="#0c1220" opacity=".5"/><rect x="40" y="140" width="80" height="6" rx="3" fill="#0c1220" opacity=".5"/></g>` +
    `<ellipse cx="482" cy="270" rx="150" ry="110" fill="#bcd4ff" opacity=".12" filter="url(#${p}b)"/>`;
  return svg(W, H, `<defs>${lg(p + 'sky', 0, 0, 0, 1, [[0, '#16223f'], [0.35, '#3b4f7a'], [0.62, '#8f8fa6'], [0.82, '#e8b28c'], [1, '#ffdcae']])}${rgU(p + 'sun', 330, HZ + 6, 260, [[0, '#fff2cc', 0.95], [0.25, '#ffc98a', 0.5], [1, '#ffc98a', 0]])}${lg(p + 'rv', 0, 0, 0, 1, [[0, '#e9b994'], [1, '#55607e']])}${lg(p + 'mon', 0, 0, 0, 1, [[0, '#e6f0ff'], [1, '#b8cdf2']])}${lg(p + 'gl', 0, 0, 1, 1, [[0, '#fff', 0.1], [0.3, '#fff', 0], [0.7, '#fff', 0], [1, '#fff', 0.06]])}${lg(p + 'in', 0, 0, 0, 1, [[0, '#0b0d14'], [1, '#05060a']])}${blur(p + 'b', 14)}${blur(p + 'b1', 1)}${noise(p + 'n', W, H, 0.8, 13, [0.8, 0.8, 0.9], 3, -1.45)}${rg(p + 'vg', 0.5, 0.5, 0.75, [[0.5, '#000', 0], [1, '#000', 0.66]])}<clipPath id="${p}cp"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#${p}cp)">` +
    rect(0, 0, W, H, `url(#${p}sky)`) + rect(0, 0, W, H, `url(#${p}sun)`) +
    `<g fill="#f4c9a4" opacity=".5"><ellipse cx="150" cy="232" rx="120" ry="5"/><ellipse cx="470" cy="208" rx="150" ry="4"/><ellipse cx="320" cy="258" rx="90" ry="3"/></g>` +
    `<g fill="#6f7696" opacity=".75" filter="url(#${p}b1)">${farB}</g>` +
    rect(0, HZ, W, 80, `url(#${p}rv)`) + ripples +
    `<rect x="300" y="${HZ}" width="60" height="78" fill="#fff0cc" opacity=".25" filter="url(#${p}b)"/>` + bridge +
    `<g fill="#111a2e">${nearB}<rect x="0" y="372" width="640" height="60"/></g>` + lights +
    /* 玻璃反光 */
    refl + rect(0, 0, W, H, `url(#${p}gl)`) +
    /* 窗框、窗台 */
    `<g fill="url(#${p}in)"><rect x="0" y="0" width="640" height="16"/><rect x="0" y="0" width="16" height="480"/><rect x="624" y="0" width="16" height="480"/><rect x="206" y="0" width="12" height="430"/><rect x="0" y="414" width="640" height="66"/></g>` +
    `<rect x="16" y="412" width="608" height="2.5" fill="#f2c9a0" opacity=".4"/><rect x="218" y="16" width="1.2" height="398" fill="#f2c9a0" opacity=".25"/>` +
    /* 窗台：茶杯、一盆绿萝 */
    `<path d="M92,414 v-28 h30 v28 Z" fill="#0d1018"/><path d="M122,392 q12,2 10,12 q-2,6 -10,4" stroke="#0d1018" stroke-width="3.4" fill="none"/><path d="M92,386 h30" stroke="#f2c9a0" stroke-width="1" opacity=".5"/>` +
    `<path d="M534,414 l4,-24 h30 l4,24 Z" fill="#0d1018"/><path d="M553,390 q-20,-22 -34,-12 q10,10 34,12 Z M553,390 q4,-30 24,-30 q0,18 -24,30 Z M553,390 q-4,-28 -18,-34 q-6,16 18,34 Z" fill="#0f141c"/>` +
    nrect(p + 'n', W, H, 0.14) + rect(0, 0, W, H, `url(#${p}vg)`) + `</g>`);
};

/* ---------- 交易 ---------- */
A.deal = function(){
  const p = uid(), W = 640, H = 480;
  const rnd = rng(3);
  let grain = '';
  for (let i = 0; i < 26; i++) { const y = rnd() * 480; grain += `<path d="M0,${R(y)} Q${R(160 + rnd() * 100)},${R(y + (rnd() - 0.5) * 16)} 640,${R(y + (rnd() - 0.5) * 12)}" stroke="#000" stroke-width="${R(0.6 + rnd() * 1.4)}" fill="none" opacity="${R(0.1 + rnd() * 0.16)}"/>`; }
  /* 键盘 */
  let keys = '';
  const key = (x, y, w, lab, hot) => `<rect x="${x}" y="${y}" width="${w}" height="25" rx="3" fill="${hot ? '#f3efe2' : '#2a2b2f'}" stroke="${hot ? '#fff' : '#111'}" stroke-width="1"/><rect x="${x + 3}" y="${y + 2}" width="${w - 6}" height="18" rx="2" fill="${hot ? '#fffdf2' : '#35363b'}"/>` + (lab ? T(x + (hot ? w / 2 : 5), y + (hot ? 15.5 : 12), lab, hot ? 8.6 : 7, hot ? '#111' : '#8a8c92', { f: 'Arial, Helvetica, sans-serif', w: hot ? 'bold' : null, a: hot ? 'middle' : null }) : '');
  const R1 = ['7', '8', '9', '0', '-', '='], R2 = ['U', 'I', 'O', 'P', '[', ']'], R3 = ['J', 'K', 'L', ';', "'"], R4 = ['M', ',', '.', '/'];
  R1.forEach((c, i) => keys += key(262 + i * 30, 352, 27, c)); keys += key(442, 352, 50, 'Backspace');
  R2.forEach((c, i) => keys += key(248 + i * 30, 382, 27, c)); keys += key(428, 382, 64, '\\');
  R3.forEach((c, i) => keys += key(256 + i * 30, 412, 27, c)); keys += key(406, 412, 86, 'Enter');
  R4.forEach((c, i) => keys += key(270 + i * 30, 442, 27, c)); keys += key(390, 442, 102, 'Shift');
  ['Insert', 'Home', 'PgUp'].forEach((c, i) => keys += key(512 + i * 32, 352, 29, c));
  keys += key(544, 382, 29, 'End') + key(576, 382, 29, 'PgDn');
  keys += key(544, 442, 29, '↑');
  const kb = `<rect x="234" y="336" width="400" height="160" rx="8" fill="#17181b" stroke="#0a0a0b" stroke-width="2"/><rect x="238" y="340" width="392" height="6" rx="3" fill="#2a2b2f"/>` + keys;
  /* 钱 */
  let cash = '';
  for (let i = 0; i < 7; i++) cash += `<rect x="${198 + i * 2.4}" y="${-48 + i * 1.7}" width="92" height="${96 - i * 1.2}" fill="${i % 2 ? '#c85a6e' : '#b8485e'}" stroke="#7d2a3c" stroke-width=".7"/>`;
  cash += `<rect x="212" y="-36" width="78" height="70" fill="none" stroke="#e8a0ae" stroke-width="1" opacity=".7"/><circle cx="262" cy="0" r="17" fill="#d8798c" opacity=".8"/>` + T(238, -18, '100', 13, '#7d2a3c', { f: 'Georgia, serif', w: 'bold' }) + T(290, 30, '100', 10, '#7d2a3c', { f: 'Georgia, serif', w: 'bold', a: 'end' }) +
    `<rect x="196" y="-12" width="100" height="22" fill="#f2ead8" opacity=".9" stroke="#a89878" stroke-width=".6"/>`;
  const env = `<g transform="translate(150,236) rotate(-13)"><rect x="-128" y="-52" width="300" height="116" fill="#000" opacity=".55" filter="url(#${p}b)"/>${cash}` +
    `<path d="M-130,-60 H206 L224,0 L206,60 H-130 Z" fill="#000" opacity="0"/>` +
    `<rect x="-130" y="-60" width="336" height="120" fill="url(#${p}kr)"/><path d="M206,-60 L232,-52 L236,54 L206,60 Z" fill="#8f6c3c"/><path d="M206,-60 L206,60" stroke="#6d5028" stroke-width="1.2"/>` +
    `<path d="M-130,-60 L-70,0 L-130,60" stroke="#8a6a3c" stroke-width="1" fill="none" opacity=".6"/><path d="M-130,-60 H206 M-130,60 H206" stroke="#7d5f34" stroke-width="1" opacity=".7"/>` +
    `<rect x="-100" y="-40" width="72" height="20" fill="none" stroke="#a02820" stroke-width="1.2" opacity=".6"/>` + T(-64, -25, '家委会', 13, '#a02820', { a: 'middle', f: KAI, o: 0.7 }) +
    T(30, 12, '小方 亲启', 21, '#2a2118', { f: KAI, o: 0.8 }) + `</g>`;
  const doc = `<g transform="translate(470,152) rotate(7)"><rect x="-128" y="-146" width="264" height="330" fill="#000" opacity=".5" filter="url(#${p}b)"/><rect x="-132" y="-152" width="264" height="330" fill="url(#${p}pp)"/>` +
    `<g transform="translate(-92,-116) scale(.36)"><circle r="30" fill="#fff" stroke="#c8201c" stroke-width="3"/><g transform="scale(.66)">${qmMark()}</g></g>` +
    T(14, -110, '启明青少年成长指导中心', 14, '#c8201c', { a: 'middle', f: SONG, w: 'bold' }) + `<rect x="-112" y="-96" width="224" height="1.8" fill="#c8201c"/>` +
    T(0, -58, '提前毕业证明', 25, '#111', { a: 'middle', f: SONG, w: 'bold', ls: 3 }) +
    T(-86, -22, '兹证明第十二期学员', 12.5, '#222', { f: SONG }) + T(38, -22, '方 舟', 15, '#111', { f: KAI, w: 'bold' }) + `<path d="M30,-17 H84" stroke="#333" stroke-width=".7"/>` +
    T(-108, 2, '（学号 QM1207）在校期间表现良好，经', 12.5, '#222', { f: SONG }) +
    T(-108, 26, '评估已达到结业标准，准予提前毕业。', 12.5, '#222', { f: SONG }) +
    T(-108, 50, '家属已确认：对在校期间一切情况无异议。', 11, '#222', { f: SONG }) +
    T(108, 106, '2009 年 6 月 13 日', 11.5, '#222', { a: 'end', f: SONG }) +
    seal(p, 58, 96, 36, '启明青少年成长指导中心', '', '#d0201a', 0.72) + `</g>`;
  return svg(W, H, `<defs>${lg(p + 'dk', 0, 0, 1, 1, [[0, '#3a2a1c'], [0.5, '#2c1f14'], [1, '#1c130c']])}${lg(p + 'kr', 0, 0, 0, 1, [[0, '#bd9458'], [0.5, '#a9803f'], [1, '#93702f']])}${lg(p + 'pp', 0, 0, 1, 1, [[0, '#f4f1e6'], [1, '#d9d4c2']])}${rgU(p + 'spot', 528, 394, 120, [[0, '#fff6d8', 0.72], [0.3, '#ffe9b0', 0.3], [1, '#ffe9b0', 0]])}${lgU(p + 'beam', 640, 150, 528, 394, [[0, '#fff3c8', 0], [0.3, '#fff3c8', 0.1], [1, '#fff3c8', 0.3]])}${rgU(p + 'dark', 500, 360, 520, [[0, '#000', 0], [0.4, '#000', 0.34], [1, '#000', 0.86]])}${blur(p + 'b', 8)}${blur(p + 'b2', 5)}${noise(p + 'n', W, H, 0.8, 17, [0.9, 0.8, 0.6], 3, -1.45)}<clipPath id="${p}cp"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#${p}cp)">` +
    rect(0, 0, W, H, `url(#${p}dk)`) + grain + doc + env + kb +
    rect(0, 0, W, H, `url(#${p}dark)`) +
    poly([[640, 120], [640, 210], [548, 412], [508, 380]], `url(#${p}beam)`, `filter="url(#${p}b2)"`) +
    rect(0, 0, W, H, `url(#${p}spot)`) +
    key(512, 382, 29, 'Delete', true) + `<rect x="512" y="382" width="29" height="25" rx="3" fill="none" stroke="#fff6d8" stroke-width="3" opacity=".5" filter="url(#${p}b2)"/>` +
    nrect(p + 'n', W, H, 0.16) + `</g>`);
};

/* ---------- 清晨的豆腐摊 ---------- */
A.heTofu = function(){
  const p = uid(), W = 640, H = 480;
  const rnd = rng(41);
  let tofu = '';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) tofu += `<rect x="${R(300 + c * 31 + r * 5)}" y="${R(262 + r * 9)}" width="28" height="8" rx="1.5" fill="#f4f1e4" stroke="#bdb8a4" stroke-width=".8"/>`;
  let stripes = '';
  for (let i = 0; i < 12; i++) stripes += `<rect x="${200 + i * 40}" y="96" width="14" height="72" fill="${i % 2 ? '#a8443c' : '#3f5f8a'}" opacity=".55"/>`;
  let scr = '';
  for (let i = 0; i < 6; i++) scr += `<path d="${scrib(i < 1 ? -52 : -52, 14 + i * 19, i === 0 ? 104 : 96 - rnd() * 26, i === 0 ? 13 : 10, rnd)}" stroke="#1a1512" stroke-width="${i === 0 ? 2.6 : 1.9}" fill="none" stroke-linecap="round" opacity=".82"/>`;
  const board = `<g transform="translate(128,330) rotate(-7)"><rect x="-66" y="-112" width="140" height="232" fill="#000" opacity=".4" filter="url(#${p}b)"/>` +
    `<path d="M-70,-118 L68,-122 L72,118 L-66,120 Z" fill="url(#${p}cb)"/><path d="M-70,-118 L68,-122 L72,118 L-66,120 Z" fill="none" stroke="#6d5330" stroke-width="1.2"/>` +
    `<path d="M-68,-60 H70 M-67,30 H71" stroke="#8a6c40" stroke-width=".8" opacity=".5"/>` +
    /* 照片：只是色块 */
    `<g transform="rotate(3 0 -62)"><rect x="-35" y="-108" width="70" height="90" fill="#f1eee2"/><rect x="-31" y="-104" width="62" height="78" fill="#7fa6c9"/><path d="M-27,-26 Q-26,-52 -9,-55 L9,-55 Q26,-52 27,-26 Z" fill="#e9ecf0"/><path d="M-9,-55 L0,-44 L9,-55 L5,-57 L0,-50 L-5,-57 Z" fill="#2f4f96"/><rect x="-5" y="-64" width="10" height="10" fill="#d9ac8c"/><ellipse cx="0" cy="-73" rx="12.5" ry="15" fill="#dcb090"/><path d="M-13,-74 Q-15,-93 0,-92 Q15,-93 13,-74 Q8,-84 0,-83 Q-8,-84 -13,-74 Z" fill="#1a1716"/>` +
    `<rect x="-14" y="-114" width="28" height="10" fill="#e8dfb8" opacity=".8" transform="rotate(-4 0 -109)"/></g>` + scr + `</g>`;
  /* 背影 */
  const woman = `<g transform="translate(436,180)"><ellipse cx="6" cy="296" rx="110" ry="14" fill="#000" opacity=".4" filter="url(#${p}b)"/>` +
    `<path d="M-52,300 L-48,170 L50,170 L56,300 Z" fill="#2c2f3a"/>` +
    `<path d="M-74,74 Q-72,26 -30,16 L30,16 Q72,26 76,74 L82,190 Q40,204 -6,204 Q-48,204 -80,190 Z" fill="url(#${p}jk)"/>` +
    /* 袖套 */
    `<path d="M-74,74 Q-92,120 -86,168 L-64,172 Q-64,130 -54,96 Z" fill="#6a4a58"/><path d="M-88,140 L-84,186 L-62,188 L-64,144 Z" fill="#3f6a8c"/><path d="M76,74 Q98,112 104,150 L84,160 Q72,128 60,100 Z" fill="#6a4a58"/><path d="M90,124 L112,160 L94,174 L74,138 Z" fill="#3f6a8c"/><ellipse cx="108" cy="170" rx="9" ry="8" fill="#c99a7a"/>` +
    /* 围裙带子 */
    `<path d="M-78,150 Q0,166 82,150" stroke="#b9b4a2" stroke-width="5" fill="none"/><path d="M0,159 q-16,-12 -22,2 q8,10 22,-2 q16,-12 22,2 q-8,10 -22,-2 M-2,160 l-8,34 M3,160 l9,30" stroke="#cfcab8" stroke-width="3.4" fill="none" stroke-linecap="round"/>` +
    `<path d="M-30,18 Q0,30 30,18 L24,6 L-24,6 Z" fill="#5a3f4c"/>` +
    `<rect x="-10" y="-8" width="20" height="26" fill="#c79a7c"/><ellipse cx="0" cy="-30" rx="27" ry="31" fill="#1d1a1a"/><ellipse cx="2" cy="-2" rx="13" ry="10" fill="#1d1a1a"/><path d="M-20,-48 Q-4,-60 16,-52" stroke="#6d6a6a" stroke-width="2" fill="none" opacity=".7"/><path d="M-14,-40 Q-2,-48 10,-44" stroke="#8a8787" stroke-width="1.4" fill="none" opacity=".6"/></g>`;
  let steam = '';
  for (const sx of [330, 372, 420]) steam += `<path d="M${sx},258 q-12,-20 0,-40 q12,-22 -2,-46 q-10,-18 2,-36" stroke="#fff" stroke-width="9" fill="none" opacity=".1" filter="url(#${p}b)"/>`;
  return svg(W, H, `<defs>${lg(p + 'sky', 0, 0, 0, 1, [[0, '#5c6f86'], [0.45, '#9aa3a8'], [0.75, '#d9bfa0'], [1, '#8d8478']])}${lg(p + 'gr', 0, 0, 0, 1, [[0, '#5d5a56'], [1, '#2c2b2c']])}${lg(p + 'cb', 0, 0, 1, 1, [[0, '#c29a62'], [0.5, '#b08850'], [1, '#93703e']])}${lg(p + 'jk', 0, 0, 1, 0, [[0, '#5a3f4c'], [0.5, '#7a5566'], [1, '#553a47']])}${lg(p + 'tb', 0, 0, 0, 1, [[0, '#8a6c48'], [1, '#4d3a26']])}${rgU(p + 'bulb', 404, 120, 240, [[0, '#ffe2a8', 0.6], [0.3, '#ffd08a', 0.2], [1, '#ffd08a', 0]])}${blur(p + 'b', 7)}${blur(p + 'bb', 3.4)}${noise(p + 'n', W, H, 0.8, 23, [0.85, 0.8, 0.7], 3, -1.45)}${noise(p + 'n2', W, H, 0.7, 6, [0, 0, 0], 3, -1.4)}${rg(p + 'vg', 0.5, 0.5, 0.75, [[0.5, '#0a0d14', 0], [1, '#0a0d14', 0.7]])}<clipPath id="${p}cp"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#${p}cp)">` +
    rect(0, 0, W, H, `url(#${p}sky)`) +
    /* 远处：棚子、别的摊（虚） */
    `<g filter="url(#${p}bb)">` +
    rect(0, 150, W, 150, '#4a4f58') + rect(0, 60, 150, 200, '#3f444d') + rect(18, 90, 34, 40, '#2a2e35') + rect(84, 90, 34, 40, '#2a2e35') + rect(560, 40, 80, 230, '#3a3f48') +
    poly([[0, 150], [176, 136], [176, 176], [0, 196]], '#4f6f52') + rect(10, 210, 150, 70, '#2f332f') +
    `<circle cx="40" cy="226" r="10" fill="#7a9a4a"/><circle cx="66" cy="228" r="10" fill="#b9573a"/><circle cx="92" cy="226" r="10" fill="#7a9a4a"/><circle cx="118" cy="228" r="9" fill="#c9a84a"/>` +
    poly([[520, 146], [640, 130], [640, 176], [520, 184]], '#7a5a4a') + rect(540, 206, 100, 80, '#33302c') +
    `<path d="M214,300 L230,236 L262,236 M230,236 L250,300" stroke="#22252b" stroke-width="3" fill="none"/><circle cx="212" cy="300" r="22" fill="none" stroke="#22252b" stroke-width="3"/><circle cx="260" cy="300" r="22" fill="none" stroke="#22252b" stroke-width="3"/>` +
    `</g>` +
    /* 自家的棚：红白蓝塑料布 */
    poly([[188, 92], [640, 80], [640, 170], [200, 170]], '#d9d6c8') + stripes + `<path d="M200,170 q20,12 40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 V160 H200 Z" fill="#d9d6c8"/>` +
    `<rect x="204" y="92" width="6" height="230" fill="#3a3c40"/>` +
    /* 灯泡 */
    `<path d="M404,84 V112" stroke="#222" stroke-width="1.5"/><circle cx="404" cy="120" r="8" fill="#fff3cc"/>` + rect(0, 0, W, H, `url(#${p}bulb)`) +
    /* 地面 */
    rect(0, 300, W, 180, `url(#${p}gr)`) + `<ellipse cx="250" cy="430" rx="110" ry="14" fill="#c9b79a" opacity=".16"/><ellipse cx="560" cy="452" rx="90" ry="10" fill="#9aa3a8" opacity=".14"/>` +
    /* 摊子 */
    rect(276, 286, 310, 12, `url(#${p}tb)`) + poly([[276, 286], [296, 256], [600, 256], [586, 286]], '#9a7c56') +
    rect(286, 298, 8, 96, '#3a2c1e') + rect(572, 298, 8, 96, '#3a2c1e') + rect(290, 298, 286, 70, '#221b14', 'opacity=".85"') +
    poly([[292, 262], [500, 262], [512, 284], [292, 284]], '#e6e2d2') + tofu +
    poly([[490, 256], [598, 256], [588, 284], [500, 284]], '#f4f1e6') + `<path d="M500,284 q6,10 14,6 q10,8 22,2 q14,8 30,0 q12,6 22,-6" fill="#f4f1e6"/>` +
    rect(300, 318, 74, 40, '#2d3a2f') + T(337, 336, '豆腐', 15, '#d9d6c0', { a: 'middle', f: KAI }) + T(337, 352, '1.5元/斤', 10.5, '#d9d6c0', { a: 'middle', f: KAI }) +
    steam +
    /* 秤、塑料袋 */
    `<rect x="544" y="232" width="30" height="24" fill="#5d6a70"/><ellipse cx="559" cy="230" rx="24" ry="5" fill="#aab3b8"/>` +
    `<path d="M236,176 q-12,30 0,50 q14,8 22,-2 q8,-24 -6,-48 Z" fill="#e9c8c8" opacity=".55"/><path d="M252,176 q-6,26 4,44" stroke="#fff" stroke-width="1" fill="none" opacity=".4"/>` +
    board + woman +
    rect(0, 0, W, H, '#5c6f86', 'opacity=".12"') + nrect(p + 'n2', W, H, 0.2) + nrect(p + 'n', W, H, 0.2) + rect(0, 0, W, H, `url(#${p}vg)`) + `</g>`);
};

})();
