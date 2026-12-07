/* Home page: hero content + brain whose neural network branches out to
   Experience / Projects / Studies as the visitor scrolls. */
(function () {
  "use strict";
  const D = window.PORTFOLIO, N = window.Neural, C = window.Common;

  /* ------------------------------------------------------------- hero */
  C.decode(document.querySelector('[data-field="name"]'), D.name);
  document.querySelector('[data-field="role"]').textContent = D.role;
  document.querySelector('[data-field="status"]').textContent = D.status;
  document.querySelector('[data-field="tagline"]').textContent = D.tagline;

  const meta = [];
  if (D.location) meta.push(`<li>${C.icons.pin}${C.esc(D.location)}</li>`);
  if (D.email) meta.push(`<li><a href="mailto:${C.esc(D.email)}">${C.icons.mail}${C.esc(D.email)}</a></li>`);
  document.getElementById("meta").innerHTML = meta.join("");

  const links = [];
  if (D.github) links.push(`<a class="btn" href="${C.esc(D.github)}" target="_blank" rel="noopener">${C.icons.github}GitHub</a>`);
  if (D.linkedin) links.push(`<a class="btn" href="${C.esc(D.linkedin)}" target="_blank" rel="noopener">${C.icons.linkedin}LinkedIn</a>`);
  if (D.resume) links.push(`<a class="btn" href="${C.esc(D.resume)}" target="_blank" rel="noopener">${C.icons.file}Résumé</a>`);
  document.getElementById("links").innerHTML = links.join("");

  document.getElementById("focus").innerHTML = (D.focus || []).map((f) => `<li>${C.esc(f)}</li>`).join("");

  const nowBox = document.getElementById("now");
  const now = D.now || {};
  const current = now.current || [], recent = now.recent || [];
  if (current.length || recent.length) {
    nowBox.innerHTML = `
      <div class="now-head"><span class="dot"></span>~/now${now.updated ? `<span class="now-updated">updated ${C.esc(now.updated)}</span>` : ""}</div>
      ${current.length ? `<h2 class="now-title">Currently working on</h2>
      <ul class="now-list now-current">${current.map((c) => `<li><strong>${C.esc(c.title)}</strong>${c.note ? `<span>${C.esc(c.note)}</span>` : ""}</li>`).join("")}</ul>` : ""}
      ${recent.length ? `<h2 class="now-title">What I've been doing</h2>
      <ul class="now-list now-recent">${recent.map((r) => `<li><span class="now-when">${C.esc(r.when || "")}</span><span>${C.esc(r.title)}</span></li>`).join("")}</ul>` : ""}`;
  } else {
    nowBox.remove();
  }

  /* ---------------------------------------------------------- network */
  const section = document.getElementById("network");
  const slot = section.querySelector(".brain-slot");
  const topics = [...section.querySelectorAll(".topic")];
  const learnHost = section.querySelector(".learning");
  const canvas = document.getElementById("net-canvas");
  const brain = new N.Brain(11);

  let vw = 0, vh = 0, ctx, nerves = [];

  // offset of el relative to the section, ignoring CSS transforms
  function offset(el) {
    let x = 0, y = 0;
    while (el && el !== section) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x, y };
  }

  // One leg of the serpentine: leave `a` heading straight down, then sweep
  // round into `b` — arriving sideways (horizontal) or from above (vertical).
  // A light organic wiggle keeps it nerve-like without changing the curve.
  function legPath(a, b, horizontal, rand, wiggle) {
    const dy = b.y - a.y, dx = b.x - a.x;
    if (horizontal) {
      return N.Path.bezier(a, { x: a.x, y: a.y + dy * 0.8 }, { x: b.x - dx * 0.6, y: b.y }, b, rand, wiggle);
    }
    return N.Path.bezier(a, { x: a.x, y: a.y + dy * 0.5 }, { x: b.x, y: b.y - dy * 0.5 }, b, rand, wiggle);
  }

  function layout() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    ctx = N.fitCanvas(canvas, vw, vh);
    const mobile = vw < 760;

    const so = offset(slot), sw = slot.offsetWidth, sh = slot.offsetHeight;
    const bw = Math.min(sw * (mobile ? 0.62 : 0.34), sh * 0.85 * (N.BRAIN_W / N.BRAIN_H), 340);
    // desktop: brain sits upper-left; mobile: centred above the column
    brain.layout(mobile ? so.x + sw / 2 : so.x + bw / 2 + 12, so.y + sh / 2, bw);
    const stem = brain.stem();

    // One continuous pathway: brain → 01 → 02 → 03 → 04 → learning curve.
    // On desktop it alternates right/left, entering each orb from the inner
    // side and leaving from its bottom, so every leg is a rounded downward U.
    const legs = [];
    let from = stem;
    topics.forEach((el) => {
      const orb = el.querySelector(".topic-orb");
      const o = offset(orb), r = orb.offsetWidth / 2;
      const c = { x: o.x + r, y: o.y + r };
      let end;
      if (mobile) {
        end = { x: c.x, y: c.y - r - 2 };
      } else {
        const side = c.x > from.x ? 1 : -1; // which way this leg travels
        end = { x: c.x - side * (r + 2), y: c.y };
      }
      legs.push({ el, end, node: c, r, from });
      from = { x: c.x, y: c.y + r + 2 };
    });
    const card = learnHost && learnHost.querySelector(".lc");
    if (card) {
      const o = offset(card);
      legs.push({ el: learnHost, end: { x: mobile ? from.x : o.x + card.offsetWidth / 2, y: o.y }, node: null, from });
    }

    const prev = nerves;
    nerves = legs.map((t, i) => {
      const rand = N.rng(101 + i * 17);
      const path = legPath(t.from, t.end, !mobile && !!t.node, rand, mobile ? 2 : 4);
      const leg = {
        ...t,
        flash: 0,
        litAt: prev[i] ? prev[i].litAt : -1,
        wasOn: prev[i] ? prev[i].wasOn : false,
      };
      leg.branch = new N.Branch(path, rand, {
        width: mobile ? 1.8 : 2.2,
        twigs: Math.round(path.total / (mobile ? 90 : 55)),
        pulseMin: 0.01,
        pulseEvery: [0.7, 1.5],
        pulseSpeed: 360,
        autoPulse: i === 0, // signals start at the brain and travel the whole chain
        onPass: () => { leg.flash = 1; },
      });
      return leg;
    });
    nerves.forEach((n, i) => { n.branch.next = nerves[i + 1] ? nerves[i + 1].branch : null; });
  }

  // expanding shock-ring when a nerve first reaches a node
  function burst(x, y, r, age) {
    const k = N.clamp(age / 0.9);
    if (k >= 1) return;
    const e = N.easeOut(k);
    ctx.beginPath();
    ctx.arc(x, y, r + e * r * 1.4, 0, N.TAU);
    ctx.strokeStyle = N.rgba(N.CYAN, 0.7 * (1 - k));
    ctx.lineWidth = 2.5 * (1 - k) + 0.5;
    ctx.stroke();
    N.glow(ctx, x, y, r * (1.2 + e * 1.6), N.VIOLET, 0.45 * (1 - k));
  }

  let last = performance.now();
  const t0 = last;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, vw, vh);
    const rect = section.getBoundingClientRect();
    if (rect.bottom > -40 && rect.top < vh + 40) {
      const time = (now - t0) / 1000;
      ctx.save();
      ctx.translate(rect.left, rect.top);

      const front = vh * 0.8 - rect.top; // growth front, in section coordinates
      const seen = N.clamp((front - (brain.cy - brain.height / 2)) / (brain.height * 1.4));

      for (const n of nerves) {
        const g = n.branch.path.fracAtY(front);
        n.branch.draw(ctx, g, dt);
        const on = g >= 1;
        n.el.classList.toggle("lit", on);
        if (on && !n.wasOn) n.litAt = time;
        n.wasOn = on;
        if (!on) continue;
        N.glow(ctx, n.end.x, n.end.y, 14, N.VIOLET, 0.75);
        N.glow(ctx, n.end.x, n.end.y, 3, [255, 255, 255], 1);
        if (n.node) {
          if (!N.reducedMotion) burst(n.node.x, n.node.y, n.r, time - n.litAt);
          if (n.flash > 0) {
            N.glow(ctx, n.node.x, n.node.y, n.r * 1.9, N.CYAN, 0.5 * n.flash);
            n.flash = Math.max(0, n.flash - dt * 2.2);
          }
        }
      }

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
