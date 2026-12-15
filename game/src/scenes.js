'use strict';
/*
 * Spotlight Atelier — six hand-crafted scenes, drawn procedurally with Canvas 2D.
 * Scene space is 1000 x 834 units. Each scene's draw(g, d) paints the ORIGINAL;
 * when a difference id is present in the Set `d`, that one detail is altered,
 * so the right-hand panel is the same painting with every difference applied.
 * diffs[] gives each difference a centre + radius in scene units for click
 * detection and for the gold "found" ring.
 */
const SCENE_W = 1000, SCENE_H = 834;
const { TAU, clamp, lerp, mulberry32, mix, rgba, rr, circ, ell, poly, line, vgrad, rgrad, star, heart, cloud, flower, leaf, pine } = Util;

/* ---------- small shared painters ---------- */
function jar(g, x, y, w, h, body, lid) {
  rr(g, x - w / 2, y - h, w, h, w * 0.22); g.fillStyle = body; g.fill();
  rr(g, x - w / 2 - 2, y - h - h * 0.14, w + 4, h * 0.16, 4); g.fillStyle = lid; g.fill();
  rr(g, x - w * 0.3, y - h * 0.82, w * 0.16, h * 0.55, w * 0.08);
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fill();
}
function bookRow(g, x, y, n, seed) {
  const rnd = mulberry32(seed);
  const cols = ['#b5524a', '#3e7d74', '#d9a441', '#5b6fb5', '#8a5ba6', '#c97b4a', '#4a7d4f'];
  let cx = x;
  for (let i = 0; i < n; i++) {
    const w = 20 + rnd() * 12, h = 74 + rnd() * 34;
    rr(g, cx, y - h, w, h, 3);
    g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.fillRect(cx + 3, y - h + 10, w - 6, 4);
    g.fillRect(cx + 3, y - 16, w - 6, 4);
    cx += w + 4;
  }
  return cx;
}
function cup(g, x, y, s, color) {
  poly(g, [[x - 26 * s, y - 26 * s], [x + 26 * s, y - 26 * s], [x + 19 * s, y], [x - 19 * s, y]]);
  g.fillStyle = color; g.fill();
  g.strokeStyle = color; g.lineWidth = 6 * s;
  g.beginPath(); g.arc(x + 30 * s, y - 14 * s, 11 * s, -1.2, 1.2); g.stroke();
  ell(g, x, y + 5 * s, 34 * s, 7 * s); g.fillStyle = mix(color, '#ffffff', 0.35); g.fill();
  ell(g, x, y - 26 * s, 26 * s, 6 * s); g.fillStyle = '#6b4632'; g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 4 * s; g.lineCap = 'round';
  for (const dx of [-9, 8]) {
    g.beginPath();
    g.moveTo(x + dx * s, y - 38 * s);
    g.quadraticCurveTo(x + (dx - 6) * s, y - 52 * s, x + dx * s, y - 66 * s);
    g.stroke();
  }
}
function catSitting(g, x, y, s, fur, patch) {
  g.fillStyle = fur;
  ell(g, x, y - 34 * s, 34 * s, 42 * s); g.fill();                 // body
  circ(g, x, y - 92 * s, 30 * s); g.fill();                        // head
  poly(g, [[x - 27 * s, y - 108 * s], [x - 20 * s, y - 140 * s], [x - 4 * s, y - 116 * s]]); g.fill();
  poly(g, [[x + 27 * s, y - 108 * s], [x + 20 * s, y - 140 * s], [x + 4 * s, y - 116 * s]]); g.fill();
  g.fillStyle = patch;
  poly(g, [[x - 22 * s, y - 112 * s], [x - 18 * s, y - 130 * s], [x - 9 * s, y - 114 * s]]); g.fill();
  poly(g, [[x + 22 * s, y - 112 * s], [x + 18 * s, y - 130 * s], [x + 9 * s, y - 114 * s]]); g.fill();
  ell(g, x, y - 30 * s, 19 * s, 30 * s); g.fillStyle = mix(fur, '#ffffff', 0.55); g.fill(); // chest
  g.strokeStyle = fur; g.lineWidth = 13 * s; g.lineCap = 'round'; // tail curl
  g.beginPath(); g.arc(x + 40 * s, y - 12 * s, 26 * s, Math.PI * 0.9, Math.PI * 2.05); g.stroke();
  g.strokeStyle = patch; g.lineWidth = 13 * s;
  g.beginPath(); g.arc(x + 40 * s, y - 12 * s, 26 * s, Math.PI * 1.78, Math.PI * 2.05); g.stroke();
  g.fillStyle = '#2b2233';                                          // closed happy eyes
  g.strokeStyle = '#2b2233'; g.lineWidth = 3.4 * s;
  for (const dx of [-13, 13]) {
    g.beginPath(); g.arc(x + dx * s, y - 94 * s, 6.5 * s, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
  }
  poly(g, [[x - 4 * s, y - 84 * s], [x + 4 * s, y - 84 * s], [x, y - 79 * s]]);
  g.fillStyle = '#d97b8c'; g.fill();
  g.strokeStyle = 'rgba(43,34,51,0.55)'; g.lineWidth = 2 * s;      // whiskers
  for (const sgn of [-1, 1]) for (let i = 0; i < 3; i++) {
    line(g, x + sgn * 16 * s, y - (84 - i * 5) * s, x + sgn * 38 * s, y - (88 - i * 7) * s); g.stroke();
  }
  ell(g, x - 18 * s, y - 3 * s, 13 * s, 6 * s); g.fillStyle = fur; g.fill();
  ell(g, x + 18 * s, y - 3 * s, 13 * s, 6 * s); g.fill();
}
function gull(g, x, y, s, color) {
  g.strokeStyle = color; g.lineWidth = 5 * s; g.lineCap = 'round';
  g.beginPath(); g.arc(x - 20 * s, y, 21 * s, Math.PI * 1.15, Math.PI * 1.95); g.stroke();
  g.beginPath(); g.arc(x + 20 * s, y, 21 * s, Math.PI * 1.05, Math.PI * 1.85); g.stroke();
}
function fishShape(g, x, y, s, color, dir, fin) {
  g.save(); g.translate(x, y); g.scale(dir || 1, 1);
  poly(g, [[-34 * s, 0], [-58 * s, -22 * s], [-52 * s, 0], [-58 * s, 22 * s]]);
  g.fillStyle = fin || mix(color, '#000000', 0.18); g.fill();
  ell(g, 0, 0, 42 * s, 24 * s); g.fillStyle = color; g.fill();
  poly(g, [[-6 * s, -20 * s], [16 * s, -34 * s], [20 * s, -16 * s]]);
  g.fillStyle = fin || mix(color, '#ffffff', 0.25); g.fill();
  ell(g, 8 * s, 8 * s, 24 * s, 13 * s); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fill();
  circ(g, 26 * s, -6 * s, 5.5 * s); g.fillStyle = '#ffffff'; g.fill();
  circ(g, 27.5 * s, -6 * s, 3 * s); g.fillStyle = '#22303a'; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3 * s;
  g.beginPath(); g.arc(12 * s, 0, 17 * s, -1.1, 1.1); g.stroke();
  g.restore();
}
function lanternRound(g, x, y, r, color, glow) {
  if (glow) { circ(g, x, y, r * 2.1); g.fillStyle = rgrad(g, x, y, r * 0.4, r * 2.1, [[0, rgba('#ffd98a', 0.5)], [1, rgba('#ffd98a', 0)]]); g.fill(); }
  ell(g, x, y, r, r * 0.86); g.fillStyle = color; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2.5;
  for (const t of [-0.62, -0.3, 0, 0.3, 0.62]) {
    g.beginPath(); g.ellipse(x, y, Math.abs(r * Math.cos(t * 1.9)) + 2, r * 0.86, 0, 0, TAU); g.stroke();
  }
  rr(g, x - r * 0.34, y - r * 0.98, r * 0.68, r * 0.2, 3); g.fillStyle = '#8a5a2b'; g.fill();
  rr(g, x - r * 0.34, y + r * 0.8, r * 0.68, r * 0.2, 3); g.fill();
  g.strokeStyle = '#c94f4f'; g.lineWidth = 3.5; g.lineCap = 'round';
  for (let i = -2; i <= 2; i++) { line(g, x + i * r * 0.14, y + r * 0.98, x + i * r * 0.14, y + r * 1.42); g.stroke(); }
}
function crateBox(g, x, y, w, h, wood) {
  rr(g, x, y, w, h, 5); g.fillStyle = wood; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 4;
  rr(g, x + 3, y + 3, w - 6, h - 6, 4); g.stroke();
  line(g, x + 4, y + h / 2, x + w - 4, y + h / 2); g.stroke();
  line(g, x + 6, y + 6, x + w - 6, y + h - 6); g.stroke();
  line(g, x + w - 6, y + 6, x + 6, y + h - 6); g.stroke();
}

/* ================= Scene 1 — Cozy Café ================= */
function drawCafe(g, d) {
  vgrad(g, 0, 0, SCENE_W, 640, [[0, '#f6e3c8'], [1, '#eed3ae']]);           // wall
  g.fillStyle = '#3e7d74'; g.fillRect(0, 560, SCENE_W, 92);                  // wainscot
  g.fillStyle = '#356a62'; g.fillRect(0, 560, SCENE_W, 10);
  for (let x = 30; x < SCENE_W; x += 92) { g.fillStyle = 'rgba(255,255,255,0.09)'; g.fillRect(x, 584, 58, 52); }
  vgrad(g, 0, 652, SCENE_W, 182, [[0, '#a9714b'], [1, '#8a5836']]);          // floor
  g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 3;
  for (let i = 0; i < 6; i++) { line(g, 0, 682 + i * 30, SCENE_W, 682 + i * 30); g.stroke(); }
  for (let x = 60; x < SCENE_W; x += 170) { line(g, x, 652, x - 40, 834); g.stroke(); }
  ell(g, 520, 772, 330, 52); g.fillStyle = '#b5524a'; g.fill();              // rug
  ell(g, 520, 772, 290, 40); g.fillStyle = '#c96a5e'; g.fill();
  ell(g, 520, 772, 220, 28); g.fillStyle = '#e0a458'; g.fill();

  /* window with street view */
  const wx = 62, wy = 118, ww = 288, wh = 352;
  rr(g, wx - 12, wy - 12, ww + 24, wh + 24, 16); g.fillStyle = '#7a4b2d'; g.fill();
  g.save(); rr(g, wx, wy, ww, wh, 8); g.clip();
  vgrad(g, wx, wy, ww, wh, [[0, '#a8d8ea'], [0.65, '#d9f0e8'], [1, '#fdeed3']]);
  circ(g, wx + 228, wy + 66, 34); g.fillStyle = '#ffd66e'; g.fill();
  circ(g, wx + 228, wy + 66, 48); g.fillStyle = rgba('#ffd66e', 0.3); g.fill();
  cloud(g, wx + 82, wy + 62, 0.62, 'rgba(255,255,255,0.95)');
  cloud(g, wx + 196, wy + 118, 0.45, 'rgba(255,255,255,0.85)');
  const rndB = mulberry32(41);
  let bx = wx - 6;
  while (bx < wx + ww) {
    const bw = 44 + rndB() * 40, bh = 110 + rndB() * 130;
    g.fillStyle = ['#c98d6b', '#b5a48c', '#a3b8a5', '#c4a3b5'][Math.floor(rndB() * 4)];
    g.fillRect(bx, wy + wh - bh, bw, bh);
    g.fillStyle = 'rgba(255,244,200,0.9)';
    for (let wyy = wy + wh - bh + 16; wyy < wy + wh - 18; wyy += 30)
      for (let wxx = bx + 8; wxx < bx + bw - 12; wxx += 22) if (rndB() > 0.35) g.fillRect(wxx, wyy, 12, 16);
    bx += bw + 5;
  }
  g.restore();
  g.fillStyle = '#7a4b2d';
  g.fillRect(wx + ww / 2 - 6, wy, 12, wh);
  g.fillRect(wx, wy + wh * 0.42, ww, 10);
  /* curtains */
  for (const sgn of [0, 1]) {
    const cx0 = sgn ? wx + ww - 52 : wx;
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? '#c9604f' : '#d9755f';
      const cx = cx0 + i * 13;
      g.beginPath();
      g.moveTo(cx, wy - 4);
      g.quadraticCurveTo(cx + 12, wy + wh * 0.5, cx + 4, wy + wh * 0.78);
      g.lineTo(cx + 15, wy + wh * 0.78);
      g.quadraticCurveTo(cx + 20, wy + wh * 0.5, cx + 13, wy - 4);
      g.closePath(); g.fill();
    }
    rr(g, cx0 - 3, wy + wh * 0.74, 58, 13, 6); g.fillStyle = '#e0a458'; g.fill();
  }
  rr(g, wx - 22, wy + wh + 8, ww + 44, 20, 7); g.fillStyle = '#8a5836'; g.fill(); // sill
  if (!d.has('cat')) catSitting(g, 208, wy + wh + 10, 0.92, '#e8975a', '#c96a3a');
  jar(g, 316, wy + wh + 8, 34, 52, '#7fb5a8', '#5d8a7d');

  /* menu board */
  const mx = 664, my = 104, mw = 278, mh = 196;
  rr(g, mx - 10, my - 10, mw + 20, mh + 20, 12); g.fillStyle = '#6e452a'; g.fill();
  rr(g, mx, my, mw, mh, 6); g.fillStyle = '#2f3a3a'; g.fill();
  g.fillStyle = '#f3e5c3'; g.font = '700 34px Georgia, serif'; g.textAlign = 'center';
  g.fillText('MENU', mx + mw / 2, my + 46);
  g.strokeStyle = '#e0a458'; g.lineWidth = 3;
  line(g, mx + 36, my + 62, mx + mw - 36, my + 62); g.stroke();
  const items = [['Latte', '4.5'], ['Cappuccino', '5.0'], ['Berry Tart', '6.0'], ['Honey Toast', '5.5']];
  g.font = '24px Georgia, serif';
  items.forEach((it, i) => {
    const iy = my + 100 + i * 27;
    g.textAlign = 'left'; g.fillStyle = '#e9e2cf'; g.fillText(it[0], mx + 30, iy);
    g.textAlign = 'right'; g.fillStyle = '#ffd98a'; g.fillText(it[1], mx + mw - 30, iy);
    g.fillStyle = 'rgba(233,226,207,0.4)';
    for (let dx = mx + 168; dx < mx + mw - 74; dx += 12) { circ(g, dx, iy - 5, 2); g.fill(); }
  });
  star(g, mx + mw - 40, my + 38, 15, '#ffd66e');

  /* clock */
  const ckx = 502, cky = 252;
  circ(g, ckx, cky + 5, 66); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fill();
  circ(g, ckx, cky, 66); g.fillStyle = '#7a4b2d'; g.fill();
  circ(g, ckx, cky, 55); g.fillStyle = '#fdf6e3'; g.fill();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    circ(g, ckx + Math.sin(a) * 45, cky - Math.cos(a) * 45, i % 3 === 0 ? 4.6 : 2.6);
    g.fillStyle = '#5d4030'; g.fill();
  }
  const hourA = d.has('clock') ? (4.58 / 12) * TAU : (10.17 / 12) * TAU;
  const minA = d.has('clock') ? (35 / 60) * TAU : (10 / 60) * TAU;
  g.strokeStyle = '#2b2233'; g.lineCap = 'round';
  g.lineWidth = 8; line(g, ckx, cky, ckx + Math.sin(hourA) * 30, cky - Math.cos(hourA) * 30); g.stroke();
  g.lineWidth = 5.5; line(g, ckx, cky, ckx + Math.sin(minA) * 44, cky - Math.cos(minA) * 44); g.stroke();
  circ(g, ckx, cky, 6); g.fillStyle = '#c94f4f'; g.fill();

  /* shelf with jars + books */
  rr(g, 396, 392, 220, 14, 5); g.fillStyle = '#8a5836'; g.fill();
  jar(g, 432, 392, 40, 66, '#e0a458', '#a9714b');
  jar(g, 482, 392, 34, 54, '#b5524a', '#7a4b2d');
  jar(g, 526, 392, 30, 46, '#7fb5a8', '#5d8a7d');
  bookRow(g, 552, 392, 3, 7);
  /* little framed pictures */
  for (const [fx, fy, c1] of [[402, 452, '#a8d8ea'], [478, 452, '#f2c6c2']]) {
    rr(g, fx, fy, 62, 76, 5); g.fillStyle = '#7a4b2d'; g.fill();
    rr(g, fx + 7, fy + 7, 48, 62, 3); g.fillStyle = c1; g.fill();
    circ(g, fx + 31, fy + 30, 11); g.fillStyle = '#ffd66e'; g.fill();
    poly(g, [[fx + 7, fy + 69], [fx + 28, fy + 42], [fx + 42, fy + 58], [fx + 55, fy + 69]]);
    g.fillStyle = '#5d8a5a'; g.fill();
  }

  /* hanging lamps */
  for (const lx of [168, 502, 836]) {
    const mid = lx === 502;
    g.strokeStyle = '#4a3548'; g.lineWidth = 4;
    line(g, lx, 0, lx, 62); g.stroke();
    circ(g, lx, 118, 74);
    g.fillStyle = rgrad(g, lx, 118, 8, 74, [[0, rgba('#ffe6a8', 0.55)], [1, rgba('#ffe6a8', 0)]]); g.fill();
    poly(g, [[lx - 52, 108], [lx + 52, 108], [lx + 24, 58], [lx - 24, 58]]);
    g.fillStyle = mid && d.has('lamp') ? '#2f8f83' : '#e0a458'; g.fill();
    poly(g, [[lx - 52, 108], [lx + 52, 108], [lx + 44, 94], [lx - 44, 94]]);
    g.fillStyle = 'rgba(0,0,0,0.16)'; g.fill();
    circ(g, lx, 112, 13); g.fillStyle = '#fff3c4'; g.fill();
  }

  /* bunting */
  g.strokeStyle = 'rgba(90,60,40,0.6)'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(368, 128); g.quadraticCurveTo(502, 176, 648, 124); g.stroke();
  const buntCols = ['#c9604f', '#e0a458', '#3e7d74', '#5b6fb5', '#d9755f', '#8a5ba6', '#c9604f'];
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7;
    const px = lerp(lerp(368, 502, t), lerp(502, 648, t), t);
    const py = lerp(lerp(128, 176, t), lerp(176, 124, t), t);
    poly(g, [[px - 15, py], [px + 15, py], [px, py + 32]]);
    g.fillStyle = buntCols[i]; g.fill();
  }

  /* main table with cake stand */
  ell(g, 520, 700, 268, 26); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fill();
  g.fillStyle = '#6e452a';
  poly(g, [[332, 640], [360, 640], [372, 726], [344, 726]]); g.fill();
  poly(g, [[680, 640], [708, 640], [696, 726], [668, 726]]); g.fill();
  rr(g, 286, 612, 468, 34, 12); g.fillStyle = '#96603a'; g.fill();
  rr(g, 286, 612, 468, 12, 6); g.fillStyle = '#b07a4c'; g.fill();
  rr(g, 372, 596, 296, 20, 9); g.fillStyle = '#fdf6e3'; g.fill();           // table runner
  /* cake stand */
  g.fillStyle = '#cfd8dc';
  poly(g, [[512, 596], [528, 596], [536, 552], [504, 552]]); g.fill();
  ell(g, 520, 598, 42, 8); g.fill();
  ell(g, 520, 550, 108, 17); g.fillStyle = '#e8eef0'; g.fill();
  ell(g, 520, 545, 108, 17); g.fillStyle = '#f7fbfc'; g.fill();
  const cupcake = (x, y, frosting) => {
    poly(g, [[x - 24, y], [x + 24, y], [x + 17, y + 30], [x - 17, y + 30]]);
    g.fillStyle = '#c97b4a'; g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2.5;
    for (const dx of [-12, 0, 12]) { line(g, x + dx, y + 3, x + dx * 0.7, y + 27); g.stroke(); }
    circ(g, x - 14, y - 4, 15); g.fillStyle = frosting; g.fill();
    circ(g, x + 14, y - 4, 15); g.fill();
    circ(g, x, y - 16, 16); g.fill();
    circ(g, x, y - 34, 7); g.fillStyle = '#c22f4e'; g.fill();
    circ(g, x - 2.5, y - 36.5, 2.4); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fill();
  };
  cupcake(452, 512, '#f2a7bb');
  cupcake(520, 500, '#fdf0d5');
  if (!d.has('cupcake')) cupcake(588, 512, '#a8d8ea');
  cup(g, 356, 606, 1.05, '#b5524a');
  cup(g, 690, 606, 1.05, '#3e7d74');
  /* teapot */
  ell(g, 636, 578, 34, 27); g.fillStyle = '#5b6fb5'; g.fill();
  poly(g, [[606, 566], [584, 548], [602, 584]]); g.fill();
  g.strokeStyle = '#5b6fb5'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.arc(672, 576, 17, -1.15, 1.15); g.stroke();
  circ(g, 636, 549, 8); g.fillStyle = '#43538c'; g.fill();
  ell(g, 636, 556, 20, 6); g.fillStyle = '#7c8fc4'; g.fill();

  /* side table + chair (left) */
  g.strokeStyle = '#6e452a'; g.lineWidth = 9; g.lineCap = 'round';
  line(g, 96, 612, 88, 716); g.stroke();
  line(g, 196, 612, 204, 716); g.stroke();
  rr(g, 74, 596, 144, 18, 8); g.fillStyle = '#96603a'; g.fill();
  cup(g, 118, 594, 0.9, '#e0a458');
  rr(g, 152, 578, 52, 16, 3); g.fillStyle = '#5b6fb5'; g.fill();
  rr(g, 156, 564, 46, 15, 3); g.fillStyle = '#b5524a'; g.fill();
  g.strokeStyle = '#7a4b2d'; g.lineWidth = 8;
  line(g, 238, 640, 238, 730); g.stroke();
  line(g, 238, 640, 238, 556); g.stroke();
  rr(g, 222, 636, 64, 12, 5); g.fillStyle = '#96603a'; g.fill();
  rr(g, 226, 556, 12, 84, 5); g.fillStyle = '#8a5836'; g.fill();
  rr(g, 226, 574, 44, 10, 5); g.fill();
  rr(g, 226, 600, 44, 10, 5); g.fill();

  /* potted plant (right) */
  ell(g, 878, 726, 74, 14); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fill();
  poly(g, [[828, 648], [928, 648], [912, 724], [844, 724]]);
  g.fillStyle = '#b5524a'; g.fill();
  rr(g, 820, 632, 116, 24, 8); g.fillStyle = '#c9604f'; g.fill();
  const leafCols = ['#3e7d4f', '#4c9459', '#35704a', '#57a866'];
  const rndL = mulberry32(9);
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI / 2 + (i - 5) * 0.27 + (rndL() - 0.5) * 0.12;
    leaf(g, 878, 640, 128 + rndL() * 66, 24 + rndL() * 10, a, leafCols[i % 4]);
  }
  if (!d.has('flowers')) {
    flower(g, 828, 540, 21, '#f2a7bb', '#ffd66e');
    flower(g, 880, 498, 24, '#e87a9a', '#fff3c4');
    flower(g, 928, 552, 20, '#f2a7bb', '#ffd66e');
    flower(g, 852, 588, 17, '#fdf0d5', '#e0a458');
    flower(g, 912, 600, 17, '#e87a9a', '#ffd66e');
  }
}

/* ================= Scene 2 — Harbor at Dusk ================= */
function drawHarbor(g, d) {
  vgrad(g, 0, 0, SCENE_W, 520, [[0, '#3b3f6e'], [0.45, '#8a5a7d'], [0.78, '#e07a5f'], [1, '#f2a65a']]);
  const rndS = mulberry32(23);
  for (let i = 0; i < 70; i++) {
    const sx = rndS() * SCENE_W, sy = rndS() * 240;
    circ(g, sx, sy, 1.4 + rndS() * 1.8);
    g.fillStyle = 'rgba(255,255,255,' + (0.35 + rndS() * 0.6) * (1 - sy / 300) + ')'; g.fill();
  }
  circ(g, 332, 452, 96); g.fillStyle = rgba('#ffb35c', 0.35); g.fill();
  circ(g, 332, 452, 66); g.fillStyle = '#ffd98a'; g.fill();
  circ(g, 332, 452, 54); g.fillStyle = '#ffe9b0'; g.fill();
  cloud(g, 150, 150, 0.9, 'rgba(70,52,96,0.85)');
  cloud(g, 560, 104, 0.75, 'rgba(84,60,104,0.8)');
  cloud(g, 770, 196, 0.62, 'rgba(120,74,104,0.75)');
  cloud(g, 300, 262, 0.7, 'rgba(190,106,110,0.65)');
  cloud(g, 640, 320, 0.55, 'rgba(224,122,95,0.55)');
  gull(g, 452, 196, 0.8, '#2e2a4a');
  gull(g, 540, 150, 0.62, '#2e2a4a');
  gull(g, 668, 232, 0.7, '#3a3358');
  if (d.has('gull')) gull(g, 178, 268, 1.25, '#241f3e');

  /* far headland */
  poly(g, [[0, 512], [120, 448], [268, 492], [420, 516], [0, 540]]);
  g.fillStyle = '#4a4066'; g.fill();
  poly(g, [[1000, 520], [1000, 452], [910, 486], [800, 516]]);
  g.fillStyle = '#443a5e'; g.fill();

  /* sea */
  vgrad(g, 0, 512, SCENE_W, 322, [[0, '#e88a5f'], [0.18, '#9a5f7d'], [0.55, '#4a4a7d'], [1, '#2e3560']]);
  const rndW = mulberry32(31);
  for (let i = 0; i < 90; i++) {
    const wy = 528 + rndW() * 290;
    const spread = 30 + (wy - 512) * 0.55;
    const wx = 332 + (rndW() - 0.5) * 2 * spread;
    const wl = 14 + rndW() * 42;
    g.strokeStyle = 'rgba(255,205,130,' + (0.25 + rndW() * 0.5) + ')';
    g.lineWidth = 3 + rndW() * 2.5; g.lineCap = 'round';
    line(g, wx - wl / 2, wy, wx + wl / 2, wy); g.stroke();
  }
  for (let i = 0; i < 46; i++) {
    const wx = rndW() * SCENE_W, wy = 540 + rndW() * 280;
    g.strokeStyle = 'rgba(200,215,255,' + (0.12 + rndW() * 0.22) + ')';
    g.lineWidth = 3; g.lineCap = 'round';
    line(g, wx, wy, wx + 18 + rndW() * 30, wy); g.stroke();
  }

  /* lighthouse on rocks */
  poly(g, [[756, 600], [806, 540], [884, 528], [952, 572], [986, 628], [900, 652], [790, 644]]);
  g.fillStyle = '#3a3350'; g.fill();
  poly(g, [[806, 540], [884, 528], [920, 566], [836, 578]]);
  g.fillStyle = '#4c4470'; g.fill();
  const lhX = 852, lhTop = 268, lhBot = 548;
  const stripeA = d.has('lighthouse') ? '#3a6fb5' : '#c94f4f';
  for (let i = 0; i < 5; i++) {
    const y0 = lhTop + i * ((lhBot - lhTop) / 5), y1 = lhTop + (i + 1) * ((lhBot - lhTop) / 5);
    const w0 = lerp(38, 56, i / 5), w1 = lerp(38, 56, (i + 1) / 5);
    poly(g, [[lhX - w0, y0], [lhX + w0, y0], [lhX + w1, y1], [lhX - w1, y1]]);
    g.fillStyle = i % 2 ? '#fdf6e3' : stripeA; g.fill();
  }
  rr(g, lhX - 15, 452, 30, 44, 12); g.fillStyle = '#2e2a4a'; g.fill();
  circ(g, lhX, 466, 7); g.fillStyle = '#ffd98a'; g.fill();
  rr(g, lhX - 52, lhTop - 18, 104, 20, 6); g.fillStyle = '#2e2a4a'; g.fill();
  rr(g, lhX - 30, lhTop - 66, 60, 50, 6); g.fillStyle = '#ffe9a8'; g.fill();
  g.strokeStyle = '#2e2a4a'; g.lineWidth = 5;
  rr(g, lhX - 30, lhTop - 66, 60, 50, 6); g.stroke();
  line(g, lhX, lhTop - 66, lhX, lhTop - 16); g.stroke();
  poly(g, [[lhX - 42, lhTop - 64], [lhX + 42, lhTop - 64], [lhX, lhTop - 112]]);
  g.fillStyle = '#2e2a4a'; g.fill();
  circ(g, lhX, lhTop - 41, 15); g.fillStyle = '#fff7d6'; g.fill();
  poly(g, [[lhX - 26, lhTop - 52], [lhX - 330, lhTop + 6], [lhX - 330, lhTop + 96], [lhX - 26, lhTop - 28]]);
  g.fillStyle = rgba('#ffe9a8', 0.16); g.fill();

  /* sailboat */
  const sbx = 298, sby = 618;
  ell(g, sbx, sby + 44, 128, 15); g.fillStyle = 'rgba(20,18,48,0.35)'; g.fill();
  g.strokeStyle = '#4a3548'; g.lineWidth = 7; g.lineCap = 'round';
  line(g, sbx, sby - 236, sbx, sby + 6); g.stroke();
  poly(g, [[sbx + 8, sby - 228], [sbx + 8, sby - 18], [sbx + 104, sby - 18]]);
  g.fillStyle = '#fdf6e3'; g.fill();
  if (d.has('sail')) {
    poly(g, [[sbx + 8, sby - 140], [sbx + 8, sby - 88], [sbx + 62, sby - 88], [sbx + 40, sby - 140]]);
    g.fillStyle = '#c94f4f'; g.fill();
  }
  poly(g, [[sbx - 8, sby - 208], [sbx - 8, sby - 18], [sbx - 78, sby - 18]]);
  g.fillStyle = '#f2dfba'; g.fill();
  poly(g, [[sbx, sby - 236], [sbx + 40, sby - 224], [sbx, sby - 210]]);
  g.fillStyle = '#e0a458'; g.fill();
  poly(g, [[sbx - 112, sby], [sbx + 118, sby], [sbx + 84, sby + 42], [sbx - 76, sby + 42]]);
  g.fillStyle = '#7a4b2d'; g.fill();
  poly(g, [[sbx - 112, sby], [sbx + 118, sby], [sbx + 108, sby + 14], [sbx - 102, sby + 14]]);
  g.fillStyle = '#96603a'; g.fill();
  circ(g, sbx - 40, sby + 24, 8); g.fillStyle = '#ffd98a'; g.fill();
  circ(g, sbx + 4, sby + 24, 8); g.fill();
  circ(g, sbx + 48, sby + 24, 8); g.fill();

  /* fishing boat */
  const fbx = 596, fby = 692;
  ell(g, fbx, fby + 52, 150, 16); g.fillStyle = 'rgba(20,18,48,0.4)'; g.fill();
  poly(g, [[fbx - 138, fby], [fbx + 142, fby], [fbx + 104, fby + 50], [fbx - 98, fby + 50]]);
  g.fillStyle = d.has('hull') ? '#7d4a9e' : '#2f7d6b'; g.fill();
  poly(g, [[fbx - 138, fby], [fbx + 142, fby], [fbx + 134, fby + 16], [fbx - 130, fby + 16]]);
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.fill();
  rr(g, fbx - 96, fby - 64, 104, 64, 8); g.fillStyle = '#fdf6e3'; g.fill();
  poly(g, [[fbx - 106, fby - 62], [fbx + 18, fby - 62], [fbx - 6, fby - 88], [fbx - 82, fby - 88]]);
  g.fillStyle = '#c94f4f'; g.fill();
  rr(g, fbx - 80, fby - 48, 34, 30, 5); g.fillStyle = '#ffd98a'; g.fill();
  rr(g, fbx - 36, fby - 48, 34, 30, 5); g.fill();
  g.strokeStyle = '#4a3548'; g.lineWidth = 6; g.lineCap = 'round';
  line(g, fbx + 62, fby, fbx + 62, fby - 118); g.stroke();
  line(g, fbx + 62, fby - 118, fbx + 128, fby - 30); g.stroke();
  lanternRound(g, fbx + 62, fby - 96, 17, '#e07a5f', true);
  crateBox(g, fbx + 30, fby - 44, 58, 44, '#a9714b');
  fishShape(g, fbx + 58, fby - 52, 0.55, '#9fc6d8', 1);
  circ(g, fbx - 60, fby + 30, 9); g.fillStyle = '#fdf6e3'; g.fill();
  circ(g, fbx - 14, fby + 30, 9); g.fill();
  circ(g, fbx + 32, fby + 30, 9); g.fill();

  /* dock foreground */
  poly(g, [[0, 834], [0, 716], [330, 688], [420, 834]]);
  g.fillStyle = '#5d4030'; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 4;
  for (let i = 0; i < 5; i++) { line(g, 0, 736 + i * 24, 352 - i * 6, 706 + i * 26); g.stroke(); }
  for (const px of [40, 150, 268]) {
    rr(g, px, 672, 22, 96, 8); g.fillStyle = '#4a3226'; g.fill();
    ell(g, px + 11, 674, 13, 6); g.fillStyle = '#6e4c34'; g.fill();
  }
  /* dock lantern post */
  g.strokeStyle = '#2e2a4a'; g.lineWidth = 9; g.lineCap = 'round';
  line(g, 128, 724, 128, 556); g.stroke();
  line(g, 128, 556, 168, 556); g.stroke();
  line(g, 168, 556, 168, 578); g.stroke();
  if (d.has('lantern')) {
    rr(g, 146, 578, 44, 56, 8); g.fillStyle = '#3a3a4a'; g.fill();
    rr(g, 154, 586, 28, 40, 5); g.fillStyle = '#565664'; g.fill();
    rr(g, 142, 570, 52, 12, 5); g.fillStyle = '#2e2a4a'; g.fill();
  } else {
    circ(g, 168, 606, 86);
    g.fillStyle = rgrad(g, 168, 606, 10, 86, [[0, rgba('#ffd98a', 0.6)], [1, rgba('#ffd98a', 0)]]); g.fill();
    rr(g, 146, 578, 44, 56, 8); g.fillStyle = '#2e2a4a'; g.fill();
    rr(g, 154, 586, 28, 40, 5); g.fillStyle = '#ffe9a8'; g.fill();
    circ(g, 168, 606, 10); g.fillStyle = '#fff7d6'; g.fill();
    rr(g, 142, 570, 52, 12, 5); g.fillStyle = '#2e2a4a'; g.fill();
  }
  /* crates + barrels on dock */
  crateBox(g, 196, 700, 84, 66, '#96603a');
  crateBox(g, 288, 716, 72, 56, '#a9714b');
  if (d.has('crate')) {
    crateBox(g, 212, 634, 76, 66, '#b07a4c');
    star(g, 250, 664, 17, '#e8975a', 0.4);
  }
  for (const bx2 of [84]) {
    rr(g, bx2 - 30, 742, 60, 76, 14); g.fillStyle = '#7a4b2d'; g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 5;
    line(g, bx2 - 30, 762, bx2 + 30, 762); g.stroke();
    line(g, bx2 - 30, 796, bx2 + 30, 796); g.stroke();
    ell(g, bx2, 744, 30, 8); g.fillStyle = '#96603a'; g.fill();
  }
  /* buoy */
  const buy = 452, bux = 470;
  poly(g, [[bux - 24, buy + 252], [bux + 24, buy + 252], [bux + 14, buy + 216], [bux - 14, buy + 216]]);
  g.fillStyle = '#c94f4f'; g.fill();
  g.fillStyle = '#fdf6e3'; g.fillRect(bux - 19, buy + 228, 38, 10);
  circ(g, bux, buy + 208, 8); g.fillStyle = '#ffd98a'; g.fill();
  ell(g, bux, buy + 256, 42, 8); g.strokeStyle = 'rgba(220,230,255,0.5)'; g.lineWidth = 3.5; g.stroke();
}

/* ================= Scene 3 — Botanical Greenhouse ================= */
function drawGreenhouse(g, d) {
  vgrad(g, 0, 0, SCENE_W, 560, [[0, '#bfe6d8'], [0.6, '#dff2df'], [1, '#f2f0d0']]);
  circ(g, 828, 118, 52); g.fillStyle = '#ffe9a8'; g.fill();
  circ(g, 828, 118, 80); g.fillStyle = rgba('#ffe9a8', 0.35); g.fill();
  cloud(g, 210, 120, 0.8, 'rgba(255,255,255,0.9)');
  cloud(g, 560, 84, 0.6, 'rgba(255,255,255,0.8)');
  /* distant garden silhouettes */
  const rndT = mulberry32(53);
  for (let x = -20; x < SCENE_W + 40; x += 64) {
    const th = 120 + rndT() * 90;
    circ(g, x + 30, 520 - th, 52 + rndT() * 26);
    g.fillStyle = 'rgba(90,140,100,0.45)'; g.fill();
  }
  /* glass dome frame */
  g.strokeStyle = 'rgba(70,110,105,0.75)'; g.lineWidth = 7;
  for (const fx of [70, 250, 430, 610, 790, 950]) { line(g, fx, 0, fx, 600); g.stroke(); }
  for (const fy of [120, 300, 470]) { line(g, 0, fy, SCENE_W, fy); g.stroke(); }
  g.lineWidth = 10;
  g.beginPath(); g.arc(500, 640, 620, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
  g.beginPath(); g.arc(500, 640, 460, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  /* sun rays */
  poly(g, [[700, 0], [860, 0], [560, 620], [400, 620]]);
  g.fillStyle = 'rgba(255,246,200,0.16)'; g.fill();
  poly(g, [[900, 0], [990, 0], [760, 620], [650, 620]]);
  g.fillStyle = 'rgba(255,246,200,0.12)'; g.fill();

  /* ground + path */
  vgrad(g, 0, 560, SCENE_W, 274, [[0, '#7fae62'], [1, '#5d8a4a']]);
  poly(g, [[428, 834], [572, 834], [532, 612], [468, 612]]);
  g.fillStyle = '#e3d3ae'; g.fill();
  const rndP = mulberry32(61);
  for (let i = 0; i < 26; i++) {
    const py = 630 + rndP() * 196, spread = lerp(26, 66, (py - 612) / 222);
    ell(g, 500 + (rndP() - 0.5) * 2 * spread, py, 13 + rndP() * 15, 7 + rndP() * 6);
    g.fillStyle = 'rgba(180,160,120,0.55)'; g.fill();
  }
  /* flower beds */
  for (const [bx, bw] of [[40, 330], [630, 330]]) {
    ell(g, bx + bw / 2, 742, bw / 2, 66); g.fillStyle = '#6b4a33'; g.fill();
    ell(g, bx + bw / 2, 732, bw / 2 - 14, 54); g.fillStyle = '#7d5a3e'; g.fill();
  }
  const rndF = mulberry32(71);
  const bedCols = ['#e87a9a', '#f2a65a', '#c95f8a', '#fdf0d5', '#b57edc'];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : 0;
    const fx = side ? 660 + rndF() * 280 : 70 + rndF() * 280;
    const fy = 700 + rndF() * 76;
    leaf(g, fx, fy + 14, 26, 8, (rndF() - 0.5) * 0.9, '#4c7d44');
    flower(g, fx, fy, 11 + rndF() * 7, bedCols[Math.floor(rndF() * bedCols.length)], '#ffd66e');
  }

  /* monstera (left) */
  const rndM = mulberry32(83);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.34;
    const len = 190 + rndM() * 90;
    const tx = 196 + Math.sin(-a) * 0 + Math.cos(a + Math.PI / 2) * len * 0.0;
    g.strokeStyle = '#35704a'; g.lineWidth = 7; g.lineCap = 'round';
    const ex = 196 + Math.sin(a + Math.PI / 2) * len * 0.82;
    const ey = 668 - Math.cos(a + Math.PI / 2) * len * 0.82 - 40;
    g.beginPath(); g.moveTo(196, 668); g.quadraticCurveTo(196 + (ex - 196) * 0.4, 668 - len * 0.4, ex, ey); g.stroke();
    leaf(g, ex, ey + 30, 118, 52, a, i % 2 ? '#3e8a52' : '#2f7d47');
    void tx;
  }
  poly(g, [[142, 656], [252, 656], [236, 742], [158, 742]]);
  g.fillStyle = '#a85f3f'; g.fill();
  rr(g, 134, 640, 126, 26, 8); g.fillStyle = '#bc6f4a'; g.fill();
  if (d.has('bloom')) {
    flower(g, 262, 428, 34, '#f28bb4', '#fff3c4');
    flower(g, 214, 478, 26, '#e87a9a', '#ffd66e');
    flower(g, 300, 486, 24, '#f6b8d0', '#fff3c4');
  }

  /* hanging planter (left top) */
  if (!d.has('hanger')) {
    g.strokeStyle = '#5d6b5a'; g.lineWidth = 4;
    line(g, 150, 0, 118, 168); g.stroke();
    line(g, 150, 0, 182, 168); g.stroke();
    line(g, 150, 0, 150, 164); g.stroke();
    const rndH = mulberry32(97);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      leaf(g, 150 + Math.cos(a) * 34, 196 + Math.sin(a) * 16, 54 + rndH() * 40, 15, a + Math.PI / 2 + (rndH() - 0.5), i % 2 ? '#4c9459' : '#3e7d4f');
    }
    poly(g, [[104, 168], [196, 168], [178, 226], [122, 226]]);
    g.fillStyle = '#3e7d74'; g.fill();
    rr(g, 98, 156, 104, 20, 8); g.fillStyle = '#356a62'; g.fill();
    flower(g, 128, 150, 15, '#f2a65a', '#fff3c4');
    flower(g, 168, 142, 13, '#e87a9a', '#ffd66e');
  }

  /* shelf with cactus pots (right) */
  rr(g, 726, 512, 252, 14, 5); g.fillStyle = '#8a5836'; g.fill();
  g.strokeStyle = '#6e452a'; g.lineWidth = 7;
  line(g, 752, 526, 752, 566); g.stroke();
  line(g, 950, 526, 950, 566); g.stroke();
  const cactus = (x, y, s, flowerCol) => {
    poly(g, [[x - 30 * s, y], [x + 30 * s, y], [x + 23 * s, y + 44 * s], [x - 23 * s, y + 44 * s]]);
    g.fillStyle = '#b5633f'; g.fill();
    rr(g, x - 34 * s, y - 10 * s, 68 * s, 14 * s, 5 * s); g.fillStyle = '#c9734c'; g.fill();
    rr(g, x - 15 * s, y - 86 * s, 30 * s, 80 * s, 15 * s); g.fillStyle = '#3e8a52'; g.fill();
    rr(g, x - 38 * s, y - 62 * s, 17 * s, 38 * s, 8 * s); g.fill();
    rr(g, x + 21 * s, y - 74 * s, 17 * s, 46 * s, 8 * s); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2.5;
    for (const dx of [-7, 0, 7]) { line(g, x + dx * s, y - 80 * s, x + dx * s, y - 14 * s); g.stroke(); }
    if (flowerCol) flower(g, x, y - 92 * s, 13 * s, flowerCol, '#ffd66e');
  };
  cactus(778, 468, 0.92, '#f2a65a');
  /* middle pot: plain vs striped (difference) */
  poly(g, [[822, 468], [886, 468], [874, 512], [834, 512]]);
  g.fillStyle = '#b5633f'; g.fill();
  if (d.has('pot')) {
    g.save();
    poly(g, [[822, 468], [886, 468], [874, 512], [834, 512]]); g.clip();
    g.fillStyle = '#fdf6e3';
    g.fillRect(818, 478, 72, 9);
    g.fillRect(818, 496, 72, 9);
    g.restore();
  }
  rr(g, 816, 456, 76, 16, 6); g.fillStyle = '#c9734c'; g.fill();
  for (let i = 0; i < 7; i++) leaf(g, 854, 458, 74, 17, -Math.PI / 2 + (i - 3) * 0.36, i % 2 ? '#57a866' : '#3e8a52');
  cactus(932, 468, 0.8, null);

  /* fern + pots right foreground */
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i - 4.5) * 0.3;
    leaf(g, 716, 690, 130, 20, a, i % 2 ? '#4c9459' : '#35704a');
  }
  poly(g, [[672, 682], [762, 682], [748, 756], [686, 756]]);
  g.fillStyle = '#5b6fb5'; g.fill();
  rr(g, 664, 666, 106, 24, 8); g.fillStyle = '#6d81c4'; g.fill();

  /* fountain (centre) */
  ell(g, 500, 700, 128, 30); g.fillStyle = 'rgba(0,0,0,0.16)'; g.fill();
  poly(g, [[392, 640], [608, 640], [584, 700], [416, 700]]);
  g.fillStyle = '#b9c4c9'; g.fill();
  ell(g, 500, 642, 108, 24); g.fillStyle = '#d5dee2'; g.fill();
  ell(g, 500, 640, 92, 19); g.fillStyle = d.has('fountain') ? '#9db8ad' : '#7fc8d8'; g.fill();
  rr(g, 484, 548, 32, 92, 10); g.fillStyle = '#aebbc1'; g.fill();
  ell(g, 500, 552, 62, 15); g.fillStyle = '#d5dee2'; g.fill();
  ell(g, 500, 550, 50, 12); g.fillStyle = d.has('fountain') ? '#9db8ad' : '#8fd4e4'; g.fill();
  circ(g, 500, 522, 17); g.fillStyle = '#c3ced3'; g.fill();
  if (!d.has('fountain')) {
    g.strokeStyle = 'rgba(190,235,250,0.95)'; g.lineWidth = 6; g.lineCap = 'round';
    for (const sgn of [-1, 1]) {
      g.beginPath(); g.moveTo(500, 516);
      g.quadraticCurveTo(500 + sgn * 58, 500, 500 + sgn * 66, 548); g.stroke();
      g.beginPath(); g.moveTo(500 + sgn * 44, 552);
      g.quadraticCurveTo(500 + sgn * 96, 566, 500 + sgn * 88, 634); g.stroke();
    }
    g.beginPath(); g.moveTo(500, 510); g.lineTo(500, 470); g.stroke();
    const rndD = mulberry32(103);
    for (let i = 0; i < 22; i++) {
      circ(g, 500 + (rndD() - 0.5) * 190, 470 + rndD() * 170, 2.6 + rndD() * 2.6);
      g.fillStyle = 'rgba(210,242,252,0.9)'; g.fill();
    }
    ell(g, 500, 640, 60, 11); g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 3; g.stroke();
    ell(g, 500, 640, 34, 7); g.stroke();
  }

  /* butterfly */
  if (!d.has('butterfly')) {
    const bx = 688, by = 292;
    ell(g, bx - 30, by - 18, 34, 21, -0.6); g.fillStyle = '#f2994a'; g.fill();
    ell(g, bx + 30, by - 18, 34, 21, 0.6); g.fill();
    ell(g, bx - 24, by + 16, 25, 16, 0.5); g.fillStyle = '#e87a9a'; g.fill();
    ell(g, bx + 24, by + 16, 25, 16, -0.5); g.fill();
    circ(g, bx - 34, by - 22, 7); g.fillStyle = '#7a4b2d'; g.fill();
    circ(g, bx + 34, by - 22, 7); g.fill();
    circ(g, bx - 24, by + 15, 5); g.fillStyle = '#fdf6e3'; g.fill();
    circ(g, bx + 24, by + 15, 5); g.fill();
    ell(g, bx, by, 8, 30); g.fillStyle = '#4a3548'; g.fill();
    circ(g, bx, by - 34, 9); g.fill();
    g.strokeStyle = '#4a3548'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx - 4, by - 40); g.quadraticCurveTo(bx - 20, by - 62, bx - 30, by - 58); g.stroke();
    g.beginPath(); g.moveTo(bx + 4, by - 40); g.quadraticCurveTo(bx + 20, by - 62, bx + 30, by - 58); g.stroke();
    circ(g, bx - 31, by - 58, 4); g.fillStyle = '#4a3548'; g.fill();
    circ(g, bx + 31, by - 58, 4); g.fill();
  }
  /* bee */
  const bex = 356, bey = 252;
  ell(g, bex - 12, bey - 18, 17, 9, -0.5); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill();
  ell(g, bex + 13, bey - 18, 17, 9, 0.5); g.fill();
  ell(g, bex, bey, 24, 17); g.fillStyle = '#f2c14e'; g.fill();
  g.save(); ell(g, bex, bey, 24, 17); g.clip();
  g.fillStyle = '#4a3548';
  g.fillRect(bex - 14, bey - 18, 9, 36);
  g.fillRect(bex + 2, bey - 18, 9, 36);
  g.restore();
  circ(g, bex + 22, bey - 3, 3.4); g.fillStyle = '#2b2233'; g.fill();
  g.strokeStyle = 'rgba(90,90,90,0.5)'; g.lineWidth = 3; g.setLineDash([2, 9]);
  g.beginPath(); g.moveTo(bex - 90, bey + 44);
  g.quadraticCurveTo(bex - 40, bey - 6, bex - 26, bey + 2); g.stroke();
  g.setLineDash([]);

  /* watering can (right foreground) */
  const canCol = d.has('can') ? '#f2c14e' : '#c94f4f';
  ell(g, 852, 768, 96, 15); g.fillStyle = 'rgba(0,0,0,0.16)'; g.fill();
  rr(g, 798, 678, 104, 84, 16); g.fillStyle = canCol; g.fill();
  rr(g, 798, 678, 104, 20, 10); g.fillStyle = mix(canCol, '#ffffff', 0.25); g.fill();
  poly(g, [[802, 700], [736, 652], [722, 668], [800, 730]]);
  g.fillStyle = mix(canCol, '#000000', 0.12); g.fill();
  ell(g, 728, 658, 17, 10, -0.7); g.fillStyle = mix(canCol, '#000000', 0.25); g.fill();
  g.strokeStyle = mix(canCol, '#000000', 0.15); g.lineWidth = 13; g.lineCap = 'round';
  g.beginPath(); g.arc(908, 716, 34, -1.25, 1.25); g.stroke();
  g.beginPath(); g.arc(850, 676, 40, Math.PI, TAU); g.stroke();
  circ(g, 850, 722, 17); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fill();
  flower(g, 850, 722, 12, '#fdf6e3', '#e0a458');

  /* foreground framing leaves */
  leaf(g, -6, 850, 230, 54, -0.5, 'rgba(47,110,66,0.9)');
  leaf(g, 40, 860, 190, 44, -0.16, 'rgba(62,138,82,0.9)');
  leaf(g, 1006, 850, 230, 54, 0.5, 'rgba(47,110,66,0.9)');
  leaf(g, 962, 860, 190, 44, 0.16, 'rgba(62,138,82,0.9)');
}

/* ================= Scene 4 — Night Market ================= */
function drawMarket(g, d) {
  vgrad(g, 0, 0, SCENE_W, 640, [[0, '#1d1b3d'], [0.55, '#33255c'], [1, '#5c3560']]);
  const rndS = mulberry32(113);
  for (let i = 0; i < 110; i++) {
    circ(g, rndS() * SCENE_W, rndS() * 360, 1.2 + rndS() * 1.9);
    g.fillStyle = 'rgba(255,255,255,' + (0.3 + rndS() * 0.7) + ')'; g.fill();
  }
  /* crescent moon */
  g.beginPath();
  g.arc(882, 104, 42, 0, TAU);
  g.arc(904, 92, 38, 0, TAU);
  g.fillStyle = '#fdf0c0';
  g.fill('evenodd');
  /* rooftops */
  poly(g, [[0, 420], [0, 330], [90, 286], [190, 330], [190, 420]]);
  g.fillStyle = '#241d42'; g.fill();
  poly(g, [[760, 420], [760, 322], [880, 272], [1000, 326], [1000, 420]]);
  g.fillStyle = '#241d42'; g.fill();
  poly(g, [[330, 430], [420, 352], [560, 352], [650, 430]]);
  g.fillStyle = '#2b2150'; g.fill();
  const rndWin = mulberry32(127);
  for (let i = 0; i < 26; i++) {
    const wx = rndWin() * 980 + 8, wy = 330 + rndWin() * 76;
    if (wx > 330 && wx < 650 && wy < 380) continue;
    g.fillStyle = rndWin() > 0.3 ? 'rgba(255,205,120,0.9)' : 'rgba(160,170,220,0.5)';
    g.fillRect(wx, wy, 13, 17);
  }
  /* ground */
  vgrad(g, 0, 640, SCENE_W, 194, [[0, '#4a3560'], [1, '#33244a']]);
  const rndC = mulberry32(131);
  for (let i = 0; i < 60; i++) {
    ell(g, rndC() * SCENE_W, 668 + rndC() * 156, 26 + rndC() * 30, 9 + rndC() * 7);
    g.fillStyle = 'rgba(255,255,255,' + (0.04 + rndC() * 0.05) + ')'; g.fill();
  }
  ell(g, 500, 800, 430, 40); g.fillStyle = rgba('#ffb35c', 0.13); g.fill();

  /* string lights */
  const stringLights = (x0, y0, x1, y1, sag, n, seed) => {
    const rnd = mulberry32(seed);
    g.strokeStyle = 'rgba(20,16,40,0.9)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1); g.stroke();
    const cols = ['#ffd66e', '#f2994a', '#e87a9a', '#7fd4c1', '#fdf0c0'];
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const px = lerp(lerp(x0, (x0 + x1) / 2, t), lerp((x0 + x1) / 2, x1, t), t);
      const py = lerp(lerp(y0, Math.max(y0, y1) + sag, t), lerp(Math.max(y0, y1) + sag, y1, t), t);
      circ(g, px, py + 15, 17);
      g.fillStyle = rgrad(g, px, py + 15, 2, 17, [[0, rgba('#ffe9a8', 0.55)], [1, rgba('#ffe9a8', 0)]]); g.fill();
      circ(g, px, py + 15, 7.5); g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fill();
      g.fillStyle = '#2b2150'; g.fillRect(px - 3, py + 2, 6, 7);
    }
  };
  stringLights(-10, 120, 500, 76, 96, 13, 139);
  stringLights(500, 76, 1010, 132, 96, 13, 149);
  stringLights(-10, 238, 1010, 214, 120, 17, 151);

  /* big star lantern (centre top) */
  if (!d.has('starlantern')) {
    g.strokeStyle = '#191430'; g.lineWidth = 4;
    line(g, 500, 96, 500, 138); g.stroke();
    circ(g, 500, 196, 92);
    g.fillStyle = rgrad(g, 500, 196, 10, 92, [[0, rgba('#ffd66e', 0.5)], [1, rgba('#ffd66e', 0)]]); g.fill();
    star(g, 500, 196, 58, '#ffd66e');
    star(g, 500, 196, 42, '#ffe9a8');
    circ(g, 500, 196, 13); g.fillStyle = '#fff7d6'; g.fill();
    g.strokeStyle = '#c94f4f'; g.lineWidth = 4; g.lineCap = 'round';
    for (let i = -2; i <= 2; i++) { line(g, 500 + i * 9, 248, 500 + i * 9, 282); g.stroke(); }
  }

  /* ---- left stall ---- */
  const stall = (x, awnA, awnB) => {
    g.fillStyle = '#5d4030';
    g.fillRect(x + 14, 420, 16, 262);
    g.fillRect(x + 330, 420, 16, 262);
    /* awning */
    for (let i = 0; i < 8; i++) {
      const ax = x - 6 + i * 47;
      poly(g, [[ax, 428], [ax + 47, 428], [ax + 34, 348], [ax + 13, 348]]);
      g.fillStyle = i % 2 ? awnB : awnA; g.fill();
      circ(g, ax + 23.5, 428, 23.5);
      g.fillStyle = i % 2 ? awnB : awnA; g.fill();
    }
    rr(g, x - 8, 336, 392, 16, 7); g.fillStyle = mix(awnA, '#000000', 0.25); g.fill();
    /* counter */
    rr(g, x + 4, 606, 352, 26, 8); g.fillStyle = '#8a5836'; g.fill();
    rr(g, x + 16, 632, 328, 88, 8); g.fillStyle = '#6e452a'; g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 4;
    for (let i = 1; i < 5; i++) { line(g, x + 16 + i * 66, 636, x + 16 + i * 66, 716); g.stroke(); }
    /* warm interior glow */
    rr(g, x + 30, 452, 300, 154, 10);
    g.fillStyle = rgrad(g, x + 180, 520, 20, 240, [[0, rgba('#ffb35c', 0.34)], [1, rgba('#ffb35c', 0)]]); g.fill();
  };
  stall(48, d.has('awning') ? '#2f8f83' : '#c94f4f', '#fdf0d5');
  /* vendor (left) */
  circ(g, 330, 512, 27); g.fillStyle = '#f0bd93'; g.fill();
  g.beginPath(); g.arc(330, 504, 28, Math.PI, TAU); g.fillStyle = '#4a3548'; g.fill();
  rr(g, 300, 536, 60, 74, 16); g.fillStyle = '#3e7d74'; g.fill();
  rr(g, 312, 544, 36, 66, 8); g.fillStyle = '#fdf0d5'; g.fill();
  circ(g, 320, 514, 3.4); g.fillStyle = '#2b2233'; g.fill();
  circ(g, 341, 514, 3.4); g.fill();
  g.strokeStyle = '#2b2233'; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.arc(330, 524, 8, 0.2, Math.PI - 0.2); g.stroke();
  circ(g, 308, 524, 6); g.fillStyle = 'rgba(240,140,140,0.55)'; g.fill();
  circ(g, 353, 524, 6); g.fill();
  /* fruit crates on left counter */
  const fruitCrate = (x, y, fruit, leafCol) => {
    crateBox(g, x, y, 118, 52, '#96603a');
    const rnd = mulberry32(x);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) {
      const fx = x + 16 + i * 22 + (r ? 10 : 0), fy = y - 8 - r * 19;
      circ(g, fx, fy, 14); g.fillStyle = fruit; g.fill();
      circ(g, fx - 4.5, fy - 5, 4.4); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill();
      if (rnd() > 0.55) leaf(g, fx + 3, fy - 12, 15, 6, 0.7, leafCol);
    }
  };
  fruitCrate(70, 556, d.has('fruit') ? '#d64550' : '#f2994a', '#3e7d4f');
  fruitCrate(202, 556, '#a8c256', '#35704a');
  /* hanging lanterns left stall */
  lanternRound(g, 92, 486, 27, '#e87a9a', true);
  lanternRound(g, 404, 478, 24, '#f2994a', true);

  /* ---- right stall ---- */
  stall(592, '#7d4a9e', '#f2dfba');
  /* vendor (right) */
  circ(g, 700, 514, 26); g.fillStyle = '#c98a5e'; g.fill();
  circ(g, 700, 486, 15); g.fillStyle = '#2b2233'; g.fill();
  g.beginPath(); g.arc(700, 508, 27, Math.PI, TAU); g.fillStyle = '#2b2233'; g.fill();
  rr(g, 672, 538, 56, 72, 16); g.fillStyle = '#c9604f'; g.fill();
  circ(g, 691, 516, 3.4); g.fillStyle = '#2b2233'; g.fill();
  circ(g, 710, 516, 3.4); g.fill();
  g.strokeStyle = '#2b2233'; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.arc(700, 526, 8, 0.2, Math.PI - 0.2); g.stroke();
  /* sign board */
  g.strokeStyle = '#191430'; g.lineWidth = 4;
  line(g, 800, 352, 800, 396); g.stroke();
  line(g, 896, 352, 896, 396); g.stroke();
  rr(g, 788, 396, 120, 96, 12); g.fillStyle = '#fdf0d5'; g.fill();
  rr(g, 788, 396, 120, 96, 12); g.strokeStyle = '#c94f4f'; g.lineWidth = 6; g.stroke();
  if (d.has('sign')) star(g, 848, 444, 34, '#e0a458');
  else fishShape(g, 848, 444, 0.92, '#3e8a9e', 1, '#2f6b7a');
  /* goods: jars + fabric bolts + lanterns for sale */
  jar(g, 640, 606, 40, 62, '#e87a9a', '#a83e63');
  jar(g, 692, 606, 34, 52, '#7fd4c1', '#3e8a7d');
  jar(g, 736, 606, 38, 58, '#f2c14e', '#a87a1e');
  const boltCols = ['#c94f4f', '#3e7d74', '#5b6fb5', '#e0a458'];
  boltCols.forEach((c, i) => {
    rr(g, 806 + i * 34, 516, 26, 92, 9); g.fillStyle = c; g.fill();
    g.fillStyle = 'rgba(255,255,255,0.4)';
    for (let dy = 530; dy < 600; dy += 18) { circ(g, 819 + i * 34, dy, 3.4); g.fill(); }
  });
  lanternRound(g, 636, 482, 25, '#7fd4c1', true);
  lanternRound(g, 946, 484, 27, '#f2c14e', true);

  /* balloons (right edge) */
  const balloon = (x, y, c) => {
    ell(g, x, y, 31, 38); g.fillStyle = c; g.fill();
    ell(g, x - 11, y - 14, 9, 14, -0.4); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fill();
    poly(g, [[x - 6, y + 37], [x + 6, y + 37], [x, y + 48]]); g.fillStyle = mix(c, '#000000', 0.2); g.fill();
    g.strokeStyle = 'rgba(240,235,255,0.75)'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(x, y + 48);
    g.quadraticCurveTo(x - 12, y + 96, 918, 716); g.stroke();
  };
  balloon(896, 596, '#5b6fb5');
  balloon(950, 566, '#7fd4c1');
  balloon(922, 646, '#e0a458');
  if (d.has('balloon')) balloon(858, 540, '#f28bb4');
  crateBox(g, 884, 716, 68, 54, '#7a4b2d');

  /* cat under left stall */
  if (!d.has('cat')) catSitting(g, 462, 776, 0.78, '#7a6f92', '#5a5072');
  /* kid with candy (centre) */
  circ(g, 548, 664, 23); g.fillStyle = '#f0bd93'; g.fill();
  g.beginPath(); g.arc(548, 656, 24, Math.PI, TAU); g.fillStyle = '#33241e'; g.fill();
  rr(g, 524, 686, 48, 62, 15); g.fillStyle = '#f2c14e'; g.fill();
  g.strokeStyle = '#f2c14e'; g.lineWidth = 13; g.lineCap = 'round';
  line(g, 568, 700, 598, 664); g.stroke();
  g.strokeStyle = '#fdf6e3'; g.lineWidth = 4;
  line(g, 598, 664, 606, 630); g.stroke();
  circ(g, 608, 618, 17); g.fillStyle = '#e87a9a'; g.fill();
  g.strokeStyle = '#fdf6e3'; g.lineWidth = 4.5;
  g.beginPath(); g.arc(608, 618, 10, 0.4, 4.6); g.stroke();
  g.beginPath(); g.arc(608, 618, 4.5, 2.2, 7.4); g.stroke();
  circ(g, 540, 666, 3.2); g.fillStyle = '#2b2233'; g.fill();
  circ(g, 557, 666, 3.2); g.fill();
  g.strokeStyle = '#2b2233'; g.lineWidth = 3;
  g.beginPath(); g.arc(548, 674, 7, 0.2, Math.PI - 0.2); g.stroke();
  rr(g, 528, 746, 16, 34, 7); g.fillStyle = '#5b6fb5'; g.fill();
  rr(g, 552, 746, 16, 34, 7); g.fill();
  ell(g, 534, 784, 13, 6); g.fillStyle = '#c94f4f'; g.fill();
  ell(g, 560, 784, 13, 6); g.fill();
  /* paper lanterns on poles flanking path */
  for (const px of [452, 560]) {
    g.strokeStyle = '#241d42'; g.lineWidth = 7; g.lineCap = 'round';
    line(g, px, 800, px, 560); g.stroke();
  }
  lanternRound(g, 452, 528, 30, '#e07a5f', true);
  lanternRound(g, 560, 528, 30, '#7fd4c1', true);
}

/* ================= Scene 5 — Mountain Cabin ================= */
function drawCabin(g, d) {
  vgrad(g, 0, 0, SCENE_W, 560, [[0, '#2e3a63'], [0.5, '#6d7fae'], [0.85, '#e8b48c'], [1, '#f6cf9e']]);
  const rndS = mulberry32(157);
  for (let i = 0; i < 80; i++) {
    const sy = rndS() * 300;
    circ(g, rndS() * SCENE_W, sy, 1.2 + rndS() * 1.8);
    g.fillStyle = 'rgba(255,255,255,' + (0.25 + rndS() * 0.65) * (1 - sy / 380) + ')'; g.fill();
  }
  /* moon: full vs crescent */
  circ(g, 848, 132, 74); g.fillStyle = rgba('#fdf0c0', 0.25); g.fill();
  if (d.has('moon')) {
    g.beginPath();
    g.arc(848, 132, 46, 0, TAU);
    g.arc(876, 118, 42, 0, TAU);
    g.fillStyle = '#fdf3cf';
    g.fill('evenodd');
  } else {
    circ(g, 848, 132, 46); g.fillStyle = '#fdf3cf'; g.fill();
    circ(g, 832, 118, 8); g.fillStyle = '#e8d9ae'; g.fill();
    circ(g, 862, 148, 6); g.fill();
    circ(g, 852, 112, 5); g.fill();
  }
  cloud(g, 190, 128, 0.85, 'rgba(70,80,130,0.8)');
  cloud(g, 520, 92, 0.65, 'rgba(90,100,150,0.7)');
  /* peaks */
  const peak = (x, base, h, w, c) => {
    poly(g, [[x - w / 2, base], [x, base - h], [x + w / 2, base]]);
    g.fillStyle = c; g.fill();
    poly(g, [[x - w * 0.17, base - h * 0.68], [x, base - h], [x + w * 0.17, base - h * 0.68],
             [x + w * 0.07, base - h * 0.6], [x, base - h * 0.68], [x - w * 0.07, base - h * 0.6]]);
    g.fillStyle = '#f4f8fc'; g.fill();
  };
  peak(120, 540, 330, 430, '#5d6f9e');
  peak(430, 545, 400, 520, '#4c5e8c');
  peak(770, 540, 310, 460, '#5d6f9e');
  peak(985, 545, 360, 380, '#54679a');
  /* pine forest band */
  const rndP = mulberry32(163);
  for (let x = -10; x < SCENE_W + 30; x += 46) {
    pine(g, x + rndP() * 22, 596 + rndP() * 26, 120 + rndP() * 90, '#2c4a44', true);
  }
  /* snow ground */
  vgrad(g, 0, 580, SCENE_W, 254, [[0, '#eef4fb'], [1, '#cfdff0']]);
  ell(g, 240, 700, 330, 60); g.fillStyle = 'rgba(255,255,255,0.65)'; g.fill();
  ell(g, 780, 742, 360, 66); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill();
  const rndSp = mulberry32(167);
  for (let i = 0; i < 70; i++) {
    circ(g, rndSp() * SCENE_W, 600 + rndSp() * 224, 1.6 + rndSp() * 2.2);
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.fill();
  }
  /* path to cabin */
  poly(g, [[330, 834], [452, 834], [404, 668], [368, 668]]);
  g.fillStyle = 'rgba(190,205,228,0.8)'; g.fill();
  const rndF = mulberry32(173);
  for (let i = 0; i < 9; i++) {
    const fy = 690 + i * 17, fx = 386 + (i % 2 ? 17 : -17) + (rndF() - 0.5) * 8;
    ell(g, fx, fy, 10, 15, i % 2 ? 0.3 : -0.3);
    g.fillStyle = 'rgba(160,180,212,0.75)'; g.fill();
  }

  /* cabin */
  const cx0 = 176, cy0 = 446, cw = 392, ch = 226;
  ell(g, 372, 690, 260, 30); g.fillStyle = 'rgba(140,165,205,0.5)'; g.fill();
  rr(g, cx0, cy0, cw, ch, 8); g.fillStyle = '#7a5138'; g.fill();
  for (let i = 0; i < 7; i++) {
    const ly = cy0 + 14 + i * 31;
    g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 4;
    line(g, cx0 + 6, ly, cx0 + cw - 6, ly); g.stroke();
    circ(g, cx0 + 12, ly - 12, 8); g.fillStyle = '#96684a'; g.fill();
    circ(g, cx0 + cw - 12, ly - 12, 8); g.fill();
  }
  /* roof */
  poly(g, [[cx0 - 44, cy0 + 16], [cx0 + cw / 2, cy0 - 138], [cx0 + cw + 44, cy0 + 16]]);
  g.fillStyle = '#5d4030'; g.fill();
  poly(g, [[cx0 - 44, cy0 + 16], [cx0 + cw / 2, cy0 - 138], [cx0 + cw + 44, cy0 + 16],
           [cx0 + cw + 20, cy0 + 16], [cx0 + cw / 2, cy0 - 104], [cx0 - 20, cy0 + 16]]);
  g.fillStyle = '#f7fbff'; g.fill();
  /* icicles */
  g.fillStyle = 'rgba(205,232,250,0.95)';
  const rndI = mulberry32(179);
  for (let x = cx0 - 30; x < cx0 + cw + 36; x += 30) {
    const len = 18 + rndI() * 30;
    poly(g, [[x, cy0 + 14], [x + 11, cy0 + 14], [x + 5.5, cy0 + 14 + len]]); g.fill();
  }
  /* chimney + smoke */
  rr(g, 474, 300, 52, 96, 5); g.fillStyle = '#8a5a4a'; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3.5;
  for (const ly of [326, 352, 378]) { line(g, 474, ly, 526, ly); g.stroke(); }
  rr(g, 466, 286, 68, 20, 6); g.fillStyle = '#f7fbff'; g.fill();
  if (!d.has('smoke')) {
    const puffs = [[500, 262, 19], [514, 226, 24], [536, 186, 30], [564, 144, 37], [600, 106, 44]];
    for (const p of puffs) {
      circ(g, p[0], p[1], p[2]);
      g.fillStyle = 'rgba(240,244,250,0.78)'; g.fill();
      circ(g, p[0] - p[2] * 0.5, p[1] + p[2] * 0.3, p[2] * 0.62);
      g.fillStyle = 'rgba(226,234,246,0.68)'; g.fill();
    }
  }
  /* windows */
  const cabinWindow = (x, y) => {
    circ(g, x + 42, y + 48, 78);
    g.fillStyle = rgrad(g, x + 42, y + 48, 8, 78, [[0, rgba('#ffd98a', 0.5)], [1, rgba('#ffd98a', 0)]]); g.fill();
    rr(g, x - 6, y - 6, 96, 108, 9); g.fillStyle = '#5d4030'; g.fill();
    rr(g, x, y, 84, 96, 6); g.fillStyle = '#ffd98a'; g.fill();
    g.fillStyle = '#5d4030';
    g.fillRect(x + 38, y, 8, 96);
    g.fillRect(x, y + 44, 84, 8);
    poly(g, [[x, y], [x + 30, y], [x + 6, y + 44], [x, y + 44]]);
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.fill();
    rr(g, x - 12, y + 100, 108, 14, 6); g.fillStyle = '#f7fbff'; g.fill();
  };
  cabinWindow(216, 500);
  cabinWindow(452, 500);
  /* door + wreath */
  rr(g, 338, 506, 76, 166, 30); g.fillStyle = '#4f6b57'; g.fill();
  rr(g, 338, 506, 76, 166, 30); g.strokeStyle = '#3d5545'; g.lineWidth = 5; g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3.5;
  line(g, 363, 516, 363, 664); g.stroke();
  line(g, 389, 516, 389, 664); g.stroke();
  circ(g, 398, 596, 6.5); g.fillStyle = '#e0a458'; g.fill();
  if (!d.has('wreath')) {
    circ(g, 376, 556, 27); g.strokeStyle = '#2f7d47'; g.lineWidth = 15; g.stroke();
    const rndWr = mulberry32(181);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      circ(g, 376 + Math.cos(a) * 27, 556 + Math.sin(a) * 27, 4.6);
      g.fillStyle = rndWr() > 0.4 ? '#c22f4e' : '#f2c14e'; g.fill();
    }
    poly(g, [[376, 586], [358, 572], [358, 596]]); g.fillStyle = '#c94f4f'; g.fill();
    poly(g, [[376, 586], [394, 572], [394, 596]]); g.fill();
    circ(g, 376, 586, 6); g.fillStyle = '#a83e3e'; g.fill();
  }
  /* string of lights under eaves */
  g.strokeStyle = 'rgba(40,30,50,0.8)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(cx0 - 26, cy0 + 30);
  g.quadraticCurveTo(cx0 + cw / 2, cy0 + 78, cx0 + cw + 26, cy0 + 30); g.stroke();
  const bulbCols = ['#ffd66e', '#e87a9a', '#7fd4c1', '#f2994a'];
  for (let i = 1; i < 12; i++) {
    const t = i / 12;
    const px = lerp(lerp(cx0 - 26, cx0 + cw / 2, t), lerp(cx0 + cw / 2, cx0 + cw + 26, t), t);
    const py = lerp(lerp(cy0 + 30, cy0 + 78, t), lerp(cy0 + 78, cy0 + 30, t), t);
    circ(g, px, py + 12, 15);
    g.fillStyle = rgrad(g, px, py + 12, 2, 15, [[0, rgba('#ffe9a8', 0.6)], [1, rgba('#ffe9a8', 0)]]); g.fill();
    circ(g, px, py + 12, 6.5); g.fillStyle = bulbCols[i % 4]; g.fill();
  }
  /* woodpile + stump */
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r === 2 ? 1 : 0); i++) {
    const lx = 96 + i * 34 + r * 16, ly = 664 - r * 30;
    circ(g, lx, ly, 17); g.fillStyle = '#c99a68'; g.fill();
    circ(g, lx, ly, 17); g.strokeStyle = '#8a5836'; g.lineWidth = 4; g.stroke();
    circ(g, lx, ly, 9); g.strokeStyle = 'rgba(138,88,54,0.6)'; g.lineWidth = 2.5; g.stroke();
    circ(g, lx, ly, 3.4); g.fillStyle = '#8a5836'; g.fill();
  }
  rr(g, 196, 668, 54, 44, 7); g.fillStyle = '#96684a'; g.fill();
  ell(g, 223, 670, 27, 9); g.fillStyle = '#c99a68'; g.fill();
  g.strokeStyle = '#7a4b2d'; g.lineWidth = 8; g.lineCap = 'round';
  line(g, 232, 664, 258, 612); g.stroke();
  poly(g, [[244, 600], [282, 612], [262, 640], [240, 628]]);
  g.fillStyle = '#9fb2bd'; g.fill();

  /* sled */
  if (!d.has('sled')) {
    const sx = 640, sy = 716;
    ell(g, sx + 40, sy + 34, 104, 15); g.fillStyle = 'rgba(140,165,205,0.55)'; g.fill();
    g.strokeStyle = '#8a5836'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(sx - 66, sy + 26); g.lineTo(sx + 96, sy + 26);
    g.quadraticCurveTo(sx + 128, sy + 24, sx + 122, sy - 6); g.stroke();
    for (let i = 0; i < 5; i++) {
      rr(g, sx - 58 + i * 34, sy - 16, 27, 15, 5);
      g.fillStyle = i % 2 ? '#b5524a' : '#c9604f'; g.fill();
    }
    g.strokeStyle = '#7a4b2d'; g.lineWidth = 7;
    line(g, sx - 44, sy - 2, sx - 44, sy + 24); g.stroke();
    line(g, sx + 76, sy - 2, sx + 76, sy + 24); g.stroke();
    g.strokeStyle = '#c94f4f'; g.lineWidth = 4.5;
    g.beginPath(); g.moveTo(sx + 122, sy - 6);
    g.quadraticCurveTo(sx + 158, sy + 16, sx + 146, sy + 40); g.stroke();
    /* gift on sled */
    rr(g, sx - 6, sy - 58, 56, 44, 6); g.fillStyle = '#3e7d74'; g.fill();
    g.fillStyle = '#ffd66e';
    g.fillRect(sx + 17, sy - 58, 10, 44);
    g.fillRect(sx - 6, sy - 40, 56, 9);
    ell(g, sx + 12, sy - 64, 12, 7, -0.5); g.fill();
    ell(g, sx + 33, sy - 64, 12, 7, 0.5); g.fill();
  }

  /* snowman */
  const smx = 716, smy = 756;
  ell(g, smx, smy + 8, 74, 14); g.fillStyle = 'rgba(140,165,205,0.55)'; g.fill();
  circ(g, smx, smy - 42, 52); g.fillStyle = '#f7fbff'; g.fill();
  circ(g, smx, smy - 118, 38); g.fillStyle = '#ffffff'; g.fill();
  circ(g, smx, smy - 176, 29); g.fillStyle = '#ffffff'; g.fill();
  g.strokeStyle = '#7a4b2d'; g.lineWidth = 7; g.lineCap = 'round';
  line(g, smx - 34, smy - 128, smx - 88, smy - 168); g.stroke();
  line(g, smx - 72, smy - 156, smx - 92, smy - 150); g.stroke();
  line(g, smx + 34, smy - 128, smx + 86, smy - 160); g.stroke();
  line(g, smx + 70, smy - 150, smx + 90, smy - 172); g.stroke();
  circ(g, smx - 10, smy - 184, 4); g.fillStyle = '#2b2233'; g.fill();
  circ(g, smx + 10, smy - 184, 4); g.fill();
  poly(g, [[smx - 3, smy - 176], [smx + 34, smy - 170], [smx - 3, smy - 166]]);
  g.fillStyle = '#f2994a'; g.fill();
  g.strokeStyle = '#2b2233'; g.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = 0.5 + i * 0.42;
    circ(g, smx + Math.cos(a) * 16 - 4, smy - 176 + Math.sin(a) * 13, 2.6);
    g.fillStyle = '#2b2233'; g.fill();
  }
  circ(g, smx - 19, smy - 170, 6.5); g.fillStyle = 'rgba(240,140,140,0.6)'; g.fill();
  circ(g, smx + 19, smy - 170, 6.5); g.fill();
  /* hat */
  rr(g, smx - 34, smy - 208, 68, 11, 5); g.fillStyle = '#2e2a4a'; g.fill();
  rr(g, smx - 24, smy - 248, 48, 44, 6); g.fillStyle = '#3a3358'; g.fill();
  g.fillStyle = '#c94f4f'; g.fillRect(smx - 24, smy - 220, 48, 13);
  /* scarf (difference: colour) */
  const scarfCol = d.has('scarf') ? '#3a6fb5' : '#c94f4f';
  rr(g, smx - 32, smy - 152, 64, 19, 9); g.fillStyle = scarfCol; g.fill();
  rr(g, smx + 8, smy - 138, 21, 58, 8); g.fill();
  g.strokeStyle = mix(scarfCol, '#000000', 0.25); g.lineWidth = 3.5;
  for (const dy of [-96, -84]) { line(g, smx + 11, smy + dy + 12, smx + 26, smy + dy + 12); g.stroke(); }
  for (const bx of [smx - 4, smx - 2, smx]) { circ(g, bx, smy - 118 + (bx - smx) * 6, 4.6); g.fillStyle = '#2b2233'; g.fill(); }

  /* deer */
  if (!d.has('deer')) {
    const dx = 836, dy = 694;
    ell(g, dx, dy + 58, 84, 13); g.fillStyle = 'rgba(140,165,205,0.55)'; g.fill();
    g.strokeStyle = '#8a5f43'; g.lineWidth = 11; g.lineCap = 'round';
    line(g, dx - 44, dy + 8, dx - 50, dy + 54); g.stroke();
    line(g, dx - 22, dy + 12, dx - 18, dy + 54); g.stroke();
    line(g, dx + 34, dy + 12, dx + 30, dy + 54); g.stroke();
    line(g, dx + 54, dy + 8, dx + 60, dy + 54); g.stroke();
    ell(g, dx, dy - 14, 68, 40); g.fillStyle = '#a9714b'; g.fill();
    ell(g, dx + 6, dy - 2, 48, 26); g.fillStyle = '#c08a5e'; g.fill();
    const rndD = mulberry32(191);
    for (let i = 0; i < 9; i++) {
      ell(g, dx - 46 + rndD() * 92, dy - 36 + rndD() * 34, 6.5, 4.6);
      g.fillStyle = 'rgba(253,246,227,0.85)'; g.fill();
    }
    poly(g, [[dx - 66, dy - 34], [dx - 88, dy - 12], [dx - 60, dy - 8]]);
    g.fillStyle = '#fdf6e3'; g.fill();
    g.strokeStyle = '#a9714b'; g.lineWidth = 27;
    line(g, dx + 52, dy - 34, dx + 82, dy - 86); g.stroke();
    ell(g, dx + 96, dy - 94, 27, 19, 0.5); g.fillStyle = '#a9714b'; g.fill();
    ell(g, dx + 114, dy - 84, 14, 10, 0.5); g.fillStyle = '#c08a5e'; g.fill();
    circ(g, dx + 122, dy - 88, 5.5); g.fillStyle = '#33241e'; g.fill();
    circ(g, dx + 94, dy - 100, 4.6); g.fillStyle = '#2b2233'; g.fill();
    ell(g, dx + 76, dy - 110, 15, 7.5, -0.7); g.fillStyle = '#a9714b'; g.fill();
    ell(g, dx + 76, dy - 110, 9, 4.2, -0.7); g.fillStyle = '#e8c4a8'; g.fill();
    g.strokeStyle = '#7a5a3e'; g.lineWidth = 6;
    for (const sgn of [0, 1]) {
      const ax = dx + 84 + sgn * 15, ay = dy - 112;
      g.beginPath(); g.moveTo(ax, ay);
      g.quadraticCurveTo(ax - 4, ay - 36, ax + 8, ay - 56); g.stroke();
      line(g, ax - 2, ay - 26, ax - 18, ay - 40); g.stroke();
      line(g, ax + 2, ay - 42, ax + 18, ay - 56); g.stroke();
    }
  }
  /* foreground pines */
  pine(g, 52, 848, 300, '#24443e', true);
  pine(g, 972, 852, 252, '#24443e', true);
}

/* ================= Scene 6 — Aquarium ================= */
function drawAquarium(g, d) {
  vgrad(g, 0, 0, SCENE_W, SCENE_H, [[0, '#2a7d9e'], [0.45, '#1d5f86'], [1, '#123f63']]);
  /* light rays */
  for (const [rx, rw] of [[120, 130], [360, 90], [590, 150], [820, 100]]) {
    poly(g, [[rx, 0], [rx + rw, 0], [rx + rw - 130, 700], [rx - 130, 700]]);
    g.fillStyle = 'rgba(190,240,255,0.10)'; g.fill();
  }
  ell(g, 500, 6, 560, 42); g.fillStyle = 'rgba(220,250,255,0.35)'; g.fill();
  const rndM = mulberry32(197);
  for (let i = 0; i < 90; i++) {
    circ(g, rndM() * SCENE_W, rndM() * 700, 1.4 + rndM() * 2.4);
    g.fillStyle = 'rgba(220,245,255,' + (0.15 + rndM() * 0.4) + ')'; g.fill();
  }
  /* distant reef silhouettes */
  poly(g, [[0, 700], [0, 560], [90, 500], [190, 580], [280, 700]]);
  g.fillStyle = 'rgba(18,64,92,0.75)'; g.fill();
  poly(g, [[1000, 700], [1000, 540], [905, 486], [815, 576], [730, 700]]);
  g.fillStyle = 'rgba(18,64,92,0.75)'; g.fill();
  /* sand */
  vgrad(g, 0, 692, SCENE_W, 142, [[0, '#ecd9a8'], [1, '#d9bc7e']]);
  ell(g, 240, 716, 320, 44); g.fillStyle = 'rgba(255,240,200,0.6)'; g.fill();
  ell(g, 790, 736, 330, 48); g.fillStyle = 'rgba(255,240,200,0.5)'; g.fill();
  const rndSand = mulberry32(199);
  for (let i = 0; i < 80; i++) {
    circ(g, rndSand() * SCENE_W, 706 + rndSand() * 120, 1.8 + rndSand() * 2.6);
    g.fillStyle = 'rgba(170,140,90,0.5)'; g.fill();
  }
  /* rocks */
  const rock = (x, y, w, h, c) => {
    ell(g, x, y, w, h); g.fillStyle = c; g.fill();
    ell(g, x - w * 0.3, y - h * 0.42, w * 0.55, h * 0.5); g.fillStyle = mix(c, '#ffffff', 0.14); g.fill();
  };
  rock(120, 706, 130, 58, '#5d7d8c');
  rock(884, 712, 140, 62, '#557586');
  rock(672, 730, 84, 40, '#64869a');
  rock(316, 736, 76, 36, '#64869a');

  /* seaweed */
  const seaweed = (x, baseY, h, c, seed) => {
    const rnd = mulberry32(seed);
    for (let i = 0; i < 5; i++) {
      const bx = x + (i - 2) * 17, sway = (rnd() - 0.5) * 46;
      g.beginPath();
      g.moveTo(bx - 8, baseY);
      g.quadraticCurveTo(bx - 14 + sway, baseY - h * 0.55, bx + sway, baseY - h);
      g.quadraticCurveTo(bx + 14 + sway, baseY - h * 0.55, bx + 8, baseY);
      g.closePath();
      g.fillStyle = i % 2 ? mix(c, '#ffffff', 0.14) : c; g.fill();
    }
  };
  seaweed(66, 730, 300, '#2f8a5f', 211);
  seaweed(940, 736, 340, '#2a7d57', 223);
  seaweed(706, 748, 190, '#35a06b', 227);
  seaweed(262, 752, 160, '#35a06b', 229);

  /* coral cluster (left) — difference removes it */
  const coralBranch = (x, y, s, c) => {
    g.strokeStyle = c; g.lineCap = 'round';
    const branch = (bx, by, len, ang, wid, depth) => {
      if (depth === 0 || len < 12) { circ(g, bx, by, wid * 0.85); g.fillStyle = mix(c, '#ffffff', 0.35); g.fill(); return; }
      const ex = bx + Math.sin(ang) * len, ey = by - Math.cos(ang) * len;
      g.lineWidth = wid;
      line(g, bx, by, ex, ey); g.stroke();
      branch(ex, ey, len * 0.74, ang - 0.42, wid * 0.72, depth - 1);
      branch(ex, ey, len * 0.74, ang + 0.38, wid * 0.72, depth - 1);
      if (depth > 2) branch(ex, ey, len * 0.62, ang + 0.05, wid * 0.66, depth - 1);
    };
    branch(x, y, 74 * s, 0, 19 * s, 4);
  };
  if (!d.has('coral')) coralBranch(138, 700, 1.15, '#f28bb4');
  coralBranch(868, 706, 0.95, '#f2994a');
  /* tube corals + anemone (right) */
  for (let i = 0; i < 7; i++) {
    const tx = 756 + i * 21, th = 44 + (i % 3) * 18;
    rr(g, tx, 724 - th, 16, th, 7); g.fillStyle = i % 2 ? '#b57edc' : '#9a63c9'; g.fill();
    ell(g, tx + 8, 724 - th, 8, 4.5); g.fillStyle = '#e5ccf5'; g.fill();
  }
  const anemone = (x, y) => {
    const rnd = mulberry32(233);
    for (let i = 0; i < 26; i++) {
      const a = -Math.PI / 2 + (rnd() - 0.5) * 1.9;
      const len = 40 + rnd() * 30;
      g.strokeStyle = i % 2 ? '#f6a5c0' : '#e87a9a'; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.sin(a) * len * 0.5, y - Math.cos(a) * len * 0.6,
        x + Math.sin(a) * len, y - Math.cos(a) * len);
      g.stroke();
      circ(g, x + Math.sin(a) * len, y - Math.cos(a) * len, 5.5);
      g.fillStyle = '#ffd6e4'; g.fill();
    }
    ell(g, x, y + 6, 44, 17); g.fillStyle = '#c95f8a'; g.fill();
  };
  anemone(806, 648);
  /* clownfish by anemone */
  const clown = (x, y, s, dir) => {
    fishShape(g, x, y, s, '#f2994a', dir, '#e07a2e');
    g.save(); g.translate(x, y); g.scale(dir, 1);
    g.fillStyle = '#ffffff';
    poly(g, [[14 * s, -19 * s], [24 * s, -17 * s], [24 * s, 17 * s], [14 * s, 19 * s]]); g.fill();
    poly(g, [[-16 * s, -21 * s], [-7 * s, -22 * s], [-7 * s, 22 * s], [-16 * s, 21 * s]]); g.fill();
    g.restore();
    circ(g, x + dir * 27 * s, y - 6 * s, 3 * s); g.fillStyle = '#22303a'; g.fill();
  };
  clown(742, 566, 0.85, 1);
  clown(862, 520, 0.62, -1);

  /* treasure chest (centre) */
  const chx = 500, chy = 760;
  ell(g, chx, chy + 30, 130, 20); g.fillStyle = 'rgba(120,95,55,0.45)'; g.fill();
  if (d.has('chest')) {
    circ(g, chx, chy - 66, 110);
    g.fillStyle = rgrad(g, chx, chy - 66, 8, 110, [[0, rgba('#ffd66e', 0.55)], [1, rgba('#ffd66e', 0)]]); g.fill();
    /* open lid leaning back */
    g.save(); g.translate(chx - 84, chy - 44); g.rotate(-0.62);
    rr(g, 0, -56, 168, 58, 26); g.fillStyle = '#7a4b2d'; g.fill();
    g.fillStyle = '#5d4030'; g.fillRect(74, -56, 20, 58);
    g.restore();
    /* gold heap */
    ell(g, chx, chy - 48, 82, 30); g.fillStyle = '#f2c14e'; g.fill();
    const rndG = mulberry32(239);
    for (let i = 0; i < 26; i++) {
      circ(g, chx - 70 + rndG() * 140, chy - 66 + rndG() * 30, 7 + rndG() * 6);
      g.fillStyle = rndG() > 0.5 ? '#ffd66e' : '#e0a458'; g.fill();
    }
    star(g, chx - 34, chy - 74, 13, '#7fd4c1');
    circ(g, chx + 30, chy - 80, 10); g.fillStyle = '#e87a9a'; g.fill();
    circ(g, chx + 58, chy - 62, 8); g.fillStyle = '#9a63c9'; g.fill();
    for (const [sx2, sy2] of [[chx - 76, chy - 96], [chx + 84, chy - 104], [chx + 6, chy - 118]]) {
      star(g, sx2, sy2, 11, 'rgba(255,240,190,0.95)', 0.3, 4);
    }
  } else {
    /* closed domed lid */
    g.beginPath();
    g.moveTo(chx - 88, chy - 42);
    g.quadraticCurveTo(chx, chy - 118, chx + 88, chy - 42);
    g.closePath();
    g.fillStyle = '#8a5836'; g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 4;
    for (const dx of [-52, 0, 52]) {
      g.beginPath(); g.moveTo(chx + dx, chy - 42);
      g.quadraticCurveTo(chx + dx * 0.8, chy - 96, chx + dx * 0.55, chy - 104 + Math.abs(dx) * 0.35);
      g.stroke();
    }
  }
  rr(g, chx - 88, chy - 46, 176, 76, 10); g.fillStyle = '#7a4b2d'; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 4;
  line(g, chx - 84, chy - 18, chx + 84, chy - 18); g.stroke();
  line(g, chx - 84, chy + 8, chx + 84, chy + 8); g.stroke();
  g.fillStyle = '#4a3548';
  g.fillRect(chx - 88, chy - 46, 18, 76);
  g.fillRect(chx + 70, chy - 46, 18, 76);
  g.fillRect(chx - 10, chy - 46, 20, 76);
  rr(g, chx - 17, chy - 34, 34, 40, 8); g.fillStyle = '#e0a458'; g.fill();
  circ(g, chx, chy - 20, 7); g.fillStyle = '#4a3548'; g.fill();
  g.fillRect(chx - 3.5, chy - 20, 7, 13);

  /* shell with pearl */
  const shx = 332, shy = 778;
  if (d.has('pearl')) {
    g.save(); g.translate(shx, shy - 6); g.rotate(-0.85);
    g.beginPath(); g.moveTo(0, 0);
    g.quadraticCurveTo(-52, -34, -30, -66);
    g.quadraticCurveTo(0, -86, 34, -64);
    g.quadraticCurveTo(54, -32, 0, 0);
    g.closePath(); g.fillStyle = '#f2c6d8'; g.fill();
    g.restore();
    circ(g, shx, shy - 22, 21);
    g.fillStyle = rgrad(g, shx - 7, shy - 30, 2, 24, [[0, '#ffffff'], [0.7, '#f6e3ee'], [1, '#d9a8c4']]); g.fill();
    star(g, shx + 30, shy - 52, 10, 'rgba(255,255,255,0.95)', 0.2, 4);
  }
  g.beginPath(); g.moveTo(shx - 52, shy);
  g.quadraticCurveTo(shx - 56, shy - 44, shx - 22, shy - 56);
  g.quadraticCurveTo(shx + 22, shy - 56, shx + 52, shy);
  g.quadraticCurveTo(shx, shy + 18, shx - 52, shy);
  g.closePath(); g.fillStyle = '#e8a8c4'; g.fill();
  g.strokeStyle = 'rgba(160,90,130,0.65)'; g.lineWidth = 3.5;
  for (const t of [-0.7, -0.35, 0, 0.35, 0.7]) {
    g.beginPath(); g.moveTo(shx, shy + 8);
    g.quadraticCurveTo(shx + t * 52, shy - 26, shx + t * 56, shy - 44 + Math.abs(t) * 16);
    g.stroke();
  }

  /* starfish */
  const sfx = 176, sfy = 772;
  star(g, sfx, sfy, 46, d.has('starfish') ? '#9a63c9' : '#f2994a', 0.5);
  star(g, sfx, sfy, 30, d.has('starfish') ? '#b57edc' : '#f6b26b', 0.5);
  const rndSf = mulberry32(241);
  for (let i = 0; i < 14; i++) {
    const a = rndSf() * TAU, rr2 = rndSf() * 30;
    circ(g, sfx + Math.cos(a) * rr2, sfy + Math.sin(a) * rr2, 3.2);
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill();
  }
  circ(g, sfx, sfy, 6); g.fillStyle = '#c95f3a'; g.fill();
  star(g, 646, 788, 30, '#e87a9a', 1.1);

  /* diver helmet + bubbles */
  const hx = 892, hy = 742;
  circ(g, hx, hy, 52); g.fillStyle = '#c9973f'; g.fill();
  circ(g, hx, hy, 52); g.strokeStyle = '#8a6420'; g.lineWidth = 5; g.stroke();
  circ(g, hx, hy - 4, 30); g.fillStyle = '#2a5f7d'; g.fill();
  circ(g, hx, hy - 4, 30); g.strokeStyle = '#8a6420'; g.lineWidth = 7; g.stroke();
  poly(g, [[hx - 26, hy - 28], [hx - 8, hy - 30], [hx - 24, hy + 6], [hx - 30, hy + 2]]);
  g.fillStyle = 'rgba(220,250,255,0.5)'; g.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    circ(g, hx + Math.cos(a) * 44, hy + Math.sin(a) * 44, 4.6);
    g.fillStyle = '#8a6420'; g.fill();
  }
  rr(g, hx - 56, hy + 44, 112, 16, 7); g.fillStyle = '#a87a2e'; g.fill();
  if (!d.has('bubbles')) {
    const rndB = mulberry32(251);
    for (let i = 0; i < 20; i++) {
      const t = i / 20;
      const bx = hx - 6 + Math.sin(t * 9) * 26 + (rndB() - 0.5) * 22;
      const by = hy - 70 - t * 330;
      const br = 5 + t * 13 + rndB() * 4;
      circ(g, bx, by, br);
      g.fillStyle = 'rgba(210,245,255,0.28)'; g.fill();
      g.strokeStyle = 'rgba(235,252,255,0.85)'; g.lineWidth = 2.4; g.stroke();
      circ(g, bx - br * 0.35, by - br * 0.35, br * 0.26);
      g.fillStyle = 'rgba(255,255,255,0.9)'; g.fill();
    }
  }

  /* turtle */
  if (!d.has('turtle')) {
    const tx = 238, ty = 212;
    ell(g, tx - 58, ty + 34, 34, 15, 0.7); g.fillStyle = '#5d9e6e'; g.fill();
    ell(g, tx + 52, ty + 40, 36, 16, -0.5); g.fill();
    ell(g, tx - 66, ty - 22, 30, 13, -0.6); g.fill();
    ell(g, tx, ty, 86, 58); g.fillStyle = '#3e7d52'; g.fill();
    ell(g, tx, ty - 6, 72, 46); g.fillStyle = '#4c9459'; g.fill();
    const plates = [[0, -16, 30], [-44, 2, 22], [44, 2, 22], [-22, -34, 20], [24, -34, 20], [0, 22, 24]];
    for (const p of plates) {
      poly(g, [[tx + p[0] - p[2], ty + p[1]], [tx + p[0] - p[2] * 0.5, ty + p[1] - p[2] * 0.8],
               [tx + p[0] + p[2] * 0.5, ty + p[1] - p[2] * 0.8], [tx + p[0] + p[2], ty + p[1]],
               [tx + p[0] + p[2] * 0.5, ty + p[1] + p[2] * 0.8], [tx + p[0] - p[2] * 0.5, ty + p[1] + p[2] * 0.8]]);
      g.fillStyle = '#35704a'; g.fill();
      g.strokeStyle = 'rgba(220,245,220,0.5)'; g.lineWidth = 2.5; g.stroke();
    }
    ell(g, tx + 96, ty - 16, 27, 21, 0.25); g.fillStyle = '#5d9e6e'; g.fill();
    circ(g, tx + 106, ty - 24, 4.6); g.fillStyle = '#1d2b22'; g.fill();
    circ(g, tx + 107.5, ty - 25.5, 1.7); g.fillStyle = '#ffffff'; g.fill();
    g.strokeStyle = '#2f5d3e'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.arc(tx + 108, ty - 12, 8, 0.3, 1.9); g.stroke();
    circ(g, tx + 94, ty - 8, 6); g.fillStyle = 'rgba(240,150,150,0.55)'; g.fill();
    ell(g, tx + 70, ty + 44, 38, 16, -0.7); g.fillStyle = '#5d9e6e'; g.fill();
  }

  /* fish school — centre fish changes colour */
  const school = [
    [452, 268, 0.8, '#f2c14e'], [548, 232, 0.92, '#f2994a'], [640, 276, 0.78, '#f2c14e'],
    [500, 356, 0.7, '#7fd4c1'], [706, 352, 0.66, '#f2c14e'], [404, 348, 0.62, '#e87a9a'],
  ];
  for (const f of school) fishShape(g, f[0], f[1], f[2], f[3], 1);
  fishShape(g, 580, 330, 1.12, d.has('fish') ? '#9a63c9' : '#f2994a', 1,
    d.has('fish') ? '#7d4a9e' : '#d97b2e');
  /* small background fish */
  const rndBf = mulberry32(257);
  for (let i = 0; i < 12; i++) {
    const fx = 60 + rndBf() * 880, fy = 90 + rndBf() * 300;
    if (fx > 380 && fx < 760 && fy > 180) continue;
    fishShape(g, fx, fy, 0.34 + rndBf() * 0.2, 'rgba(160,215,240,0.55)', rndBf() > 0.5 ? 1 : -1, 'rgba(140,200,230,0.5)');
  }
  /* jellyfish */
  const jelly = (x, y, s, c) => {
    g.beginPath(); g.arc(x, y, 34 * s, Math.PI, TAU);
    g.quadraticCurveTo(x + 20 * s, y + 14 * s, x, y + 10 * s);
    g.quadraticCurveTo(x - 20 * s, y + 14 * s, x - 34 * s, y);
    g.closePath(); g.fillStyle = c; g.fill();
    g.strokeStyle = c; g.lineWidth = 5 * s; g.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      g.beginPath(); g.moveTo(x + i * 13 * s, y + 10 * s);
      g.quadraticCurveTo(x + i * 17 * s, y + 44 * s, x + i * 11 * s, y + 74 * s);
      g.stroke();
    }
    circ(g, x - 11 * s, y - 14 * s, 4 * s); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fill();
  };
  jelly(120, 356, 0.9, 'rgba(246,165,192,0.75)');
  jelly(872, 196, 0.7, 'rgba(165,200,246,0.7)');
}

/* ================= registry ================= */
const SCENES = [
  {
    id: 'cafe', name: 'Cozy Café', subtitle: 'Morning light, warm croissants', par: 90, pad: 196,
    diffs: [
      { id: 'lamp', x: 502, y: 92, r: 74, label: 'The middle lamp changed colour' },
      { id: 'clock', x: 502, y: 252, r: 76, label: 'The clock shows a different time' },
      { id: 'cat', x: 208, y: 402, r: 88, label: 'The cat left the windowsill' },
      { id: 'cupcake', x: 588, y: 500, r: 72, label: 'A cupcake is missing from the stand' },
      { id: 'flowers', x: 878, y: 548, r: 92, label: 'The plant lost its flowers' },
    ],
    draw: drawCafe,
  },
  {
    id: 'harbor', name: 'Harbor at Dusk', subtitle: 'Last light over the water', par: 110, pad: 174.61,
    diffs: [
      { id: 'gull', x: 178, y: 268, r: 70, label: 'An extra gull joined the sky' },
      { id: 'lighthouse', x: 852, y: 408, r: 98, label: 'The lighthouse stripes changed colour' },
      { id: 'sail', x: 346, y: 500, r: 96, label: 'The sail gained a red stripe' },
      { id: 'lantern', x: 168, y: 606, r: 66, label: 'The dock lantern went dark' },
      { id: 'hull', x: 596, y: 700, r: 96, label: 'The fishing boat changed colour' },
      { id: 'crate', x: 250, y: 664, r: 74, label: 'An extra crate appeared on the dock' },
    ],
    draw: drawHarbor,
  },
  {
    id: 'greenhouse', name: 'Botanical Greenhouse', subtitle: 'Glass, ferns and fountain spray', par: 120, pad: 220,
    diffs: [
      { id: 'hanger', x: 150, y: 178, r: 88, label: 'The hanging planter vanished' },
      { id: 'butterfly', x: 688, y: 292, r: 72, label: 'The butterfly fluttered away' },
      { id: 'bloom', x: 258, y: 462, r: 86, label: 'Pink blooms opened on the monstera' },
      { id: 'pot', x: 854, y: 484, r: 72, label: 'The middle pot gained stripes' },
      { id: 'fountain', x: 500, y: 576, r: 104, label: 'The fountain stopped flowing' },
      { id: 'can', x: 850, y: 706, r: 92, label: 'The watering can changed colour' },
    ],
    draw: drawGreenhouse,
  },
  {
    id: 'market', name: 'Night Market', subtitle: 'Lanterns, fruit and festival lights', par: 130, pad: 164.81,
    diffs: [
      { id: 'starlantern', x: 500, y: 196, r: 84, label: 'The star lantern is missing' },
      { id: 'awning', x: 228, y: 388, r: 104, label: 'The fruit stall awning changed colour' },
      { id: 'fruit', x: 128, y: 544, r: 88, label: 'The oranges became apples' },
      { id: 'sign', x: 848, y: 444, r: 78, label: 'The shop sign changed its symbol' },
      { id: 'cat', x: 462, y: 714, r: 76, label: 'The market cat wandered off' },
      { id: 'balloon', x: 858, y: 540, r: 76, label: 'An extra pink balloon appeared' },
    ],
    draw: drawMarket,
  },
  {
    id: 'cabin', name: 'Mountain Cabin', subtitle: 'Snow, woodsmoke and moonlight', par: 140, pad: 185,
    diffs: [
      { id: 'moon', x: 848, y: 132, r: 76, label: 'The full moon became a crescent' },
      { id: 'smoke', x: 552, y: 178, r: 96, label: 'The chimney smoke disappeared' },
      { id: 'wreath', x: 376, y: 556, r: 66, label: 'The door wreath is gone' },
      { id: 'sled', x: 680, y: 688, r: 96, label: 'The sled (and its gift) vanished' },
      { id: 'scarf', x: 716, y: 626, r: 78, label: 'The snowman swapped scarf colour' },
      { id: 'deer', x: 856, y: 640, r: 104, label: 'The deer slipped into the forest' },
    ],
    draw: drawCabin,
  },
  {
    id: 'aquarium', name: 'The Aquarium', subtitle: 'Seven secrets under the sea', par: 160, pad: 146.83,
    diffs: [
      { id: 'turtle', x: 248, y: 212, r: 104, label: 'The turtle swam away' },
      { id: 'fish', x: 580, y: 330, r: 86, label: 'The lead fish turned purple' },
      { id: 'bubbles', x: 888, y: 478, r: 92, label: 'The bubble column stopped' },
      { id: 'coral', x: 138, y: 588, r: 104, label: 'The pink coral is missing' },
      { id: 'chest', x: 500, y: 706, r: 108, label: 'The treasure chest opened' },
      { id: 'pearl', x: 332, y: 752, r: 74, label: 'The shell opened to reveal a pearl' },
      { id: 'starfish', x: 176, y: 772, r: 68, label: 'The starfish changed colour' },
    ],
    draw: drawAquarium,
  },
];
