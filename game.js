'use strict';
/* ============================================================
   NOVA HOP – ein-Finger-Arcade-Spiel
   Du bist ein Funke, der um Planeten kreist. Tippen = abspringen
   (immer in Flugrichtung / Tangente). Fang den nächsten Planeten,
   bevor der aktuelle explodiert. Schnelle Sprünge = Combo.
   ============================================================ */
(() => {
const $ = id => document.getElementById(id);
const cv = $('c'), ctx = cv.getContext('2d');
const DEBUG = location.search.includes('debug');

// ---------- Konstanten ----------
const SPEED = 520;        // Fluggeschwindigkeit (Welt-Einheiten / s)
const QUICK = 1.1;        // Sprung unter dieser Zeit (s) = Combo
const MAX_FLY = 1.5;      // länger im Leerraum = verloren
const capturePad = p => lerp(24, 8, Math.min(p.idx / 40, 1));   // Fang-Toleranz um den Orbit-Ring: am Anfang großzügig, später knapp
const STAR_R = 30;        // Einsammel-Radius für Sterne
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // Pentatonik -> klingt immer gut
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- Speicher (kaputtes localStorage darf nichts crashen) ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
};
const pad2 = n => String(n).padStart(2, '0');
function todayStr() { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
const bestKey = mode => mode === 'daily' ? 'novahop.best.' + todayStr() : 'novahop.best';

// ---------- Online-Rangliste (Supabase) ----------
// Der "publishable key" ist absichtlich öffentlich (steht in jedem Browser). Geschützt wird die Datenbank
// durch ihre Regeln: lesen nur Name+Score, schreiben nur über die Funktion submit_score (prüft Werte, behält den Bestwert).
const SB_URL = 'https://iqbunxijwbfkybdvdvhl.supabase.co';
const SB_KEY = 'sb_publishable_NjZvLT4q08bbq7h954-v7g_QigV-kq3';
const ONLINE = !DEBUG || location.search.includes('online');   // im Debug-Modus (Tests, Bot) werden keine Scores gesendet, außer mit &online
const FREE_DAY = '1970-01-01';
const dayOf = mode => mode === 'daily' ? todayStr() : FREE_DAY;
const cleanName = s => String(s || '').replace(/[^A-Za-z0-9 _.-]/g, '').trim().slice(0, 12);
const myName = () => cleanName(store.get('novahop.name', '')) || 'Anon';
function playerId() {
  let id = store.get('novahop.pid', '');
  if (!/^[0-9a-f-]{36}$/.test(id)) {
    id = (crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)));
    store.set('novahop.pid', id);
  }
  return id;
}
async function submitScore(mode, score) {
  if (!ONLINE || score <= 0) return false;
  try {
    const r = await fetch(SB_URL + '/rest/v1/rpc/submit_score', {
      method: 'POST', keepalive: true,
      headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_player: playerId(), p_name: myName(), p_mode: mode, p_day: dayOf(mode), p_score: score }),
    });
    return r.ok;
  } catch (e) { return false; }
}
async function fetchTop(mode) {
  const r = await fetch(SB_URL + '/rest/v1/scores?select=name,score&mode=eq.' + mode + '&day=eq.' + dayOf(mode) + '&order=score.desc,updated_at.asc&limit=10', { headers: { apikey: SB_KEY } });
  if (!r.ok) throw new Error('lb');
  return r.json();
}
async function fetchRank(mode, score) {   // Platz = Anzahl besserer Spieler + 1
  try {
    const r = await fetch(SB_URL + '/rest/v1/scores?select=score&mode=eq.' + mode + '&day=eq.' + dayOf(mode) + '&score=gt.' + score + '&limit=1', { headers: { apikey: SB_KEY, Prefer: 'count=exact' } });
    const n = parseInt((r.headers.get('content-range') || '').split('/')[1], 10);
    return r.ok && !isNaN(n) ? n + 1 : null;
  } catch (e) { return null; }
}

// ---------- Skins (werden mit dem höchsten je erreichten Score freigeschaltet) ----------
const SKINS = [
  { id: 'comet',   name: 'Comet',   need: 0,   hue: 200 },
  { id: 'ember',   name: 'Ember',   need: 15,  hue: 22 },
  { id: 'mint',    name: 'Mint',    need: 30,  hue: 150 },
  { id: 'violet',  name: 'Violet',  need: 50,  hue: 280 },
  { id: 'gold',    name: 'Gold',    need: 75,  hue: 48 },
  { id: 'rainbow', name: 'Rainbow', need: 100, hue: null },   // null = Regenbogen
];
// ---------- Welten (wechseln mit dem Score, ändern Hintergrundfarbe + Musik) ----------
const WORLDS = [
  { from: 0,   name: 'Dawn Drift',   hue: 215 },
  { from: 12,  name: 'Violet Reach', hue: 275 },
  { from: 28,  name: 'Ember Belt',   hue: 10,  rule: 'Meteors ahead - time your jump' },
  { from: 48,  name: 'Toxic Nebula', hue: 130 },
  { from: 75,  name: 'Deep Void',    hue: 240, rule: 'Black holes bend your jump' },
  { from: 110, name: 'Nova Core',    hue: 330, rule: 'Everything at once' },
];
// Hindernisse hängen an der Planeten-Nummer (nicht am Score), damit die Daily Challenge für alle gleich bleibt
const METEOR_FROM = 16, HOLE_FROM = 38;
const METEOR_R = 13, HOLE_R = 200, HOLE_ACC = 1100, HOLE_CORE = 20;
const worldAt = s => { let w = 0; for (let i = 0; i < WORLDS.length; i++) if (s >= WORLDS[i].from) w = i; return w; };
const topScore = () => +store.get('novahop.top', 0);
const unlockedSkins = () => SKINS.filter(s => s.need <= topScore());
let skinId = store.get('novahop.skin', 'comet'), SK = SKINS[0];
function refreshSkin() { const u = unlockedSkins(); SK = u.find(s => s.id === skinId) || u[0]; }
refreshSkin();

// ---------- Zufall mit Seed (Daily Challenge = für alle gleich) ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// ---------- Bildschirm ----------
let W = 1, H = 1, DPR = 1, K = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  K = Math.min(W / 480, H / 800);
}
addEventListener('resize', resize); resize();

// ---------- Audio (alles synthetisch, keine Dateien nötig) ----------
let AC = null, muted = store.get('novahop.mute', '0') === '1';
function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(freq, dur, type = 'sine', vol = 0.15, slide = 0) {
  if (muted || !AC || (G && G.state === 'title')) return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AC.destination);
  o.start(t); o.stop(t + dur + 0.03);
}
function noise(dur, vol) {
  if (muted || !AC || (G && G.state === 'title')) return;
  const n = Math.floor(AC.sampleRate * dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = vol;
  s.buffer = buf; s.connect(f); f.connect(g); g.connect(AC.destination); s.start();
}
const noteHz = n => 261.63 * Math.pow(2, SCALE[Math.min(n, SCALE.length - 1)] / 12);
const buzz = p => { if (G && G.state === 'title') return; if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

// Generative Hintergrundmusik: Akkorde A-moll, F, C, G (passen zu den Treffer-Tönen), Tempo steigt pro Welt
const CHORDS = [[-12, [0, 3, 7]], [-16, [0, 4, 7]], [-9, [0, 4, 7]], [-14, [0, 4, 7]]];
const ARP = [0, 1, 2, 3, 2, 1, 2, 1];
let mNext = 0, mStep = 0;
function toneAt(t, freq, dur, type, vol) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.03);
}
function music() {
  if (muted || !AC || !G || G.state !== 'play') { mNext = 0; mStep = 0; return; }
  const now = AC.currentTime;
  if (mNext < now) { mNext = now + 0.05; mStep = 0; }
  const dur = 60 / (92 + Math.min(G.world, 5) * 8) / 2;
  while (mNext < now + 0.3) {
    const bar = Math.floor(mStep / 8) % 4, st = mStep % 8, [root, ints] = CHORDS[bar];
    const semi = root + (ARP[st] === 3 ? ints[0] + 12 : ints[ARP[st]]) + 12;
    const f = 220 * Math.pow(2, semi / 12);
    toneAt(mNext, f, dur * 1.6, 'triangle', 0.035);
    if (st === 0) toneAt(mNext, 220 * Math.pow(2, root / 12), dur * 6, 'sine', 0.07);
    mNext += dur; mStep++;
  }
}
function worldSfx() { [2, 4, 5, 7].forEach((n, i) => setTimeout(() => tone(noteHz(n) * 2, 0.3, 'triangle', 0.12), i * 90)); }

// ---------- Spielwelt ----------
let G = null;          // aktuelles Spiel
let shake = 0, bgHue = 215;
const bgStars = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), z: 0.1 + Math.random() * 0.5, s: 0.6 + Math.random() * 1.6, t: Math.random() * 6 }));

function genPlanet() {
  const r = G.rng, i = G.count++;
  const d = Math.min(i / 70, 1);                       // Schwierigkeit 0..1
  const leanStep = r() * 1.8 - 0.9;
  const gap = 205 + r() * 75 + d * 45;
  const ringJit = r();
  const movRoll = r(), amp = 28 + r() * 28, f = 0.8 + r() * 0.8, ph = r() * TAU, ax = r() * Math.PI, wJit = r();
  const starRoll = r(), starOff = r() - 0.5;
  const hzRoll = r(), hzA = r(), hzB = r();
  let bx = 0, by = 0;
  if (i > 0) {
    const prev = G.lastGen;
    G.lean = clamp(G.lean + leanStep - prev.bx / 800, -1.2, 1.2);
    const ang = -Math.PI / 2 + G.lean;
    bx = clamp(prev.bx + Math.cos(ang) * gap, -170, 170);
    const dx = bx - prev.bx;
    const needDy = Math.sqrt(Math.max(0, 200 * 200 - dx * dx));   // Planeten dürfen sich nie überlappen
    by = Math.min(prev.by + Math.sin(ang) * gap, prev.by - needDy);
  }
  const moving = i >= 10 && movRoll < 0.35;
  const p = {
    idx: i, bx, by, x: bx, y: by,
    ring: lerp(62, 42, d) + ringJit * 10,
    w: lerp(1.6, 3.0, d) * (0.9 + wJit * 0.2),
    moving, amp: moving ? amp : 0, f, ph, mx: Math.cos(ax), my: Math.sin(ax),
    fuse: null, fuseMax: 1, hue: (200 + i * 23) % 360, pulse: 0, boom: false,
  };
  G.planets.push(p);
  if (i > 0 && starRoll < 0.7) {
    const prev = G.lastGen, mx = (prev.bx + bx) / 2, my = (prev.by + by) / 2;
    const dx = bx - prev.bx, dy = by - prev.by, L = Math.hypot(dx, dy) || 1;
    G.stars.push({ x: mx - dy / L * starOff * 60, y: my + dx / L * starOff * 60, got: false, ph: starRoll * 9 });
  }
  if (i >= METEOR_FROM) {
    const prev = G.lastGen, mx = (prev.bx + bx) / 2, my = (prev.by + by) / 2;
    const dx = bx - prev.bx, dy = by - prev.by, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;  // nx,ny = quer zum Flugweg
    const holes = i >= HOLE_FROM;
    if (holes && hzRoll < 0.2) {
      const off = (hzA < 0.5 ? -1 : 1) * (85 + hzB * 45);
      G.hazards.push({ type: 'hole', x: mx + nx * off, y: my + ny * off, bx: mx + nx * off, by: my + ny * off, spin: 0 });
    } else if (hzRoll < (holes ? 0.45 : 0.38)) {
      G.hazards.push({ type: 'meteor', x: mx, y: my, bx: mx, by: my, nx, ny, amp: 60 + hzB * 30, f: 1.2 + hzA, ph: hzA * TAU });
    }
  }
  G.lastGen = p;
}

function newGame(mode) {
  const seed = mode === 'daily' ? hashStr('novahop-' + todayStr()) : (Math.random() * 4294967296) >>> 0;
  G = {
    mode, rng: mulberry32(seed), planets: [], stars: [], hazards: [], parts: [], texts: [],
    count: 0, lastGen: null, lean: 0, score: 0, streak: 0, bestStreak: 0, stars_got: 0,
    time: 0, state: 'play', deadT: 0, scorePop: 0, newBest: false, hint: 1, world: 0, banner: null, unlocked: [], perfects: 0, flash: 0,
    cam: { x: 0, y: 0 }, P: null,
  };
  genPlanet();
  const p0 = G.planets[0];
  G.P = { cur: p0, last: null, a: 2.2, r: p0.ring, dir: 1, flying: false, x: 0, y: 0, vx: 0, vy: 0, flyT: 0, ignoreT: 0,
          orbitT: 0, lastOrbitT: 9, maxIdx: 0, tick: 0, dead: false, trail: [] };
  while (G.count < 9) genPlanet();
  G.P.x = p0.x + Math.cos(G.P.a) * G.P.r; G.P.y = p0.y + Math.sin(G.P.a) * G.P.r;
  G.cam.x = p0.x * 0.35; G.cam.y = G.P.y;
  shake = 0;
}

// ---------- Effekte ----------
function burst(x, y, hue, n, sp) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = sp * (0.25 + Math.random() * 0.75);
    G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.5 + Math.random() * 0.6, max: 1.1, h: hue + (Math.random() - 0.5) * 40, s: 1.5 + Math.random() * 3 });
  }
}
function floater(x, y, txt, col, size) { G.texts.push({ x, y, txt, col, size: size || 22, l: 0.9, max: 0.9 }); }

// ---------- Spiellogik ----------
function addScore(gain, x, y, hue) {
  G.score += gain; G.scorePop = 1;
  floater(x, y - 30, '+' + gain, 'hsl(' + hue + ',90%,75%)', 20 + gain * 3);
  const w = worldAt(G.score);
  if (w > G.world) {
    G.world = w;
    if (G.state === 'play') { G.banner = { t: 2.2, n: w + 1, name: WORLDS[w].name, rule: WORLDS[w].rule || '' }; worldSfx(); buzz([20, 30, 20]); }
  }
}

function launch() {
  const P = G.P; if (P.flying || P.dead) return;
  P.vx = -Math.sin(P.a) * P.dir * SPEED; P.vy = Math.cos(P.a) * P.dir * SPEED;
  P.flying = true; P.flyT = 0; P.last = P.cur; P.ignoreT = 0.25; P.lastOrbitT = P.orbitT;
  G.hint = 0;
  tone(300, 0.14, 'sine', 0.09, 2.2); buzz(8);
}

function capture(p) {
  const P = G.P, rx = P.x - p.x, ry = P.y - p.y;
  // Perfekt = der Flug zeigte (fast) genau auf die Planetenmitte (Abweichung unter ~7°)
  const aimErr = Math.acos(clamp(-(rx * P.vx + ry * P.vy) / ((Math.hypot(rx, ry) || 1) * (Math.hypot(P.vx, P.vy) || 1)), -1, 1));
  const perfect = aimErr < 0.12 && p.idx > P.maxIdx && G.state === 'play';
  P.dir = (rx * P.vy - ry * P.vx) >= 0 ? 1 : -1;    // Drehrichtung = so, dass es flüssig weiterläuft
  P.a = Math.atan2(ry, rx); P.r = Math.hypot(rx, ry);
  P.flying = false; P.cur = p; P.orbitT = 0; P.tick = 0; p.pulse = 1;
  if (p.idx > P.maxIdx) {
    P.maxIdx = p.idx;
    const quick = P.lastOrbitT < QUICK && p.idx > 1;
    G.streak = quick ? G.streak + 1 : 0;
    G.bestStreak = Math.max(G.bestStreak, G.streak);
    addScore(1 + Math.min(G.streak, 4), p.x, p.y, p.hue);
    if (G.state === 'play') { p.fuseMax = Math.max(2.0, 4.4 - G.score * 0.035); p.fuse = p.fuseMax; }
    if (G.streak >= 2) floater(p.x, p.y + 52, 'QUICK x' + G.streak, '#ffd95a', 18);
    const n = G.streak;
    tone(noteHz(n), 0.28, 'triangle', 0.2); tone(noteHz(n) * 2, 0.18, 'sine', 0.06);
    burst(p.x, p.y, p.hue, 14 + n * 3, 220 + n * 25); buzz(15);
    if (n >= 3) shake = Math.max(shake, 3);
    if (perfect) {
      G.perfects++; G.flash = 0.35; shake = Math.max(shake, 5);
      addScore(1, p.x, p.y + 22, 190);
      floater(p.x, p.y + 78, 'PERFECT', '#9ee7ff', 22);
      burst(p.x, p.y, 190, 30, 420); tone(noteHz(n + 3) * 2, 0.35, 'sine', 0.14); buzz(25);
    }
  } else {
    tone(200, 0.1, 'sine', 0.08);
  }
}

function die(why) {
  if (G.state !== 'play') return;
  const P = G.P;
  G.state = 'dying'; G.deadT = 0; P.dead = true; shake = 16;
  burst(P.x, P.y, 10, 46, 380);
  if (why === 'boom') { P.cur.boom = true; burst(P.cur.x, P.cur.y, P.cur.hue, 40, 300); }
  tone(240, 0.7, 'sawtooth', 0.16, 0.18); noise(0.45, 0.25); buzz([30, 40, 70]);
  const key = bestKey(G.mode), best = +store.get(key, 0);
  G.newBest = G.score > best;
  if (G.newBest) store.set(key, String(G.score));
  const mode = G.mode, score = G.score;            // Score online eintragen, danach Platz abfragen
  G.rankP = submitScore(mode, score).then(ok => ok ? fetchRank(mode, score) : null);
  const before = topScore();                       // Skins hängen am höchsten Score aller Modi
  if (G.score > before) {
    store.set('novahop.top', String(G.score));
    G.unlocked = SKINS.filter(s => s.need > before && s.need <= G.score);
    refreshSkin();
  }
}

// Bot: dreht in der Titelansicht im Hintergrund (und für Tests mit ?debug)
function bot(P) {
  const t = G.planets.find(p => p.idx === P.cur.idx + 1); if (!t) return;
  const tx = -Math.sin(P.a) * P.dir, ty = Math.cos(P.a) * P.dir;
  const dx = t.x - P.x, dy = t.y - P.y, L = Math.hypot(dx, dy) || 1;
  if ((tx * dx + ty * dy) / L > 0.992 && P.orbitT > 0.3) launch();
}

function updatePlayer(dt) {
  const P = G.P;
  if (!P.flying) {
    const p = P.cur;
    P.r += (p.ring - P.r) * Math.min(1, dt * 12);
    P.a += P.dir * p.w * dt;
    P.x = p.x + Math.cos(P.a) * P.r; P.y = p.y + Math.sin(P.a) * P.r;
    P.orbitT += dt;
    if (G.state === 'play' && p.fuse !== null) {
      p.fuse -= dt;
      if (p.fuse < 1.0) { P.tick -= dt; if (P.tick <= 0) { P.tick = 0.22; tone(900, 0.05, 'square', 0.04); } }
      if (p.fuse <= 0) { die('boom'); return; }
    }
    if (G.state === 'title' || (DEBUG && window.NH && window.NH.auto)) bot(P);
  } else {
    if (G.state === 'play') {
      for (const h of G.hazards) {
        if (h.type !== 'hole') continue;
        const dx = h.x - P.x, dy = h.y - P.y, d = Math.hypot(dx, dy) || 1;
        if (d < HOLE_R) { const a = HOLE_ACC * (1 - d / HOLE_R) * dt; P.vx += dx / d * a; P.vy += dy / d * a; }
      }
      const sp = Math.hypot(P.vx, P.vy) || 1; P.vx *= SPEED / sp; P.vy *= SPEED / sp;   // Tempo bleibt gleich, nur die Richtung biegt
    }
    P.x += P.vx * dt; P.y += P.vy * dt; P.flyT += dt; P.ignoreT -= dt;
    if (G.state === 'play') {
      for (const h of G.hazards) {
        const d = Math.hypot(P.x - h.x, P.y - h.y);
        if (h.type === 'meteor' && d < METEOR_R + 5) { die('hit'); return; }
        if (h.type === 'hole' && d < HOLE_CORE) { die('hole'); return; }
      }
    }
    for (const p of G.planets) {
      if (p === P.last && P.ignoreT > 0) continue;
      if (Math.hypot(P.x - p.x, P.y - p.y) <= p.ring + capturePad(p)) { capture(p); break; }
    }
    if (P.flying && P.flyT > MAX_FLY) { if (G.state === 'title') startDemo(); else die('lost'); return; }
  }
  for (const s of G.stars) {
    if (!s.got && Math.hypot(P.x - s.x, P.y - s.y) < STAR_R) {
      s.got = true; G.stars_got++;
      if (G.state === 'play') addScore(1, s.x, s.y, 50);
      burst(s.x, s.y, 50, 12, 200); tone(1200 + Math.min(G.stars_got, 8) * 60, 0.12, 'sine', 0.09, 1.5); buzz(6);
    }
  }
}

function step(dt) {
  let tdt = dt;
  if (G.state === 'dying') { tdt = dt * 0.3; G.deadT += dt; if (G.deadT > 0.6) showOver(); }
  G.time += tdt;
  for (const p of G.planets) {
    if (p.moving) { const o = Math.sin(G.time * p.f + p.ph) * p.amp; p.x = p.bx + p.mx * o; p.y = p.by + p.my * o; }
    p.pulse = Math.max(0, p.pulse - dt * 3);
  }
  for (const h of G.hazards) {
    if (h.type === 'meteor') { const o = Math.sin(G.time * h.f + h.ph) * h.amp; h.x = h.bx + h.nx * o; h.y = h.by + h.ny * o; }
    else h.spin += dt * 1.6;
  }
  if (G.state === 'play' || G.state === 'title') updatePlayer(tdt);
  if (G.state === 'dead' && G.P.cur) { /* eingefroren */ }
  const P = G.P;
  while (G.count < P.maxIdx + 9) genPlanet();
  while (G.planets.length && G.planets[0].idx < P.maxIdx - 3) G.planets.shift();
  while (G.stars.length && G.stars[0].y > P.y + 1100) G.stars.shift();
  while (G.hazards.length && G.hazards[0].by > P.y + 1100) G.hazards.shift();
  if (!P.dead) { P.trail.push({ x: P.x, y: P.y }); if (P.trail.length > 26) P.trail.shift(); }
  else if (P.trail.length) P.trail.shift();
  for (const q of G.parts) { q.x += q.vx * tdt; q.y += q.vy * tdt; q.vx *= 0.985; q.vy *= 0.985; q.l -= tdt; }
  G.parts = G.parts.filter(q => q.l > 0);
  for (const t of G.texts) { t.y -= 40 * tdt; t.l -= tdt; }
  G.texts = G.texts.filter(t => t.l > 0);
  G.scorePop = Math.max(0, G.scorePop - dt * 4);
  G.flash = Math.max(0, G.flash - dt);
  shake = Math.max(0, shake - dt * 40);
  const k = 1 - Math.exp(-dt * 5);
  if (!P.dead) { G.cam.x += (P.x * 0.35 - G.cam.x) * k; G.cam.y += (P.y - G.cam.y) * k; }
  const wd = WORLDS[G.world], hueTarget = wd.hue + (G.score - wd.from) * 1.2;
  bgHue += (((hueTarget - bgHue + 540) % 360) - 180) * Math.min(1, dt * 1.5);   // kürzester Weg auf dem Farbkreis
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
}

// ---------- Zeichnen ----------
const sx = x => (x - G.cam.x) * K + W / 2;
const sy = y => (y - G.cam.y) * K + H * 0.62;

function drawBackground() {
  const h = ((bgHue % 360) + 360) % 360;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'hsl(' + h + ',55%,7%)'); g.addColorStop(1, 'hsl(' + (h + 35) + ',60%,15%)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  for (const s of bgStars) {
    const x = (((s.x * W - G.cam.x * K * s.z) % W) + W) % W;
    const y = (((s.y * H - G.cam.y * K * s.z) % H) + H) % H;
    ctx.globalAlpha = (0.25 + s.z) * (0.7 + 0.3 * Math.sin(G.time * 2 + s.t));
    ctx.fillRect(x, y, s.s, s.s);
  }
  ctx.globalAlpha = 1;
}

function fuseColor(f) { return 'hsl(' + Math.round(lerp(0, 130, f)) + ',95%,60%)'; }

function drawPlanet(p) {
  const x = sx(p.x), y = sy(p.y), R = p.ring * K;
  if (x < -R - 40 || x > W + R + 40 || y < -R - 40 || y > H + R + 40) return;
  const P = G.P, isNext = p.idx === P.maxIdx + 1, isCur = p === P.cur;
  const body = R * 0.36 * (1 + p.pulse * 0.25);
  if (p.boom) return;
  // Orbit-Ring
  ctx.lineWidth = 1.5 * K + (isNext ? 1 : 0);
  ctx.strokeStyle = 'hsla(' + p.hue + ',80%,72%,' + (isNext ? 0.55 + 0.25 * Math.sin(G.time * 5) : 0.22) + ')';
  ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
  // Glow + Körper
  ctx.globalCompositeOperation = 'lighter';
  let g = ctx.createRadialGradient(x, y, body * 0.5, x, y, R * 0.95);
  g.addColorStop(0, 'hsla(' + p.hue + ',90%,60%,0.35)'); g.addColorStop(1, 'hsla(' + p.hue + ',90%,60%,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 0.95, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  g = ctx.createRadialGradient(x - body * 0.35, y - body * 0.4, body * 0.1, x, y, body);
  g.addColorStop(0, 'hsl(' + p.hue + ',95%,85%)'); g.addColorStop(1, 'hsl(' + p.hue + ',75%,42%)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, body, 0, TAU); ctx.fill();
  // Zündschnur
  if (isCur && p.fuse !== null && !P.dead && G.state === 'play') {
    const f = clamp(p.fuse / p.fuseMax, 0, 1), urgent = p.fuse < 1;
    ctx.lineWidth = (urgent ? 6 + 2 * Math.sin(G.time * 30) : 4) * K; ctx.lineCap = 'round';
    ctx.strokeStyle = fuseColor(f);
    ctx.beginPath(); ctx.arc(x, y, R + 9 * K, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke();
  }
}

const skinHue = i => SK.hue === null ? (G.time * 140 + i * 6) % 360 : SK.hue;

function drawHazard(h) {
  const x = sx(h.x), y = sy(h.y);
  if (y < -HOLE_R * K || y > H + HOLE_R * K) return;
  if (h.type === 'meteor') {
    // Bahn andeuten, damit man das Timing lesen kann
    ctx.setLineDash([3 * K, 7 * K]); ctx.strokeStyle = 'rgba(255,150,80,0.22)'; ctx.lineWidth = 2 * K;
    ctx.beginPath(); ctx.moveTo(sx(h.bx - h.nx * h.amp), sy(h.by - h.ny * h.amp)); ctx.lineTo(sx(h.bx + h.nx * h.amp), sy(h.by + h.ny * h.amp)); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalCompositeOperation = 'lighter';
    let g = ctx.createRadialGradient(x, y, 0, x, y, METEOR_R * 2.6 * K);
    g.addColorStop(0, 'rgba(255,140,60,0.6)'); g.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, METEOR_R * 2.6 * K, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    g = ctx.createRadialGradient(x - 4 * K, y - 4 * K, 1, x, y, METEOR_R * K);
    g.addColorStop(0, '#ffe2b0'); g.addColorStop(1, '#c4501f');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, METEOR_R * K, 0, TAU); ctx.fill();
  } else {
    ctx.setLineDash([4 * K, 9 * K]); ctx.strokeStyle = 'rgba(180,120,255,0.16)'; ctx.lineWidth = 1.5 * K;
    ctx.beginPath(); ctx.arc(x, y, HOLE_R * K, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, HOLE_CORE * K, x, y, 80 * K);
    g.addColorStop(0, 'rgba(200,120,255,0.7)'); g.addColorStop(1, 'rgba(120,60,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 80 * K, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(235,190,255,0.8)'; ctx.lineWidth = 3 * K; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const a = h.spin + i * TAU / 3; ctx.beginPath(); ctx.arc(x, y, 31 * K, a, a + 1.4); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x, y, HOLE_CORE * K, 0, TAU); ctx.fill();
  }
}

function drawPlayer() {
  const P = G.P; if (P.dead) return;
  // Schweif
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let i = 1; i < P.trail.length; i++) {
    const a = P.trail[i - 1], b = P.trail[i], t = i / P.trail.length;
    ctx.strokeStyle = 'hsla(' + skinHue(i) + ',100%,68%,' + (t * 0.6) + ')'; ctx.lineWidth = t * 7 * K;
    ctx.beginPath(); ctx.moveTo(sx(a.x), sy(a.y)); ctx.lineTo(sx(b.x), sy(b.y)); ctx.stroke();
  }
  const x = sx(P.x), y = sy(P.y);
  // Zielhilfe: kurze gestrichelte Linie in Sprungrichtung
  if (!P.flying) {
    const tx = -Math.sin(P.a) * P.dir, ty = Math.cos(P.a) * P.dir;
    ctx.setLineDash([4 * K, 8 * K]); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2 * K;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + tx * 90 * K, y + ty * 90 * K); ctx.stroke(); ctx.setLineDash([]);
  }
  const g = ctx.createRadialGradient(x, y, 0, x, y, 24 * K);
  const hh = skinHue(P.trail.length);
  g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.3, 'hsla(' + hh + ',100%,70%,0.45)'); g.addColorStop(1, 'hsla(' + hh + ',100%,70%,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 24 * K, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 5.5 * K, 0, TAU); ctx.fill();
}

function star5(x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = rot + i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath();
}

function draw() {
  if (!G) return;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawBackground();
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  for (const p of G.planets) drawPlanet(p);
  for (const h of G.hazards) drawHazard(h);
  for (const s of G.stars) {
    if (s.got) continue;
    const x = sx(s.x), y = sy(s.y); if (y < -30 || y > H + 30) continue;
    ctx.fillStyle = '#ffd95a'; ctx.shadowColor = '#ffd95a'; ctx.shadowBlur = 12;
    star5(x, y, (9 + Math.sin(G.time * 4 + s.ph) * 1.5) * K, G.time * 0.8); ctx.fill(); ctx.shadowBlur = 0;
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const q of G.parts) {
    ctx.globalAlpha = clamp(q.l / q.max, 0, 1); ctx.fillStyle = 'hsl(' + q.h + ',95%,65%)';
    ctx.beginPath(); ctx.arc(sx(q.x), sy(q.y), q.s * K, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  drawPlayer();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const t of G.texts) {
    ctx.globalAlpha = clamp(t.l / t.max * 1.5, 0, 1); ctx.fillStyle = t.col;
    ctx.font = '900 ' + Math.round(t.size * K) + 'px system-ui,sans-serif';
    ctx.fillText(t.txt, sx(t.x), sy(t.y));
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (G.flash > 0) { ctx.fillStyle = 'rgba(190,230,255,' + (G.flash * 0.4) + ')'; ctx.fillRect(0, 0, W, H); }

  // HUD
  if (G.state === 'play' || G.state === 'dying') {
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const s = 1 + G.scorePop * 0.3;
    ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.95;
    ctx.font = '900 ' + Math.round(68 * s) + 'px system-ui,sans-serif';
    ctx.shadowColor = 'rgba(140,160,255,0.8)'; ctx.shadowBlur = 20;
    ctx.fillText(String(G.score), W / 2, 100 + env_top());
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    if (G.streak >= 2) {
      ctx.fillStyle = '#ffd95a'; ctx.font = '800 22px system-ui,sans-serif';
      ctx.fillText('🔥 x' + G.streak, W / 2, 135 + env_top());
    }
    if (G.mode === 'daily') { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = '700 12px system-ui,sans-serif'; ctx.fillText('DAILY ' + todayStr(), W / 2, 22 + env_top()); }
    if (G.banner) {
      const b = G.banner, a = clamp(Math.min(b.t, 2.2 - b.t) * 2.5, 0, 1);
      ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(160,180,255,0.9)'; ctx.shadowBlur = 24;
      ctx.font = '700 16px system-ui,sans-serif'; ctx.fillText('WORLD ' + b.n, W / 2, H * 0.3 - 34);
      ctx.font = '900 ' + Math.round(Math.min(46, W / 9)) + 'px system-ui,sans-serif'; ctx.fillText(b.name.toUpperCase(), W / 2, H * 0.3 + 10);
      if (b.rule) { ctx.fillStyle = '#ffd95a'; ctx.font = '700 16px system-ui,sans-serif'; ctx.fillText(b.rule, W / 2, H * 0.3 + 44); }
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
    if (G.hint && G.state === 'play') {
      ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.55 + 0.4 * Math.sin(G.time * 5);
      ctx.font = '800 22px system-ui,sans-serif'; ctx.fillText('TAP TO JUMP', W / 2, H - 70);
      ctx.globalAlpha = 0.6; ctx.font = '600 14px system-ui,sans-serif'; ctx.fillText('jump when the dotted line points at the next planet', W / 2, H - 44);
      ctx.fillText('aim at the middle for a PERFECT bonus', W / 2, H - 24);
      ctx.globalAlpha = 1;
    }
  }
}
const env_top = () => 18;

// ---------- Menüs / Zustände ----------
const elTitle = $('title'), elOver = $('over');
function startDemo() { newGame('free'); G.state = 'title'; }
function showTitle() {
  startDemo(); elOver.classList.remove('show'); elTitle.classList.add('show');
  $('bestFree').textContent = 'Best ' + store.get(bestKey('free'), 0);
  $('bestDaily').textContent = 'Today · Best ' + store.get(bestKey('daily'), 0);
  updateSkinUI();
  const nm = store.get('novahop.name', ''); if (document.activeElement !== $('nameIn')) $('nameIn').value = nm;
}
function updateSkinUI() {
  refreshSkin();
  const nm = $('skinName'), next = SKINS.find(s => s.need > topScore());
  nm.textContent = SK.name;
  nm.style.color = SK.hue === null ? '#fff' : 'hsl(' + SK.hue + ',100%,72%)';
  nm.style.textShadow = '0 0 14px ' + (SK.hue === null ? '#b58cff' : 'hsl(' + SK.hue + ',100%,60%)');
  $('skinNext').textContent = next ? 'Next skin: ' + next.name + ' at ' + next.need + ' ⭐' : 'All skins unlocked!';
}
function cycleSkin(d) {
  const u = unlockedSkins(), i = u.indexOf(SK);
  skinId = u[(i + d + u.length) % u.length].id; store.set('novahop.skin', skinId);
  updateSkinUI(); audio(); tone(600 + u.indexOf(SK) * 80, 0.08, 'triangle', 0.08);
}
function startGame(mode) {
  audio(); elTitle.classList.remove('show'); elOver.classList.remove('show');
  newGame(mode); tone(520, 0.12, 'triangle', 0.1, 1.5);
}
function showOver() {
  if (G.state === 'dead') return;
  G.state = 'dead'; G.overAt = performance.now();
  $('goScore').textContent = G.score;
  $('goNew').hidden = !G.newBest;
  $('goWorld').textContent = 'World ' + (G.world + 1) + ' · ' + WORLDS[G.world].name;
  $('goUnlock').hidden = !G.unlocked.length;
  $('goUnlock').textContent = G.unlocked.length ? '🎉 New skin: ' + G.unlocked.map(s => s.name).join(', ') : '';
  $('goBest').textContent = (G.mode === 'daily' ? 'Daily best ' : 'Best ') + store.get(bestKey(G.mode), 0);
  elOver.classList.add('show');
  const rk = $('goRank'), g = G; rk.textContent = '';
  if (G.rankP) {
    rk.textContent = '…';
    G.rankP.then(r => { if (G === g) rk.textContent = r ? '🏆 Rank #' + r + (g.mode === 'daily' ? ' today' : ' worldwide') : ''; });
  }
}

// ---------- Rangliste anzeigen ----------
let lbMode = 'free';
const lbOpen = () => $('lb').classList.contains('show');
async function openLb(mode) {
  lbMode = mode; $('lb').classList.add('show');
  document.querySelector('[data-act=lbfree]').classList.toggle('on', mode === 'free');
  document.querySelector('[data-act=lbdaily]').classList.toggle('on', mode === 'daily');
  const ol = $('lbList'); ol.textContent = '';
  const msg = t => { ol.textContent = ''; const li = document.createElement('li'); li.className = 'msg'; li.textContent = t; ol.appendChild(li); };
  msg('Loading…');
  try {
    const rows = await fetchTop(mode);
    if (lbMode !== mode) return;
    if (!rows.length) { msg(mode === 'daily' ? 'No scores yet today - be the first!' : 'No scores yet - be the first!'); return; }
    ol.textContent = '';
    const mine = +store.get(bestKey(mode), 0), me = myName();
    for (const r of rows) {
      const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span');
      a.textContent = r.name; b.textContent = r.score;
      if (r.name === me && r.score === mine) li.className = 'me';
      li.append(a, b); ol.appendChild(li);
    }
  } catch (e) { if (lbMode === mode) msg('Could not load - are you online?'); }
}
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 1800); }

async function share() {
  const bars = Math.min(10, Math.ceil(G.score / 5));
  const txt = 'NOVA HOP ' + (G.mode === 'daily' ? '📅 Daily ' + todayStr() : '🌌') + '\n' +
    '⭐ ' + G.score + (G.bestStreak >= 2 ? '   🔥 x' + G.bestStreak : '') + (G.perfects ? '   ✨ ' + G.perfects : '') + '   🌍 ' + WORLDS[G.world].name + '\n' +
    '🟦'.repeat(bars) + '⬛'.repeat(10 - bars) + '\nCan you beat me?';
  const url = 'https://rai-hash.github.io/nova-hop/';
  if (navigator.share) { try { await navigator.share({ text: txt, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(txt + '\n' + url); toast('Copied! Paste it anywhere'); }
  catch (e) { window.prompt('Copy your result:', txt + '\n' + url); }
}

function tap() {
  audio();
  if (!G || lbOpen()) return;
  if (G.state === 'title') startGame('free');
  else if (G.state === 'play') launch();
  else if (G.state === 'dead' && performance.now() - G.overAt > 450) startGame(G.mode);
}

// ---------- Eingabe ----------
addEventListener('pointerdown', e => { if (e.target.closest('button, input')) return; e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); tap(); }, { passive: false });
$('nameIn').addEventListener('input', e => { const v = cleanName(e.target.value); store.set('novahop.name', v); });
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') { if (e.code === 'Enter') e.target.blur(); return; }   // beim Namen-Tippen kein Spiel-Shortcut
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp') { e.preventDefault(); if (!e.repeat) tap(); }
  if (e.code === 'KeyM') toggleMute();
});
document.addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b) return;
  audio(); const a = b.dataset.act;
  if (a === 'play') startGame('free');
  else if (a === 'daily') startGame('daily');
  else if (a === 'retry') startGame(G.mode);
  else if (a === 'menu') showTitle();
  else if (a === 'share') share();
  else if (a === 'lb') openLb(G && G.mode === 'daily' && G.state !== 'title' ? 'daily' : 'free');
  else if (a === 'lbfree') openLb('free');
  else if (a === 'lbdaily') openLb('daily');
  else if (a === 'lbclose') $('lb').classList.remove('show');
  else if (a === 'skinprev') cycleSkin(-1);
  else if (a === 'skinnext') cycleSkin(1);
  b.blur();
});
function toggleMute() { muted = !muted; store.set('novahop.mute', muted ? '1' : '0'); $('mute').textContent = muted ? '🔇' : '🔊'; }
$('mute').addEventListener('click', e => { e.stopPropagation(); audio(); toggleMute(); e.target.blur(); });
$('mute').textContent = muted ? '🔇' : '🔊';
$('mute').addEventListener('pointerdown', e => e.stopPropagation());

// ---------- Hauptschleife ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  step(dt); music(); draw();
  requestAnimationFrame(frame);
}
showTitle();
requestAnimationFrame(frame);

if (DEBUG) window.NH = { get G() { return G; }, tap, startGame, step, launch, auto: false };
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !['localhost', '127.0.0.1'].includes(location.hostname)) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
})();
