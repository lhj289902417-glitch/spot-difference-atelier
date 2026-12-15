'use strict';
/* Spotlight Atelier — shared drawing helpers (plain Canvas 2D, no assets). */
const Util = (() => {
  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeOutBack = t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

  /* Deterministic PRNG so decorative texture is identical on every load. */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    const A = hexRgb(a), B = hexRgb(b);
    const c = A.map((v, i) => Math.round(lerp(v, B[i], t)));
    return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
  }
  function rgba(hex, alpha) {
    const c = hexRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + alpha + ')';
  }

  /* Path helpers — each begins a fresh path, caller fills/strokes. */
  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
  function ell(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
  function poly(g, pts) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
  }
  function line(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); }

  function vgrad(g, x, y, w, h, stops) {
    const gr = g.createLinearGradient(x, y, x, y + h);
    for (const s of stops) gr.addColorStop(s[0], s[1]);
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    return gr;
  }
  function rgrad(g, x, y, r0, r1, stops) {
    const gr = g.createRadialGradient(x, y, r0, x, y, r1);
    for (const s of stops) gr.addColorStop(s[0], s[1]);
    return gr;
  }

  function star(g, x, y, r, color, rot, points) {
    const n = points || 5;
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const rad = i % 2 === 0 ? r : r * 0.46;
      const a = (rot || -Math.PI / 2) + (i * Math.PI) / n;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }

  function heart(g, x, y, s, color) {
    g.beginPath();
    g.moveTo(x, y + s * 0.9);
    g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.8, y - s * 1.2, x, y - s * 0.35);
    g.bezierCurveTo(x + s * 0.8, y - s * 1.2, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }

  function cloud(g, x, y, s, color) {
    g.fillStyle = color;
    const puffs = [[0, 0, 46], [40, 7, 36], [-42, 9, 34], [8, -17, 35], [-14, -8, 30]];
    for (const p of puffs) { ell(g, x + p[0] * s, y + p[1] * s, p[2] * s, p[2] * 0.6 * s); g.fill(); }
    rr(g, x - 72 * s, y - 2 * s, 144 * s, 26 * s, 13 * s); g.fill();
  }

  function flower(g, x, y, r, petal, center) {
    g.fillStyle = petal;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      ell(g, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.58, r * 0.4, a);
      g.fill();
    }
    circ(g, x, y, r * 0.42); g.fillStyle = center; g.fill();
  }

  function leaf(g, x, y, len, wid, angle, color) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(wid, -len * 0.45, 0, -len);
    g.quadraticCurveTo(-wid, -len * 0.45, 0, 0);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.18)';
    g.lineWidth = Math.max(1.5, wid * 0.09);
    line(g, 0, -4, 0, -len + 5); g.stroke();
    g.restore();
  }

  function pine(g, x, y, h, color, snow) {
    g.fillStyle = '#5d4030';
    g.fillRect(x - h * 0.035, y - h * 0.12, h * 0.07, h * 0.12);
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const tw = h * (0.52 - i * 0.1);
      const ty = y - h * 0.08 - i * h * 0.21;
      const th = h * 0.34;
      poly(g, [[x - tw / 2, ty], [x + tw / 2, ty], [x, ty - th]]);
      g.fillStyle = i % 2 ? mix(color, '#000000', 0.12) : color;
      g.fill();
      if (snow) {
        poly(g, [[x - tw * 0.2, ty - th * 0.62], [x + tw * 0.2, ty - th * 0.62], [x, ty - th]]);
        g.fillStyle = 'rgba(255,255,255,0.85)';
        g.fill();
      }
    }
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + String(s).padStart(2, '0');
  }

  return { TAU, clamp, lerp, easeOut, easeOutBack, mulberry32, mix, rgba, rr, circ, ell, poly, line, vgrad, rgrad, star, heart, cloud, flower, leaf, pine, fmtTime };
})();
