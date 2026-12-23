'use strict';
/* ============================================================
   NOVA HOP - Grafik
   Welten-Hintergründe (Erde -> Wolken -> Stratosphäre -> Orbit -> Mars -> ... -> Saturn),
   Schiffe und Planeten-Designs. Nur Zeichenfunktionen, kein Spielzustand.
   Stil: dunkel, ruhig, feine Details, dezenter Glow (bewusst nicht kindlich).
   ============================================================ */
window.NovaArt = (() => {
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = (v, p) => ((v % p) + p) % p;
function rnd(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const skinHue = (skin, t, i) => skin.hue === null ? (t * 140 + (i || 0) * 6) % 360 : skin.hue;

// ============================================================
// Hintergründe
// ============================================================
const R0 = rnd(2027);
const STARS = Array.from({ length: 150 }, () => ({ x: R0(), y: R0(), z: 0.08 + R0() * 0.5, s: 0.6 + R0() * 1.5, t: R0() * 6 }));
const CLOUDS = [0.12, 0.25, 0.45].map((z, li) => Array.from({ length: 6 + li * 2 }, () => ({ x: R0(), y: R0(), s: (0.8 + R0() * 1.2) * (0.6 + li * 0.35), sp: (4 + R0() * 6) * (li + 1) })));
const PLANES = [{ y: 0.22, dir: 1, sp: 14, z: 0.3, s: 1 }, { y: 0.6, dir: -1, sp: 10, z: 0.2, s: 0.75 }, { y: 0.85, dir: 1, sp: 18, z: 0.4, s: 1.25 }];
const DUST = Array.from({ length: 60 }, () => ({ x: R0(), y: R0(), z: 0.2 + R0() * 0.8, s: 0.8 + R0() * 1.6 }));
const BLOBS = Array.from({ length: 8 }, () => ({ x: R0(), y: R0(), r: 0.35 + R0() * 0.5, z: 0.03 + R0() * 0.08, h: R0() }));
const CITY = Array.from({ length: 70 }, () => ({ x: R0(), y: R0(), p: R0() * 6 }));
const BIRDS = [{ x: 0.2, y: 0.38, s: 1 }, { x: 0.27, y: 0.41, s: 0.8 }, { x: 0.74, y: 0.3, s: 0.9 }];
const CRATERS = Array.from({ length: 16 }, () => ({ a: R0() * TAU, d: Math.sqrt(R0()) * 0.85, r: 0.04 + R0() * 0.1 }));

function cloud(c, x, y, s, a, tint) {
  const offs = [[-1.1, 0.15, 0.7], [-0.45, -0.1, 0.95], [0.25, -0.18, 1.05], [0.9, 0.0, 0.85], [1.35, 0.2, 0.6]];
  for (const [ox, oy, r] of offs) {
    const R = r * 46 * s, X = x + ox * 40 * s, Y = y + oy * 30 * s;
    const g = c.createRadialGradient(X, Y - R * 0.25, 0, X, Y, R);
    g.addColorStop(0, 'rgba(' + tint + ',' + (a * 0.9) + ')'); g.addColorStop(1, 'rgba(' + tint + ',0)');
    c.fillStyle = g; c.beginPath(); c.arc(X, Y, R, 0, TAU); c.fill();
  }
}
function plane(c, x, y, s, dir, a) {   // Seitenansicht, schlichte Silhouette
  c.save(); c.translate(x, y); c.scale(dir * s, s); c.globalAlpha *= a;
  c.fillStyle = 'rgba(14,26,46,0.9)';
  c.beginPath(); c.ellipse(0, 0, 15, 2.1, 0, 0, TAU); c.fill();                       // Rumpf
  c.beginPath(); c.moveTo(-3, 0); c.lineTo(5, 0); c.lineTo(-4, 11); c.lineTo(-8, 11); c.closePath(); c.fill();   // Tragfläche
  c.beginPath(); c.moveTo(-13, 0); c.lineTo(-17, -6); c.lineTo(-13.5, -6); c.lineTo(-9, 0); c.closePath(); c.fill(); // Leitwerk
  c.beginPath(); c.ellipse(-2, 6.3, 3, 1.1, 0, 0, TAU); c.fill();                      // Triebwerk
  c.restore();
}
function contrail(c, x, y, len, dir, a) {
  const g = c.createLinearGradient(x, y, x - dir * len, y);
  g.addColorStop(0, 'rgba(255,255,255,' + 0.5 * a + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.strokeStyle = g; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - dir * 14, y); c.lineTo(x - dir * len, y); c.stroke();
}
function disc(c, x, y, r, stops) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.05, x, y, r);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function ringedPlanet(c, x, y, r, tilt, t) {
  const ring = (back) => {
    c.save(); c.translate(x, y); c.rotate(tilt);
    [[1.55, 0.09, 'rgba(215,190,140,0.55)'], [1.75, 0.07, 'rgba(190,165,120,0.45)'], [1.98, 0.1, 'rgba(160,140,105,0.35)']].forEach(([m, w, col]) => {
      c.strokeStyle = col; c.lineWidth = r * w; c.beginPath(); c.ellipse(0, 0, r * m, r * m * 0.28, 0, back ? Math.PI : 0, back ? TAU : Math.PI); c.stroke();
    });
    c.restore();
  };
  ring(true);
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  const g = c.createLinearGradient(x, y - r, x, y + r);
  ['#c9a86a', '#e0c78f', '#b58f55', '#d6b87d', '#a07a45', '#c9a86a'].forEach((col, i, a) => g.addColorStop(i / (a.length - 1), col));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  c.fillStyle = 'rgba(80,50,20,0.16)'; for (let i = -3; i <= 3; i++) c.fillRect(x - r, y + i * r * 0.26, r * 2, r * 0.07);
  const sh = c.createRadialGradient(x - r * 0.45, y - r * 0.4, r * 0.2, x, y, r * 1.15);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(8,4,0,0.8)'); c.fillStyle = sh; c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
  ring(false);
}

const SCENES = {
  earth: {
    top: '#0a1a38', bot: '#31587f', stars: 0.0,
    draw(c, e, a) {
      const gy = e.H * 0.82 + e.alt * e.K * 0.18;
      const glow = c.createRadialGradient(e.W / 2, gy, 0, e.W / 2, gy, e.H * 0.75);
      glow.addColorStop(0, 'rgba(255,170,100,' + 0.34 * a + ')'); glow.addColorStop(1, 'rgba(255,170,100,0)');
      c.fillStyle = glow; c.fillRect(0, 0, e.W, e.H);
      if (gy < e.H + 60) {
        const hill = (off, amp, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, e.H + 80);
          for (let x = 0; x <= e.W + 12; x += 12) c.lineTo(x, gy + off - Math.sin(x * 0.011 + off) * amp - Math.sin(x * 0.029 + 2) * amp * 0.4);
          c.lineTo(e.W, e.H + 80); c.closePath(); c.fill(); };
        c.globalAlpha = a; hill(-26, 20, '#0c1b30'); hill(0, 14, '#07111f');
        for (const p of CITY) {     // Lichter der Stadt
          const x = p.x * e.W, y = gy + 4 + p.y * 40; if (y > e.H) continue;
          c.fillStyle = 'rgba(255,205,130,' + (0.35 + 0.35 * Math.sin(e.t * 2 + p.p)) * a + ')'; c.fillRect(x, y, 1.6, 1.6);
        }
        c.strokeStyle = 'rgba(12,22,40,' + 0.7 * a + ')'; c.lineWidth = 1.4;
        for (const b of BIRDS) { const x = wrap(b.x * e.W + e.t * 9, e.W + 40) - 20, y = e.H * b.y + e.alt * e.K * 0.1 + Math.sin(e.t * 3 + b.x * 9) * 2, w = 6 * b.s;
          c.beginPath(); c.moveTo(x - w, y - w * 0.4); c.quadraticCurveTo(x - w * 0.4, y - w * 0.1, x, y); c.quadraticCurveTo(x + w * 0.4, y - w * 0.1, x + w, y - w * 0.4); c.stroke(); }
      }
    },
  },
  clouds: {
    top: '#12294a', bot: '#3d6a98', stars: 0.0,
    draw(c, e, a) {
      CLOUDS.forEach((layer, li) => { const z = [0.12, 0.24, 0.42][li];
        for (const k of layer) {
          const x = wrap(k.x * e.W + e.t * k.sp, e.W + 260) - 130, y = wrap(k.y * e.H + e.alt * e.K * z, e.H + 200) - 100;
          cloud(c, x, y, k.s * (0.8 + li * 0.4), (0.09 + li * 0.06) * a, '205,222,245');
        } });
      PLANES.forEach(p => {
        const span = e.W + 300, x = wrap((p.dir > 0 ? 1 : -1) * e.t * p.sp + p.y * 700, span) - 150, px = p.dir > 0 ? x : e.W - x;
        const y = wrap(p.y * e.H + e.alt * e.K * p.z, e.H + 100) - 50;
        contrail(c, px, y, 150 * p.s, p.dir, a); plane(c, px, y, p.s, p.dir, a);
      });
    },
  },
  strato: {
    top: '#060d26', bot: '#1c3f78', stars: 0.35,
    draw(c, e, a) {
      for (let i = 0; i < 4; i++) {
        const y = wrap(i * e.H * 0.34 + e.alt * e.K * (0.05 + i * 0.03), e.H * 1.4) - e.H * 0.2;
        const g = c.createLinearGradient(0, y - 40, 0, y + 40); g.addColorStop(0, 'rgba(120,170,255,0)'); g.addColorStop(0.5, 'rgba(120,170,255,' + 0.1 * a + ')'); g.addColorStop(1, 'rgba(120,170,255,0)');
        c.fillStyle = g; c.fillRect(0, y - 40, e.W, 80);
      }
      c.strokeStyle = 'rgba(210,225,255,' + 0.1 * a + ')'; c.lineWidth = 1;   // hohe Zirren
      for (let i = 0; i < 6; i++) { const y = wrap(i * e.H * 0.23 + e.alt * e.K * 0.16, e.H + 60) - 30, x = wrap(i * 173 + e.t * 3 * (1 + i * 0.2), e.W + 300) - 150;
        c.beginPath(); c.ellipse(x, y, 90 + i * 14, 2.4, -0.05, 0, TAU); c.stroke(); }
      const y = wrap(e.H * 0.3 + e.alt * e.K * 0.3, e.H + 100) - 50, x = wrap(e.t * 22, e.W + 300) - 150;
      contrail(c, x, y, 190, 1, a * 0.9); c.fillStyle = 'rgba(255,255,255,' + 0.85 * a + ')'; c.fillRect(x - 1, y - 1, 2.4, 2.4);
      const eg = c.createRadialGradient(e.W / 2, e.H * 1.55, e.H * 0.45, e.W / 2, e.H * 1.55, e.H * 0.8);
      eg.addColorStop(0, 'rgba(90,150,255,' + 0.25 * a + ')'); eg.addColorStop(1, 'rgba(90,150,255,0)'); c.fillStyle = eg; c.fillRect(0, 0, e.W, e.H);
    },
  },
  space: {
    top: '#02030a', bot: '#0a0f2c', stars: 1.0,
    draw(c, e, a) {
      const R = e.W * 1.25, cx = e.W * 0.28, cy = e.H + R * 0.78 + e.rel * e.K * 0.1;
      if (cy - R > e.H) return;
      c.globalAlpha = a;
      const atm = c.createRadialGradient(cx, cy, R * 0.97, cx, cy, R * 1.06); atm.addColorStop(0, 'rgba(110,180,255,0.7)'); atm.addColorStop(1, 'rgba(110,180,255,0)');
      c.fillStyle = atm; c.beginPath(); c.arc(cx, cy, R * 1.06, 0, TAU); c.fill();
      const g = c.createRadialGradient(cx + R * 0.4, cy - R * 0.5, R * 0.1, cx, cy, R); g.addColorStop(0, '#2a6db8'); g.addColorStop(0.7, '#10305f'); g.addColorStop(1, '#040a1c');
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
      c.fillStyle = 'rgba(255,255,255,0.07)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(cx + Math.sin(i * 2.1) * R * 0.5, cy - R * (0.88 - i * 0.04), R * 0.35, R * 0.012, 0.1 * i - 0.2, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(255,205,130,0.55)'; for (const p of CITY) { const x = cx - R * 0.8 + p.x * R * 0.9, y = cy - R * 0.97 + p.y * R * 0.14; c.fillRect(x, y, 1.4, 1.4); }
      c.restore(); c.globalAlpha = 1;
    },
  },
  mars: {
    top: '#1c0b0a', bot: '#7b3220', stars: 0.55,
    draw(c, e, a) {
      const sun = c.createRadialGradient(e.W * 0.78, e.H * 0.18, 0, e.W * 0.78, e.H * 0.18, e.W * 0.35);
      sun.addColorStop(0, 'rgba(190,215,255,' + 0.55 * a + ')'); sun.addColorStop(0.08, 'rgba(190,215,255,' + 0.25 * a + ')'); sun.addColorStop(1, 'rgba(190,215,255,0)');
      c.fillStyle = sun; c.fillRect(0, 0, e.W, e.H);
      const moon = (x, y, rx, ry, rot) => { c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a;
        const g = c.createRadialGradient(-rx * 0.3, -ry * 0.3, 1, 0, 0, rx); g.addColorStop(0, '#b6a79a'); g.addColorStop(1, '#4a3d35');
        c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.arc(rx * 0.2, ry * 0.1, rx * 0.22, 0, TAU); c.fill(); c.beginPath(); c.arc(-rx * 0.4, -ry * 0.2, rx * 0.13, 0, TAU); c.fill(); c.restore(); };
      moon(e.W * 0.25, -50 + Math.min(e.rel * e.K * 0.16, e.H * 0.5), 34, 27, 0.4 + e.t * 0.02); moon(e.W * 0.7, -260 + Math.min(e.rel * e.K * 0.12, e.H * 0.7), 15, 12, 1);
      c.fillStyle = 'rgba(240,170,120,' + 0.5 * a + ')';
      for (const d of DUST) { const x = wrap(d.x * e.W + e.t * 14 * d.z, e.W + 20) - 10, y = wrap(d.y * e.H + e.alt * e.K * 0.2 * d.z, e.H + 20) - 10; c.fillRect(x, y, d.s, d.s); }
      const haze = c.createLinearGradient(0, e.H * 0.6, 0, e.H); haze.addColorStop(0, 'rgba(210,110,70,0)'); haze.addColorStop(1, 'rgba(210,110,70,' + 0.28 * a + ')'); c.fillStyle = haze; c.fillRect(0, e.H * 0.6, e.W, e.H * 0.4);
    },
  },
  violet: {
    top: '#0c051f', bot: '#38145a', stars: 0.9,
    draw(c, e, a) {
      for (const b of BLOBS) {
        const x = wrap(b.x * e.W + e.t * 2, e.W * 1.6) - e.W * 0.3, y = wrap(b.y * e.H * 1.4 + e.alt * e.K * b.z, e.H * 1.8) - e.H * 0.4, r = b.r * e.W;
        const g = c.createRadialGradient(x, y, 0, x, y, r); const h = 265 + b.h * 70;
        g.addColorStop(0, 'hsla(' + h + ',70%,50%,' + 0.2 * a + ')'); g.addColorStop(1, 'hsla(' + h + ',70%,40%,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
      }
    },
  },
  green: {
    top: '#01110d', bot: '#0b4a3b', stars: 0.9,
    draw(c, e, a) {
      for (let k = 0; k < 3; k++) {
        const base = e.H * (0.25 + k * 0.22) + e.alt * e.K * 0.03 * (k + 1), th = 80 + k * 30;
        const g = c.createLinearGradient(0, base - th, 0, base + th); g.addColorStop(0, 'rgba(60,255,170,0)'); g.addColorStop(0.5, 'rgba(60,255,170,' + (0.2 - k * 0.04) * a + ')'); g.addColorStop(1, 'rgba(40,200,255,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(0, base + th);
        for (let x = 0; x <= e.W + 20; x += 20) c.lineTo(x, base + Math.sin(x * 0.012 + e.t * (0.5 + k * 0.2) + k * 2) * 34 + Math.sin(x * 0.03 + e.t * 0.7) * 10 - th * 0.4);
        for (let x = e.W; x >= 0; x -= 20) c.lineTo(x, base + th + Math.sin(x * 0.01 + e.t * 0.4) * 24);
        c.closePath(); c.fill();
      }
      for (const b of BLOBS.slice(0, 4)) { const x = b.x * e.W, y = wrap(b.y * e.H + e.alt * e.K * b.z, e.H * 1.4) - e.H * 0.2, r = b.r * e.W * 0.9;
        const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(40,220,170,' + 0.1 * a + ')'); g.addColorStop(1, 'rgba(40,220,170,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    },
  },
  moon: {
    top: '#04050a', bot: '#1a1e2b', stars: 1.0,
    draw(c, e, a) {
      const R = e.W * 0.62, cx = e.W * 0.74, cy = -R * 0.75 + Math.min(e.rel * e.K * 0.12, R * 1.1);
      if (cy - R > e.H) return;
      c.globalAlpha = a;
      const g = c.createRadialGradient(cx - R * 0.4, cy + R * 0.3, R * 0.1, cx, cy, R); g.addColorStop(0, '#b8bcc6'); g.addColorStop(0.7, '#6a6e7a'); g.addColorStop(1, '#23262f');
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
      c.fillStyle = 'rgba(40,44,55,0.35)'; c.beginPath(); c.ellipse(cx + R * 0.1, cy + R * 0.2, R * 0.38, R * 0.26, 0.4, 0, TAU); c.fill();
      for (const k of CRATERS) { const x = cx + Math.cos(k.a) * k.d * R, y = cy + Math.sin(k.a) * k.d * R, r = k.r * R;
        c.fillStyle = 'rgba(30,33,42,0.32)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(235,238,245,0.18)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r, 0.6, 3.5); c.stroke(); }
      const sh = c.createRadialGradient(cx - R * 0.5, cy + R * 0.45, R * 0.3, cx, cy, R * 1.1); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,10,0.75)'); c.fillStyle = sh; c.fillRect(cx - R, cy - R, R * 2, R * 2);
      c.restore();
      const ex = e.W * 0.14, ey = wrap(e.H * 0.2 + e.alt * e.K * 0.02, e.H); disc(c, ex, ey, 9, ['#bfe0ff', '#3a78c8', '#143056']);
      c.globalAlpha = 1;
    },
  },
  saturn: {
    top: '#090604', bot: '#4a3418', stars: 0.9,
    draw(c, e, a) {
      const R = e.W * 0.3, cx = e.W * 0.64, cy = -R * 1.0 + Math.min(e.rel * e.K * 0.1, R * 1.7);
      if (cy - R * 2.2 > e.H) return;
      c.globalAlpha = a; ringedPlanet(c, cx, cy, R, -0.38, e.t); c.globalAlpha = 1;
      const g = c.createRadialGradient(cx, cy, R, cx, cy, R * 2.6); g.addColorStop(0, 'rgba(255,200,120,' + 0.1 * a + ')'); g.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = g; c.fillRect(0, 0, e.W, e.H);
    },
  },
};
const SCENE_IDS = ['earth', 'clouds', 'strato', 'space', 'mars', 'violet', 'green', 'moon', 'saturn'];
const SKY = SCENE_IDS.map(id => ({ top: hex(SCENES[id].top), bot: hex(SCENES[id].bot), stars: SCENES[id].stars }));

// env = { W, H, K, alt, t, weights[], entry[] }
function drawBackground(c, e) {
  let tot = 0; for (const w of e.weights) tot += w; tot = tot || 1;
  const top = [0, 0, 0], bot = [0, 0, 0]; let stars = 0;
  e.weights.forEach((w, i) => { const f = w / tot; for (let k = 0; k < 3; k++) { top[k] += SKY[i].top[k] * f; bot[k] += SKY[i].bot[k] * f; } stars += SKY[i].stars * f; });
  const g = c.createLinearGradient(0, 0, 0, e.H);
  g.addColorStop(0, 'rgb(' + top.map(Math.round) + ')'); g.addColorStop(1, 'rgb(' + bot.map(Math.round) + ')');
  c.fillStyle = g; c.fillRect(0, 0, e.W, e.H);
  if (stars > 0.01) {
    c.fillStyle = '#fff';
    for (const s of STARS) {
      const x = wrap(s.x * e.W - 0, e.W), y = wrap(s.y * e.H + e.alt * e.K * s.z, e.H);
      c.globalAlpha = stars * (0.25 + s.z) * (0.7 + 0.3 * Math.sin(e.t * 2 + s.t)); c.fillRect(x, y, s.s, s.s);
    }
    c.globalAlpha = 1;
  }
  SCENE_IDS.forEach((id, i) => {
    const w = e.weights[i]; if (w < 0.02) return;
    c.save(); SCENES[id].draw(c, Object.assign({ rel: e.alt - (e.entry[i] || 0) }, e), w); c.restore();
  });
}


// ============================================================
// Schweife - jeder Typ sieht anders aus. pts = Bildschirmpunkte (alt -> neu), s0 = laufende Nummer des ersten Punkts
// ============================================================
const hsh = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function seg(c, pts, w, col, ox) {   // Linie durch alle Punkte, Breite/Alpha wachsen zum Schiff hin
  for (let i = 1; i < pts.length; i++) {
    const t = i / pts.length, a = pts[i - 1], b = pts[i];
    let nx = 0, ny = 0; if (ox) { const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1; nx = -dy / L * ox; ny = dx / L * ox; }
    c.strokeStyle = col(t, i); c.lineWidth = Math.max(0.2, t * w);
    c.beginPath(); c.moveTo(a.x + nx, a.y + ny); c.lineTo(b.x + nx, b.y + ny); c.stroke();
  }
}
function drawTrail(c, pts, s0, skin, t, k) {
  if (pts.length < 2) return;
  const n = pts.length, h = i => skinHue(skin, t, i);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter';
  switch (skin.trail) {
    case 'sparks': {   // Funkenflug
      seg(c, pts, 3.2 * k, tt => 'hsla(22,100%,58%,' + tt * 0.4 + ')');
      for (let i = 0; i < n; i++) { const q = hsh(s0 + i), tt = i / n; if (q < 0.45) continue;
        const a = hsh(s0 + i + 99) * TAU, d = (1 - tt) * 11 * k * hsh(s0 + i + 7);
        c.fillStyle = 'hsla(' + (22 + q * 30) + ',100%,' + (60 + q * 20) + '%,' + tt * 0.95 + ')'; c.beginPath(); c.arc(pts[i].x + Math.cos(a) * d, pts[i].y + Math.sin(a) * d, (0.6 + q * 1.4) * k, 0, TAU); c.fill(); }
      break;
    }
    case 'ribbon': {   // zwei verschlungene Bänder
      const wv = (i, ph) => Math.sin(i * 0.55 + t * 9 + ph) * 4.5 * k;
      for (const ph of [0, Math.PI]) {
        c.beginPath(); for (let i = 1; i < n; i++) { const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, o = wv(s0 + i, ph) * (i / n);
          c.strokeStyle = 'hsla(' + (150 + (ph ? 25 : 0)) + ',90%,65%,' + (i / n * 0.8) + ')'; c.lineWidth = i / n * 2.6 * k;
          c.beginPath(); c.moveTo(a.x - dy / L * wv(s0 + i - 1, ph) * ((i - 1) / n), a.y + dx / L * wv(s0 + i - 1, ph) * ((i - 1) / n)); c.lineTo(b.x - dy / L * o, b.y + dx / L * o); c.stroke(); }
      }
      break;
    }
    case 'beads': {    // Perlenkette
      seg(c, pts, 1.2 * k, tt => 'hsla(' + 280 + ',80%,70%,' + tt * 0.35 + ')');
      for (let i = 0; i < n; i++) { if ((s0 + i) % 3) continue; const tt = i / n;
        c.fillStyle = 'hsla(285,90%,75%,' + tt * 0.9 + ')'; c.beginPath(); c.arc(pts[i].x, pts[i].y, (0.8 + tt * 3.2) * k, 0, TAU); c.fill();
        c.fillStyle = 'hsla(285,100%,80%,' + tt * 0.18 + ')'; c.beginPath(); c.arc(pts[i].x, pts[i].y, (1.5 + tt * 7) * k, 0, TAU); c.fill(); }
      break;
    }
    case 'glitter': {  // Goldstaub mit Funkeln
      seg(c, pts, 2.2 * k, tt => 'hsla(46,100%,62%,' + tt * 0.35 + ')');
      for (let i = 0; i < n; i++) { const q = hsh(s0 + i * 3); if (q < 0.5) continue; const tt = i / n, tw = 0.5 + 0.5 * Math.sin(t * 14 + q * 20), r = (1 + q * 2.6) * k * tw;
        const x = pts[i].x + (hsh(s0 + i + 5) - 0.5) * 9 * k * (1 - tt), y = pts[i].y + (hsh(s0 + i + 9) - 0.5) * 9 * k * (1 - tt);
        c.strokeStyle = 'hsla(50,100%,80%,' + tt * tw + ')'; c.lineWidth = 0.8 * k; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke(); }
      break;
    }
    case 'rainbow': {  // drei Farbbänder
      for (const o of [-2.6, 0, 2.6]) seg(c, pts, 3 * k, (tt, i) => 'hsla(' + ((i * 9 + t * 140 + o * 40) % 360) + ',100%,65%,' + tt * 0.75 + ')', o * k);
      break;
    }
    case 'smoke': {    // Rauchfahne (normal gezeichnet, nicht leuchtend)
      c.globalCompositeOperation = 'source-over';
      for (let i = 0; i < n; i += 2) { const tt = i / n, q = hsh(s0 + i), r = (1.5 + (1 - tt) * 6.5) * k;
        const g = c.createRadialGradient(pts[i].x, pts[i].y, 0, pts[i].x, pts[i].y, r);
        g.addColorStop(0, 'rgba(205,212,228,' + tt * 0.55 + ')'); g.addColorStop(1, 'rgba(160,170,190,0)'); c.fillStyle = g;
        c.beginPath(); c.arc(pts[i].x + (q - 0.5) * 4 * k * (1 - tt), pts[i].y + (hsh(s0 + i + 4) - 0.5) * 4 * k * (1 - tt), r, 0, TAU); c.fill(); }
      c.globalCompositeOperation = 'lighter'; seg(c, pts.slice(n - 8), 3.5 * k, tt => 'hsla(' + h(0) + ',100%,65%,' + tt * 0.5 + ')');
      break;
    }
    case 'rings': {    // Sonar-Ringe
      seg(c, pts, 1 * k, tt => 'hsla(' + h(0) + ',90%,65%,' + tt * 0.25 + ')');
      for (let i = 0; i < n; i++) { if ((s0 + i) % 5) continue; const tt = i / n;
        c.strokeStyle = 'hsla(' + h(0) + ',100%,70%,' + tt * 0.7 + ')'; c.lineWidth = 1.2 * k; c.beginPath(); c.arc(pts[i].x, pts[i].y, (2 + (1 - tt) * 9) * k, 0, TAU); c.stroke(); }
      break;
    }
    case 'afterimage': {  // Nachbilder des Schiffs
      for (let i = 0; i < n; i++) { if ((s0 + i) % 4) continue; const tt = i / n, r = (2 + tt * 5) * k;
        c.fillStyle = 'hsla(' + h(0) + ',90%,65%,' + tt * 0.3 + ')'; c.strokeStyle = 'hsla(' + h(0) + ',100%,80%,' + tt * 0.6 + ')'; c.lineWidth = 0.7 * k;
        c.beginPath(); c.moveTo(pts[i].x, pts[i].y - r * 1.5); c.lineTo(pts[i].x + r * 0.8, pts[i].y); c.lineTo(pts[i].x, pts[i].y + r * 1.5); c.lineTo(pts[i].x - r * 0.8, pts[i].y); c.closePath(); c.fill(); c.stroke(); }
      break;
    }
    case 'plasma': {   // zuckende Doppellinie
      for (const ph of [0, 1]) { c.beginPath(); c.strokeStyle = 'hsla(' + (h(0) + (ph ? 20 : 0)) + ',100%,68%,0.75)'; c.lineWidth = 1.1 * k;
        for (let i = 0; i < n; i++) { const tt = i / n, j = (hsh(s0 + i + ph * 50) - 0.5) * 7 * k * (1 - tt); i ? c.lineTo(pts[i].x + j, pts[i].y - j * 0.6) : c.moveTo(pts[i].x + j, pts[i].y); } c.stroke(); }
      seg(c, pts, 2.4 * k, tt => 'hsla(' + h(0) + ',100%,85%,' + tt * 0.5 + ')');
      break;
    }
    default:           // streak (Comet): schlanker, weicher Strich
      seg(c, pts, 6 * k, (tt, i) => 'hsla(' + h(i) + ',100%,68%,' + tt * 0.55 + ')');
  }
  c.restore();
}

// ============================================================
// Schiffe (Vorwärts = +x, k = Größe)
// ============================================================
function drawShip(c, x, y, ang, k, skin, t, flying) {
  const h = skinHue(skin, t, 0);
  c.save(); c.translate(x, y);
  c.globalCompositeOperation = 'lighter';
  const gl = c.createRadialGradient(0, 0, 0, 0, 0, 24 * k);
  gl.addColorStop(0, 'rgba(255,255,255,0.7)'); gl.addColorStop(0.3, 'hsla(' + h + ',100%,68%,0.35)'); gl.addColorStop(1, 'hsla(' + h + ',100%,68%,0)');
  c.fillStyle = gl; c.beginPath(); c.arc(0, 0, 24 * k, 0, TAU); c.fill();
  c.globalCompositeOperation = 'source-over';
  const flame = len => {   // Abgasstrahl nach hinten (-x)
    c.globalCompositeOperation = 'lighter';
    const g = c.createLinearGradient(-8, 0, -8 - len, 0); g.addColorStop(0, 'hsla(' + h + ',100%,75%,0.95)'); g.addColorStop(1, 'hsla(' + h + ',100%,60%,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(-8, -2.1); c.lineTo(-8 - len, 0); c.lineTo(-8, 2.1); c.closePath(); c.fill();
    c.globalCompositeOperation = 'source-over';
  };
  switch (skin.shape) {
    case 'rocket': {
      c.rotate(ang); c.scale(k, k); flame((flying ? 12 : 6) + Math.sin(t * 50) * 1.4);
      const bg = c.createLinearGradient(0, -4, 0, 4); bg.addColorStop(0, '#eef2fa'); bg.addColorStop(0.5, '#8f9bb8'); bg.addColorStop(1, '#3a4460');
      c.fillStyle = 'hsl(' + h + ',78%,45%)';
      c.beginPath(); c.moveTo(-1, -3.3); c.lineTo(-9, -8.8); c.lineTo(-10, -3); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(-1, 3.3); c.lineTo(-9, 8.8); c.lineTo(-10, 3); c.closePath(); c.fill();
      c.fillStyle = bg; c.beginPath(); c.moveTo(14, 0); c.bezierCurveTo(9, -3.6, -2, -3.8, -10, -3); c.lineTo(-10, 3); c.bezierCurveTo(-2, 3.8, 9, 3.6, 14, 0); c.closePath(); c.fill();
      c.fillStyle = 'hsl(' + h + ',85%,55%)'; c.fillRect(-10, -3, 3.2, 6);
      c.fillStyle = 'rgba(16,24,44,0.9)'; c.beginPath(); c.ellipse(5, -0.2, 3, 1.05, 0, 0, TAU); c.fill();
      break;
    }
    case 'dart': {
      c.rotate(ang); c.scale(k, k); flame((flying ? 8 : 4) + Math.sin(t * 50));
      const bg = c.createLinearGradient(0, -7, 0, 7); bg.addColorStop(0, '#dfe5f2'); bg.addColorStop(1, '#4d5778');
      c.fillStyle = bg; c.beginPath(); c.moveTo(13, 0); c.lineTo(-7, -7); c.lineTo(-3, 0); c.lineTo(-7, 7); c.closePath(); c.fill();
      c.strokeStyle = 'hsl(' + h + ',100%,68%)'; c.lineWidth = 0.9; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-7, -7); c.lineTo(13, 0); c.lineTo(-7, 7); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(12, 0); c.lineTo(-3, 0); c.stroke();
      break;
    }
    case 'ufo': {
      c.scale(k, k); c.translate(0, Math.sin(t * 3) * 0.8);
      c.globalCompositeOperation = 'lighter'; const bm = c.createLinearGradient(0, 2, 0, 16); bm.addColorStop(0, 'hsla(' + h + ',100%,70%,0.28)'); bm.addColorStop(1, 'hsla(' + h + ',100%,70%,0)');
      c.fillStyle = bm; c.beginPath(); c.moveTo(-4, 2); c.lineTo(4, 2); c.lineTo(9, 16); c.lineTo(-9, 16); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over';
      const mg = c.createLinearGradient(-12, 0, 12, 0); mg.addColorStop(0, '#59627c'); mg.addColorStop(0.45, '#e9eef8'); mg.addColorStop(1, '#4a526b');
      c.fillStyle = mg; c.beginPath(); c.ellipse(0, 0.8, 12.5, 3.6, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(0, -0.5, 8.5, 1.6, 0, 0, TAU); c.fill();
      c.fillStyle = 'hsla(' + h + ',80%,75%,0.5)'; c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.5; c.beginPath(); c.ellipse(0, -1.7, 4.6, 3.4, 0, Math.PI, TAU); c.fill(); c.stroke();
      for (let i = 0; i < 5; i++) { c.fillStyle = 'hsla(' + h + ',100%,72%,' + (0.35 + 0.65 * Math.abs(Math.sin(t * 5 + i * 1.3))) + ')'; c.beginPath(); c.arc(-8 + i * 4, 2.2 + Math.cos((i - 2) * 0.5) * 0.2, 0.75, 0, TAU); c.fill(); }
      break;
    }
    case 'diamond': {
      c.scale(k, k); c.rotate(Math.sin(t * 1.3) * 0.15);
      const w = 3 + 5.5 * Math.abs(Math.cos(t * 2.2));
      c.fillStyle = 'hsl(' + h + ',80%,42%)'; c.beginPath(); c.moveTo(0, -10); c.lineTo(-w, -1.5); c.lineTo(0, 10.5); c.closePath(); c.fill();
      c.fillStyle = 'hsl(' + h + ',90%,66%)'; c.beginPath(); c.moveTo(0, -10); c.lineTo(w, -1.5); c.lineTo(0, 10.5); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.moveTo(0, -10); c.lineTo(w * 0.6, -4.5); c.lineTo(-w * 0.35, -4.5); c.closePath(); c.fill();
      c.strokeStyle = 'hsla(' + h + ',100%,88%,0.9)'; c.lineWidth = 0.7; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -10); c.lineTo(w, -1.5); c.lineTo(0, 10.5); c.lineTo(-w, -1.5); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(-w, -1.5); c.lineTo(w, -1.5); c.stroke();
      break;
    }
    default: {   // Orb - jeder Komet hat sein eigenes Gesicht
      const r = 5.5 * k, hh = 'hsl(' + h + ',100%,72%)';
      c.lineJoin = 'round';
      if (skin.id === 'ember') {            // Glutkern mit Flammenkrone
        c.fillStyle = 'hsl(' + h + ',100%,55%)'; c.beginPath();
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 4, rr = r * (i % 2 ? 1.0 : 1.55 + 0.25 * Math.sin(t * 25 + i)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        c.closePath(); c.fill(); c.fillStyle = '#ffe9c4'; c.beginPath(); c.arc(0, 0, r * 0.62, 0, TAU); c.fill();
      } else if (skin.id === 'mint') {      // Kern mit schiefem Ring (wie ein kleiner Planet)
        c.fillStyle = '#eafff4'; c.beginPath(); c.arc(0, 0, r * 0.95, 0, TAU); c.fill();
        c.strokeStyle = hh; c.lineWidth = 1.3 * k; c.save(); c.rotate(-0.45 + Math.sin(t * 1.5) * 0.15); c.beginPath(); c.ellipse(0, 0, r * 1.9, r * 0.6, 0, 0, TAU); c.stroke(); c.restore();
      } else if (skin.id === 'violet') {    // Kristall (Sechseck, dreht sich)
        c.save(); c.rotate(t * 1.4); c.fillStyle = 'hsl(' + h + ',80%,62%)'; c.beginPath();
        for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35); }
        c.closePath(); c.fill(); c.strokeStyle = '#f2e6ff'; c.lineWidth = 0.9 * k; c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 1.35, 0); c.lineTo(Math.cos(1.05) * r * 1.35, Math.sin(1.05) * r * 1.35); c.closePath(); c.fill(); c.restore();
      } else if (skin.id === 'gold') {      // Vierzack-Stern
        c.fillStyle = '#fff3c4'; c.shadowColor = hh; c.shadowBlur = 8 * k; c.beginPath();
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + Math.PI / 4 + Math.sin(t * 2) * 0.1, rr = i % 2 ? r * 0.55 : r * 1.75; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        c.closePath(); c.fill(); c.shadowBlur = 0;
        c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r * 0.5, 0, TAU); c.fill();
      } else if (skin.id === 'rainbow') {   // Kern mit Farbring, der umläuft
        c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r * 0.9, 0, TAU); c.fill(); c.lineWidth = 1.8 * k;
        for (let i = 0; i < 6; i++) { c.strokeStyle = 'hsl(' + ((t * 160 + i * 60) % 360) + ',100%,65%)'; c.beginPath(); c.arc(0, 0, r * 1.45, t * 3 + i * 1.047, t * 3 + i * 1.047 + 1.0); c.stroke(); }
      } else {                              // Comet: heller Kern, ruhiger Ring
        c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
        c.strokeStyle = 'hsla(' + h + ',100%,75%,0.8)'; c.lineWidth = 1 * k; c.beginPath(); c.arc(0, 0, r * 1.3, 0, TAU); c.stroke();
      }
    }
  }
  c.restore();
}

// ============================================================
// Planeten-Designs (b = Körperradius)
// ============================================================
function drawPlanetBody(c, x, y, b, hue, idx, theme, t) {
  const q = s => { const v = Math.sin(s * 127.1 + idx * 311.7) * 43758.5453; return v - Math.floor(v); };
  const clipCircle = () => { c.save(); c.beginPath(); c.arc(x, y, b, 0, TAU); c.clip(); };
  const shade = (a) => { const g = c.createRadialGradient(x - b * 0.45, y - b * 0.5, b * 0.2, x, y, b * 1.1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,12,' + a + ')'); c.fillStyle = g; c.fillRect(x - b, y - b, b * 2, b * 2); };
  switch (theme) {
    case 'moon': {
      clipCircle(); let g = c.createRadialGradient(x - b * 0.35, y - b * 0.4, b * 0.1, x, y, b);
      g.addColorStop(0, 'hsl(' + hue + ',10%,86%)'); g.addColorStop(1, 'hsl(' + hue + ',8%,44%)'); c.fillStyle = g; c.fillRect(x - b, y - b, b * 2, b * 2);
      for (let n = 0; n < 5; n++) { const a = q(n) * TAU, d = q(n + 9) * 0.6 * b, r = b * (0.1 + q(n + 3) * 0.15), cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d;
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = b * 0.04; c.beginPath(); c.arc(cx, cy, r, 0.7, 3.6); c.stroke(); }
      shade(0.5); c.restore(); break;
    }
    case 'terra': {
      clipCircle(); let g = c.createLinearGradient(x, y - b, x, y + b); g.addColorStop(0, '#2f78c4'); g.addColorStop(1, '#0d2c58'); c.fillStyle = g; c.fillRect(x - b, y - b, b * 2, b * 2);
      c.fillStyle = '#4c7a3e';
      for (let n = 0; n < 4; n++) { const ox = wrap(t * 3 + q(n) * b * 4, b * 4) - b * 2, oy = (q(n + 5) - 0.5) * b * 1.2;
        for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(x + ox + j * b * 0.22, y + oy + (j % 2) * b * 0.12, b * (0.2 + q(n + j) * 0.12), 0, TAU); c.fill(); } }
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (let n = 0; n < 4; n++) { const ox = wrap(t * 6 + q(n + 20) * b * 4, b * 4) - b * 2; c.beginPath(); c.ellipse(x + ox, y + (q(n + 30) - 0.5) * b * 1.5, b * 0.5, b * 0.07, 0, 0, TAU); c.fill(); }
      shade(0.7); c.restore();
      c.strokeStyle = 'rgba(130,190,255,0.55)'; c.lineWidth = b * 0.08; c.beginPath(); c.arc(x, y, b * 1.02, 0, TAU); c.stroke(); break;
    }
    case 'giant': {
      const ring = back => { c.save(); c.translate(x, y); c.rotate(-0.38); c.strokeStyle = 'hsla(' + (hue + 30) + ',55%,75%,0.75)'; c.lineWidth = b * 0.16;
        c.beginPath(); c.ellipse(0, 0, b * 1.8, b * 0.52, 0, back ? Math.PI : 0, back ? TAU : Math.PI); c.stroke(); c.restore(); };
      ring(true); clipCircle(); let g = c.createLinearGradient(x, y - b, x, y + b);
      g.addColorStop(0, 'hsl(' + hue + ',50%,70%)'); g.addColorStop(0.5, 'hsl(' + (hue + 15) + ',55%,55%)'); g.addColorStop(1, 'hsl(' + hue + ',50%,36%)'); c.fillStyle = g; c.fillRect(x - b, y - b, b * 2, b * 2);
      for (let j = -3; j <= 3; j++) { c.fillStyle = j % 2 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.13)'; c.fillRect(x - b, y + j * b * 0.28, b * 2, b * 0.1); }
      shade(0.65); c.restore(); ring(false); break;
    }
    case 'magma': {
      clipCircle(); let g = c.createRadialGradient(x - b * 0.3, y - b * 0.3, b * 0.1, x, y, b); g.addColorStop(0, '#3a1f1a'); g.addColorStop(1, '#0c0605'); c.fillStyle = g; c.fillRect(x - b, y - b, b * 2, b * 2);
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,120,40,' + (0.55 + 0.35 * Math.sin(t * 2 + idx)) + ')'; c.lineWidth = b * 0.07;
      for (let n = 0; n < 6; n++) { let a = q(n) * TAU, px = x + Math.cos(a) * b * 0.1, py = y + Math.sin(a) * b * 0.1; c.beginPath(); c.moveTo(px, py);
        for (let s = 1; s <= 3; s++) { a += (q(n * 7 + s) - 0.5) * 1.3; px += Math.cos(a) * b * 0.4; py += Math.sin(a) * b * 0.4; c.lineTo(px, py); } c.stroke(); }
      c.globalCompositeOperation = 'source-over'; c.restore();
      c.strokeStyle = 'rgba(255,110,40,0.4)'; c.lineWidth = b * 0.07; c.beginPath(); c.arc(x, y, b * 1.0, 0, TAU); c.stroke(); break;
    }
    case 'frost': {
      clipCircle(); let g = c.createRadialGradient(x - b * 0.35, y - b * 0.4, b * 0.1, x, y, b); g.addColorStop(0, '#f2fbff'); g.addColorStop(0.55, '#8ec2e6'); g.addColorStop(1, '#244f7a'); c.fillStyle = g; c.fillRect(x - b, y - b, b * 2, b * 2);
      c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = b * 0.035;
      for (let n = 0; n < 6; n++) { const a = q(n) * TAU, d = q(n + 4) * b * 0.7; c.beginPath(); c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); c.lineTo(x + Math.cos(a + 1.6) * b * 1.2, y + Math.sin(a + 1.6) * b * 1.2); c.stroke(); }
      shade(0.55); c.restore();
      c.strokeStyle = 'rgba(200,235,255,0.6)'; c.lineWidth = b * 0.06; c.beginPath(); c.arc(x, y, b * 1.0, 0, TAU); c.stroke();
      const sp = 0.5 + 0.5 * Math.sin(t * 3 + idx); c.strokeStyle = 'rgba(255,255,255,' + sp + ')'; c.lineWidth = 1; const sx = x - b * 0.35, sy = y - b * 0.4, r = b * 0.18 * (0.5 + sp);
      c.beginPath(); c.moveTo(sx - r, sy); c.lineTo(sx + r, sy); c.moveTo(sx, sy - r); c.lineTo(sx, sy + r); c.stroke(); break;
    }
    default: {   // Glow
      const g = c.createRadialGradient(x - b * 0.35, y - b * 0.4, b * 0.1, x, y, b); g.addColorStop(0, 'hsl(' + hue + ',95%,85%)'); g.addColorStop(1, 'hsl(' + hue + ',75%,42%)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, b, 0, TAU); c.fill();
    }
  }
}

return { SCENE_IDS, drawBackground, drawShip, drawTrail, drawPlanetBody, skinHue };
})();
