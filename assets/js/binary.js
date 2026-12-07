/* Animated binary-digit background (fixed, full screen). */
(function () {
  "use strict";
  const canvas = document.getElementById("binary");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const CELL = 22;
  const FONT = 13;
  const BASE = 0.055; // resting opacity of every digit
  const GLYPHS = ["0", "1"];

  let W, H, cols, rows, bright, chars, heads;

  function init() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / CELL);
    rows = Math.ceil(H / CELL) + 1;
    bright = new Float32Array(cols * rows);
    chars = new Uint8Array(cols * rows);
    for (let i = 0; i < chars.length; i++) {
      chars[i] = Math.random() < 0.5 ? 0 : 1;
      bright[i] = Math.random() * 0.2;
    }
    heads = [];
    for (let c = 0; c < cols; c++) heads.push(newHead(true));
    ctx.font = `${FONT}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    draw();
  }

  function newHead(initial) {
    return {
      y: initial ? Math.random() * rows : -Math.random() * rows * 0.6,
      speed: 2.5 + Math.random() * 7, // rows per second
      active: Math.random() < (initial ? 0.35 : 0.55),
    };
  }

  function step(dt) {
    const decay = Math.exp(-dt * 0.6);
    for (let i = 0; i < bright.length; i++) bright[i] *= decay;

    for (let c = 0; c < cols; c++) {
      const h = heads[c];
      if (!h.active) {
        if (Math.random() < dt * 0.08) heads[c] = newHead(false);
        continue;
      }
      const prev = Math.floor(h.y);
      h.y += h.speed * dt;
      const next = Math.floor(h.y);
      for (let r = prev + 1; r <= next; r++) {
        if (r < 0 || r >= rows) continue;
        const i = r * cols + c;
        chars[i] = Math.random() < 0.5 ? 0 : 1;
        bright[i] = 1;
      }
      if (h.y > rows + 12) heads[c] = newHead(false);
    }

    // occasional bit flips across the field
    const flips = Math.ceil(cols * dt * 6);
    for (let k = 0; k < flips; k++) {
      const i = (Math.random() * chars.length) | 0;
      chars[i] ^= 1;
      bright[i] = Math.max(bright[i], 0.35);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#5ee7ff";
    for (let r = 0; r < rows; r++) {
      const y = r * CELL + CELL / 2;
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const b = bright[i];
        if (b > 0.9) continue; // heads drawn in a second pass
        ctx.globalAlpha = BASE + b * 0.42;
        ctx.fillText(GLYPHS[chars[i]], c * CELL + CELL / 2, y);
      }
    }
    ctx.fillStyle = "#d9fbff";
    for (let i = 0; i < bright.length; i++) {
      if (bright[i] <= 0.9) continue;
      ctx.globalAlpha = 0.75;
      ctx.fillText(GLYPHS[chars[i]], (i % cols) * CELL + CELL / 2, Math.floor(i / cols) * CELL + CELL / 2);
    }
    ctx.globalAlpha = 1;
  }

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    if (acc >= 1 / 30) {
      step(acc);
      draw();
      acc = 0;
    }
    requestAnimationFrame(frame);
  }

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(init, 150);
  });

  init();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (reduced) init(); else ctx.font = `${FONT}px "JetBrains Mono", ui-monospace, monospace`; });
  if (!reduced) requestAnimationFrame(frame);
})();
