/* Experience and Studies pages. */
(function () {
  "use strict";
  const D = window.PORTFOLIO, C = window.Common;
  const page = document.body.dataset.page;
  const root = document.getElementById("content");

  C.decode(document.querySelector(".page-hero h1"), document.querySelector(".page-hero h1").dataset.text);

  const entry = (head, body) => `
    <article class="entry reveal">
      <span class="entry-node" aria-hidden="true"></span>
      <div class="card">${head}${body}</div>
    </article>`;

  if (page === "experience") {
    root.innerHTML = `<div class="timeline">${D.experience
      .map((x) =>
        entry(
          `<div class="entry-period">${C.esc(x.period)}</div>
           <h2>${C.esc(x.role)}</h2>
           <div class="entry-org">${C.esc(x.company)}${x.location ? ` · ${C.esc(x.location)}` : ""}</div>`,
          `${x.points && x.points.length ? `<ul class="points">${x.points.map((p) => `<li>${C.esc(p)}</li>`).join("")}</ul>` : ""}
           ${C.tags(x.stack)}`
        )
      )
      .join("")}</div>`;
  }

  if (page === "studies") {
    const edu = D.education
      .map((e) =>
        entry(
          `<div class="entry-period">${C.esc(e.period)}</div>
           <h2>${C.esc(e.degree)}</h2>
           <div class="entry-org">${C.esc(e.school)}</div>`,
          `${e.details ? `<p class="entry-text">${C.esc(e.details)}</p>` : ""}${C.tags(e.coursework)}`
        )
      )
      .join("");
    root.innerHTML = `<h2 class="group-title reveal">Education</h2><div class="timeline">${edu}</div>`;
  }

  if (page === "certifications") {
    const certs = (D.certifications || [])
      .map((c) => {
        const inner = `<span class="cert-year">${C.esc(c.year)}</span>
          <h3>${C.esc(c.name)}</h3>
          <span class="cert-issuer">${C.esc(c.issuer)}</span>`;
        return c.link
          ? `<a class="cert card reveal" href="${C.esc(c.link)}" target="_blank" rel="noopener">${inner}</a>`
          : `<div class="cert card reveal">${inner}</div>`;
      })
      .join("");
    root.innerHTML = `<div class="certs">${certs}</div>`;
  }

  C.reveal(root);
})();
