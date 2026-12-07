/* Learning curve (Studies page): cumulative concepts learned over the last
   year. Clicking a data point expands what was learned, in place. */
(function () {
  "use strict";
  const D = window.PORTFOLIO, C = window.Common;
  const host = document.getElementById("learning");
  if (!host) return;
  const reveal = host.closest(".network") ? "" : " reveal"; // home page: the neural branch reveals it
  if (!D.learning || !D.learning.length) { host.remove(); return; }

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const parse = (s) => {
    const [y, m, d] = String(s).split("-").map(Number);
    return new Date(Date.UTC(y, (m || 1) - 1, d || 15));
  };
  const monthLabel = (dt) => `${MONTHS[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;

  let total = 0;
  const items = D.learning
    .map((it) => ({ ...it, dt: parse(it.date) }))
    .sort((a, b) => a.dt - b.dt)
    .map((it) => {
      total += (it.learned && it.learned.length) || 1;
      return { ...it, y: total };
    });

  host.innerHTML = `
    <h2 class="group-title${reveal}">Learning curve</h2>
    <div class="lc card${reveal}">
      <div class="lc-top">
        <div>
          <div class="lc-stat">${total}</div>
          <div class="lc-stat-label">concepts &amp; skills learned · ${monthLabel(items[0].dt)} – ${monthLabel(items[items.length - 1].dt)}</div>
        </div>
        <p class="lc-hint">Click a point to see what I learned</p>
      </div>
      <div class="lc-chart">
        <svg class="lc-svg" role="img" aria-label="Learning curve: cumulative concepts learned, rising from ${items[0].y} to ${total} over the year"></svg>
        <div class="lc-tip" role="tooltip" hidden></div>
      </div>
      <div class="lc-detail" aria-live="polite"><div class="lc-detail-inner"></div></div>
    </div>`;

  const chart = host.querySelector(".lc-chart");
  const svg = host.querySelector(".lc-svg");
  const tip = host.querySelector(".lc-tip");
  const detail = host.querySelector(".lc-detail");
  const detailInner = host.querySelector(".lc-detail-inner");
  let pts = [], active = -1;

  // Monotone cubic interpolation (Fritsch–Carlson): smooth, never overshoots.
  function monotonePath(p) {
    const n = p.length;
    if (n < 2) return n ? `M${p[0].x},${p[0].y}` : "";
    const dx = [], m = [];
    for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1].x - p[i].x; m[i] = (p[i + 1].y - p[i].y) / (dx[i] || 1); }
    const t = [m[0]];
    for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
    t[n - 1] = m[n - 2];
    for (let i = 0; i < n - 1; i++) {
      if (m[i] === 0) { t[i] = t[i + 1] = 0; continue; }
      const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
      if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
    }
    let d = `M${p[0].x},${p[0].y}`;
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      d += ` C${p[i].x + h},${p[i].y + t[i] * h} ${p[i + 1].x - h},${p[i + 1].y - t[i + 1] * h} ${p[i + 1].x},${p[i + 1].y}`;
    }
    return d;
  }

  function niceStep(max, count) {
    const raw = max / count, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / mag;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
  }

  function render() {
    const W = chart.clientWidth;
    const mobile = W < 560;
    const H = mobile ? 250 : 320;
    const M = { l: 40, r: 18, t: 18, b: 34 };
    const iw = W - M.l - M.r, ih = H - M.t - M.b;

    const first = items[0].dt, last = items[items.length - 1].dt;
    const x0 = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1);
    const x1 = Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, 1);
    const sx = (t) => M.l + ((t - x0) / (x1 - x0)) * iw;
    const step = niceStep(total, 4);
    const yMax = Math.ceil((total * 1.08) / step) * step;
    const sy = (v) => M.t + ih - (v / yMax) * ih;

    pts = items.map((it) => ({ x: sx(+it.dt), y: sy(it.y) }));
    const line = monotonePath(pts);
    const base = sy(0);
    const area = `${line} L${pts[pts.length - 1].x},${base} L${pts[0].x},${base} Z`;

    let grid = "";
    for (let v = 0; v <= yMax; v += step) {
      grid += `<line class="lc-grid" x1="${M.l}" x2="${W - M.r}" y1="${sy(v)}" y2="${sy(v)}"/>`;
      grid += `<text class="lc-axis" x="${M.l - 10}" y="${sy(v)}" text-anchor="end" dominant-baseline="middle">${v}</text>`;
    }

    let xLabels = "";
    const months = [];
    for (let d = new Date(x0); +d < x1; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) months.push(d);
    const every = mobile ? 3 : W < 800 ? 2 : 1;
    months.forEach((d, i) => {
      if (i % every) return;
      const mid = sx((+d + Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)) / 2);
      const yr = i === 0 || d.getUTCMonth() === 0 ? ` ’${String(d.getUTCFullYear()).slice(2)}` : "";
      xLabels += `<text class="lc-axis" x="${mid}" y="${H - 10}" text-anchor="middle">${MONTHS[d.getUTCMonth()]}${yr}</text>`;
    });

    const points = items
      .map((it, i) => `
        <g class="lc-pt${i === active ? " active" : ""}" data-i="${i}" tabindex="0" role="button"
           aria-label="${C.esc(monthLabel(it.dt))}: ${C.esc(it.title)}. ${it.y} total." aria-expanded="${i === active}"
           style="--d:${(0.9 + (i / items.length) * 1.1).toFixed(2)}s">
          <line class="lc-guide" x1="${pts[i].x}" x2="${pts[i].x}" y1="${pts[i].y + 8}" y2="${base}"/>
          <circle class="lc-hit" cx="${pts[i].x}" cy="${pts[i].y}" r="18"/>
          <circle class="lc-halo" cx="${pts[i].x}" cy="${pts[i].y}" r="12"/>
          <circle class="lc-dot" cx="${pts[i].x}" cy="${pts[i].y}" r="5.5"/>
        </g>`)
      .join("");

    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("width", W);
    svg.setAttribute("height", H);
    svg.innerHTML = `
      <defs>
        <linearGradient id="lc-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#5ee7ff" stop-opacity="0.26"/>
          <stop offset="1" stop-color="#5ee7ff" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="lc-stroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#5ee7ff"/>
          <stop offset="1" stop-color="#a78bfa"/>
        </linearGradient>
      </defs>
      ${grid}${xLabels}
      <path class="lc-area" d="${area}"/>
      <path class="lc-line" d="${line}" pathLength="1"/>
      ${points}`;
  }

  /* ---------------------------------------------------------- tooltip */
  function showTip(i) {
    const it = items[i];
    tip.innerHTML = `<span class="lc-tip-date">${C.esc(monthLabel(it.dt))}</span><strong>${C.esc(it.title)}</strong><span class="lc-tip-val">${it.y} total · +${(it.learned || []).length || 1}</span>`;
    tip.hidden = false;
    const p = pts[i], tw = tip.offsetWidth, cw = chart.clientWidth;
    const left = Math.max(0, Math.min(cw - tw, p.x - tw / 2));
    tip.style.left = left + "px";
    tip.style.top = Math.max(0, p.y - tip.offsetHeight - 16) + "px";
  }
  const hideTip = () => { tip.hidden = true; };

  /* ----------------------------------------------------------- detail */
  function select(i) {
    active = active === i ? -1 : i;
    svg.querySelectorAll(".lc-pt").forEach((g) => {
      const on = +g.dataset.i === active;
      g.classList.toggle("active", on);
      g.setAttribute("aria-expanded", on);
    });
    if (active < 0) { detail.classList.remove("open"); return; }
    const it = items[active];
    const prev = items[active - 1];
    detailInner.innerHTML = `
      <div class="lc-detail-body">
        <div class="lc-detail-head">
          <div>
            <span class="lc-detail-date">${C.esc(monthLabel(it.dt))} · milestone ${active + 1} of ${items.length}</span>
            <h3>${C.esc(it.title)}</h3>
          </div>
          <button class="lc-close" type="button" aria-label="Close details">×</button>
        </div>
        ${it.note ? `<p class="lc-note">${C.esc(it.note)}</p>` : ""}
        <h4>What I learned</h4>
        <ul class="points">${(it.learned || []).map((l) => `<li>${C.esc(l)}</li>`).join("")}</ul>
        <div class="lc-delta">+${(it.learned || []).length || 1} concepts · running total ${prev ? `${prev.y} → ` : ""}${it.y}</div>
      </div>`;
    detail.classList.add("open");
    detailInner.querySelector(".lc-close").addEventListener("click", () => select(active));
  }

  svg.addEventListener("pointerover", (e) => { const g = e.target.closest(".lc-pt"); if (g) showTip(+g.dataset.i); });
  svg.addEventListener("pointerout", (e) => { if (e.target.closest(".lc-pt")) hideTip(); });
  svg.addEventListener("focusin", (e) => { const g = e.target.closest(".lc-pt"); if (g) showTip(+g.dataset.i); });
  svg.addEventListener("focusout", hideTip);
  svg.addEventListener("click", (e) => { const g = e.target.closest(".lc-pt"); if (g) select(+g.dataset.i); });
  svg.addEventListener("keydown", (e) => {
    const g = e.target.closest(".lc-pt");
    if (!g) return;
    const i = +g.dataset.i;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(i); }
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const j = Math.max(0, Math.min(items.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)));
      svg.querySelector(`.lc-pt[data-i="${j}"]`).focus();
    }
  });

  // draw the line in when the chart scrolls into view
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { chart.classList.add("drawn"); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(chart);
  } else chart.classList.add("drawn");

  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { hideTip(); render(); }, 120); });
  render();
  C.reveal(host);
})();
