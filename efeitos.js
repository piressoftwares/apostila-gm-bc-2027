// Efeitos: grão de filme, partículas no ar, cards com inclinação 3D e reflexo, cards que viram,
// fichas que perdem a tarja ao aparecer e títulos que "decodificam". Tudo some com "reduzir movimento".
(() => {
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toque = matchMedia("(hover: none)").matches;

  // Cards que viram: funcionam também com "reduzir movimento" (sem animação).
  document.querySelectorAll(".carta-in").forEach(b => b.addEventListener("click", () => {
    const aberta = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", aberta ? "true" : "false");
  }));

  if (reduzir) return;

  // ---- grão de filme: textura gerada uma vez, deslocada pelo CSS ----
  const tex = document.createElement("canvas");
  tex.width = tex.height = 160;
  const tc = tex.getContext("2d"), img = tc.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  tc.putImageData(img, 0, 0);
  const grao = document.createElement("div");
  grao.className = "grao"; grao.setAttribute("aria-hidden", "true");
  grao.style.backgroundImage = `url(${tex.toDataURL()})`;
  document.body.appendChild(grao);

  // ---- partículas douradas (poeira na luz) ----
  function particulas(cv, qtd) {
    const c = cv.getContext("2d");
    let w = 0, h = 0, pts = [], vivo = false, ped = 0;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const novo = () => ({ x: Math.random() * w, y: Math.random() * h, r: 0.6 + Math.random() * 1.8, vy: 6 + Math.random() * 14, vx: -4 + Math.random() * 8, f: Math.random() * 6.3 });
    function mede() {
      w = cv.offsetWidth; h = cv.offsetHeight;
      cv.width = w * dpr; cv.height = h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = Array.from({ length: qtd }, novo);
    }
    let ant = 0;
    function quadro(t) {
      const dt = ant ? Math.min(0.05, (t - ant) / 1000) : 0.016; ant = t;
      c.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.y -= p.vy * dt; p.x += (p.vx + Math.sin(t / 1300 + p.f) * 6) * dt;
        if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; }
        const a = 0.35 + 0.35 * Math.sin(t / 700 + p.f);
        c.fillStyle = `rgba(255,214,130,${a.toFixed(2)})`;
        c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.283); c.fill();
      }
      ped = vivo ? requestAnimationFrame(quadro) : 0;
    }
    new IntersectionObserver(es => es.forEach(e => {
      vivo = e.isIntersecting;
      if (vivo && !ped) { ant = 0; ped = requestAnimationFrame(quadro); }
    })).observe(cv);
    mede(); addEventListener("resize", mede);
  }
  const cvA = document.getElementById("particulas");
  if (cvA) particulas(cvA, innerWidth < 900 ? 36 : 70);

  // ---- cards com inclinação 3D e reflexo que segue o mouse ou o dedo ----
  document.querySelectorAll("[data-tilt]").forEach(el => {
    const max = el.classList.contains("box") ? 6 : 10;
    function move(e) {
      const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.transform = `perspective(900px) rotateX(${((0.5 - py) * max).toFixed(2)}deg) rotateY(${((px - 0.5) * max).toFixed(2)}deg) translateZ(0)`;
      el.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
      el.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
      el.classList.add("mira-on");
    }
    function sai() { el.style.transform = ""; el.classList.remove("mira-on"); }
    el.addEventListener("pointermove", e => { if (e.pointerType === "mouse" || e.buttons || toque) move(e); });
    el.addEventListener("pointerleave", sai);
    el.addEventListener("pointercancel", sai);
    el.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") setTimeout(sai, 350); });
  });

  // ---- títulos que se decodificam ao aparecer ----
  const CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/%<>";
  function decodifica(el) {
    const nos = [];
    const anda = n => n.nodeType === 3 ? nos.push([n, n.textContent]) : n.childNodes.forEach(anda);
    anda(el);
    const t0 = performance.now(), dur = 900;
    function passo(t) {
      const k = Math.min(1, (t - t0) / dur);
      nos.forEach(([n, orig]) => {
        const fixo = Math.floor(orig.length * k);
        n.textContent = orig.slice(0, fixo) + orig.slice(fixo).replace(/\S/g, () => CH[(Math.random() * CH.length) | 0]);
      });
      if (k < 1) requestAnimationFrame(passo); else nos.forEach(([n, orig]) => { n.textContent = orig; });
    }
    requestAnimationFrame(passo);
  }
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      obs.unobserve(e.target);
      if (e.target.matches("h2")) decodifica(e.target);
      else e.target.classList.add("aberta");
    }), { threshold: 0.4 });
    document.querySelectorAll(".sec h2, .final h2, .dossie").forEach(el => obs.observe(el));
  }
})();
// Assinatura (não remover): PS-2026-12-17-12b30ea6b726
