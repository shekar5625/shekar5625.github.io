/* Neural-network drawing primitives shared by the home and projects pages:
   organic paths, branching dendrites, signal pulses and the neural brain. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const CYAN = [94, 231, 255];
  const VIOLET = [167, 139, 250];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const mix = (a, b, t) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));

  // Small seeded PRNG so the network keeps its shape across resizes.
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function fitCanvas(canvas, w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    return ctx;
  }

  function glow(ctx, x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, a));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  /* ---------------------------------------------------------------- Path */
  class Path {
    constructor(pts) {
      this.pts = pts;
      this.len = [0];
      for (let i = 1; i < pts.length; i++) {
        this.len.push(this.len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      }
      this.total = this.len[this.len.length - 1] || 1;
    }

    // Cubic bezier with a gentle organic wiggle perpendicular to the curve.
    static bezier(a, c1, c2, b, rand, wiggle = 4) {
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      const n = Math.max(12, Math.ceil(d / 6));
      const scale = Math.max(1, d / 500);
      const ph1 = rand() * TAU, ph2 = rand() * TAU;
      const f1 = (1 + rand() * 1.5) * scale, f2 = (3 + rand() * 3) * scale;
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, u = 1 - t;
        const x = u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x;
        const y = u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y;
        const tx = 3 * u * u * (c1.x - a.x) + 6 * u * t * (c2.x - c1.x) + 3 * t * t * (b.x - c2.x);
        const ty = 3 * u * u * (c1.y - a.y) + 6 * u * t * (c2.y - c1.y) + 3 * t * t * (b.y - c2.y);
        const tl = Math.hypot(tx, ty) || 1;
        const w = wiggle * Math.sin(t * Math.PI) * (0.65 * Math.sin(t * f1 * TAU + ph1) + 0.35 * Math.sin(t * f2 * TAU + ph2));
        pts.push({ x: x - (ty / tl) * w, y: y + (tx / tl) * w });
      }
      return new Path(pts);
    }

    static organic(a, b, rand, curve = 0.25, wiggle = 4) {
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const nx = -dy / d, ny = dx / d;
      const k1 = (rand() * 2 - 1) * curve * d;
      const k2 = (rand() * 2 - 1) * curve * d;
      return Path.bezier(
        a,
        { x: a.x + dx * 0.33 + nx * k1, y: a.y + dy * 0.33 + ny * k1 },
        { x: a.x + dx * 0.66 + nx * k2, y: a.y + dy * 0.66 + ny * k2 },
        b, rand, wiggle
      );
    }

    concat(other) {
      return new Path(this.pts.concat(other.pts.slice(1)));
    }

    end() {
      return this.pts[this.pts.length - 1];
    }

    indexAt(f) {
      const target = clamp(f) * this.total;
      let lo = 0, hi = this.len.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (this.len[mid] < target) lo = mid + 1;
        else hi = mid;
      }
      return lo;
    }

    pointAt(f) {
      const target = clamp(f) * this.total;
      const i = Math.max(1, this.indexAt(f));
      const a = this.pts[i - 1], b = this.pts[i];
      const seg = this.len[i] - this.len[i - 1] || 1;
      const k = clamp((target - this.len[i - 1]) / seg);
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, a: Math.atan2(b.y - a.y, b.x - a.x) };
    }

    // Adds the sub-path between fractions f0..f1 to the current ctx path.
    trace(ctx, f0, f1) {
      f0 = clamp(f0); f1 = clamp(f1);
      if (f1 <= f0) return;
      const p0 = this.pointAt(f0);
      ctx.moveTo(p0.x, p0.y);
      const i0 = this.indexAt(f0), i1 = this.indexAt(f1);
      for (let i = i0; i < i1; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      const p1 = this.pointAt(f1);
      ctx.lineTo(p1.x, p1.y);
    }

    // For paths that run downward: fraction at which the path reaches y.
    fracAtY(y) {
      const p = this.pts;
      if (y <= p[0].y) return 0;
      for (let i = 1; i < p.length; i++) {
        if (p[i].y >= y) {
          const k = (y - p[i - 1].y) / (p[i].y - p[i - 1].y || 1);
          return (this.len[i - 1] + k * (this.len[i] - this.len[i - 1])) / this.total;
        }
      }
      return 1;
    }
  }

  /* ------------------------------------------------------------ Dendrite */
  class Dendrite {
    constructor(parent, t, rand, depth = 0) {
      this.t = t;
      this.depth = depth;
      const o = parent.pointAt(t);
      const side = rand() < 0.5 ? -1 : 1;
      const ang = o.a + side * (0.45 + rand() * 0.8);
      const L = depth ? 7 + rand() * 14 : 14 + rand() * 36;
      this.path = Path.organic(o, { x: o.x + Math.cos(ang) * L, y: o.y + Math.sin(ang) * L }, rand, 0.3, depth ? 0.5 : 1.2);
      this.span = Math.min(0.6, (L * 2.5) / parent.total);
      this.children = [];
      if (depth < 1 && rand() < 0.55) {
        const n = rand() < 0.4 ? 2 : 1;
        for (let i = 0; i < n; i++) this.children.push(new Dendrite(this.path, 0.4 + rand() * 0.45, rand, depth + 1));
      }
    }

    draw(ctx, parentG, color, alpha) {
      const g = clamp((parentG - this.t) / this.span);
      if (g <= 0) return;
      ctx.beginPath();
      this.path.trace(ctx, 0, easeOut(g));
      ctx.strokeStyle = rgba(color, alpha * (this.depth ? 0.32 : 0.5));
      ctx.lineWidth = this.depth ? 0.6 : 0.9;
      ctx.stroke();
      for (const c of this.children) c.draw(ctx, g, color, alpha);
      if (g >= 1) {
        const e = this.path.end();
        ctx.beginPath();
        ctx.arc(e.x, e.y, this.depth ? 1 : 1.4, 0, TAU);
        ctx.fillStyle = rgba(color, alpha * 0.75);
        ctx.fill();
      }
    }
  }

  /* -------------------------------------------------------------- Branch */
  class Branch {
    constructor(path, rand, opts = {}) {
      this.path = path;
      this.rand = rand;
      this.c0 = opts.color0 || CYAN;
      this.c1 = opts.color1 || VIOLET;
      this.width = opts.width || 1.6;
      this.pulseMin = opts.pulseMin ?? 1; // growth needed before signals flow
      this.pulseEvery = opts.pulseEvery || [1.1, 2.4];
      this.pulseSpeed = opts.pulseSpeed || 280; // px / s
      const n = opts.twigs ?? Math.round(path.total / 45);
      this.twigs = [];
      for (let i = 0; i < n; i++) {
        const tw = new Dendrite(path, 0.06 + rand() * 0.88, rand);
        tw.color = mix(this.c0, this.c1, tw.t);
        this.twigs.push(tw);
      }
      this.pulses = [];
      this.nextPulse = rand() * this.pulseEvery[0];
      this.auto = opts.autoPulse ?? true; // spawn signals on its own
      this.next = null; // branch that receives signals reaching the end
      this.onPass = opts.onPass || null; // called when a signal reaches the end
    }

    emit(v) {
      this.pulses.push({ f: 0, v: v || this.pulseSpeed * (0.8 + this.rand() * 0.5) });
    }

    draw(ctx, g, dt, alpha = 1) {
      if (g <= 0) { this.pulses.length = 0; return; }
      const a = this.path.pts[0], b = this.path.end();
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, rgba(this.c0, 1));
      grad.addColorStop(1, rgba(this.c1, 1));

      ctx.beginPath();
      this.path.trace(ctx, 0, g);
      ctx.strokeStyle = grad;
      ctx.globalAlpha = alpha * 0.12;
      ctx.lineWidth = this.width * 4.5;
      ctx.stroke();
      ctx.globalAlpha = alpha * 0.9;
      ctx.lineWidth = this.width;
      ctx.stroke();
      ctx.globalAlpha = 1;

      for (const tw of this.twigs) tw.draw(ctx, g, tw.color, alpha);

      // growth tip
      if (g < 1) {
        const p = this.path.pointAt(g);
        const c = mix(this.c0, this.c1, g);
        glow(ctx, p.x, p.y, 10, c, 0.7 * alpha);
        glow(ctx, p.x, p.y, 2.5, [255, 255, 255], 0.95 * alpha);
      }

      // signal pulses travelling along the grown part
      if (reducedMotion) return;
      if (this.auto && g >= this.pulseMin) {
        this.nextPulse -= dt;
        if (this.nextPulse <= 0) {
          this.emit();
          const [lo, hi] = this.pulseEvery;
          this.nextPulse = lo + this.rand() * (hi - lo);
        }
      }
      const trail = 70 / this.path.total;
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        p.f += (p.v * dt) / this.path.total;
        if (p.f > g) {
          if (p.f >= 1 && g >= 1) {
            if (this.onPass) this.onPass();
            if (this.next) this.next.emit(p.v);
          }
          this.pulses.splice(i, 1);
          continue;
        }
        const c = mix(this.c0, this.c1, p.f);
        ctx.beginPath();
        this.path.trace(ctx, p.f - trail, p.f);
        ctx.strokeStyle = rgba([220, 250, 255], 0.55 * alpha);
        ctx.lineWidth = this.width + 0.8;
        ctx.stroke();
        const pt = this.path.pointAt(p.f);
        glow(ctx, pt.x, pt.y, 9, c, 0.8 * alpha);
        glow(ctx, pt.x, pt.y, 2.2, [255, 255, 255], alpha);
      }
    }
  }

  /* --------------------------------------------------------------- Brain */
  // Side-profile silhouette in a 220 x 170 box (frontal lobe on the left).
  const BRAIN_W = 220, BRAIN_H = 170;
  const OUTLINE =
    "M38 104 C22 80 30 44 62 30 C84 12 120 8 146 18 C176 26 200 46 204 76 C208 102 194 120 174 124 " +
    "C168 138 150 146 134 140 C128 139 124 138 120 136 L122 160 C116 164 108 164 104 160 L104 132 " +
    "C88 132 70 130 56 124 C46 120 40 112 38 104 Z";
  const FOLDS = [
    "M128 128 C142 121 160 119 176 122",
    "M118 14 C114 36 128 50 118 70 C112 82 120 92 114 104",
    "M62 104 C84 92 104 92 124 98 C136 100 146 96 158 90",
    "M58 40 C70 52 60 64 76 76",
    "M90 21 C86 40 98 50 92 68",
    "M150 24 C146 44 158 54 150 70 C146 80 160 88 172 84",
    "M186 56 C176 70 190 82 182 102",
    "M68 116 C90 109 110 113 132 118",
    "M44 70 C56 72 60 86 74 88",
    "M100 60 C110 66 104 78 116 84",
  ];

  class Brain {
    constructor(seed = 7) {
      const rand = rng(seed);
      this.outline = new Path2D(OUTLINE);
      this.folds = new Path2D(FOLDS.join(" "));
      const probe = document.createElement("canvas");
      probe.width = BRAIN_W; probe.height = BRAIN_H;
      const pc = probe.getContext("2d");

      const pts = [];
      for (let tries = 0; tries < 6000 && pts.length < 150; tries++) {
        const x = 6 + rand() * (BRAIN_W - 12), y = 6 + rand() * (BRAIN_H - 12);
        if (!pc.isPointInPath(this.outline, x, y)) continue;
        if (pts.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < 110)) continue;
        pts.push({ x, y, ph: rand() * TAU, f: 0.5 + rand() * 1.6 });
      }
      this.pts = pts;

      const seen = new Set();
      this.edges = [];
      this.adj = pts.map(() => []);
      pts.forEach((p, i) => {
        pts
          .map((q, j) => ({ j, d: (p.x - q.x) ** 2 + (p.y - q.y) ** 2 }))
          .filter((o) => o.j !== i && o.d < 30 * 30)
          .sort((a, b) => a.d - b.d)
          .slice(0, 3)
          .forEach(({ j }) => {
            const key = i < j ? i + "-" + j : j + "-" + i;
            if (seen.has(key)) return;
            seen.add(key);
            this.edges.push([i, j]);
            this.adj[i].push(j);
            this.adj[j].push(i);
          });
      });

      this.signals = [];
      for (let k = 0; k < 14 && this.edges.length; k++) {
        const [i, j] = this.edges[(rand() * this.edges.length) | 0];
        this.signals.push({ i, j, f: rand(), v: 0.8 + rand() * 1.4 });
      }
      this.rand = rand;
      this.layout(0, 0, BRAIN_W);
    }

    layout(cx, cy, width) {
      this.cx = cx;
      this.cy = cy;
      this.s = width / BRAIN_W;
      this.width = width;
      this.height = BRAIN_H * this.s;
    }

    toWorld(p) {
      return { x: this.cx + (p.x - BRAIN_W / 2) * this.s, y: this.cy + (p.y - BRAIN_H / 2) * this.s };
    }

    // The brain neuron furthest out in the direction of (tx, ty).
    anchorToward(tx, ty) {
      const dx = tx - this.cx, dy = ty - this.cy;
      const d = Math.hypot(dx, dy) || 1;
      let best = this.pts[0], bestV = -Infinity;
      for (const p of this.pts) {
        const v = ((p.x - BRAIN_W / 2) * dx + (p.y - BRAIN_H / 2) * dy) / d;
        if (v > bestV) { bestV = v; best = p; }
      }
      return this.toWorld(best);
    }

    // Bottom of the brainstem, where a nerve bundle leaves the brain.
    stem() {
      return this.toWorld({ x: 113, y: 162 });
    }

    // Minimal rendering: clean outline, faint folds and a few quietly firing neurons.
    drawMinimal(ctx, time, alpha = 1, activity = 1) {
      const s = this.s;
      if (!this.sparse) this.sparse = this.pts.filter((_, i) => i % 9 === 0);
      ctx.save();
      ctx.translate(this.cx - (BRAIN_W / 2) * s, this.cy - (BRAIN_H / 2) * s);
      ctx.scale(s, s);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.fillStyle = "rgba(3,5,10,0.85)";
      ctx.fill(this.outline);
      ctx.strokeStyle = rgba(CYAN, 0.1 * alpha * (0.5 + 0.5 * activity));
      ctx.lineWidth = 6 / s;
      ctx.stroke(this.outline);
      ctx.strokeStyle = rgba(CYAN, 0.85 * alpha);
      ctx.lineWidth = 1.4 / s;
      ctx.stroke(this.outline);
      ctx.strokeStyle = rgba(CYAN, 0.22 * alpha);
      ctx.lineWidth = 1 / s;
      ctx.stroke(this.folds);

      for (const p of this.sparse) {
        const fire = reducedMotion ? 0.3 : Math.pow(Math.max(0, Math.sin(time * p.f * 0.8 + p.ph)), 10) * activity;
        if (fire > 0.2) glow(ctx, p.x, p.y, (3 + fire * 7) / s, CYAN, fire * 0.6 * alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.3 / s, 0, TAU);
        ctx.fillStyle = rgba(CYAN, (0.25 + 0.75 * fire) * alpha);
        ctx.fill();
      }
      ctx.restore();
    }

    draw(ctx, time, dt, alpha = 1, activity = 1) {
      const s = this.s;
      ctx.save();
      ctx.translate(this.cx - (BRAIN_W / 2) * s, this.cy - (BRAIN_H / 2) * s);
      ctx.scale(s, s);

      const aura = ctx.createRadialGradient(BRAIN_W / 2, BRAIN_H / 2, 10, BRAIN_W / 2, BRAIN_H / 2, BRAIN_W * 0.75);
      aura.addColorStop(0, rgba(CYAN, 0.11 * alpha * (0.6 + 0.4 * activity)));
      aura.addColorStop(1, rgba(CYAN, 0));
      ctx.fillStyle = aura;
      ctx.fillRect(-BRAIN_W * 0.4, -BRAIN_H * 0.4, BRAIN_W * 1.8, BRAIN_H * 1.8);

      ctx.fillStyle = "rgba(4,10,20,0.75)";
      ctx.fill(this.outline);
      ctx.fillStyle = rgba(CYAN, 0.04 * alpha);
      ctx.fill(this.outline);

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = rgba(CYAN, 0.12 * alpha);
      ctx.lineWidth = 7 / s;
      ctx.stroke(this.outline);
      ctx.strokeStyle = rgba(CYAN, 0.6 * alpha);
      ctx.lineWidth = 1.3 / s;
      ctx.stroke(this.outline);

      ctx.strokeStyle = rgba(VIOLET, 0.3 * alpha);
      ctx.lineWidth = 1 / s;
      ctx.stroke(this.folds);

      const P = this.pts;
      ctx.beginPath();
      for (const [i, j] of this.edges) {
        ctx.moveTo(P[i].x, P[i].y);
        ctx.lineTo(P[j].x, P[j].y);
      }
      ctx.strokeStyle = rgba(CYAN, (0.12 + 0.14 * activity) * alpha);
      ctx.lineWidth = 0.7 / s;
      ctx.stroke();

      if (!reducedMotion) {
        for (const sig of this.signals) {
          sig.f += dt * sig.v * (0.4 + activity);
          if (sig.f >= 1) {
            const nb = this.adj[sig.j].filter((k) => k !== sig.i);
            const k = nb.length ? nb[(this.rand() * nb.length) | 0] : sig.i;
            sig.i = sig.j; sig.j = k; sig.f = 0;
          }
          const a = P[sig.i], b = P[sig.j];
          const x = a.x + (b.x - a.x) * sig.f, y = a.y + (b.y - a.y) * sig.f;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(x, y);
          ctx.strokeStyle = rgba(CYAN, 0.55 * alpha * activity);
          ctx.lineWidth = 1.1 / s;
          ctx.stroke();
          glow(ctx, x, y, 5 / s, CYAN, 0.9 * alpha * activity);
        }
      }

      for (const p of P) {
        const fire = reducedMotion ? 0 : Math.pow(Math.max(0, Math.sin(time * p.f + p.ph)), 14) * activity;
        if (fire > 0.25) glow(ctx, p.x, p.y, (4 + fire * 6) / s, VIOLET, fire * 0.7 * alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, (1.2 + fire * 1.3) / s, 0, TAU);
        ctx.fillStyle = rgba(fire > 0.25 ? [235, 245, 255] : CYAN, (0.45 + 0.55 * fire) * alpha);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  window.Neural = {
    TAU, CYAN, VIOLET, BRAIN_W, BRAIN_H, reducedMotion,
    clamp, easeOut, easeInOut, rgba, mix, rng, fitCanvas, glow,
    Path, Dendrite, Branch, Brain,
  };
})();
