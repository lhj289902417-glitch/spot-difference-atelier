'use strict';
/*
 * Spotlight Atelier — a spot-the-difference gallery game.
 * Six procedurally painted scenes hang side by side (Original / Altered);
 * click either painting to ring a difference. Plain Canvas 2D, no assets.
 *
 * Screenshot / demo staging via URL parameters (the game is fully playable
 * without them): ?demo=1 unlocks every scene, ?scene=N&found=K starts scene
 * N with K differences already ringed, ?screen=win shows the win card,
 * ?stars=3,2,0,0,0,0 presets gallery stars, ?hint=1 shows a hint pulse,
 * ?freeze=1 pins decorative animation to a fixed phase.
 */
(() => {
  const W = 1280, H = 720;
  const canvas = document.getElementById('stage');
  const g = canvas.getContext('2d');
  const { clamp, lerp, easeOut, easeOutBack, mulberry32, mix, rgba, rr, circ, ell, poly, line, vgrad, rgrad, star, fmtTime } = Util;

  const COL = {
    ink: '#f3ead8', dim: '#c9bcd8', faint: '#9a8bb0',
    gold: '#e8b95a', goldSoft: '#ffd98a', coral: '#e87a6b', teal: '#5fc9b8',
    panel: '#2c2140', panelHi: '#3a2c54', border: 'rgba(232,185,90,0.45)',
    good: '#7fd48a', bad: '#ff8a7a',
  };
  const SERIF = 'Georgia, "Times New Roman", serif';
  const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

  /* ---------- layout ---------- */
  const FRAME = { y: 104, w: 604, h: 508, lx: 24, rx: 652 };
  const IMG = { w: 586, h: 490, y: 113, lx: 33, rx: 661 };
  const imgX = panel => (panel === 0 ? IMG.lx : IMG.rx);

  /* ---------- persistence ---------- */
  const SAVE_KEY = 'spotlight-atelier-v1';
  let save = { stars: {}, best: {}, unlocked: 1, muted: false };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) save = Object.assign(save, JSON.parse(raw));
  } catch (e) { /* storage unavailable — play session-only */ }
  function persist() {
    if (params.has('demo') || params.has('scene') || params.has('screen')) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }

  /* ---------- URL staging parameters ---------- */
  const params = new URLSearchParams(location.search);
  const DEMO = params.has('demo');
  const FREEZE = params.has('freeze');
  const num = (key, fallback) => {
    const v = parseFloat(params.get(key));
    return Number.isFinite(v) ? v : fallback;
  };

  /* ---------- state ---------- */
  const S = {
    screen: 'menu',           // 'menu' | 'play'
    overlay: null,            // null | 'pause' | 'win'
    sceneIdx: 0,
    found: new Set(),
    foundAt: new Map(),
    score: 0, mistakes: 0, streak: 0, bestStreak: 0,
    hintsLeft: 3, hintsUsed: 0,
    hintId: null, hintUntil: 0,
    elapsedBase: 0, startedAt: 0, running: false,
    message: '', messageColor: COL.dim, messageAt: 0,
    wrongMarks: [], popups: [],
    shakePanel: -1, shakeAt: 0,
    winAt: 0, winStars: 0, timeBonus: 0, finalTime: 0,
    kb: { active: false, panel: 1, x: 500, y: 417 },
    mouse: { x: -99, y: -99 },
    menuStars: null,
  };
  let buttons = [];

  const animNow = () => (FREEZE ? 1400 : performance.now());
  const eventTime = () => animNow() - (FREEZE ? 1000 : 0);
  const scene = () => SCENES[S.sceneIdx];

  function elapsed() {
    let t = S.elapsedBase;
    if (S.running && !FREEZE) t += (performance.now() - S.startedAt) / 1000;
    return t;
  }
  function freezeTimer() {
    S.elapsedBase = elapsed();
    S.running = false;
  }
  function resumeTimer() {
    S.startedAt = performance.now();
    S.running = true;
  }
  function setMessage(text, color) {
    S.message = text;
    S.messageColor = color || COL.dim;
    S.messageAt = eventTime();
  }

  /* ---------- scene image cache ---------- */
  const imgCache = new Map();
  function sceneImage(idx, altered) {
    const key = idx + (altered ? 'R' : 'L');
    if (imgCache.has(key)) return imgCache.get(key);
    const c = document.createElement('canvas');
    c.width = IMG.w * 2; c.height = IMG.h * 2;
    const cg = c.getContext('2d');
    cg.scale(c.width / SCENE_W, c.height / SCENE_H);
    const diffs = altered ? new Set(SCENES[idx].diffs.map(d => d.id)) : new Set();
    SCENES[idx].draw(cg, diffs);
    imgCache.set(key, c);
    return c;
  }

  /* ---------- background ---------- */
  let bgCache = null;
  function background() {
    if (bgCache) return bgCache;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const b = c.getContext('2d');
    vgrad(b, 0, 0, W, H, [[0, '#241832'], [0.62, '#1d1429'], [1, '#150e20']]);
    const rnd = mulberry32(7);
    for (let i = 0; i < 900; i++) {
      circ(b, rnd() * W, rnd() * H, 1.1);
      b.fillStyle = 'rgba(255,240,210,' + (0.02 + rnd() * 0.05) + ')'; b.fill();
    }
    b.fillStyle = 'rgba(232,185,90,0.16)';
    b.fillRect(0, 618, W, 2);
    vgrad(b, 0, 620, W, 100, [[0, 'rgba(0,0,0,0.22)'], [1, 'rgba(0,0,0,0.45)']]);
    const vg = rgrad(b, W / 2, H / 2, H * 0.42, H * 0.95, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.42)']]);
    b.fillStyle = vg; b.fillRect(0, 0, W, H);
    bgCache = c;
    return c;
  }
  function spotlights() {
    for (const sx of [220, 640, 1060]) {
      poly(g, [[sx - 26, 0], [sx + 26, 0], [sx + 210, 640], [sx - 210, 640]]);
      g.fillStyle = rgrad(g, sx, 60, 10, 620, [[0, 'rgba(255,230,170,0.13)'], [1, 'rgba(255,230,170,0)']]);
      g.fill();
      ell(g, sx, 648, 200, 26); g.fillStyle = 'rgba(255,230,170,0.05)'; g.fill();
    }
  }
  function dustMotes(now) {
    const rnd = mulberry32(19);
    for (let i = 0; i < 42; i++) {
      const bx = rnd() * W, by = rnd() * H, ph = rnd() * 6.28, sp = 0.00012 + rnd() * 0.0002;
      const x = bx + Math.sin(now * sp + ph) * 26;
      const y = by + Math.cos(now * sp * 0.8 + ph) * 18;
      circ(g, x, y, 1.6);
      g.fillStyle = 'rgba(255,236,190,' + (0.1 + 0.12 * (0.5 + 0.5 * Math.sin(now * 0.001 + ph))) + ')';
      g.fill();
    }
  }

  /* ---------- text + widgets ---------- */
  function text(str, x, y, size, color, align, weight, font) {
    g.font = (weight || 400) + ' ' + size + 'px ' + (font || SANS);
    g.textAlign = align || 'left';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(str, x, y);
  }
  function button(x, y, w, h, label, action, opts) {
    opts = opts || {};
    const hover = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
    const disabled = !!opts.disabled;
    rr(g, x, y, w, h, opts.radius || 12);
    g.fillStyle = disabled ? 'rgba(44,33,64,0.55)'
      : opts.primary ? (hover ? '#f0c670' : COL.gold)
      : (hover ? COL.panelHi : COL.panel);
    g.fill();
    g.strokeStyle = disabled ? 'rgba(154,139,176,0.3)' : opts.primary ? '#c99a3f' : COL.border;
    g.lineWidth = 1.6; g.stroke();
    const fg = disabled ? COL.faint : opts.primary ? '#3a2a10' : COL.ink;
    if (label && opts.icon) {
      const iconS = Math.min(w, h) * 0.3;
      g.font = '600 ' + (opts.fontSize || 17) + 'px ' + SANS;
      const labelW = g.measureText(label).width;
      const total = iconS * 2 + 10 + labelW;
      drawIcon(opts.icon, x + w / 2 - total / 2 + iconS, y + h / 2, iconS, fg);
      text(label, x + w / 2 + (iconS * 2 + 10) / 2, y + h / 2 + 1, opts.fontSize || 17, fg, 'center', 600);
    } else if (opts.icon) {
      drawIcon(opts.icon, x + w / 2, y + h / 2, Math.min(w, h) * 0.34, fg);
    } else if (label) {
      text(label, x + w / 2, y + h / 2 + 1, opts.fontSize || 17, fg, 'center', 600);
    }
    if (opts.badge !== undefined) {
      circ(g, x + w - 4, y + 4, 13);
      g.fillStyle = disabled ? '#55496e' : COL.coral; g.fill();
      g.strokeStyle = '#1d1429'; g.lineWidth = 2.4; g.stroke();
      text(String(opts.badge), x + w - 4, y + 5, 14, '#fff', 'center', 700);
    }
    if (!disabled) buttons.push({ x, y, w, h, action });
    return hover;
  }
  function drawIcon(kind, x, y, s, color) {
    g.save();
    g.translate(x, y);
    g.strokeStyle = color; g.fillStyle = color;
    g.lineWidth = Math.max(2.4, s * 0.16); g.lineCap = 'round'; g.lineJoin = 'round';
    if (kind === 'hint') {
      circ(g, 0, -s * 0.22, s * 0.62); g.stroke();
      line(g, -s * 0.34, s * 0.52, s * 0.34, s * 0.52); g.stroke();
      line(g, -s * 0.26, s * 0.82, s * 0.26, s * 0.82); g.stroke();
      circ(g, 0, -s * 0.22, s * 0.2); g.fill();
    } else if (kind === 'pause') {
      rr(g, -s * 0.55, -s * 0.7, s * 0.36, s * 1.4, s * 0.12); g.fill();
      rr(g, s * 0.19, -s * 0.7, s * 0.36, s * 1.4, s * 0.12); g.fill();
    } else if (kind === 'play') {
      poly(g, [[-s * 0.45, -s * 0.72], [s * 0.68, 0], [-s * 0.45, s * 0.72]]); g.fill();
    } else if (kind === 'sound' || kind === 'muted') {
      poly(g, [[-s * 0.85, -s * 0.3], [-s * 0.38, -s * 0.3], [s * 0.12, -s * 0.78],
               [s * 0.12, s * 0.78], [-s * 0.38, s * 0.3], [-s * 0.85, s * 0.3]]);
      g.fill();
      if (kind === 'sound') {
        g.beginPath(); g.arc(s * 0.3, 0, s * 0.52, -0.9, 0.9); g.stroke();
        g.beginPath(); g.arc(s * 0.3, 0, s * 0.85, -0.9, 0.9); g.stroke();
      } else {
        line(g, s * 0.34, -s * 0.42, s * 0.92, s * 0.42); g.stroke();
        line(g, s * 0.92, -s * 0.42, s * 0.34, s * 0.42); g.stroke();
      }
    } else if (kind === 'gallery') {
      for (const [dx, dy] of [[-0.62, -0.62], [0.14, -0.62], [-0.62, 0.14], [0.14, 0.14]]) {
        rr(g, dx * s, dy * s, s * 0.48, s * 0.48, s * 0.1); g.fill();
      }
    } else if (kind === 'restart') {
      g.beginPath(); g.arc(0, 0, s * 0.68, -0.5, Math.PI * 1.55); g.stroke();
      poly(g, [[s * 0.28, -s * 0.98], [s * 0.86, -s * 0.62], [s * 0.3, -s * 0.3]]); g.fill();
    } else if (kind === 'clock') {
      circ(g, 0, 0, s * 0.82); g.stroke();
      line(g, 0, 0, 0, -s * 0.52); g.stroke();
      line(g, 0, 0, s * 0.4, s * 0.18); g.stroke();
    } else if (kind === 'lock') {
      rr(g, -s * 0.62, -s * 0.08, s * 1.24, s * 0.95, s * 0.18); g.fill();
      g.beginPath(); g.arc(0, -s * 0.08, s * 0.42, Math.PI, 0); g.stroke();
      circ(g, 0, s * 0.34, s * 0.15); g.fillStyle = '#241832'; g.fill();
    } else if (kind === 'next') {
      poly(g, [[-s * 0.6, -s * 0.72], [s * 0.28, 0], [-s * 0.6, s * 0.72]]); g.fill();
      rr(g, s * 0.42, -s * 0.72, s * 0.3, s * 1.44, s * 0.1); g.fill();
    }
    g.restore();
  }
  function starRow(x, y, r, earned, gap) {
    for (let i = 0; i < 3; i++) {
      const sx = x + i * (gap || r * 2.3);
      if (i < earned) {
        star(g, sx, y, r, COL.gold);
        star(g, sx, y, r * 0.62, COL.goldSoft);
      } else {
        star(g, sx, y, r, 'rgba(154,139,176,0.35)');
        star(g, sx, y, r * 0.72, 'rgba(36,24,50,0.9)');
      }
    }
  }

  /* ---------- game flow ---------- */
  function startScene(idx, staging) {
    staging = staging || {};
    S.sceneIdx = clamp(idx, 0, SCENES.length - 1);
    S.screen = 'play';
    S.overlay = null;
    S.found = new Set();
    S.foundAt = new Map();
    S.score = staging.score || 0;
    S.mistakes = staging.mistakes || 0;
    S.streak = staging.streak || 0;
    S.bestStreak = S.streak;
    S.hintsLeft = staging.hintsLeft !== undefined ? staging.hintsLeft : 3;
    S.hintsUsed = 3 - S.hintsLeft;
    S.hintId = null;
    S.wrongMarks = []; S.popups = [];
    S.elapsedBase = staging.time || 0;
    S.kb.active = false;
    const pre = Math.min(staging.found || 0, scene().diffs.length);
    for (let i = 0; i < pre; i++) {
      S.found.add(scene().diffs[i].id);
      S.foundAt.set(scene().diffs[i].id, eventTime());
    }
    resumeTimer();
    setMessage('Find ' + scene().diffs.length + ' differences — click either painting.', COL.dim);
    Sound.startPad(scene().pad);
    if (staging.hint) useHint(true);
    if (staging.win) completeScene(true);
  }
  function toMenu() {
    S.screen = 'menu';
    S.overlay = null;
    freezeTimer();
    Sound.stopPad();
  }
  function toggleMute() {
    save.muted = !save.muted;
    Sound.setMuted(save.muted);
    persist();
  }
  function useHint(staged) {
    if (S.overlay || S.hintsLeft <= 0) return;
    const remaining = scene().diffs.filter(d => !S.found.has(d.id));
    if (!remaining.length) return;
    const pick = staged ? remaining[0] : remaining[Math.floor(Math.random() * remaining.length)];
    S.hintId = pick.id;
    S.hintUntil = animNow() + 2600;
    if (!staged) {
      S.hintsLeft--;
      S.hintsUsed++;
      S.score = Math.max(0, S.score - 50);
      setMessage('Hint used (−50) — watch the pulsing ring.', COL.goldSoft);
      Sound.hint();
    }
  }
  function markAt(panel, sx, sy) {
    if (S.screen !== 'play' || S.overlay) return;
    const diffs = scene().diffs;
    let best = null, bestDist = Infinity;
    for (const d of diffs) {
      const dist = Math.hypot(sx - d.x, sy - d.y);
      if (dist <= Math.max(d.r, 54) && dist < bestDist) { best = d; bestDist = dist; }
    }
    const px = imgX(panel) + (sx / SCENE_W) * IMG.w;
    const py = IMG.y + (sy / SCENE_H) * IMG.h;
    if (best && S.found.has(best.id)) {
      setMessage('Already ringed — keep looking.', COL.dim);
      Sound.uiClick();
      return;
    }
    if (best) {
      S.found.add(best.id);
      S.foundAt.set(best.id, animNow());
      if (S.hintId === best.id) S.hintId = null;
      const gained = 100 + Math.min(S.streak, 5) * 20;
      S.score += gained;
      S.streak++;
      S.bestStreak = Math.max(S.bestStreak, S.streak);
      S.popups.push({ x: px, y: py - 14, text: '+' + gained, at: animNow(), color: COL.goldSoft });
      setMessage('Found it: ' + best.label + '.', COL.good);
      Sound.good(S.streak);
      if (S.found.size === diffs.length) {
        S.winAt = animNow() + 650;
        freezeTimer();
        setTimeout(() => { if (S.screen === 'play' && !S.overlay) completeScene(false); }, FREEZE ? 0 : 680);
      }
    } else {
      S.mistakes++;
      S.streak = 0;
      S.score = Math.max(0, S.score - 30);
      S.elapsedBase += 5;
      S.wrongMarks.push({ panel, x: sx, y: sy, at: animNow() });
      S.shakePanel = panel;
      S.shakeAt = animNow();
      S.popups.push({ x: px, y: py - 14, text: '−30 · +5s', at: animNow(), color: COL.bad });
      setMessage('Not there — 5 second penalty. Trust your eyes.', COL.bad);
      Sound.bad();
    }
  }
  function completeScene(staged) {
    const sc = scene();
    S.finalTime = elapsed();
    S.timeBonus = Math.max(0, Math.round((sc.par * 2 - S.finalTime) * 2 / 10) * 10);
    if (!staged) S.score += S.timeBonus;
    else S.score += S.timeBonus;
    S.winStars = (S.mistakes <= 1 && S.hintsUsed === 0 && S.finalTime <= sc.par) ? 3
      : (S.mistakes <= 3 && S.finalTime <= sc.par * 1.6) ? 2 : 1;
    S.overlay = 'win';
    S.winAt = animNow() - (staged ? 1100 : 0);
    freezeTimer();
    if (!staged) {
      const id = sc.id;
      save.stars[id] = Math.max(save.stars[id] || 0, S.winStars);
      save.best[id] = Math.max(save.best[id] || 0, S.score);
      save.unlocked = Math.max(save.unlocked, Math.min(SCENES.length, S.sceneIdx + 2));
      persist();
      Sound.win();
    }
  }

  /* ---------- drawing: menu ---------- */
  function unlockedCount() { return DEMO ? SCENES.length : save.unlocked; }
  function starsFor(idx) {
    if (S.menuStars && S.menuStars[idx] !== undefined) return S.menuStars[idx];
    return save.stars[SCENES[idx].id] || 0;
  }
  function drawMenu(now) {
    g.drawImage(background(), 0, 0);
    spotlights();
    dustMotes(now);
    text('SPOTLIGHT ATELIER', W / 2, 62, 52, COL.ink, 'center', 700, SERIF);
    text('Six paintings hang in pairs. One of each pair has been quietly altered — ring every difference.',
      W / 2, 104, 17.5, COL.dim, 'center', 400);
    const totalStars = SCENES.reduce((sum, _s, i) => sum + starsFor(i), 0);
    rr(g, W / 2 - 92, 122, 184, 34, 17);
    g.fillStyle = 'rgba(44,33,64,0.85)'; g.fill();
    g.strokeStyle = COL.border; g.lineWidth = 1.4; g.stroke();
    star(g, W / 2 - 58, 139, 11, COL.gold);
    text(totalStars + ' / ' + SCENES.length * 3 + ' stars', W / 2 + 12, 140, 16.5, COL.ink, 'center', 600);
    button(W - 76, 26, 52, 52, null, toggleMute, { icon: save.muted ? 'muted' : 'sound', radius: 14 });

    const cardW = 368, cardH = 224, gap = 24;
    const x0 = (W - cardW * 3 - gap * 2) / 2, y0 = 172;
    SCENES.forEach((sc, i) => {
      const cx = x0 + (i % 3) * (cardW + gap);
      const cy = y0 + Math.floor(i / 3) * (cardH + 20);
      const locked = i >= unlockedCount();
      const hover = !locked && S.mouse.x >= cx && S.mouse.x <= cx + cardW &&
        S.mouse.y >= cy && S.mouse.y <= cy + cardH;
      const lift = hover ? -5 : 0;
      rr(g, cx + 4, cy + 8 + lift, cardW, cardH, 16);
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fill();
      rr(g, cx, cy + lift, cardW, cardH, 16);
      g.fillStyle = hover ? COL.panelHi : COL.panel; g.fill();
      g.strokeStyle = hover ? COL.gold : COL.border; g.lineWidth = hover ? 2.2 : 1.5; g.stroke();
      /* thumbnail in a gilt frame */
      const tx = cx + 14, ty = cy + 14 + lift, tw = cardW - 28, th = 138;
      rr(g, tx - 4, ty - 4, tw + 8, th + 8, 9);
      g.fillStyle = '#8a6420'; g.fill();
      g.save();
      rr(g, tx, ty, tw, th, 6); g.clip();
      g.drawImage(sceneImage(i, false), tx, ty, tw, th);
      if (locked) { g.fillStyle = 'rgba(21,14,32,0.72)'; g.fillRect(tx, ty, tw, th); }
      g.restore();
      if (locked) {
        drawIcon('lock', cx + cardW / 2, ty + th / 2 - 8, 30, COL.goldSoft);
        text('Finish the previous painting to unlock', cx + cardW / 2, ty + th / 2 + 38, 14.5, COL.dim, 'center', 500);
      }
      text((i + 1) + '. ' + sc.name, cx + 18, cy + 178 + lift, 21, COL.ink, 'left', 700, SERIF);
      starRow(cx + cardW - 96, cy + 178 + lift, 12, starsFor(i), 30);
      text(sc.diffs.length + ' differences · par ' + fmtTime(sc.par) +
        (save.best[sc.id] ? ' · best ' + save.best[sc.id] : ''),
        cx + 18, cy + 204 + lift, 15, COL.faint, 'left', 500);
      if (!locked) buttons.push({ x: cx, y: cy, w: cardW, h: cardH, action: () => { Sound.uiClick(); startScene(i); } });
    });
    text('Click a painting to begin · H hint · P pause · M mute · Arrow keys + Enter for keyboard play',
      W / 2, H - 26, 15.5, COL.faint, 'center', 500);
  }

  /* ---------- drawing: play ---------- */
  function drawFrame(panel, now) {
    const fx = panel === 0 ? FRAME.lx : FRAME.rx;
    let shake = 0;
    if (S.shakePanel === panel) {
      const t = (now - S.shakeAt) / 320;
      if (t < 1) shake = Math.sin(t * Math.PI * 5) * 6 * (1 - t);
    }
    g.save();
    g.translate(shake, 0);
    rr(g, fx + 5, FRAME.y + 9, FRAME.w, FRAME.h, 18);
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fill();
    const grad = g.createLinearGradient(fx, FRAME.y, fx + FRAME.w, FRAME.y + FRAME.h);
    grad.addColorStop(0, '#a87a2e'); grad.addColorStop(0.5, '#e8c476'); grad.addColorStop(1, '#8a6420');
    rr(g, fx, FRAME.y, FRAME.w, FRAME.h, 18);
    g.fillStyle = grad; g.fill();
    rr(g, fx + 5, FRAME.y + 5, FRAME.w - 10, FRAME.h - 10, 14);
    g.fillStyle = '#4a3418'; g.fill();
    const ix = imgX(panel);
    g.save();
    rr(g, ix, IMG.y, IMG.w, IMG.h, 8); g.clip();
    g.drawImage(sceneImage(S.sceneIdx, panel === 1), ix, IMG.y, IMG.w, IMG.h);
    g.restore();
    /* brass plaque */
    const label = panel === 0 ? 'I · ORIGINAL' : 'II · ALTERED';
    rr(g, fx + FRAME.w / 2 - 86, FRAME.y + FRAME.h - 15, 172, 26, 8);
    g.fillStyle = '#3a2a10'; g.fill();
    g.strokeStyle = 'rgba(232,185,90,0.65)'; g.lineWidth = 1.3; g.stroke();
    text(label, fx + FRAME.w / 2, FRAME.y + FRAME.h - 1, 13.5, COL.goldSoft, 'center', 700);
    g.restore();
    return shake;
  }
  function sceneToScreen(panel, sx, sy, shake) {
    return {
      x: imgX(panel) + (sx / SCENE_W) * IMG.w + (shake || 0),
      y: IMG.y + (sy / SCENE_H) * IMG.h,
    };
  }
  function drawMarkers(now, shakes) {
    const scale = IMG.w / SCENE_W;
    for (const panel of [0, 1]) {
      for (const d of scene().diffs) {
        const p = sceneToScreen(panel, d.x, d.y, shakes[panel]);
        const r = d.r * scale * 0.78;
        if (S.found.has(d.id)) {
          const t = clamp((now - (S.foundAt.get(d.id) || 0)) / 380, 0, 1);
          const pop = 0.55 + 0.45 * easeOutBack(t);
          circ(g, p.x, p.y, r * pop + 7);
          g.fillStyle = rgba('#ffd66e', 0.16); g.fill();
          circ(g, p.x, p.y, r * pop);
          g.strokeStyle = COL.gold; g.lineWidth = 4.5; g.stroke();
          circ(g, p.x, p.y, r * pop - 5);
          g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.stroke();
          const bx = p.x + r * pop * 0.72, by = p.y - r * pop * 0.72;
          circ(g, bx, by, 13);
          g.fillStyle = COL.gold; g.fill();
          g.strokeStyle = '#7a5a14'; g.lineWidth = 2; g.stroke();
          g.strokeStyle = '#3a2a10'; g.lineWidth = 3.4; g.lineCap = 'round'; g.lineJoin = 'round';
          g.beginPath();
          g.moveTo(bx - 6, by + 0.5); g.lineTo(bx - 1.5, by + 5); g.lineTo(bx + 6.5, by - 5);
          g.stroke();
        } else if (S.hintId === d.id && now < S.hintUntil) {
          const phase = (now % 900) / 900;
          const pr = r * (0.82 + 0.3 * Math.sin(phase * Math.PI * 2));
          circ(g, p.x, p.y, pr + 12);
          g.fillStyle = rgba('#5fc9b8', 0.13); g.fill();
          circ(g, p.x, p.y, pr);
          g.strokeStyle = COL.teal; g.lineWidth = 4;
          g.setLineDash([13, 9]);
          g.lineDashOffset = -now / 28;
          g.stroke();
          g.setLineDash([]);
        }
      }
      /* wrong-click X marks */
      for (const m of S.wrongMarks) {
        if (m.panel !== panel) continue;
        const age = (now - m.at) / 650;
        if (age >= 1) continue;
        const p = sceneToScreen(panel, m.x, m.y, shakes[panel]);
        const s = 17 * (1 - age * 0.25);
        g.globalAlpha = 1 - age;
        g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.lineCap = 'round';
        line(g, p.x - s, p.y - s, p.x + s, p.y + s); g.stroke();
        line(g, p.x + s, p.y - s, p.x - s, p.y + s); g.stroke();
        g.strokeStyle = '#e5484d'; g.lineWidth = 5.5;
        line(g, p.x - s, p.y - s, p.x + s, p.y + s); g.stroke();
        line(g, p.x + s, p.y - s, p.x - s, p.y + s); g.stroke();
        g.globalAlpha = 1;
      }
      /* keyboard crosshair */
      if (S.kb.active && S.kb.panel === panel && !S.overlay) {
        const p = sceneToScreen(panel, S.kb.x, S.kb.y, shakes[panel]);
        const pulse = 30 + Math.sin(now / 240) * 3;
        circ(g, p.x, p.y, pulse);
        g.strokeStyle = COL.teal; g.lineWidth = 3.4; g.stroke();
        circ(g, p.x, p.y, 3.6); g.fillStyle = COL.teal; g.fill();
        g.lineWidth = 3.4; g.lineCap = 'round';
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          line(g, p.x + dx * (pulse + 4), p.y + dy * (pulse + 4),
            p.x + dx * (pulse + 15), p.y + dy * (pulse + 15));
          g.stroke();
        }
      }
    }
    S.wrongMarks = S.wrongMarks.filter(m => now - m.at < 700);
  }
  function drawPlay(now) {
    g.drawImage(background(), 0, 0);
    spotlights();
    const sc = scene();
    /* header */
    button(24, 20, 52, 52, null, () => { Sound.uiClick(); toMenu(); }, { icon: 'gallery', radius: 14 });
    text(sc.name, 92, 38, 27, COL.ink, 'left', 700, SERIF);
    text('Painting ' + (S.sceneIdx + 1) + ' of ' + SCENES.length + ' · ' + sc.subtitle, 92, 66, 15, COL.faint, 'left', 500);
    /* timer */
    const t = elapsed();
    const overPar = t > sc.par;
    rr(g, W / 2 - 118, 18, 236, 56, 16);
    g.fillStyle = 'rgba(44,33,64,0.9)'; g.fill();
    g.strokeStyle = overPar ? 'rgba(232,122,107,0.6)' : COL.border; g.lineWidth = 1.5; g.stroke();
    drawIcon('clock', W / 2 - 82, 46, 17, overPar ? COL.coral : COL.goldSoft);
    text(fmtTime(t), W / 2 - 8, 47, 31, overPar ? COL.coral : COL.ink, 'center', 700);
    text('par ' + fmtTime(sc.par), W / 2 + 72, 47, 14.5, COL.faint, 'center', 600);
    /* score + tools */
    rr(g, 884, 18, 158, 56, 16);
    g.fillStyle = 'rgba(44,33,64,0.9)'; g.fill();
    g.strokeStyle = COL.border; g.lineWidth = 1.5; g.stroke();
    star(g, 914, 46, 13, COL.gold);
    text(String(S.score), 982, 47, 27, COL.ink, 'center', 700);
    button(1056, 20, 52, 52, null, () => useHint(false),
      { icon: 'hint', radius: 14, badge: S.hintsLeft, disabled: S.hintsLeft <= 0 || !!S.overlay });
    button(1116, 20, 52, 52, null, pauseGame, { icon: 'pause', radius: 14, disabled: !!S.overlay });
    button(1176, 20, 52, 52, null, toggleMute, { icon: save.muted ? 'muted' : 'sound', radius: 14 });
    /* par progress bar */
    const frac = clamp(t / (sc.par * 2), 0, 1);
    rr(g, 24, 88, W - 48, 6, 3);
    g.fillStyle = 'rgba(255,255,255,0.1)'; g.fill();
    if (frac > 0) {
      rr(g, 24, 88, Math.max(10, (W - 48) * frac), 6, 3);
      g.fillStyle = frac < 0.5 ? COL.teal : frac < 0.8 ? COL.gold : COL.coral;
      g.fill();
    }
    /* paintings */
    const shakes = [drawFrame(0, now), drawFrame(1, now)];
    drawMarkers(now, shakes);
    dustMotes(now);
    /* footer */
    const fy = 656;
    sc.diffs.forEach((d, i) => {
      const px = 52 + i * 44;
      circ(g, px, fy, 16);
      if (S.found.has(d.id)) {
        g.fillStyle = COL.gold; g.fill();
        g.strokeStyle = '#3a2a10'; g.lineWidth = 3.2; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(px - 6.5, fy + 0.5); g.lineTo(px - 1.5, fy + 5.5); g.lineTo(px + 7, fy - 5.5);
        g.stroke();
      } else {
        g.fillStyle = 'rgba(44,33,64,0.9)'; g.fill();
        g.strokeStyle = COL.border; g.lineWidth = 1.6; g.stroke();
        text('?', px, fy + 1, 16, COL.faint, 'center', 700);
      }
    });
    text(S.found.size + ' / ' + sc.diffs.length + ' found', 52 + sc.diffs.length * 44 + 8, fy + 1, 16.5, COL.dim, 'left', 600);
    const msgAge = now - S.messageAt;
    g.globalAlpha = msgAge < 200 ? msgAge / 200 : 1;
    text(S.message, W / 2 + 90, fy + 1, 17.5, S.messageColor, 'center', 600);
    g.globalAlpha = 1;
    const streakTxt = S.streak >= 2 ? ' · streak x' + S.streak : '';
    text('Mistakes ' + S.mistakes + streakTxt, W - 36, fy + 1, 16.5,
      S.streak >= 2 ? COL.goldSoft : COL.dim, 'right', 600);
    /* floating score popups */
    for (const p of S.popups) {
      const age = (now - p.at) / 1100;
      if (age >= 1) continue;
      g.globalAlpha = 1 - age * age;
      text(p.text, p.x, p.y - age * 46, 23, p.color, 'center', 800);
      g.globalAlpha = 1;
    }
    S.popups = S.popups.filter(p => now - p.at < 1150);
  }
  function pauseGame() {
    if (S.screen !== 'play' || S.overlay) return;
    S.overlay = 'pause';
    freezeTimer();
    Sound.uiClick();
  }
  function resumeGame() {
    S.overlay = null;
    resumeTimer();
    Sound.uiClick();
  }

  /* ---------- drawing: overlays ---------- */
  function dimScreen() {
    g.fillStyle = 'rgba(13,8,22,0.68)';
    g.fillRect(0, 0, W, H);
  }
  function card(x, y, w, h) {
    rr(g, x + 5, y + 10, w, h, 22);
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fill();
    rr(g, x, y, w, h, 22);
    const grad = g.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#35264e'); grad.addColorStop(1, '#271b3d');
    g.fillStyle = grad; g.fill();
    g.strokeStyle = COL.border; g.lineWidth = 2; g.stroke();
  }
  function drawPause() {
    dimScreen();
    const cw = 460, ch = 380, cx = (W - cw) / 2, cy = (H - ch) / 2;
    card(cx, cy, cw, ch);
    text('Paused', W / 2, cy + 62, 40, COL.ink, 'center', 700, SERIF);
    text(scene().name + ' · ' + S.found.size + ' of ' + scene().diffs.length + ' differences found',
      W / 2, cy + 102, 16.5, COL.dim, 'center', 500);
    button(cx + 70, cy + 138, cw - 140, 56, 'Resume', resumeGame, { primary: true, icon: 'play', fontSize: 19 });
    button(cx + 70, cy + 208, cw - 140, 56, 'Restart painting',
      () => { Sound.uiClick(); startScene(S.sceneIdx); }, { icon: 'restart', fontSize: 18 });
    button(cx + 70, cy + 278, cw - 140, 56, 'Back to gallery',
      () => { Sound.uiClick(); toMenu(); }, { icon: 'gallery', fontSize: 18 });
  }
  function confetti(now) {
    const t = (now - S.winAt) / 1000;
    if (t < 0 || t > 4.5) return;
    const rnd = mulberry32(41);
    const cols = ['#e8b95a', '#5fc9b8', '#e87a9a', '#f2994a', '#fdf0d5', '#9a8be8'];
    for (let i = 0; i < 150; i++) {
      const bx = rnd() * W;
      const delay = rnd() * 0.7;
      const fall = (t - delay) * (150 + rnd() * 130);
      if (fall < 0) continue;
      const x = bx + Math.sin(t * 2.4 + i) * 26;
      const y = -24 + fall;
      if (y > H + 30) continue;
      g.save();
      g.translate(x, y);
      g.rotate(t * (2 + rnd() * 3) + i);
      g.globalAlpha = clamp(1.15 - t / 4, 0, 1);
      g.fillStyle = cols[i % cols.length];
      if (i % 4 === 0) { circ(g, 0, 0, 5); g.fill(); }
      else g.fillRect(-6, -3.4, 12, 6.8);
      g.restore();
    }
    g.globalAlpha = 1;
  }
  function drawWin(now) {
    dimScreen();
    confetti(now);
    const sc = scene();
    const last = S.sceneIdx === SCENES.length - 1;
    const cw = 580, ch = 504, cx = (W - cw) / 2, cy = (H - ch) / 2;
    card(cx, cy, cw, ch);
    text(last ? 'Campaign Complete!' : 'Painting Complete!', W / 2, cy + 54, 38, COL.ink, 'center', 700, SERIF);
    text(sc.name + ' — every difference ringed', W / 2, cy + 92, 17, COL.dim, 'center', 500);
    /* animated stars */
    for (let i = 0; i < 3; i++) {
      const sx = W / 2 + (i - 1) * 92, sy = cy + 154;
      const t = clamp((now - S.winAt - 260 - i * 240) / 420, 0, 1);
      const pop = easeOutBack(t);
      const r = 38 * (i === 1 ? 1.18 : 1);
      if (i < S.winStars) {
        if (t > 0) {
          circ(g, sx, sy, r * pop + 16);
          g.fillStyle = rgba('#ffd66e', 0.16 * t); g.fill();
          star(g, sx, sy, r * pop, COL.gold);
          star(g, sx, sy, r * 0.62 * pop, COL.goldSoft);
        }
      } else {
        star(g, sx, sy, r, 'rgba(154,139,176,0.35)');
        star(g, sx, sy, r * 0.74, '#2c2140');
      }
    }
    const rows = [
      ['Time', fmtTime(S.finalTime) + '  (par ' + fmtTime(sc.par) + ')'],
      ['Mistakes', String(S.mistakes)],
      ['Hints used', String(S.hintsUsed)],
      ['Best streak', 'x' + Math.max(1, S.bestStreak)],
      ['Time bonus', '+' + S.timeBonus],
    ];
    rows.forEach((row, i) => {
      const ry = cy + 220 + i * 31;
      text(row[0], cx + 96, ry, 17, COL.faint, 'left', 500);
      text(row[1], cx + cw - 96, ry, 17.5, COL.ink, 'right', 700);
      if (i < rows.length - 1) {
        g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1.4;
        line(g, cx + 96, ry + 15.5, cx + cw - 96, ry + 15.5); g.stroke();
      }
    });
    text('Score  ' + S.score, W / 2, cy + 220 + rows.length * 31 + 14, 27, COL.goldSoft, 'center', 800);
    const by = cy + ch - 76;
    if (!last) {
      button(cx + 44, by, 252, 56, 'Next painting',
        () => { Sound.uiClick(); startScene(S.sceneIdx + 1); }, { primary: true, icon: 'next', fontSize: 18 });
      button(cx + 312, by, 104, 56, 'Replay',
        () => { Sound.uiClick(); startScene(S.sceneIdx); }, { icon: 'restart', fontSize: 16.5 });
      button(cx + 428, by, 108, 56, 'Gallery',
        () => { Sound.uiClick(); toMenu(); }, { icon: 'gallery', fontSize: 16.5 });
    } else {
      button(cx + 64, by, 210, 56, 'Replay finale',
        () => { Sound.uiClick(); startScene(S.sceneIdx); }, { primary: true, icon: 'restart', fontSize: 17.5 });
      button(cx + 290, by, 226, 56, 'Back to gallery',
        () => { Sound.uiClick(); toMenu(); }, { icon: 'gallery', fontSize: 17.5 });
    }
  }

  /* ---------- input ---------- */
  let view = { scale: 1, ox: 0, oy: 0 };
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    view.scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    view.ox = (window.innerWidth - W * view.scale) / 2;
    view.oy = (window.innerHeight - H * view.scale) / 2;
    view.dpr = dpr;
  }
  window.addEventListener('resize', resize);
  resize();

  function toGame(ev) {
    return {
      x: (ev.clientX - view.ox) / view.scale,
      y: (ev.clientY - view.oy) / view.scale,
    };
  }
  canvas.addEventListener('pointermove', ev => { S.mouse = toGame(ev); });
  canvas.addEventListener('pointerdown', ev => {
    Sound.unlock();
    const p = toGame(ev);
    S.mouse = p;
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        b.action();
        return;
      }
    }
    if (S.screen === 'play' && !S.overlay) {
      for (const panel of [0, 1]) {
        const ix = imgX(panel);
        if (p.x >= ix && p.x <= ix + IMG.w && p.y >= IMG.y && p.y <= IMG.y + IMG.h) {
          S.kb.active = false;
          markAt(panel, ((p.x - ix) / IMG.w) * SCENE_W, ((p.y - IMG.y) / IMG.h) * SCENE_H);
          return;
        }
      }
    }
  });
  window.addEventListener('keydown', ev => {
    const key = ev.key.toLowerCase();
    if (key === 'm') { Sound.unlock(); toggleMute(); return; }
    if (S.screen === 'menu') {
      const n = parseInt(key, 10);
      if (n >= 1 && n <= SCENES.length && n - 1 < unlockedCount()) {
        Sound.unlock(); Sound.uiClick(); startScene(n - 1);
      }
      return;
    }
    if (key === 'p' || key === 'escape') {
      if (S.overlay === 'pause') resumeGame();
      else if (!S.overlay) pauseGame();
      return;
    }
    if (S.overlay) return;
    if (key === 'h') { Sound.unlock(); useHint(false); return; }
    const step = ev.shiftKey ? 92 : 38;
    if (key.startsWith('arrow')) {
      ev.preventDefault();
      S.kb.active = true;
      if (key === 'arrowleft') S.kb.x = clamp(S.kb.x - step, 0, SCENE_W);
      if (key === 'arrowright') S.kb.x = clamp(S.kb.x + step, 0, SCENE_W);
      if (key === 'arrowup') S.kb.y = clamp(S.kb.y - step, 0, SCENE_H);
      if (key === 'arrowdown') S.kb.y = clamp(S.kb.y + step, 0, SCENE_H);
    } else if (key === 'tab') {
      ev.preventDefault();
      S.kb.active = true;
      S.kb.panel = S.kb.panel === 0 ? 1 : 0;
    } else if (key === 'enter' || key === ' ') {
      ev.preventDefault();
      Sound.unlock();
      if (S.kb.active) markAt(S.kb.panel, S.kb.x, S.kb.y);
    }
  });

  /* ---------- main loop ---------- */
  function frame() {
    const now = animNow();
    buttons = [];
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#120b1c';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale,
      view.dpr * view.ox, view.dpr * view.oy);
    if (S.screen === 'menu') drawMenu(now);
    else {
      drawPlay(now);
      if (S.overlay === 'pause') { buttons = buttons.filter(b => b.y > 100); drawPause(); }
      if (S.overlay === 'win') { buttons = []; drawWin(now); }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- init (with optional staging) ---------- */
  Sound.setMuted(save.muted || params.has('muted'));
  if (params.has('stars')) {
    S.menuStars = params.get('stars').split(',').map(v => clamp(parseInt(v, 10) || 0, 0, 3));
  }
  if (params.has('scene')) {
    const idx = clamp(Math.round(num('scene', 0)), 0, SCENES.length - 1);
    const win = params.get('screen') === 'win';
    startScene(idx, {
      found: win ? SCENES[idx].diffs.length : Math.round(num('found', 0)),
      time: num('time', 0),
      score: Math.round(num('score', 0)),
      mistakes: Math.round(num('mistakes', 0)),
      streak: Math.round(num('streak', 0)),
      hintsLeft: params.has('hints') ? clamp(Math.round(num('hints', 3)), 0, 3) : 3,
      hint: params.has('hint'),
      win,
    });
    if (params.get('screen') === 'pause') pauseGame();
  }
  requestAnimationFrame(frame);
})();
