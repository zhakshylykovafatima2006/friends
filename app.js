"use strict";
// ========== НАСТРОЙКИ ==========
const TITLES = { heart: "С Новым годом, друзья!", bouquet: "Этот букет — для вас" };
const WORDS = [
  "С Новым годом",
  "Жаңа жылыңмен",
  "Happy New Year",
  "Bonne année",
  "Feliz Año Nuevo",
  "Felice Anno Nuovo",
  "Frohes neues Jahr",
  "새해 복 많이 받으세요",
  "新年快乐",
  "明けましておめでとう",
  "Mutlu yıllar",
  "Szczęśliwego Nowego Roku",
  "ты мой лучший подарок в этом году"
];
const FALLBACK_LETTER = "С Новым годом! Спасибо, что ты есть в моей жизни.";
const CODE = `const friends = getMyFriends();

friends.forEach(friend => {
  friend.hug();
  friend.happiness = Infinity;
});

console.log("С Новым годом! 🎄");`;
// ===============================

const $ = id => document.getElementById(id);
const canvas = $("scene"), ctx = canvas ? canvas.getContext("2d") : null;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const now = () => performance.now() / 1000;

let W = innerWidth || 360, H = innerHeight || 640, dpr = 1;
const view = { zoom: 1, angle: 0, tilt: 0, panX: 0, panY: 0 };
let scene = "intro", since = now(), hits = [], currentGift = null, wishTimer = null;

// ---------- фото для сердца ----------
const sources = [], thumbs = [], rounds = [];
function tile(img, round) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const s = Math.min(img.width, img.height);
  g.imageSmoothingQuality = "high";
  if (round) { g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.clip(); }
  g.drawImage(img, (img.width - s) / 2, (img.height - s) * 0.3, s, s, 0, 0, 256, 256);
  g.strokeStyle = round ? "#ffe3a8" : "#ffd9e2";
  g.lineWidth = 8;
  g.beginPath();
  if (round) g.arc(128, 128, 124, 0, Math.PI * 2);
  else g.rect(4, 4, 248, 248);
  g.stroke();
  return c;
}
function loadPhoto(i) {
  const src = `photos/${String(i).padStart(2, "0")}.jpg`;
  return new Promise(done => {
    const img = new Image();
    img.onload = () => {
      sources.push(src);
      thumbs.push(tile(img, false));
      rounds.push(tile(img, true));
      done(true);
    };
    img.onerror = () => done(false);
    img.src = src;
  });
}
const loaded = (async () => {
  let misses = 0;
  for (let first = 1; first <= 200; first += 10) {
    const ok = await Promise.all(Array.from({ length: 10 }, (_, k) => loadPhoto(first + k)));
    if (ok.some(Boolean)) {
      misses = 0;
    } else if (thumbs.length > 0 && ++misses >= 2) {
      break;
    }
  }
})();
const count = () => thumbs.length || 1;

// ---------- фон ----------
const back = document.createElement("canvas");
let stars = [], flakes = [], customBg = null;
const bgImg = new Image();
bgImg.onload = () => { customBg = bgImg; makeBackground(); };
bgImg.src = "bg.jpg";

function makeBackground() {
  back.width = Math.max(1, Math.round(W * dpr));
  back.height = Math.max(1, Math.round(H * dpr));
  const b = back.getContext("2d");
  b.setTransform(dpr, 0, 0, dpr, 0, 0);

  const glow = (x, y, r, color, sy = 1) => {
    b.save();
    b.translate(x, y);
    b.scale(1, sy);
    const g = b.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    b.fillStyle = g;
    b.fillRect(-r, -r, 2 * r, 2 * r);
    b.restore();
  };

  if (customBg) {
    const k = Math.max(W / customBg.width, H / customBg.height);
    b.drawImage(customBg, (W - customBg.width * k) / 2, (H - customBg.height * k) / 2, customBg.width * k, customBg.height * k);
  } else {
    const sky = b.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#01030d");
    sky.addColorStop(0.45, "#0a1535");
    sky.addColorStop(0.75, "#233b66");
    sky.addColorStop(1, "#44608c");
    b.fillStyle = sky;
    b.fillRect(0, 0, W, H);

    b.globalCompositeOperation = "lighter";
    for (let i = 0; i < 90; i++) {
      const x = (i / 90) * W;
      const y = H * 0.27 + Math.sin(x * 0.011) * H * 0.07 + Math.sin(x * 0.031) * H * 0.025;
      glow(x, y, 26, `rgba(40,${(rand(150, 230) | 0)},160,.035)`, rand(3, 6));
    }
    for (let i = 0; i < 500; i++) {
      b.fillStyle = `rgba(210,225,255,${rand(0.05, 0.5)})`;
      b.fillRect(rand(0, W), Math.pow(Math.random(), 1.6) * H * 0.75, rand(0.4, 1.2), rand(0.4, 1.2));
    }
    b.globalCompositeOperation = "source-over";

    const ridge = (base, amp, top, bottom) => {
      const pts = [[0, H - base]];
      for (let x = 0; x < W + 20; x += 14) {
        pts.push([x, H - base - Math.abs(Math.sin(x * 0.013 + base)) * amp - rand(0, amp * 0.14)]);
      }
      const g = b.createLinearGradient(0, H - base - amp, 0, H);
      g.addColorStop(0, top);
      g.addColorStop(1, bottom);
      b.fillStyle = g;
      b.beginPath();
      b.moveTo(0, H);
      pts.forEach(p => b.lineTo(p[0], p[1]));
      b.lineTo(W + 20, H);
      b.fill();
    };
    ridge(H * 0.17, H * 0.14, "#8fa6c9", "#1b2a4c");
    ridge(H * 0.11, H * 0.08, "#4d648f", "#111d38");

    const snow = b.createLinearGradient(0, H * 0.93, 0, H);
    snow.addColorStop(0, "#a9bcdc");
    snow.addColorStop(1, "#5b6f97");
    b.fillStyle = snow;
    b.beginPath();
    b.moveTo(0, H);
    b.lineTo(0, H * 0.955);
    b.quadraticCurveTo(W * 0.3, H * 0.925, W * 0.6, H * 0.958);
    b.quadraticCurveTo(W * 0.85, H * 0.975, W, H * 0.945);
    b.lineTo(W, H);
    b.fill();
  }

  glow(W * 0.8, H * 0.15, 110, "rgba(200,220,255,.35)");
  stars = Array.from({ length: 70 }, () => ({ x: rand(0, W), y: rand(0, H * 0.6), r: rand(0.6, 1.6), p: rand(0, 7) }));
  flakes = Array.from({ length: 160 }, () => ({ x: Math.random(), y: Math.random(), d: Math.random(), p: rand(0, 7) }));
}

function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth;
  H = innerHeight;
  if (canvas) {
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
  }
  makeBackground();
}
addEventListener("resize", resize);
resize();

function winter(t, dt) {
  if (!ctx) return;
  ctx.drawImage(back, 0, 0, W, H);
  ctx.fillStyle = "#fff";
  for (const s of stars) {
    ctx.globalAlpha = 0.45 + 0.45 * Math.sin(t * 1.6 + s.p);
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const f of flakes) {
    f.y = (f.y + (0.018 + f.d * 0.06) * dt) % 1;
    ctx.globalAlpha = 0.25 + f.d * 0.55;
    ctx.beginPath();
    ctx.arc(f.x * W + Math.sin(t * 0.8 + f.p) * 14, f.y * H, 0.5 + f.d * f.d * 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function studio() {
  if (!ctx) return;
  ctx.fillStyle = "#020308";
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H * 0.48, 0, W / 2, H * 0.48, Math.max(W, H) * 0.65);
  g.addColorStop(0, "#0c1329");
  g.addColorStop(0.55, "#050712");
  g.addColorStop(1, "#010205");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function project(x, y, z, scale, cy) {
  const c = Math.cos(view.angle), s = Math.sin(view.angle);
  const ct = Math.cos(view.tilt), st = Math.sin(view.tilt);
  const rx = x * c + z * s;
  const rz = z * c - x * s;
  const ry = y * ct - rz * st;
  const d = y * st + rz * ct;
  const p = 4 / (4 - Math.min(d, 2.8));
  return { x: W / 2 + view.panX + rx * scale * p, y: cy + view.panY + ry * scale * p, z: d, p };
}

// ---------- 1. сердце ----------
// ---------- 1. сердце ----------
function heartPoint() {
  while (true) {
    const x = rand(-1.3, 1.3), y = rand(-1.2, 1.4), z = rand(-0.7, 0.7);
    const f = k => Math.pow(x * x + 2.25 * z * z * k + y * y - 1, 3) - x * x * y * y * y - 0.1125 * z * z * k * y * y * y;
    if (f(1) <= 0 && (x * x + y * y + z * z * 3 > 0.55 || Math.random() < 0.15)) return { x, y: 0.1 - y, z };
  }
}
const heart = Array.from({ length: 340 }, (_, i) => ({ ...heartPoint(), i, delay: Math.random() }));

function drawHeart(t, age) {
  if (!ctx) return;
  const scale = Math.min(W / 3.5, H / 4.3) * view.zoom;
  const beat = 1 + 0.025 * Math.pow(Math.max(0, Math.sin(t * 4)), 6);
  const total = count();
  hits = heart.map(q => {
    const k = ease((age - q.delay) / 3.5);
    const h = project(q.x * beat * k, q.y * beat * k, q.z * beat * k, scale, H * 0.46);
    return { ...h, s: scale * 0.16 * h.p * (0.3 + 0.7 * k), photo: q.i % total };
  }).sort((a, b) => a.z - b.z);

  for (const h of hits) {
    const img = thumbs[h.photo];
    if (img) {
      ctx.globalAlpha = clamp(0.8 + h.z * 0.4, 0.35, 1);
      ctx.drawImage(img, h.x - h.s / 2, h.y - h.s / 2, h.s, h.s);
    }
  }
  ctx.globalAlpha = 1;
}
// ---------- 2. букет ----------
const vase = Array.from({ length: 1500 }, () => {
  const k = Math.random(), a = rand(0, Math.PI * 2);
  const r = k < 0.74 ? 0.13 + 0.24 * Math.sin((k / 0.74) * Math.PI * 0.92 + 0.12) : 0.13 + (k - 0.74) * 0.36;
  return { x: Math.cos(a) * r, y: 1.02 - k * 0.76, z: Math.sin(a) * r, k };
});
const heads = [
  [0, -1.04, 0, 0.46], [-0.62, -0.66, 0.14, 0.35], [0.64, -0.58, -0.12, 0.35],
  [0.24, -0.34, 0.42, 0.26], [-0.42, -1.16, -0.22, 0.25], [0.46, -1.12, 0.2, 0.24],
  [-0.24, -0.24, 0.44, 0.16], [0.08, -1.32, -0.08, 0.12]
].map(([x, y, z, r], n) => ({
  x, y, z, r, n,
  isBud: n >= 6,
  color: n >= 6 ? "#d8e878" : ["#fff5d6", "#ffffff", "#ffe8c2", "#ffe28a"][n % 4],
  rays: Array.from({ length: n >= 6 ? 24 : 140 }, (_, i) => {
    const total = n >= 6 ? 24 : 140;
    const v = 1 - (2 * (i + 0.5)) / total;
    const a = i * 2.39996;
    const q = Math.sqrt(Math.max(0, 1 - v * v));
    const len = 0.45 + 0.75 * Math.pow(((i * 13) % 17) / 17, 0.65);
    return [q * Math.cos(a), v, q * Math.sin(a), len];
  })
}));
const seeds = Array.from({ length: 120 }, (_, i) => ({
  i, a: rand(0, Math.PI * 2), r: rand(0.2, 2.0), y: Math.random(), v: rand(0.03, 0.085), word: WORDS[i % WORDS.length]
}));
const ring = [];
[0.42, 0.68, 0.96, 1.26, 1.58, 1.9].forEach((r, n) => {
  const m = 12 + n * 8;
  for (let i = 0; i < m; i++) ring.push({ r, a: (i / m) * Math.PI * 2, n, i: ring.length });
});

function drawBouquet(t, age) {
  if (!ctx) return;
  const scale = Math.min(W / 2.35, H / 3.4) * view.zoom;
  const cy = H * 0.56;
  const P = (x, y, z) => project(x, y, z, scale, cy);
  hits = [];

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const w of ring) {
    const a = w.a + t * 0.24 * (w.n % 2 ? 1 : -1);
    const q = P(Math.cos(a) * w.r, 1.03, Math.sin(a) * w.r);
    const vis = ease((age - w.n * 0.18) / 0.9) * clamp(0.45 + q.z * 0.35, 0.15, 0.92);
    if (vis <= 0) continue;
    ctx.globalAlpha = vis;
    const word = w.i % 19 === 0 ? "ты мой лучший подарок в этом году" : WORDS[w.i % (WORDS.length - 1)];
    ctx.fillStyle = w.n % 3 === 0 ? "#ffd479" : (w.n % 2 ? "#ff9f5a" : "#7faeff");
    ctx.font = `${Math.max(9, scale * 0.055 * q.p)}px sans-serif`;
    ctx.fillText(word, q.x, q.y);
  }

  ctx.globalCompositeOperation = "lighter";
  for (const v of vase) {
    if (v.k > age / 1.4) continue;
    const q = P(v.x, v.y, v.z);
    ctx.globalAlpha = clamp(0.3 + q.z * 0.38, 0.16, 0.85);
    ctx.fillStyle = v.k < 0.2 ? "#9bc4ff" : "#5a96ff";
    const sz = Math.max(1.4, 2.3 * q.p * view.zoom);
    ctx.fillRect(q.x - sz / 2, q.y - sz / 2, sz, sz);
  }

  const grow = ease((age - 0.75) / 1.9);
  ctx.strokeStyle = "#3ce08e";
  ctx.lineWidth = Math.max(1.6, 2.4 * view.zoom);
  for (const h of heads) {
    ctx.beginPath();
    for (let k = 0; k <= grow + 0.002; k += 0.04) {
      const sway = Math.sin(t * 1.3 + h.n) * 0.035 * k;
      const q = P(h.x * k * k + sway, 0.64 + (h.y - 0.64) * k, h.z * k * k);
      if (k === 0) ctx.moveTo(q.x, q.y);
      else ctx.lineTo(q.x, q.y);
    }
    ctx.globalAlpha = 0.9;
    ctx.stroke();
  }

  const bloom = ease((age - 2.1) / 1.6);
  const sortedHeads = [...heads].sort((a, b) => P(a.x, a.y, a.z).z - P(b.x, b.y, b.z).z);
  for (const h of sortedHeads) {
    if (bloom <= 0) break;
    const c = P(h.x, h.y, h.z);
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = h.color;
    ctx.lineWidth = h.isBud ? 1.5 : 0.85;
    for (const [dx, dy, dz, lenK] of h.rays) {
      const pulse = 1 + 0.05 * Math.sin(t * 2.1 + dx * 9 + h.n);
      const r = h.r * bloom * lenK * pulse;
      const e = P(h.x + dx * r, h.y + dy * r, h.z + dz * r);
      ctx.globalAlpha = h.isBud ? 0.85 : 0.42;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
      ctx.fillStyle = h.isBud ? "#d8e878" : "#fff8e6";
      ctx.globalAlpha = 0.95;
      const tip = Math.max(1.3, 2.1 * view.zoom * (h.isBud ? 1.3 : 1));
      ctx.fillRect(e.x - tip / 2, e.y - tip / 2, tip, tip);
    }
  }

  ctx.globalCompositeOperation = "source-over";
  for (const d of seeds) {
    const p = (d.y + t * d.v) % 1;
    const y = 1.0 - p * 2.7;
    const spread = 1 + p * 0.9;
    const a = d.a + t * 0.24;
    const q = P(Math.cos(a) * d.r * spread, y, Math.sin(a) * d.r * spread);
    ctx.globalAlpha = ease((age - 2.6) / 1.2) * clamp(0.55 + q.z * 0.3, 0.15, 0.88);
    if (d.i % 4 === 0) {
      ctx.fillStyle = "#fff2cc";
      ctx.font = `${Math.max(9, scale * 0.045 * q.p)}px sans-serif`;
      ctx.fillText(d.word, q.x, q.y);
    } else {
      ctx.fillStyle = "#fff7e2";
      ctx.fillRect(q.x, q.y, 2, 2);
      ctx.strokeStyle = "rgba(255,245,220,.55)";
      ctx.beginPath();
      ctx.moveTo(q.x, q.y);
      ctx.lineTo(q.x - 5, q.y + 7);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

// ---------- 3. индивидуальное письмо FOR YOU ----------
let letterOpened = false, envParticles = [];
function initEnvParticles() {
  const ec = $("envCanvas");
  if (!ec) return;
  const w = ec.width, h = ec.height, pts = [];
  const line = (x0, y0, x1, y1, n) => {
    for (let i = 0; i < n; i++) {
      const k = i / n;
      pts.push({ tx: x0 + (x1 - x0) * k, ty: y0 + (y1 - y0) * k, gold: true });
    }
  };
  line(52, 54, w - 52, 54, 95);
  line(52, h - 46, w - 52, h - 46, 95);
  line(52, 54, 52, h - 46, 55);
  line(w - 52, 54, w - 52, h - 46, 55);
  line(52, 54, w / 2, h * 0.56, 75);
  line(w - 52, 54, w / 2, h * 0.56, 75);
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(a), 3);
    const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
    pts.push({ tx: w / 2 + hx * 2.1, ty: h * 0.44 + hy * 2.1, gold: false });
  }
  envParticles = pts.map(p => ({
    ...p,
    x: p.tx + rand(-90, 90),
    y: p.ty + rand(-90, 90),
    vx: rand(-3, 3),
    vy: rand(-4, 1)
  }));
}
function drawEnv(t) {
  const ec = $("envCanvas");
  if (!ec || scene !== "letter") return;
  const g = ec.getContext("2d");
  g.clearRect(0, 0, ec.width, ec.height);
  for (const p of envParticles) {
    if (!letterOpened) {
      p.x += (p.tx - p.x) * 0.08 + Math.sin(t * 2 + p.tx) * 0.25;
      p.y += (p.ty - p.y) * 0.08 + Math.cos(t * 2 + p.ty) * 0.25;
      g.fillStyle = p.gold ? "rgba(255,224,160,0.9)" : "rgba(255,120,175,0.95)";
      g.fillRect(p.x, p.y, p.gold ? 2.2 : 2.8, p.gold ? 2.2 : 2.8);
    } else {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      g.fillStyle = p.gold ? "rgba(255,224,160,0.45)" : "rgba(255,120,175,0.5)";
      g.fillRect(p.x, p.y, 2, 2);
    }
  }
}
function resetLetter() {
  letterOpened = false;
  initEnvParticles();
  if ($("envStage")) $("envStage").style.display = "flex";
  if ($("letterCard")) {
    $("letterCard").classList.remove("on");
    $("letterCard").setAttribute("aria-hidden", "true");
  }
}
function openCurrentGiftLetter() {
  if (!currentGift) return;
  letterOpened = true;
  if ($("letterHeading")) $("letterHeading").textContent = `Письмо для ${currentGift.name || "тебя"}`;
  if ($("letterBody")) $("letterBody").textContent = currentGift.letter || FALLBACK_LETTER;
  if ($("envStage")) $("envStage").style.display = "none";
  if ($("letterCard")) {
    $("letterCard").classList.add("on");
    $("letterCard").setAttribute("aria-hidden", "false");
  }
}
if ($("openLetter")) $("openLetter").onclick = e => { e.stopPropagation(); openCurrentGiftLetter(); };
if ($("envStage")) $("envStage").onclick = openCurrentGiftLetter;
if ($("closeLetter")) $("closeLetter").onclick = resetLetter;

// ---------- 4. монохромный stipple-портрет ----------
let portrait = null;
const layer = document.createElement("canvas");
const lg = layer.getContext("2d");

function makePortrait(img) {
  const mobile = W < 640;
  const boxW = Math.min(W * (mobile ? 0.86 : 0.92), 540);
  const boxH = H * (mobile ? 0.42 : 0.56);
  const k = Math.min(boxW / img.width, boxH / img.height);
  const w = Math.max(1, Math.round(img.width * k));
  const h = Math.max(1, Math.round(img.height * k));
  layer.width = w;
  layer.height = h;
  lg.clearRect(0, 0, w, h);
  lg.drawImage(img, 0, 0, w, h);
  const srcData = lg.getImageData(0, 0, w, h).data;
  const dots = [];
  const step = Math.max(2, Math.round(Math.sqrt((w * h) / 14000)));
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const idx = (y * w + x) * 4;
      const lum = (srcData[idx] * 0.299 + srcData[idx + 1] * 0.587 + srcData[idx + 2] * 0.114) / 255;
      if (lum < 0.08) continue;
      const angle = rand(0, Math.PI * 2);
      const dist = rand(0.25, 1.05) * Math.max(w, h);
      const tone = Math.round(clamp(lum * 245, 25, 250));
      dots.push({
        tx: x + rand(-step * 0.4, step * 0.4),
        ty: y + rand(-step * 0.4, step * 0.4),
        sx: w * 0.5 + Math.cos(angle) * dist,
        sy: h * 0.5 + Math.sin(angle) * dist,
        r: 0.8 + lum * 1.4,
        delay: rand(0, 1.4) + (1 - lum) * 0.5,
        tone
      });
    }
  }
  portrait = { img, w, h, dots };
}

function drawPortrait(t, age) {
  if (!ctx || !portrait) return;
  const { w, h, dots } = portrait;
  const mobile = W < 640;
  const zoomMax = mobile ? 0.35 : 0.85;
  const z = view.zoom * (1 + ease((age - 4.2) / 11) * zoomMax);
  const focusX = w * 0.5;
  const focusY = h * (mobile ? 0.46 : 0.38);
  const anchorY = H * (mobile ? 0.44 : 0.42);
  const x = W * 0.5 - focusX * z + view.panX;
  const y = anchorY - focusY * z + view.panY;

  ctx.save();
  for (const d of dots) {
    const k = ease((age - d.delay) / 2.4);
    if (k <= 0) continue;
    const swirl = (1 - k) * 2.2;
    const ox = (d.sx - focusX) * (1 - k);
    const oy = (d.sy - focusY) * (1 - k);
    const rx = ox * Math.cos(swirl) - oy * Math.sin(swirl);
    const ry = ox * Math.sin(swirl) + oy * Math.cos(swirl);
    const warm = Math.min(255, d.tone + 8);
    ctx.fillStyle = `rgba(${warm},${d.tone},${Math.max(0, d.tone - 6)},${clamp(k * 0.95, 0.15, 0.95)})`;
    ctx.fillRect(x + (d.tx + rx) * z, y + (d.ty + ry) * z, Math.max(1.2, d.r * z * 0.75), Math.max(1.2, d.r * z * 0.75));
  }
  ctx.restore();
}

// ---------- музыка ----------
let audio = null, muted = false;
function playBells() {
  if (audio) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  audio = new AudioCtx();
  const master = audio.createGain();
  master.gain.value = 0.8;
  master.connect(audio.destination);
  const echo = audio.createDelay(), loopback = audio.createGain(), wet = audio.createGain();
  echo.delayTime.value = 0.28;
  loopback.gain.value = 0.3;
  wet.gain.value = 0.35;
  master.connect(echo);
  echo.connect(loopback);
  loopback.connect(echo);
  echo.connect(wet);
  wet.connect(audio.destination);

  const note = (n, at, len, vol, parts) => parts.forEach(([mult, part]) => {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 440 * Math.pow(2, (n - 69) / 12) * mult;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol * part, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len / Math.sqrt(mult));
    o.connect(g);
    g.connect(master);
    o.start(at);
    o.stop(at + len);
  });

  const BELL = [[1, 1], [2, 0.35], [3, 0.12], [4.2, 0.06]];
  const SOFT = [[1, 1], [2, 0.15]];
  const beat = 0.42;
  const melody = [
    [62, 1], [67, 1], [67, 0.5], [69, 0.5], [67, 0.5], [66, 0.5], [64, 1], [64, 1], [64, 1], [69, 1], [69, 0.5], [71, 0.5], [69, 0.5], [67, 0.5], [66, 1], [62, 1], [62, 1],
    [71, 1], [71, 0.5], [72, 0.5], [71, 0.5], [69, 0.5], [67, 1], [64, 1], [62, 0.5], [62, 0.5], [64, 1], [69, 1], [66, 1], [67, 3]
  ];
  const chords = [[43, 59, 62], [48, 60, 64], [45, 57, 61], [50, 57, 62], [47, 59, 63], [52, 59, 64], [48, 57, 62], [43, 59, 62]];

  (function loop() {
    if (!audio || audio.state === "closed") return;
    const start = audio.currentTime + 0.1;
    let at = start;
    for (const [n, len] of melody) {
      note(n + 12, at, 1.6, 0.16, BELL);
      at += len * beat;
    }
    chords.forEach(([bass, x, y], bar) => {
      const t = start + beat + bar * 3 * beat;
      note(bass, t, 1.3, 0.14, SOFT);
      for (const k of [1, 2]) {
        note(x, t + k * beat, 0.6, 0.045, SOFT);
        note(y, t + k * beat, 0.6, 0.045, SOFT);
      }
    });
    setTimeout(loop, Math.max(200, (at - audio.currentTime + 1.2) * 1000));
  })();
}

function playGiftMusic(song) {
  const main = $("music"), fm = $("friendMusic");
  if (!song) {
    if (fm) { fm.pause(); fm.removeAttribute("src"); }
    if (!muted && main) main.play().catch(playBells);
    return;
  }
  if (main) main.pause();
  if (!fm) return;
  fm.src = song;
  fm.muted = muted;
  fm.play().catch(() => { if (!muted && main) main.play().catch(playBells); });
}

function stopGiftMusic() {
  const fm = $("friendMusic"), main = $("music");
  if (fm && fm.src) { fm.pause(); fm.removeAttribute("src"); }
  if (!muted && main) main.play().catch(() => {});
}

if ($("sound")) {
  $("sound").onclick = () => {
    muted = !muted;
    if ($("music")) $("music").muted = muted;
    if ($("friendMusic")) $("friendMusic").muted = muted;
    if (audio) muted ? audio.suspend() : audio.resume();
    $("sound").textContent = muted ? "🔇" : "🔊";
  };
}

// ---------- расшифровка ----------
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function unlock(password) {
  const box = window.SECRETS;
  if (!box || !Array.isArray(box.items)) throw new Error("Нет файла secrets.js");
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(String(password || "").trim().toLowerCase()),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: bytes(box.salt), iterations: 250000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
  for (const item of box.items) {
    try {
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(item.iv) }, key, bytes(item.data));
      return JSON.parse(new TextDecoder().decode(plain));
    } catch { /* не этот друг */ }
  }
  throw new Error("Пароль не подошёл 🙈");
}

if ($("form")) {
  $("form").onsubmit = async e => {
    e.preventDefault();
    if ($("error")) $("error").textContent = "Открываю…";
    try {
      const gift = await unlock($("pass")?.value);
      currentGift = gift;
      const img = new Image();
      img.src = gift.photo;
      await img.decode();
      makePortrait(img);
      go("portrait");
      playGiftMusic(gift.song);
      if ($("title")) $("title").textContent = "";
      if ($("wishName")) $("wishName").textContent = gift.name || "";
      if ($("wishText")) $("wishText").textContent = gift.wish || "";
      if ($("toLetter")) $("toLetter").style.display = "";
      clearTimeout(wishTimer);
      wishTimer = setTimeout(() => {
        if (scene === "portrait" && $("wishBox")) $("wishBox").classList.add("on");
      }, 3500);
    } catch (err) {
      if ($("error")) $("error").textContent = err.message || "Ошибка открытия";
    }
  };
}

// ---------- переходы ----------
const ORDER = ["heart", "bouquet", "lock"];
function go(name) {
  clearTimeout(wishTimer);
  if (scene === "portrait" && name !== "portrait" && name !== "letter") {
    currentGift = null;
    stopGiftMusic();
  }
  scene = name;
  since = now();
  hits = [];
  Object.assign(view, { zoom: 1, angle: 0, tilt: 0, panX: 0, panY: 0 });

  for (const id of ["intro", "letter", "lock"]) {
    const el = $(id);
    if (!el) continue;
    const active = id === name;
    el.classList.toggle("on", active);
    el.style.display = active ? "flex" : "none";
  }

  if ($("wishBox")) $("wishBox").classList.remove("on");
  if ($("title")) $("title").textContent = TITLES[name] || "";
  if ($("bar")) $("bar").style.display = "flex";
  if ($("back")) $("back").style.display = name === "heart" ? "none" : "";
  if ($("next")) $("next").style.display = ORDER.indexOf(name) >= 0 && name !== "lock" ? "" : "none";
  if ($("reset")) $("reset").style.display = name === "letter" || name === "lock" ? "none" : "";
  if ($("error")) $("error").textContent = "";
  if ($("pass")) $("pass").value = "";
  if (name === "letter") resetLetter();
}

window.addEventListener("DOMContentLoaded", () => {
  const startBtn = $("start");
  if (startBtn) {
    startBtn.onclick = () => {
      const music = $("music");
      if (music) music.play().catch(playBells);
      go("heart");
    };
  }
  go("intro");
});
if ($("toLetter")) $("toLetter").onclick = () => { if (currentGift) go("letter"); };
if ($("next")) $("next").onclick = () => go(ORDER[Math.min(ORDER.indexOf(scene) + 1, ORDER.length - 1)]);
if ($("back")) {
  $("back").onclick = () => {
    if (scene === "letter") {
      go("portrait");
      if (currentGift) {
        if ($("title")) $("title").textContent = "";
        if ($("wishName")) $("wishName").textContent = currentGift.name || "";
        if ($("wishText")) $("wishText").textContent = currentGift.wish || "";
        if ($("toLetter")) $("toLetter").style.display = "";
        if ($("wishBox")) $("wishBox").classList.add("on");
      }
      return;
    }
    if (scene === "portrait") {
      currentGift = null;
      stopGiftMusic();
      go("lock");
      return;
    }
    go(ORDER[Math.max(ORDER.indexOf(scene) - 1, 0)]);
  };
}
if ($("again")) $("again").onclick = () => { currentGift = null; stopGiftMusic(); go("lock"); };
if ($("reset")) $("reset").onclick = () => Object.assign(view, { zoom: 1, angle: 0, tilt: 0, panX: 0, panY: 0 });

// ---------- пальцы и мышь ----------
const fingers = new Map();
let moved = 0;
function zoomAt(x, y, f) {
  const z = clamp(view.zoom * f, 0.6, 7);
  const k = z / view.zoom;
  const cx = W / 2;
  const cy = H * (scene === "portrait" ? 0.42 : 0.46);
  view.panX = x - cx - (x - cx - view.panX) * k;
  view.panY = y - cy - (y - cy - view.panY) * k;
  view.zoom = z;
  if (z <= 1) view.panX = view.panY = 0;
}

if (canvas) {
  canvas.onpointerdown = e => {
    moved = fingers.size ? 99 : 0;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = e => {
    const a = fingers.get(e.pointerId);
    if (!a) return;
    const b = { x: e.clientX, y: e.clientY };
    if (fingers.size === 2) {
      const o = [...fingers].find(([id]) => id !== e.pointerId)[1];
      const d0 = Math.hypot(a.x - o.x, a.y - o.y);
      const d1 = Math.hypot(b.x - o.x, b.y - o.y);
      view.panX += (b.x - a.x) / 2;
      view.panY += (b.y - a.y) / 2;
      if (d0 > 0) zoomAt((b.x + o.x) / 2, (b.y + o.y) / 2, d1 / d0);
    } else {
      moved += Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      if (scene === "portrait") {
        view.panX += b.x - a.x;
        view.panY += b.y - a.y;
      } else {
        view.angle += (b.x - a.x) * 0.01;
        view.tilt = clamp(view.tilt - (b.y - a.y) * 0.008, -1.1, 1.1);
      }
    }
    fingers.set(e.pointerId, b);
  };
  canvas.onpointercancel = e => fingers.delete(e.pointerId);
  canvas.onpointerup = e => {
    fingers.delete(e.pointerId);
    if (fingers.size || moved > 8) return;
    const h = [...hits].reverse().find(item => Math.hypot(e.clientX - item.x, e.clientY - item.y) < item.s / 2);
    if (h && $("viewer")) {
      const vImg = $("viewer").querySelector("img");
      if (vImg) vImg.src = sources[h.photo];
      $("viewer").style.display = "flex";
    }
  };
  canvas.addEventListener("wheel", e => {
    e.preventDefault();
    zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });
}

if ($("viewer")) $("viewer").onclick = () => { $("viewer").style.display = "none"; };

// ---------- запуск ----------
let typed = 0;
if ($("code")) {
  const typer = setInterval(() => {
    $("code").textContent = CODE.slice(0, ++typed);
    if (typed >= CODE.length) clearInterval(typer);
  }, 30);
}
if ($("start")) {
  $("start").onclick = () => {
    if ($("music")) $("music").play().catch(playBells);
    go("heart");
  };
}

let last = now();
(function frame() {
  const t = now();
  const dt = Math.min(t - last, 0.05);
  const age = t - since;
  last = t;
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (!fingers.size && (scene === "heart" ? age > 4 : scene === "bouquet")) {
    const baseSpeed = scene === "bouquet" ? 0.55 : 0.15;
    const swing = scene === "bouquet" ? 0.65 : 0.5;
    view.angle += dt * (baseSpeed + swing * Math.abs(Math.sin(view.angle)));
  }

  if (scene === "heart" || scene === "intro" || scene === "lock" || scene === "letter") winter(t, dt);
  if (scene === "heart") drawHeart(t, age);
  if (scene === "bouquet") { studio(); drawBouquet(t, age); }
  if (scene === "letter") drawEnv(t);
  if (scene === "portrait") { studio(); drawPortrait(t, age); }
  requestAnimationFrame(frame);
})();