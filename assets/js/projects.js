/* Projects page: the brain reappears and, as the visitor scrolls, a neural
   trunk grows downward and branches out to every project. */
(function () {
  "use strict";
  const D = window.PORTFOLIO, N = window.Neural, C = window.Common;

  const list = document.querySelector(".proj-list");
  list.innerHTML = D.projects
    .map((p, i) => {
      const links = [];
      if (p.github) links.push(`<a href="${C.esc(p.github)}" target="_blank" rel="noopener">${C.icons.github}Code</a>`);
      if (p.demo) links.push(`<a href="${C.esc(p.demo)}" target="_blank" rel="noopener">${C.icons.external}Live</a>`);
      return `<article class="proj">
        <span class="proj-idx">neuron_${String(i + 1).padStart(2, "0")}</span>
        <h2>${C.esc(p.title)}</h2>
        <p>${C.esc(p.description)}</p>
        ${C.tags(p.stack)}
        ${links.length ? `<div class="proj-links">${links.join("")}</div>` : ""}
      </article>`;
    })
    .join("");

  const section = document.getElementById("proj-net");
  const slot = section.querySelector(".brain-slot");
  const canvas = document.getElementById("net-canvas");
  const cards = [...list.children];
  const brain = new N.Brain(23);

  let ctx, vw = 0, vh = 0, trunk = null, branches = [];

  // offset of el relative to the section, ignoring CSS transforms
  function offset(el) {
    let x = 0, y = 0;
    while (el && el !== section) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x, y };
  }

  function layout() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    ctx = N.fitCanvas(canvas, vw, vh);
    if (!cards.length) return;
    const mobile = vw < 760;

    const so = offset(slot), sw = slot.offsetWidth, sh = slot.offsetHeight;
    const bw = Math.min(sw * (mobile ? 0.62 : 0.34), sh * 0.85 * (N.BRAIN_W / N.BRAIN_H), 340);
    brain.layout(so.x + sw / 2, so.y + sh / 2, bw);

    const anchors = cards.map((c, i) => {
      const o = offset(c);
      const onRight = mobile || i % 2 === 1;
      return { x: onRight ? o.x : o.x + c.offsetWidth, y: o.y + 46 };
    });

    const rand = N.rng(77);
    const lo = offset(list);
    const start = brain.anchorToward(brain.cx, brain.cy + 1000);
    const endY = anchors[anchors.length - 1].y + 70;
    let path;
    if (mobile) {
      const tx = lo.x + 16;
      const bend = { x: tx, y: lo.y + 8 };
      path = N.Path.bezier(start, { x: start.x, y: start.y + 50 }, { x: tx, y: bend.y - 50 }, bend, rand, 2)
        .concat(N.Path.bezier(bend, { x: tx, y: bend.y + 100 }, { x: tx, y: endY - 100 }, { x: tx, y: endY }, rand, 3));
    } else {
      const tx = so.x + sw / 2;
      path = N.Path.bezier(start, { x: tx, y: start.y + 80 }, { x: tx, y: endY - 80 }, { x: tx, y: endY }, rand, 6);
    }
    trunk = new N.Branch(path, rand, {
      width: 2.2, twigs: Math.round(path.total / 60), color1: N.CYAN, pulseMin: 0.01, pulseEvery: [0.7, 1.5], pulseSpeed: 340,
    });

    branches = anchors.map((a, i) => {
      const r = N.rng(300 + i * 13);
      const sy = a.y - (mobile ? 42 : 84);
      const s = path.pointAt(path.fracAtY(sy));
      const p = N.Path.bezier(s, { x: s.x, y: s.y + (a.y - s.y) * 0.75 }, { x: s.x + (a.x - s.x) * 0.35, y: a.y }, a, r, mobile ? 1 : 3);
      return {
        card: cards[i], anchor: a, startY: s.y,
        branch: new N.Branch(p, r, { width: 1.6, twigs: mobile ? 1 : 4, color0: N.CYAN, color1: N.VIOLET }),
      };
    });
  }

  let last = performance.now();
  const t0 = last;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, vw, vh);
    const rect = section.getBoundingClientRect();
    if (trunk && rect.bottom > -40 && rect.top < vh + 40) {
      const time = (now - t0) / 1000;
      ctx.save();
      ctx.translate(rect.left, rect.top);

      const front = vh * 0.8 - rect.top; // growth front, in section coordinates
      trunk.draw(ctx, trunk.path.fracAtY(front), dt);

      for (const b of branches) {
        const g = N.easeOut(N.clamp((front - b.startY) / (b.anchor.y - b.startY + 90)));
        b.branch.draw(ctx, g, dt);
        const on = g >= 1;
        b.card.classList.toggle("lit", on);
        if (on) {
          N.glow(ctx, b.anchor.x, b.anchor.y, 14, N.VIOLET, 0.75);
          N.glow(ctx, b.anchor.x, b.anchor.y, 3, [255, 255, 255], 1);
        }
      }

      const seen = N.clamp((vh - (rect.top + brain.cy)) / (vh * 0.45));
      brain.draw(ctx, time, dt, 0.35 + 0.65 * seen, 0.35 + 0.65 * seen);
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }

  let resizeTimer;
  const relayout = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 120); };
  window.addEventListener("resize", relayout);
  if ("ResizeObserver" in window) new ResizeObserver(relayout).observe(section);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  layout();
  requestAnimationFrame(frame);
})();
