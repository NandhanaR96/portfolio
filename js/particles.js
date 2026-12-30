/* Hero portrait particle reveal
   - A few glowing particles float in the dark hero.
   - Thousands of small digital particles fly in and assemble the cutout portrait.
   - The crisp transparent cutout then fades in, and light ambient dust stays around it.
   - Respects prefers-reduced-motion (the static cutout is shown instead). */
(function () {
  "use strict";

  const wrap = document.getElementById("portrait-wrap");
  const img = document.getElementById("portrait-cutout");
  const canvas = document.getElementById("hero-particles");
  if (!wrap || !img || !canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduceMotion.matches) {
    canvas.style.display = "none";
    return;
  }

  const NEON = ["0,217,255", "0,217,255", "56,189,248", "96,165,250", "224,242,255"];
  const GLOW_COLORS = ["0,217,255", "96,165,250", "224,242,255"];
  const CORE_COLORS = ["rgb(170,242,255)", "rgb(196,220,255)", "rgb(242,250,255)"];

  const T = {
    firstDelay: 520,
    waveSpan: 480,
    delayJitter: 620,
    minFlight: 640,
    maxFlight: 1350,
    settleStart: 2650,
    settleFade: 950,
    particleFadeStart: 2980,
    particleFade: 850,
  };
  const END_TIME = T.particleFadeStart + T.particleFade;

  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  let W = 0;
  let H = 0;
  let scale = 1;
  let particles = null;
  let ambient = [];
  let photo = null;
  let sprites = null;
  let phase = "assemble"; // "assemble" -> "ambient"
  let startTime = 0;
  let last = 0;
  let pausedAt = 0;
  let raf = null;
  let inView = true;
  let resizeTimer = null;

  function makeSprite(rgb) {
    const s = document.createElement("canvas");
    s.width = 64;
    s.height = 64;
    const c = s.getContext("2d");
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(" + rgb + ",1)");
    g.addColorStop(0.28, "rgba(" + rgb + ",0.5)");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    return s;
  }

  function makeAmbient() {
    const big = Math.random() < 0.22;
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -(0.04 + Math.random() * 0.24),
      r: big ? 6 + Math.random() * 5 : 1.8 + Math.random() * 2.6,
      core: big ? 1.2 : 0.8 + Math.random() * 0.8,
      ci: (Math.random() * 3) | 0,
      tw: Math.random() * Math.PI * 2,
      tws: 0.008 + Math.random() * 0.02,
      a: 0.3 + Math.random() * 0.45,
    };
  }

  function buildAmbient() {
    const count = clamp(Math.round((W * H) / 14000), 14, 34);
    ambient = [];
    for (let i = 0; i < count; i++) ambient.push(makeAmbient());
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    scale = Math.min(dpr, 1300 / Math.max(W, H));
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  /* Sample the cutout alpha/colour and create the flying particles. */
  function buildScene() {
    if (!img.naturalWidth || !img.naturalHeight) return false;
    const crect = canvas.getBoundingClientRect();
    const irect = img.getBoundingClientRect();
    if (!irect.width || !irect.height) return false;
    const px = irect.left - crect.left;
    const py = irect.top - crect.top;
    const pw = irect.width;
    const ph = irect.height;

    // Crisp portrait raster for the final cross-fade.
    photo = document.createElement("canvas");
    photo.width = canvas.width;
    photo.height = canvas.height;
    const pc = photo.getContext("2d");
    pc.setTransform(scale, 0, 0, scale, 0, 0);
    pc.imageSmoothingEnabled = true;
    pc.imageSmoothingQuality = "high";
    pc.drawImage(img, px, py, pw, ph);

    // Low-resolution sample of the portrait to pick particle targets.
    const cols = Math.round(clamp(pw / 2.35, 88, 150));
    const rows = Math.max(1, Math.round(cols * (img.naturalHeight / img.naturalWidth)));
    const sample = document.createElement("canvas");
    sample.width = cols;
    sample.height = rows;
    const sc = sample.getContext("2d", { willReadFrequently: true });
    sc.drawImage(img, 0, 0, cols, rows);
    let data;
    try {
      data = sc.getImageData(0, 0, cols, rows).data;
    } catch (err) {
      return false;
    }

    const cells = [];
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        const i = (cy * cols + cx) * 4;
        if (data[i + 3] > 96) {
          cells.push({ cx: cx, cy: cy, r: data[i], g: data[i + 1], b: data[i + 2] });
        }
      }
    }
    if (!cells.length) return false;

    const cw = pw / cols;
    const ch = ph / rows;
    const targetCount = clamp(Math.round((W * H) / 52), 2600, 8200);
    const keep = Math.min(1, targetCount / cells.length);
    const cx0 = px + pw / 2;
    const cy0 = py + ph / 2;
    const R = Math.max(pw, ph) * 0.78;

    particles = [];
    for (const c of cells) {
      if (keep < 1 && Math.random() > keep) continue;
      const tx = px + (c.cx + 0.5 + (Math.random() - 0.5) * 0.9) * cw;
      const ty = py + (c.cy + 0.5 + (Math.random() - 0.5) * 0.9) * ch;
      const ang = Math.random() * Math.PI * 2;
      const rad = R * (0.38 + Math.random() * 0.82);
      const sx = cx0 + Math.cos(ang) * rad * 1.16;
      const sy = cy0 + Math.sin(ang) * rad;
      const dx = tx - sx;
      const dy = ty - sy;
      const bend = (Math.random() - 0.5) * 0.5;
      particles.push({
        tx: tx,
        ty: ty,
        sx: sx,
        sy: sy,
        qx: (sx + tx) / 2 - dy * bend,
        qy: (sy + ty) / 2 + dx * bend,
        fill: "rgb(" + c.r + "," + c.g + "," + c.b + ")",
        neonFill: "rgb(" + NEON[(Math.random() * NEON.length) | 0] + ")",
        delay: T.firstDelay + (c.cy / rows) * T.waveSpan + Math.random() * T.delayJitter,
        dur: T.minFlight + Math.random() * (T.maxFlight - T.minFlight),
        s0: 0.9 + Math.random() * 1.3,
        s1: Math.max(1.5, cw * (1.15 + Math.random() * 0.35)),
      });
    }
    if (!particles.length) return false;
    startTime = 0;
    last = 0;
    return true;
  }

  function drawAmbient(dt) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const a of ambient) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.tw += a.tws * dt;
      if (a.y < -24) {
        a.y = H + 24;
        a.x = Math.random() * W;
      }
      if (a.x < -24) a.x = W + 24;
      else if (a.x > W + 24) a.x = -24;
      const pulse = 0.6 + 0.4 * Math.sin(a.tw);
      ctx.globalAlpha = a.a * pulse;
      ctx.drawImage(sprites[a.ci], a.x - a.r, a.y - a.r, a.r * 2, a.r * 2);
      ctx.globalAlpha = Math.min(1, a.a * pulse * 1.25);
      ctx.fillStyle = CORE_COLORS[a.ci];
      const core = a.core;
      ctx.fillRect(a.x - core / 2, a.y - core / 2, core, core);
    }
    ctx.restore();
  }

  /* Clear the full device-pixel buffer, so no stale edge column stays. */
  function clearCanvas() {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  function drawAssemble(t) {
    const settleP = clamp((t - T.settleStart) / T.settleFade, 0, 1);
    const pFade = 1 - clamp((t - T.particleFadeStart) / T.particleFade, 0, 1);

    if (pFade > 0) {
      for (const p of particles) {
        const u0 = (t - p.delay) / p.dur;
        if (u0 <= 0) continue;
        const u = u0 > 1 ? 1 : u0;
        const e = 1 - Math.pow(1 - u, 3);
        const inv = 1 - e;
        const x = inv * inv * p.sx + 2 * inv * e * p.qx + e * e * p.tx;
        const y = inv * inv * p.sy + 2 * inv * e * p.qy + e * e * p.ty;
        const s = p.s0 + (p.s1 - p.s0) * e;
        if (u < 0.7) {
          ctx.globalAlpha = pFade * Math.min(1, u * 5) * 0.9;
          ctx.fillStyle = p.neonFill;
        } else {
          ctx.globalAlpha = pFade;
          ctx.fillStyle = p.fill;
        }
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    }

    if (settleP > 0 && photo) {
      ctx.globalAlpha = settleP;
      ctx.drawImage(photo, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  }

  function finishReveal() {
    clearCanvas();
    particles = null;
    photo = null;
    phase = "ambient";
    wrap.classList.add("is-revealed");
  }

  function shouldRun() {
    return inView && !document.hidden;
  }

  function frame(now) {
    raf = null;
    if (!shouldRun()) return;
    if (!last) last = now;
    const dt = clamp((now - last) / 16.667, 0.1, 3);
    last = now;

    clearCanvas();
    if (phase === "assemble" && particles) {
      if (!startTime) startTime = now;
      const t = now - startTime;
      drawAmbient(dt);
      drawAssemble(t);
      if (t >= END_TIME) finishReveal();
    } else {
      drawAmbient(dt);
    }
    if (shouldRun()) raf = requestAnimationFrame(frame);
  }

  function pause() {
    if (raf !== null) {
      cancelAnimationFrame(raf);
      raf = null;
    }
    if (!pausedAt) pausedAt = performance.now();
  }

  function resume() {
    if (!shouldRun() || raf !== null) return;
    const now = performance.now();
    if (pausedAt) {
      if (phase === "assemble" && startTime) startTime += now - pausedAt;
      pausedAt = 0;
    }
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function stopAndShowStatic() {
    if (raf !== null) {
      cancelAnimationFrame(raf);
      raf = null;
    }
    canvas.style.display = "none";
    wrap.classList.remove("particle-mode");
    wrap.classList.add("is-revealed");
  }

  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (phase === "assemble") {
        if (particles) finishReveal();
        return;
      }
      resizeCanvas();
      buildAmbient();
    }, 180);
  }

  /* Start: float the first particles at once; the portrait follows when decoded. */
  sprites = GLOW_COLORS.map(makeSprite);
  wrap.classList.add("particle-mode");
  resizeCanvas();
  buildAmbient();

  if (!("IntersectionObserver" in window)) inView = true;
  else {
    const io = new IntersectionObserver(
      function (entries) {
        for (const entry of entries) inView = entry.isIntersecting;
        if (inView) resume();
        else pause();
      },
      { threshold: 0.02 }
    );
    io.observe(wrap);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) pause();
    else resume();
  });
  window.addEventListener("resize", onResize, { passive: true });

  if (typeof reduceMotion.addEventListener === "function") {
    reduceMotion.addEventListener("change", function (e) {
      if (e.matches) stopAndShowStatic();
    });
  }

  function onReady() {
    let ok = false;
    try {
      ok = buildScene();
    } catch (err) {
      ok = false;
    }
    if (!ok) {
      stopAndShowStatic();
      return;
    }
    resume();
  }

  function waitForImage() {
    if (img.complete && img.naturalWidth) {
      if (img.decode) img.decode().then(onReady, onReady);
      else onReady();
      return;
    }
    img.addEventListener(
      "load",
      function () {
        if (img.decode) img.decode().then(onReady, onReady);
        else onReady();
      },
      { once: true }
    );
    img.addEventListener("error", stopAndShowStatic, { once: true });
  }

  resume();
  waitForImage();
})();
