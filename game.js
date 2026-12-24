// Santa sleigh dash. Everything runs on the phone: no server, no paid service.
import { ZH } from './lang.js';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const cv = $('game'), cx = cv.getContext('2d'), video = $('cam');
const COLORS = ['#e0313a', '#22a45d'], DARK = ['#9c1620', '#12703c'];
const TC = '"PingFang TC","PingFang HK","Noto Sans TC","Noto Sans CJK TC","Microsoft JhengHei"', HUD = `"Lilita One",${TC},Nunito,sans-serif`, BODY = `Nunito,${TC},sans-serif`;
const HAN = /[\u3000-\u9fff\uff00-\uffef]/;

/* ---------- English or Traditional Chinese (words are in lang.js) ---------- */
let lang = 'en'; try { lang = localStorage.getItem('sleigh-lang') || (/^zh/i.test(navigator.language) ? 'zh' : 'en'); } catch {}
const T = (s, n) => ((lang === 'zh' && ZH[s]) || s).replace('{n}', n);
const fixed = []; // the words written in index.html
{ const w = document.createTreeWalker($('app'), NodeFilter.SHOW_TEXT); while (w.nextNode()) { const k = w.currentNode.data.trim(); if (ZH[k]) fixed.push([w.currentNode, k, w.currentNode.data.split(k)]); } }
let offlineKey = '';
function setLang(l) {
  lang = l; try { localStorage.setItem('sleigh-lang', l); } catch {}
  document.documentElement.lang = l === 'zh' ? 'zh-Hant' : 'en';
  for (const [n, k, [a, b]] of fixed) n.data = a + T(k) + b;
  $('mute').textContent = T(S.muted ? 'Sound on' : 'Sound off'); $('msg').textContent = ''; $('offline').textContent = offlineKey && T(offlineKey);
  for (const b of $('pickL').children) b.setAttribute('aria-pressed', b.dataset.v === l);
}

const S = { mode: 'home', n: 1, len: 60, diff: 1, learned: false, help: false, touch: false, muted: false, photoOf: 0, faces: [null, null] };

/* ---------- pictures, cut out of the Christmas card ---------- */
const NAMES = ['body0', 'body1', 'head0', 'head1', 'frame0', 'frame1', 'gift0', 'gift1', 'chimney', 'house2', 'house3', 'pine0', 'pine1', 'pine2', 'snowman', 'snow', 'cloud'];
const ART = Object.fromEntries(await Promise.all(NAMES.map(n => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok([n, i]); i.onerror = () => bad(new Error('missing picture ' + n)); i.src = `art/${n}.webp`; }))));

/* ---------- small drawing helpers ---------- */
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function ell(c, x, y, rx, ry, fill, rot = 0) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); }
function rr(c, x, y, w, h, r, fill) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
}
function path(c, d, fill, stroke, lw) {
  const p = new Path2D(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(p); }
}
function label(c, s, x, y, size, fill, align = 'center', edge = '#0b1a3e') {
  c.font = `${HAN.test(s) ? 900 : 400} ${size}px ${HUD}`; c.textAlign = align; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = size * .2; c.strokeStyle = edge; c.strokeText(s, x, y); c.fillStyle = fill; c.fillText(s, x, y);
}

/* ---------- Santa head: the card's Santa, or the player's face inside his hat and beard ----------
   Face units: the face oval is centred at 128,135 with radii 84 x 100; eyes near y 112, mouth near y 168.
   In the 780 x 680 head picture the face opening is centred at 450,323. */
const HEAD_W = 780, HEAD_H = 680, FACE_K = 1.45, LEAN = -.1;
function gear(c, i) { c.save(); c.translate(128, 135); c.rotate(-LEAN); c.scale(1 / FACE_K, 1 / FACE_K); c.drawImage(ART['frame' + i], -450, -323); c.restore(); }
function makeHead(i, src, m) { // m maps photo pixels to face units
  const c = mk(HEAD_W, HEAD_H), g = c.getContext('2d'); g.save();
  g.beginPath(); g.ellipse(450, 323, 126, 137, 0, 0, TAU); g.clip(); g.fillStyle = '#e9b58f'; g.fillRect(0, 0, HEAD_W, HEAD_H);
  g.translate(450, 323); g.rotate(LEAN); g.scale(FACE_K * 1.12, FACE_K * 1.12); g.translate(-128, -135); g.transform(m.a, m.b, m.c, m.d, m.e, m.f); g.drawImage(src, 0, 0);
  g.restore(); g.drawImage(ART['frame' + i], 0, 0); return c;
}
const headOf = i => S.faces[i] || ART['head' + i];

/* ---------- sleigh, reindeer and Santa ---------- */
function drawTeam(c, i, x, y, t, o = {}) {
  c.save(); c.translate(x, y); c.rotate((o.tilt || 0) + Math.sin(t * 7) * .025); c.translate(0, Math.sin(t * 7 + 1) * 3);
  c.drawImage(ART['body' + i], -105, -112, 300, 223.5);
  c.save(); c.translate(15, -24); c.rotate(Math.sin(t * 3 + i) * .04); c.drawImage(headOf(i), -114, -123.5, 160.6, 140); c.restore();
  if (o.dizzy) for (let k = 0; k < 4; k++) star(c, -15 + Math.cos(t * 6 + k * TAU / 4) * 70, -138 + Math.sin(t * 6 + k * TAU / 4) * 14, 11, '#ffd257');
  c.restore();
}
function star(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * TAU / 10 - TAU / 4, q = k % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
function gift(c, x, y, s, i, rot) { c.save(); c.translate(x, y); c.rotate(Math.sin(rot) * .35); c.drawImage(ART['gift' + i], -s * 1.4, -s * 1.3, s * 2.8, s * 2.6); c.restore(); }

/* ---------- scenery ---------- */
const CLOUD_W = 250, CLOUD_H = 163, HOUSE = 280, CHIM = HOUSE / 520, TILE = 1600;
const MOUTH = [345, 315].map(x => x * CHIM); // where each chimney opening is
function hills(base, amp, top, low, trees) {
  const c = mk(TILE, 420), g = c.getContext('2d'), f = x => base - amp * (Math.sin(x / TILE * TAU * 2) * .55 + Math.sin(x / TILE * TAU * 3 + 2) * .4);
  for (let k = 0; k < trees; k++) { const im = ART['pine' + k % 3], h = 120 + k * 53 % 70, w = h * im.width / im.height, x = (k + .5) * TILE / trees + (k * 37 % 41 - 20); g.drawImage(im, x - w / 2, f(x) - h + 24, w, h); }
  const gr = g.createLinearGradient(0, base - amp, 0, base + 130); gr.addColorStop(0, top); gr.addColorStop(1, low); g.fillStyle = gr;
  g.beginPath(); g.moveTo(0, 420); for (let x = 0; x <= TILE; x += 8) g.lineTo(x, f(x)); g.lineTo(TILE, 420); g.fill(); return c;
}
const farHills = hills(180, 60, '#7f9fd6', '#4a6fb5', 0), nearHills = hills(215, 34, '#b4c9ee', '#6f92d0', 17);

/* ---------- view: world is 720 units tall, x to the right ----------
   A phone held upright still gets a sideways picture: the whole app is turned a quarter. */
const V = { full: 1280, w: 1280, k: 1, top: 0, W: 1, H: 1, rot: false, stars: [], flakes: [] };
const app = $('app'), split = () => S.n === 2 && ['learn', 'count', 'play'].includes(S.mode);
let sky = null;
const toApp = e => V.rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
function layout() { const n = split() ? 2 : 1; V.k = Math.min(cv.height / 720, cv.width / (n === 2 ? 1300 : 1000)); V.full = cv.width / V.k; V.w = V.full / n; V.top = 720 - cv.height / V.k; paintSky(); }
function resize() {
  V.rot = innerHeight > innerWidth && matchMedia('(pointer:coarse)').matches;
  V.W = V.rot ? innerHeight : innerWidth; V.H = V.rot ? innerWidth : innerHeight;
  app.style.cssText = V.rot ? `width:${V.W}px;height:${V.H}px;transform:translateX(${innerWidth}px) rotate(90deg)` : '';
  $('turn').hidden = !V.rot;
  const d = Math.min(devicePixelRatio || 1, 2), cw = V.W, ch = V.H, q = Math.min(1, 1100 / (Math.min(cw, ch) * d));
  cv.width = Math.round(cw * d * q); cv.height = Math.round(ch * d * q); layout();
}
function paintSky() {
  V.stars = Array.from({ length: 90 }, () => [rand(0, V.full), rand(V.top, 430), rand(1, 3)]);
  V.flakes = Array.from({ length: 55 }, () => [rand(0, V.full), rand(V.top, 720), rand(1.5, 4.5)]);
  sky = mk(cv.width, cv.height); const g = sky.getContext('2d'); g.setTransform(V.k, 0, 0, V.k, 0, -V.top * V.k);
  const gr = g.createLinearGradient(0, V.top, 0, 640); gr.addColorStop(0, '#0b1a45'); gr.addColorStop(.55, '#1d4186'); gr.addColorStop(1, '#5f86c8');
  g.fillStyle = gr; g.fillRect(0, V.top, V.full, 720 - V.top);
  for (const [x, y, r] of V.stars) { ell(g, x, y, r * 2, r * 2, '#dfeaff18'); ell(g, x, y, r * .8, r * .8, '#eef4ffb0'); }
}


/* ---------- the game world ---------- */
const FLOOR = 720, HIGH = 165, LOW = 395, LANES = [165, 280, 395];
const W = { t: 0, dist: 0, speed: 260, left: 60, houses: [], clouds: [], bonus: [], gifts: [], fx: [], nextHouse: 0, nextCloud: 0, count: 0, lastTick: 99, stage: 0 };
let P = [];
function newPlayer(i) { return { i, y: 300, aim: 300, tilt: 0, off: 0, jump: 0, rest: 0, fast: false, boost: 0, step: 0, score: 0, hits: 0, stun: 0, cool: 0, seen: 0, hintLost: 0 }; }
const px = () => split() ? 135 : V.w * .17;
const level = () => S.diff + W.stage; // 0 is gentle, 4 is wild
function resetWorld(attract) {
  layout();
  Object.assign(W, { dist: 0, speed: 150, left: S.len, stage: 0, houses: [], clouds: [], bonus: [], gifts: [], fx: [], nextHouse: -100, nextCloud: 1e9, lastTick: 99, chain: 0 });
  P = [newPlayer(0), newPlayer(1)].slice(0, attract ? 1 : S.n);
}
function spawn() {
  const L = level(), playing = S.mode === 'play', ahead = W.dist + Math.max(...P.map(p => p.off)), behind = W.dist + Math.min(...P.map(p => p.off));
  while (W.nextHouse < ahead + V.w + 900) {
    const chim = W.chain % 2 === 1; W.chain++;
    W.houses.push({ x: W.nextHouse, chim, up: chim && playing ? rand(0, 55 + 20 * L) : 0, v: (Math.random() * 2) | 0, flip: Math.random() < .5, deco: ['snowman', 'pine0', 'pine2', ''][(Math.random() * 4) | 0], got: [false, false] });
    W.nextHouse += rand(330, 400 + 25 * L);
  }
  while (playing && W.nextCloud < ahead + V.w + 300) {
    const tall = W.houses.find(h => h.chim && h.up > 50 && Math.abs(h.x + mouthAt(h) - W.nextCloud) < 270); // always leave a way through
    if (tall) W.nextCloud = tall.x + mouthAt(tall) + 275;
    if (Math.random() < .65 - .1 * S.diff) { // a flying gift to catch, sometimes two in a row
      const y = rand(170, 380), two = Math.random() < .35; for (let q = 0; q < (two ? 2 : 1); q++) W.bonus.push({ x: W.nextCloud + q * 120, y, ph: rand(0, 6), got: [false, false] });
    } else {
      const pair = L >= 3 && Math.random() < .2, sway = !pair && L >= 2 && Math.random() < .3 ? rand(20, 45) : 8;
      const add = (y, s) => W.clouds.push({ x: W.nextCloud, y, s, sway, ph: rand(0, 6), hit: [false, false] });
      if (pair) { add(150, .55); add(405, .55); } else add(rand(150 + sway / 2, 405 - sway / 2), rand(.52, .62 + .04 * L));
    }
    W.nextCloud += rand(780, 960) - 50 * L;
  }
  W.houses = W.houses.filter(h => h.x > behind - 400); W.clouds = W.clouds.filter(c => c.x > behind - 300); W.bonus = W.bonus.filter(c => c.x > behind - 300);
}
const bonusY = b => b.y + Math.sin(W.t * 2.2 + b.ph) * 10;
const cloudY = c => c.y + Math.sin(W.t * 1.5 + c.ph) * c.sway;
const distOf = p => W.dist + p.off, hop = p => p.jump > 0 ? Math.sin((1 - p.jump / JUMP) * Math.PI) * 120 : 0, JUMP = .95, FAST = 1.7;
const mouthAt = h => h.flip ? HOUSE - MOUTH[h.v] : MOUTH[h.v], mouthX = (h, p) => h.x + mouthAt(h) - distOf(p), MOUTH_Y = FLOOR - 32 - HOUSE + 34, mouthY = h => MOUTH_Y - h.up;
function target(p) { // the chimney a gift would go to right now
  const x = px(p.i);
  return W.houses.find(h => h.chim && !h.got[p.i] && mouthX(h, p) > x - 60 && mouthX(h, p) < x + 330 - 35 * (S.mode === 'play' ? level() : 0));
}
function drop(i) {
  const p = P[i]; if (!['play', 'learn'].includes(S.mode) || !p || p.stun > 0 || p.cool > 0) return;
  p.cool = .45; const h = target(p); if (h) h.got[i] = true;
  W.gifts.push({ i, x0: px(i) - 10, y0: p.y - hop(p) + 50, t: 0, dur: .4 + Math.max(0, (h ? mouthY(h) : MOUTH_Y) - p.y) / 1000, h, x: 0, y: 0 }); sfx('drop');
}
function leap(i) { const p = P[i]; if (!['play', 'learn'].includes(S.mode) || !p || p.jump > 0 || p.rest > 0) return; p.jump = JUMP; p.rest = 1.9; p.leaps = (p.leaps || 0) + 1; sfx('jump'); }
function pop(i, x, y, text, col, big) { W.fx.push({ i, big, x, y, text, col, t: 0 }); }
function burst(i, x, y, cols) { for (let k = 0; k < 14; k++) W.fx.push({ i, x, y, vx: rand(-190, 190), vy: rand(-330, -60), col: cols[k % cols.length], t: 0, r: rand(4, 9) }); }

function step(dt) {
  W.t += dt; const playing = S.mode === 'play', learning = S.mode === 'learn', moving = S.mode !== 'photo' && S.mode !== 'ready';
  if (!moving) return;
  if (playing) {
    W.left -= dt; const st = Math.min(2, Math.floor((1 - W.left / S.len) * 3));
    if (st > W.stage) { W.stage = st; P.forEach(p => pop(p.i, V.w / 2, 300, T('Level {n}!', st + 1), '#ffd257', true)); sfx('end'); }
    W.speed += (245 + 45 * level() - W.speed) * Math.min(1, dt * 2);
  } else W.speed = learning ? 220 : 150;
  W.dist += W.speed * dt; spawn();
  for (const p of P) {
    if (!playing && !learning) p.aim = 290 + Math.sin(W.t * 1.1) * 60;
    const old = p.y; p.y += (p.aim - p.y) * (1 - Math.exp(-dt * (p.stun > 0 ? 3 : 9)));
    p.tilt += (clamp((p.y - old) / dt / 1500, -.28, .28) - p.tilt) * Math.min(1, dt * 8);
    p.stun = Math.max(0, p.stun - dt); p.cool = Math.max(0, p.cool - dt);
    p.jump = Math.max(0, p.jump - dt); p.rest = Math.max(0, p.rest - dt);
    p.fast = (playing || learning) && p.stun <= 0 && !!(p.hero > .22 || p.touchFast || p.keyFast); p.boost += ((p.fast ? 1 : 0) - p.boost) * Math.min(1, dt * 6); p.off += W.speed * (FAST - 1) * p.boost * dt;
    if (learning) learnStep(p, dt);
    const bump = () => { p.stun = 1.3; p.hits++; const lost = p.score > 0; if (lost) p.score--; pop(p.i, px() + 40, p.y - 120, T(lost ? 'Ouch! -1' : 'Ouch!'), '#ffb3b3'); burst(p.i, px() + 60, p.y, ['#ccd4f0', '#a5aed6', '#fff']); sfx('hit'); };
    if (playing && p.stun <= 0 && p.jump <= 0) for (const h of W.houses) if (h.chim && Math.abs(mouthX(h, p) - px()) < 45 && p.y + 45 > mouthY(h)) { bump(); break; }
    if (playing) for (const b of W.bonus) {
      if (b.got[p.i]) continue; const X = b.x - distOf(p) - px(), Y = bonusY(b) - (p.y - hop(p));
      if (X > -100 && X < 190 && Math.abs(Y) < 95) { b.got[p.i] = true; p.score++; pop(p.i, px() + 60, p.y - 130, '+1', '#ffd257'); burst(p.i, px() + X, bonusY(b), ['#ffd257', '#fff', COLORS[p.i]]); sfx('score'); }
    }
    if (playing && p.stun <= 0) for (const c of W.clouds) {
      if (c.hit[p.i]) continue; const X = c.x - distOf(p), Y = cloudY(c);
      const hitAt = (ox, oy, r) => ((px(p.i) + ox - X) / (88 * c.s + r)) ** 2 + ((p.y + oy - Y) / (44 * c.s + r)) ** 2 < 1;
      if (hitAt(-10, -8, 42) || hitAt(130, 0, 32)) {
        c.hit[p.i] = true; if (p.jump > 0) { pop(p.i, px() + 60, p.y - 170, T('Nice jump!'), '#7dffae'); continue; } bump(); break; // a cloud met in mid-jump is cleared for good
      }
    }
  }
  for (const g of W.gifts) {
    g.t += dt; const q = Math.min(1, g.t / g.dur), ex = g.h ? mouthX(g.h, P[g.i]) : g.x0 - 60, ey = g.h ? mouthY(g.h) : FLOOR - 90;
    g.x = g.x0 + (ex - g.x0) * q; g.y = g.y0 + (ey - g.y0) * q * q;
    if (q === 1) {
      g.done = true;
      if (g.h) { P[g.i].score++; pop(g.i, ex, ey - 50, '+1', '#ffd257'); burst(g.i, ex, ey, ['#ffd257', COLORS[g.i], '#fff']); sfx('score'); }
      else { pop(g.i, ex, ey - 20, T('Missed'), '#dbe6ff'); burst(g.i, ex, ey, ['#fff', '#dbe6ff']); }
    }
  }
  W.gifts = W.gifts.filter(g => !g.done);
  for (const f of W.fx) { f.t += dt; if (f.text) f.y -= 60 * dt; else { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 700 * dt; } }
  W.fx = W.fx.filter(f => f.t < (f.text ? 1.1 : .8));
  if (playing) {
    const s = Math.ceil(W.left); if (s <= 5 && s < W.lastTick && s > 0) { W.lastTick = s; sfx('tick'); }
    if (W.left <= 0) finish();
  }
}
function layer(img, y, speed, dist) { let x = -((dist * speed) % TILE); while (x < V.w) { cx.drawImage(img, x, y); x += TILE; } }

function draw() {
  const two = split(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(sky, 0, 0);
  for (let i = 0; i < (two ? 2 : 1); i++) { // each player has their own half, with the same course
    cx.setTransform(V.k, 0, 0, V.k, i * V.w * V.k, -V.top * V.k); cx.save(); cx.beginPath(); cx.rect(0, V.top, V.w, 720 - V.top); cx.clip();
    pane(two ? [P[i]] : P); cx.restore();
  }
  cx.setTransform(V.k, 0, 0, V.k, 0, -V.top * V.k);
  for (const f of V.flakes) { f[1] += f[2] * .45; f[0] -= S.mode === 'play' ? f[2] * .9 : f[2] * .25; if (f[1] > 720) f[1] = V.top; if (f[0] < 0) f[0] = V.full; ell(cx, f[0], f[1], f[2], f[2], '#ffffffcc'); }
  if (two) { cx.fillStyle = '#fff'; cx.fillRect(V.w - 6, V.top, 12, 720 - V.top); cx.fillStyle = COLORS[0]; for (let y = V.top; y < 720; y += 48) { cx.beginPath(); cx.moveTo(V.w - 6, y + 12); cx.lineTo(V.w + 6, y); cx.lineTo(V.w + 6, y + 24); cx.lineTo(V.w - 6, y + 36); cx.fill(); } }
  if (['play', 'count', 'learn'].includes(S.mode)) hud(two);
}
const BUTTONS = [{ id: 'jump', text: 'Jump', x: 72, y: 640, r: 56 }, { id: 'fast', text: 'Fast', x: 200, y: 640, r: 56 }]; // touch play only
function danger(p) { // about to hit something at this height
  const x = px(); return W.clouds.some(c => { const d = c.x - distOf(p) - x; return !c.hit[p.i] && d > 235 && d < 500 && Math.abs(cloudY(c) - p.y) < 44 * c.s + 42; }) || W.houses.some(h => { const d = mouthX(h, p) - x; return h.chim && d > 40 && d < 210 && p.y + 45 > mouthY(h); });
}
function pane(who) {
  const dist = distOf(who[0]); layer(farHills, 330, .08, dist); layer(nearHills, 390, .22, dist);
  const ground = FLOOR - 32, only = who[0].i; cx.fillStyle = '#a9bfe8'; cx.fillRect(0, ground - 40, V.w, 90);
  for (const h of W.houses) {
    const x = h.x - dist, d = ART[h.deco]; if (x > V.w + 100) continue;
    if (d) { const dh = h.deco === 'snowman' ? 130 : 190, dw = dh * d.width / d.height; cx.drawImage(d, x + HOUSE + 25 - dw / 2, ground - dh + 6, dw, dh); }
    if (h.chim) { const c = ART.chimney, w = c.width * CHIM; cx.drawImage(c, mouthX(h, who[0]) - w / 2, mouthY(h) - 14, w, Math.min(c.height * CHIM, ground - mouthY(h))); }
    cx.save(); cx.translate(x + (h.flip ? HOUSE : 0), ground - HOUSE); if (h.flip) cx.scale(-1, 1); cx.drawImage(ART['house' + (h.v ? 2 : 3)], 0, 0, HOUSE, HOUSE); cx.restore();
  }
  for (let x = -(dist % 820); x < V.w; x += 820) cx.drawImage(ART.snow, x, ground - 22, 821, 94);
  for (const g of W.gifts) if (g.i === only) gift(cx, g.x, g.y, 19, g.i, g.t * 5);
  for (const c of W.clouds) cx.drawImage(ART.cloud, c.x - dist - CLOUD_W * c.s / 2, cloudY(c) - CLOUD_H * c.s / 2 - 6, CLOUD_W * c.s, CLOUD_H * c.s);
  for (const b of W.bonus) if (!b.got[only]) {
    const x = b.x - dist, y = bonusY(b); if (x > V.w + 100) continue;
    ell(cx, x, y, 62, 62, '#ffe9a02e'); ell(cx, x, y, 48, 48, '#ffe9a04d'); gift(cx, x, y, 28, b.ph > 3 ? 1 : 0, W.t * 2 + b.ph);
    for (let q = 0; q < 3; q++) { const a = W.t * 1.6 + q * TAU / 3; star(cx, x + Math.cos(a) * 58, y + Math.sin(a) * 58, 8, '#ffd257'); }
  }
  if (!['results', 'photo', 'ready'].includes(S.mode)) for (const p of who) {
    const home = S.mode === 'home', tall = V.top < -300, big = tall ? 2.5 : 1.5, x = home ? (V.w > 1150 ? V.w * .67 : V.w * .4) : px(), y = home ? (tall ? V.top + 280 + p.y * .7 : p.y + 60) : p.y - hop(p);
    if (p.stun > 0 && Math.sin(W.t * 30) > .5) cx.globalAlpha = .45;
    cx.save(); if (home) { cx.translate(x, y); cx.scale(big, big); cx.translate(-x, -y); }
    for (let k = 1; k < 9; k++) star(cx, x - 100 - k * 17, y + 84 + Math.sin(W.t * 4 + k) * 9, 8 - k * .7, k % 2 ? '#ffd257' : '#fff');
    if (p.boost > .1) for (let k = 0; k < 7; k++) { const ly = y - 95 + k * 30, lx = x - 120 - (W.t * 900 + k * 137) % 170; cx.globalAlpha = p.boost * .8; rr(cx, lx, ly, 90, 5, 2, '#fff'); cx.globalAlpha = 1; }
    if (p.jump > 0) { cx.strokeStyle = '#ffd257'; cx.lineWidth = 6; cx.globalAlpha = .8; cx.beginPath(); cx.ellipse(x + 40, y, 175, 135, 0, 0, TAU); cx.stroke(); cx.globalAlpha = 1; }
    drawTeam(cx, p.i, x, y, W.t, { tilt: p.tilt, dizzy: p.stun > 0 }); cx.restore(); cx.globalAlpha = 1;
  }
  if (S.mode !== 'home' && S.mode !== 'results') for (const h of W.houses) {
    if (h.chim) for (const p of who) if (!h.got[p.i]) {
      const near = (S.mode === 'play' || (S.mode === 'learn' && p.step === 2)) && target(p) === h, m = mouthX(h, who[0]), s = near ? 1.45 : 1, y = mouthY(h) - 34 + Math.sin(W.t * 7) * 6;
      cx.save(); cx.translate(m, y); cx.scale(s, s); path(cx, 'M-9 -30H9V-10H20L0 12L-20 -10H-9Z', near ? '#ffd257' : COLORS[p.i], '#fff', 4); cx.restore();
      if (near) label(cx, T(S.touch ? 'Tap!' : 'Clap!'), m, y - 64, 38, '#ffd257');
    }
  }
  for (const f of W.fx) if (f.i === only) f.text ? label(cx, f.text, f.x, f.y, f.big ? 90 : 46, f.col) : ell(cx, f.x, f.y, f.r, f.r, f.col);
  if (S.mode === 'play') for (const p of who) {
    if (p.fast) label(cx, T('Fast!'), px() - 20, p.y - hop(p) + 138, 34, '#ffd257');
    else if (level() < 3 && p.jump <= 0 && p.rest <= 0 && p.stun <= 0 && danger(p)) label(cx, T('Jump!'), px() + 215, p.y - 95, 46, '#ff8d7a');
  }
  if (S.touch && ['play', 'learn'].includes(S.mode)) for (const b of BUTTONS) { const on = b.id === 'fast' ? who[0].fast : who[0].jump > 0; ell(cx, b.x, b.y, b.r, b.r, on ? '#ffd257' : '#0d1f49d0'); label(cx, T(b.text), b.x, b.y, 30, '#fff'); }
  if (S.mode === 'learn') lesson(who[0]);
}
function hud(two) {
  const y = V.top + 58, w = 210, secs = Math.max(0, Math.ceil(W.left)), mid = two ? V.w : V.full - 24 - w - 85;
  P.forEach((p, i) => {
    const x = two ? (i ? V.full - 24 - w : V.w - 100 - w) : V.full - 24 - w; rr(cx, x, y - 36, w, 76, 24, COLORS[i]);
    cx.drawImage(headOf(i), x + 2, y - 52, 115, 100); label(cx, String(p.score), x + w - 48, y + 4, 58, '#fff', 'center', DARK[i]);
    if (camOn() && performance.now() - p.seen > 1500 && S.mode !== 'count') label(cx, T('Step into view'), x + w / 2, y + 62, 26, '#ffd257');
  });
  if (S.mode !== 'learn') { label(cx, String(secs), mid, y, secs <= 5 ? 88 : 70, secs <= 10 ? '#ff8d7a' : '#fff'); label(cx, T('Level {n}', W.stage + 1), mid, y + 56, 28, '#ffd257'); }
  if (S.mode === 'count') label(cx, W.count > 0 ? String(W.count) : T('Go!'), V.full / 2, 360, 220, '#ffd257');
  if (camOn()) { const w = 190, h = 142, x = two ? V.w - w / 2 : 14; cx.save(); rr(cx, x, 720 - h - 14, w, h, 14); cx.clip(); drawMirror(cx, x, 720 - h - 14, w, h, .5); cx.restore(); }
}

/* ---------- practice: learn the three moves by doing them ---------- */
const LESSONS = [['Fly up', 'Lift both arms high', 'Slide your finger up'], ['Fly down', 'Put both arms down', 'Slide your finger down'], ['Drop a gift', 'Clap when the arrow turns yellow', 'Tap when the arrow turns yellow'], ['Jump', 'Jump up with both feet', 'Press the Jump button'], ['Go faster', 'One arm up, one arm down, like Superman', 'Hold the Fast button']], END = LESSONS.length - 1;
function figure(c, x, y, s, step, t, touch, col = COLORS[0]) { // a little person (or a finger) showing the move
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round'; const q = (1 - Math.cos(t * 3)) / 2, up = step === 0 ? q : 1 - q;
  if (touch) {
    rr(c, -75, -48, 150, 96, 14, '#0b1a45'); rr(c, -66, -40, 132, 80, 8, '#3a6ab5'); const press = step >= 2, bx = step === 3 ? -44 : step === 4 ? -12 : 0;
    if (step > 2) { ell(c, bx, 14, 17, 17, '#ffd257'); c.font = `900 11px ${BODY}`; c.fillStyle = '#142a5c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(T(step === 3 ? 'Jump' : 'Fast'), bx, 5); }
    const fy = press ? (step > 2 ? 22 : 12) - q * 10 : 24 - up * 42; if (step === 2 && q < .3) { c.strokeStyle = '#ffd257'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 20, 0, TAU); c.stroke(); }
    path(c, `M${bx} ${fy}V${fy + 48}`, null, '#f3c39d', 22); ell(c, bx, fy - 3, 7, 6, '#ffe3cd');
  } else {
    if (step === 3) { ell(c, 0, 84, 26 - q * 8, 5, '#142a5c40'); c.translate(0, -q * 26); } if (step === 4) c.rotate(.12);
    const bend = step === 3 ? q * 9 : 0; path(c, `M-13 34L${-17 - bend} ${58 - bend / 2}L${-17 + bend / 2} ${78 - bend}M13 34L${17 + bend} ${58 - bend / 2}L${17 - bend / 2} ${78 - bend}`, null, '#22315f', 13);
    rr(c, -23, -22, 46, 62, 16, col); ell(c, 0, -46, 20, 21, '#f3c39d'); path(c, 'M-21 -52C-16 -78 14 -80 21 -52Z', col); rr(c, -24, -58, 48, 11, 6, '#fff');
    ell(c, -7, -43, 2.5, 3, '#20130c'); ell(c, 7, -43, 2.5, 3, '#20130c'); path(c, 'M-7 -35Q0 -29 7 -35', null, '#20130c', 2.5);
    for (const m of [-1, 1]) {
      const clap = step === 2, a = step === 3 ? -1 : step === 4 ? (m > 0 ? 1.35 : -1.35) : -1.25 + up * 2.6;
      const ex = clap ? m * (24 + q * 16) : m * (20 + Math.cos(a) * 28), ey = clap ? 6 : -12 - Math.sin(a) * 28, hx = clap ? m * (4 + q * 48) : m * (20 + Math.cos(a) * 56), hy = clap ? -10 : -12 - Math.sin(a) * 56;
      path(c, `M${m * 19} -12L${ex} ${ey}L${hx} ${hy}`, null, col, 12); ell(c, hx, hy, 9, 9, '#ffd257');
    }
    if (step === 2 && q < .25) path(c, 'M0 -34V-46M-16 -28L-24 -38M16 -28L24 -38', null, '#ffb52e', 4);
    if (step === 4) path(c, `M${-52 - q * 8} -34H-34M${-60 - q * 8} 34H-36M${-54 - q * 8} 56H-34`, null, '#8fb0e8', 5);
  }
  c.restore();
}
function lesson(p) {
  const w = clamp(V.w - 345, 340, 500), h = 216, x = V.w - w - 20, y = V.top + (V.w > 900 ? 120 : 130), done = p.step > END;
  rr(cx, x, y, w, h, 26, '#fff8ec'); if (done) { label(cx, T('Well done!'), x + w / 2, y + 70, 56, '#22a45d', 'center', '#fff'); label(cx, T(S.n === 2 && P.some(q => q.step <= END) ? 'Wait for your friend' : 'Catch flying gifts, avoid the clouds'), x + w / 2, y + 130, w > 460 ? 25 : 18, '#142a5c', 'center', '#fff8ec'); return; }
  const [head, body, tap] = LESSONS[p.step].map(k => T(k)), tx = x + 170; figure(cx, x + 88, y + 98, .95, p.step, W.t, S.touch, COLORS[p.i]);
  label(cx, head, tx, y + 48, 42, COLORS[0], 'left', '#fff8ec'); cx.font = `900 27px ${BODY}`; cx.fillStyle = '#142a5c'; cx.textAlign = 'left';
  let line = '', ly = y + 92; for (const word of (S.touch ? tap : body).match(/[\u2e80-\uffef][，。」！]*|[^\s\u2e80-\uffef]+\s*/g)) { if (cx.measureText((line + word).trimEnd()).width > w - 190) { cx.fillText(line, tx, ly); line = ''; ly += 32; } line += word; } cx.fillText(line, tx, ly);
  for (let k = 0; k <= END; k++) ell(cx, tx + 10 + k * 28, y + h - 22, 8, 8, k < p.step ? '#22a45d' : k === p.step ? '#ffb52e' : '#cfd8ea');
}
function learnStep(p, dt) {
  p.age = (p.age || 0) + dt; if (p.step > END) return;
  if (p.age > .8 && ((p.step === 0 && p.y < 215) || (p.step === 1 && p.y > 345) || (p.step === 2 && p.score > 0) || (p.step === 3 && p.leaps > p.seenLeaps) || (p.step === 4 && p.boost > .85))) { p.step++; p.age = 0; p.seenLeaps = p.leaps || 0; p.leaps ||= 0; sfx('score'); if (P.every(q => q.step > END)) { const me = run; setTimeout(() => { if (me === run && S.mode === 'learn') countdown(); }, 2600); } }
}
function begin() { // practice before the first game only
  if (S.learned) return countdown(); run++; show('learn'); resetWorld(false); P.forEach(p => { p.step = 0; p.leaps = 0; p.seenLeaps = 0; p.y = p.aim = 300; }); S.learned = true; music(true);
}

/* ---------- motion camera ---------- */
let stream = null, pose = null, faceDet = null, loading = null, people = [], lastPose = 0, lastVid = -1;
const camOn = () => !S.touch && !!stream;
async function openCam() {
  if (stream && stream.getVideoTracks()[0].readyState === 'live') return;
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera'), { name: 'NotFoundError' });
  stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
  video.srcObject = stream; await video.play().catch(() => {});
}
function closeCam() { stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; people = []; }
const bar = v => { $('load').firstElementChild.style.width = v + '%'; };
const bytes = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return new Uint8Array(await r.arrayBuffer()); };
function loadMotion() {
  return loading ||= (async () => {
    const url = f => new URL('lib/' + f, document.baseURI).href;
    const M = await import(url('vision_bundle.mjs')); bar(20);
    const files = { wasmLoaderPath: url('vision_wasm_internal.js'), wasmBinaryPath: url('vision_wasm_internal.wasm') };
    const fm = await bytes('lib/face.bin');
    faceDet = await M.FaceDetector.createFromOptions(files, { baseOptions: { modelAssetBuffer: fm, delegate: 'CPU' }, runningMode: 'IMAGE', minDetectionConfidence: .4 }); bar(60);
    const pm = await bytes('lib/pose.bin'); bar(85);
    const make = delegate => M.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: pm.slice(), delegate }, runningMode: 'VIDEO', numPoses: 2, minPoseDetectionConfidence: .35, minPosePresenceConfidence: .4, minTrackingConfidence: .4 });
    try { pose = await make('GPU'); } catch (e) { console.warn('GPU not available, using CPU', e); pose = await make('CPU'); }
    bar(100);
  })().catch(e => { loading = null; console.error(e); throw e; });
}
const turned = mk(1, 1); // when the app is turned a quarter, the camera picture is turned to match
function feed() {
  if (!V.rot) return video; const w = video.videoHeight, h = video.videoWidth; if (turned.width !== w || turned.height !== h) { turned.width = w; turned.height = h; }
  const g = turned.getContext('2d'); g.setTransform(0, 1, -1, 0, w, 0); g.drawImage(video, 0, 0); return turned;
}
const feedSize = () => V.rot ? [video.videoHeight, video.videoWidth] : [video.videoWidth, video.videoHeight];
function readPeople(now) {
  if (!pose || !camOn() || !['play', 'ready', 'results', 'count', 'learn'].includes(S.mode)) return;
  if (now - lastPose < 55 || video.readyState < 2 || video.currentTime === lastVid) return;
  lastPose = now; lastVid = video.currentTime; let r; for (const p of P) if (now - p.seen > 500) p.hero = 0;
  try { r = pose.detectForVideo(feed(), now); } catch (e) { console.warn(e); return; }
  const [fw, fh] = feedSize(), asp = fw / fh;
  people = r.landmarks.map(l => {
    const mid = (a, b) => ({ x: (l[a].x + l[b].x) / 2, y: (l[a].y + l[b].y) / 2 }), sh = mid(11, 12), hip = mid(23, 24), wr = mid(15, 16);
    const torso = Math.max(.04, hip.y - sh.y), shW = Math.max(Math.abs(l[11].x - l[12].x) * asp, torso * .45);
    const seen = (l[15].visibility ?? 1) > .35 && (l[16].visibility ?? 1) > .35;
    return { l, x: 1 - sh.x, lift: (hip.y - wr.y) / torso, gap: Math.hypot((l[15].x - l[16].x) * asp, l[15].y - l[16].y) / shW, hero: Math.max((hip.y - l[15].y), (hip.y - l[16].y)) / torso > 1.35 && Math.min((hip.y - l[15].y), (hip.y - l[16].y)) / torso < .65, sy: sh.y, hy: hip.y, up: l[15].y < l[0].y || l[16].y < l[0].y, seen, size: torso };
  });
  // drop double detections of one person
  people = people.filter((a, i) => !people.some((b, j) => j < i && Math.abs(a.x - b.x) < .08)).sort((a, b) => b.size - a.size).slice(0, S.n).sort((a, b) => a.x - b.x);
  if (S.n === 2 && people.length === 2) { people[0].who = 0; people[1].who = 1; }
  else people.forEach(q => { q.who = S.n === 1 ? 0 : (Math.abs(q.x - (P[0]?.cx ?? .25)) <= Math.abs(q.x - (P[1]?.cx ?? .75)) ? 0 : 1); });
  for (const q of people) {
    const p = P[q.who]; if (!p) continue; const gone = now - p.seen, el = Math.min(.2, gone / 1000); p.cx = q.x; p.seen = now;
    // jump: hips and shoulders both rise quickly above where they normally are
    if (p.hy === undefined || gone > 700) { p.hy = q.hy; p.sy = q.sy; p.landed = false; }
    const riseH = (p.hy - q.hy) / q.size, riseS = (p.sy - q.sy) / q.size;
    if (riseH > .22 && riseS > .2) { if (p.landed) { p.landed = false; leap(q.who); } } else if (riseH < .1) p.landed = true;
    const ease = Math.min(1, el * (riseH > .1 ? .6 : 3)); p.hy += (q.hy - p.hy) * ease; p.sy += (q.sy - p.sy) * ease;
    if (!q.seen) { p.hero = 0; continue; }
    p.hero = q.hero ? (p.hero || 0) + el : 0; // superman pose: one arm up, the other down
    if (!q.hero && ['play', 'learn'].includes(S.mode) && !(p.touchAt > now - 1500)) p.aim = LOW - (LOW - HIGH) * clamp((q.lift - .1) / 1.6, 0, 1); // hands at hips = low, above head = high
    if (q.gap < .6 && p.open) { p.open = false; drop(q.who); } else if (q.gap > .95) p.open = true;
  }
}
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24]];
function drawMirror(c, x, y, w, h, k = 1) {
  c.fillStyle = '#0d1f49'; c.fillRect(x, y, w, h); if (video.readyState < 2) return;
  const [fw, fh] = feedSize(), s = Math.min(w / fw, h / fh), vw = fw * s, vh = fh * s, ox = x + (w - vw) / 2, oy = y + (h - vh) / 2;
  c.save(); c.translate(ox + vw, oy); c.scale(-1, 1); c.drawImage(feed(), 0, 0, vw, vh); c.restore();
  for (const q of people) {
    const at = n => [ox + (1 - q.l[n].x) * vw, oy + q.l[n].y * vh]; c.strokeStyle = COLORS[q.who]; c.lineWidth = 9 * k; c.lineCap = 'round';
    for (const [a, b] of BONES) { c.beginPath(); c.moveTo(...at(a)); c.lineTo(...at(b)); c.stroke(); }
    for (const n of [15, 16]) ell(c, ...at(n), 12 * k, 12 * k, '#ffd257');
    if (k === 1) { const ok = P[q.who]?.ok, ly = Math.max(26, at(0)[1] - 84); label(c, T('Player {n}', q.who + 1), at(0)[0], ly, 36, '#fff', 'center', DARK[q.who]); label(c, T(ok ? 'Ready!' : 'Raise a hand'), at(0)[0], ly + 36, 26, ok ? '#7dffae' : '#ffd257'); }
  }
}

/* ---------- each player raises a hand: that is how the camera learns who is who ----------
   The player on the left of the picture is Player 1, the one on the right is Player 2. */
let hold = 0;
function handsReady(dt) {
  if (hold < 0) { hold += dt; return false; }
  for (const p of P) {
    const q = people.find(a => a.who === p.i);
    if (!p.ok) { p.up = q?.up ? (p.up || 0) + dt : 0; if (p.up > .6) { p.ok = true; hold = 0; sfx('score'); } }
    else if (performance.now() - p.seen > 2500) { p.ok = false; p.up = 0; } // walked away: ask again
  }
  if (!P.every(p => p.ok)) return false; hold += dt; return hold > 1.4;
}
const readyText = () => {
  if (people.length < S.n && !P.every(p => p.ok)) return S.n === 2 ? T('I can see {n} of 2 players. Stand side by side and step back a little.', people.length) : T('I cannot see you yet. Step back a little.');
  const wait = P.filter(p => !p.ok); return !wait.length ? T('Everyone is ready. Here we go!') : wait.length < S.n ? T('Player {n}, raise your hand when you are ready.', wait[0].i + 1) : T(S.n === 2 ? 'Ready? Each player, raise one hand.' : 'Ready? Raise one hand.');
};

/* ---------- photo screen ---------- */
const shot = $('shot'), sc = shot.getContext('2d'); let snap = null, trial = null, counting = 0;
const GUIDE = { x: 300, y: 305, k: .68 }; // face units = (pixels - guide) * k + oval centre
const guideMap = () => new DOMMatrix([GUIDE.k, 0, 0, GUIDE.k, 128 - GUIDE.x * GUIDE.k, 135 - GUIDE.y * GUIDE.k]);
function square(src, sw, sh, flip) {
  const c = mk(600, 600), g = c.getContext('2d'), s = Math.max(600 / sw, 600 / sh); if (flip) { g.translate(600, 0); g.scale(-1, 1); }
  g.drawImage(src, (600 - sw * s) / 2, (600 - sh * s) / 2, sw * s, sh * s); return c;
}
function photoFrame() {
  sc.setTransform(1, 0, 0, 1, 0, 0); sc.fillStyle = '#1d3a7a'; sc.fillRect(0, 0, 600, 600);
  if (trial) { sc.drawImage(trial, 10, 44, 580, 580 * HEAD_H / HEAD_W); return; }
  if (camOn() && video.readyState >= 2) {
    sc.drawImage(square(feed(), ...feedSize(), true), 0, 0);
    sc.fillStyle = '#0f2250b0'; sc.beginPath(); sc.rect(0, 0, 600, 600); sc.ellipse(GUIDE.x, GUIDE.y, 84 / GUIDE.k, 100 / GUIDE.k, 0, 0, TAU, true); sc.fill();
    sc.save(); sc.setTransform(guideMap().inverse()); gear(sc, S.photoOf); sc.restore();
  } else { sc.drawImage(ART['head' + S.photoOf], 10, 44, 580, 580 * HEAD_H / HEAD_W); }
  if (counting) label(sc, String(counting), 300, 330, 220, '#ffd257');
}
function faceMap(c) { // line up the real eyes and mouth with the hat and beard
  try {
    const d = faceDet?.detect(c).detections.sort((a, b) => b.boundingBox.width - a.boundingBox.width)[0]; if (!d) return null;
    const k = d.keypoints.map(p => [p.x * c.width, p.y * c.height]), [a, b] = k[0][0] < k[1][0] ? [k[0], k[1]] : [k[1], k[0]], m = k[3];
    const ex = (a[0] + b[0]) / 2, ey = (a[1] + b[1]) / 2, eye = Math.hypot(b[0] - a[0], b[1] - a[1]), mouth = Math.hypot(m[0] - ex, m[1] - ey); if (mouth < 8) return null;
    const s = Math.min(62 / Math.max(eye, 1), 70 / mouth), rot = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return new DOMMatrix().translate(128, 112).rotate(-rot * 180 / Math.PI).scale(s).translate(-ex, -ey);
  } catch (e) { console.warn(e); return null; }
}
async function useShot(c) {
  snap = c; if (!faceDet && loading) { $('photoP').textContent = T('Turning you into Santa…'); await Promise.race([loading.catch(() => {}), new Promise(r => setTimeout(r, 12000))]); }
  if (S.mode !== 'photo') return;
  trial = makeHead(S.photoOf, c, faceMap(c) || guideMap()); $('takeRow').hidden = true; $('keepRow').hidden = false; $('photoP').textContent = T('Ho ho ho! Look at you.'); sfx('score');
}
function openPhoto(i) {
  S.photoOf = i; trial = null; counting = 0; show('photo'); $('photoT').textContent = T('Player {n}, smile!', i + 1); $('takeRow').hidden = false; $('keepRow').hidden = true; $('take').hidden = !camOn(); $('take').disabled = false;
  $('photoP').textContent = T(camOn() ? 'Hold the phone close. Fit your face between the hat and the beard.' : 'Choose a clear photo of your face, or skip to be the classic Santa.');
}
function nextPhoto() { if (S.photoOf + 1 < S.n) openPhoto(S.photoOf + 1); else S.touch ? begin() : openReady(); }
$('take').onclick = async () => {
  if (counting) return; $('take').disabled = true; for (let k = 3; k > 0; k--) { counting = k; sfx('tick'); await new Promise(r => setTimeout(r, 700)); if (S.mode !== 'photo') return; }
  counting = 0; useShot(square(feed(), ...feedSize(), true));
};
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; loadMotion().catch(() => {});
  const img = new Image(); img.onload = () => { useShot(square(img, img.naturalWidth, img.naturalHeight, false)); URL.revokeObjectURL(img.src); };
  img.onerror = () => { $('photoP').textContent = T('That photo could not be opened. Please try another one.'); }; img.src = URL.createObjectURL(f);
};
$('keep').onclick = () => { S.faces[S.photoOf] = trial; nextPhoto(); };
$('again').onclick = () => openPhoto(S.photoOf);
$('skip').onclick = () => { S.faces[S.photoOf] = null; nextPhoto(); };

/* ---------- screens ---------- */
function show(m) { S.mode = m; for (const id of ['home', 'photo', 'ready', 'results']) $(id).hidden = id !== m; $('bar').hidden = !['play', 'count', 'learn'].includes(m); $('skipLearn').hidden = m !== 'learn'; layout(); hold = 0; P.forEach(p => { p.ok = false; p.up = 0; }); }
function openReady() {
  P = [newPlayer(0), newPlayer(1)].slice(0, S.n); show('ready'); $('sideTip').hidden = S.n === 1; $('startNow').disabled = false;
  if (pose) bar(100);
  loadMotion().catch(() => { if (S.mode === 'ready') $('readyMsg').textContent = T('The motion camera could not load. Press Start now to play by touch.'); });
}
let run = 0;
async function countdown() {
  const me = ++run; S.learned = true; show('count'); resetWorld(false); music(true); try { S.lock = await navigator.wakeLock?.request('screen'); } catch {}
  for (let k = 3; k >= 0; k--) { if (me !== run) return; W.count = k; sfx(k ? 'tick' : 'score'); await new Promise(r => setTimeout(r, k ? 800 : 500)); }
  if (me === run && S.mode === 'count') { W.left = S.len; W.clouds = []; show('play'); W.houses = W.houses.filter(h => h.x < W.dist + V.w); W.nextHouse = Math.max(...W.houses.map(h => h.x)) + 360; W.nextCloud = W.dist + V.w + 300; }
}
function finish() {
  music(false); sfx('end'); const [a, b] = P; let best = 0; try { best = +localStorage.getItem('sleigh-best2-' + S.len + '-' + S.diff) || 0; } catch {}
  const top = Math.max(...P.map(p => p.score)); $('resT').textContent = !b ? T('{n} gifts delivered!', a.score) : a.score === b.score ? T('It is a tie!') : T('Player {n} wins!', a.score > b.score ? 1 : 2);
  $('podium').replaceChildren(...P.map(p => { const d = document.createElement('div'), n = document.createElement('b'), s = headOf(p.i), c = mk(HEAD_W, HEAD_H); c.getContext('2d').drawImage(s, 0, 0); n.textContent = p.score; d.append(c, n); return d; }));
  $('resP').textContent = (top > best ? T('New best score! ') : best ? T('Best score: {n}. ', best) : '') + (camOn() ? T('Raise a hand to play again.') : ''); if (top > best) try { localStorage.setItem('sleigh-best2-' + S.len + '-' + S.diff, top); } catch {}
  W.clouds = []; W.bonus = []; W.gifts = []; W.fx = []; W.nextCloud = 1e9; show('results'); hold = -2.5; S.lock?.release?.().catch?.(() => {});
}
function goHome() { run++; music(false); closeCam(); show('home'); resetWorld(true); $('msg').textContent = ''; }
for (const [id, key] of [['pickN', 'n'], ['pickT', 'len'], ['pickD', 'diff']]) $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; S[key] = +b.dataset.v; for (const q of $(id).children) q.setAttribute('aria-pressed', q === b); };
$('go').onclick = async () => {
  audio(); S.touch = false; $('go').disabled = true; $('msg').textContent = T('Please tap Allow when asked for the camera.');
  try { await openCam(); $('msg').textContent = ''; S.faces = [null, null]; loadMotion().catch(() => {}); openPhoto(0); }
  catch (e) { console.warn(e); $('msg').textContent = T(e.name === 'NotAllowedError' ? 'The camera is blocked here. Open this page in Safari or Chrome, tap Allow, then press Play again. Or play by touch.' : 'No camera was found. You can still play by touch.'); }
  $('go').disabled = false;
};
$('goTouch').onclick = () => { audio(); S.touch = true; closeCam(); S.faces = [null, null]; openPhoto(0); };
$('startNow').onclick = () => { if (!pose) S.touch = true; begin(); };
$('back1').onclick = goHome; $('quit').onclick = goHome; $('newFaces').onclick = goHome; $('replay').onclick = () => countdown();
$('skipLearn').onclick = () => countdown(); $('help').onclick = () => { $('helpBox').hidden = false; }; $('helpClose').onclick = () => { $('helpBox').hidden = true; };
$('newFaces').addEventListener('click', () => { S.learned = false; });
$('mute').onclick = () => { S.muted = !S.muted; $('mute').textContent = T(S.muted ? 'Sound on' : 'Sound off'); if (master) master.gain.value = S.muted ? 0 : .5; };

$('pickL').onclick = e => { const b = e.target.closest('button'); if (b) setLang(b.dataset.v); };
setLang(lang);

/* ---------- touch and keyboard ---------- */
const fingers = new Map();
const owner = x => S.n === 1 ? 0 : x < V.W / 2 ? 0 : 1;
const live = () => S.mode === 'play' || S.mode === 'learn';
cv.addEventListener('pointerdown', e => { if (!live()) return; const [ax, ay] = toApp(e), i = owner(ax), wx = ax / V.W * V.full - (split() && i ? V.w : 0), wy = V.top + ay / V.H * (720 - V.top), b = S.touch && BUTTONS.find(b => Math.hypot(b.x - wx, b.y - wy) < b.r + 10); try { cv.setPointerCapture(e.pointerId); } catch {} if (b) { fingers.set(e.pointerId, { i, btn: b.id }); if (b.id === 'jump') leap(i); else P[i].touchFast = true; return; } fingers.set(e.pointerId, { i, y: ay, aim: P[i].aim, t: performance.now(), moved: 0 }); });
cv.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f || f.btn || !P[f.i]) return; const d = toApp(e)[1] - f.y; f.moved = Math.max(f.moved, Math.abs(d)); if (f.moved > 8) { P[f.i].aim = clamp(f.aim + d / V.H * 720 * 1.5, HIGH, LOW); P[f.i].touchAt = performance.now(); } });
const lift = e => { const f = fingers.get(e.pointerId); fingers.delete(e.pointerId); if (f?.btn) { if (f.btn === 'fast' && P[f.i]) P[f.i].touchFast = false; return; } if (f && e.type === 'pointerup' && f.moved < 12 && performance.now() - f.t < 400) drop(f.i); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
const keys = {}; addEventListener('keydown', e => { if (!live()) return; keys[e.code] = 1; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'Space') drop(0); if (e.code === 'KeyA') leap(0); if (e.code === 'ArrowLeft') leap(S.n - 1); if (e.code === 'Enter') drop(S.n - 1); });
addEventListener('keyup', e => { delete keys[e.code]; });
function readKeys(dt) {
  if (!live()) return; const mv = (i, d) => { P[i].aim = clamp(P[i].aim + d * 520 * dt, HIGH, LOW); P[i].touchAt = performance.now(); }, two = S.n - 1; P.forEach(p => { p.keyFast = false; }); if (keys.KeyD) P[0].keyFast = true; if (keys.ArrowRight) P[two].keyFast = true;
  if (keys.KeyW) mv(0, -1); if (keys.KeyS) mv(0, 1); if (keys.ArrowUp) mv(two, -1); if (keys.ArrowDown) mv(two, 1);
}

/* ---------- sound: made by the phone, no files. "Jingle Bells" is public domain. ---------- */
let ac = null, master = null, tune = 0, beat = 0;
function audio() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); master = ac.createGain(); master.gain.value = S.muted ? 0 : .5; master.connect(ac.destination); } ac.resume?.(); }
function note(f, at, len, vol, type = 'triangle', to) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len); o.connect(g).connect(master); o.start(at); o.stop(at + len); }
function sfx(k) {
  if (!ac) return; const t = ac.currentTime;
  if (k === 'drop') note(700, t, .25, .25, 'sine', 250); if (k === 'jump') note(300, t, .3, .3, 'sine', 900); if (k === 'tick') note(660, t, .15, .3); if (k === 'hit') { note(160, t, .4, .5, 'sawtooth', 50); }
  if (k === 'score') [784, 988, 1319].forEach((f, i) => note(f, t + i * .07, .3, .25)); if (k === 'end') [523, 659, 784, 1047].forEach((f, i) => note(f, t + i * .15, .6, .3));
}
const E = 659, G = 784, C = 523, D = 587, F = 698;
const SONG = [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, .5], [E, 4], [F, 1], [F, 1], [F, 1.5], [F, .5], [F, 1], [E, 1], [E, 1], [E, .5], [E, .5], [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2],
  [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, .5], [E, 4], [F, 1], [F, 1], [F, 1.5], [F, .5], [F, 1], [E, 1], [E, 1], [E, .5], [E, .5], [G, 1], [G, 1], [F, 1], [D, 1], [C, 4]];
let timer = 0;
function music(on) {
  clearInterval(timer); if (!on || !ac) return; tune = 0; beat = ac.currentTime + .1;
  timer = setInterval(() => { if (document.hidden) { beat = ac.currentTime + .1; return; } while (beat < ac.currentTime + .4) { const [f, n] = SONG[tune++ % SONG.length], q = .29; note(f, beat, n * q + .1, .13); note(f * 2, beat, .2, .04, 'sine'); for (let k = 0; k < n; k++) note(5200, beat + k * q, .05, .03, 'square'); beat += n * q; } }, 120);
}

/* ---------- main loop ---------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = clamp((now - last) / 1000, .001, .05); last = now;
  readPeople(now); readKeys(dt); step(dt); draw();
  if (S.mode === 'photo') photoFrame();
  if (!$('helpBox').hidden) document.querySelectorAll('#helpBox canvas').forEach((c, i) => { const g = c.getContext('2d'); g.clearRect(0, 0, 260, 200); figure(g, 130, 108, 1.05, i, W.t, S.touch); });
  if (S.mode === 'ready') {
    const m = $('mirror'); drawMirror(m.getContext('2d'), 0, 0, m.width, m.height);
    if (pose) { $('readyMsg').textContent = readyText(); if (handsReady(dt)) begin(); }
  }
  if (S.mode === 'results' && camOn() && pose) { if (handsReady(dt)) countdown(); }
}
addEventListener('resize', resize); resize(); resetWorld(true); requestAnimationFrame(frame);

/* ---------- offline: on its own web address the game saves itself to the phone ---------- */
if (window.top === window && 'serviceWorker' in navigator) {
  const el = $('offline'), app1 = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone; el.hidden = false; const say = k => { offlineKey = k; el.textContent = T(k); }; say('Saving the game to this phone…');
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { say(app1 ? 'Ready to play without internet.' : 'Saved! Now tap Share or the menu, then Add to Home Screen. It will play without internet.'); })
    .catch(e => { console.warn(e); el.hidden = true; });
}
