// Cena da apostila: a rolagem gera o progresso d (0 a 1) e a pose, a página da capa, os textos e o som saem de d.
// Depois da cena, cada [data-livro] leva a apostila a uma nova pose (computador). Sem JS ou com "reduzir movimento": estado final.
(() => {
  const doc = document.documentElement;
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const estreito = matchMedia("(max-width: 899px)");
  const $ = s => document.querySelector(s);
  const est = $("#estagio"), cena = $("#cena"), palco = $("#palco"), livro = $("#livro"), cal = $("#cal");
  if (!est || !cena || !palco || !livro || !cal) return;
  doc.classList.add("js");
  if (reduzir) doc.classList.add("reduzir");

  const clamp = v => Math.min(1, Math.max(0, v));
  const fase = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const sete = (el, k, v) => el.style.setProperty(k, typeof v === "number" ? v.toFixed(3) : v);

  // Checkout: repassa os parâmetros do anúncio (utm etc.) para a Hotmart.
  if (location.search) document.querySelectorAll("[data-checkout]").forEach(a => { a.href += location.search; });

  // Dias até a prova (some no dia).
  const dias = Math.ceil((new Date("2027-02-28T08:00:00-03:00") - Date.now()) / 864e5);
  if (dias > 0) { $("#dias").textContent = dias; $("#contagem").hidden = false; }

  // Entrada ao rolar e contagem dos números.
  if (!reduzir && "IntersectionObserver" in window) {
    doc.classList.add("js-anim");
    const conta = el => {
      const fim = +el.dataset.conta, t0 = performance.now();
      const passo = t => { const k = ease(clamp((t - t0) / 1400)); el.textContent = Math.round(fim * k); if (k < 1) requestAnimationFrame(passo); };
      requestAnimationFrame(passo);
    };
    const obs = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("vis"); obs.unobserve(e.target);
      e.target.querySelectorAll("[data-conta]").forEach(conta);
    }), { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
    document.querySelectorAll(".sec .rotulo, .sec h2, .sec .texto, .num, .subj li, .linha li, .fit > div, .box, details")
      .forEach(el => { el.classList.add("rev"); obs.observe(el); });
  }

  // ---- Linha do tempo (ver ROTEIRO.md). x em vw, y em vh a partir do centro; ry/rx/rz em graus ----
  // Apostila: p, x, y, s, ry, rx, rz (computador) e x, y, s (celular).
  const KA = [
    [0.00,   0, 75, 1.00, 180, -4, -5,   0, 75, 0.90],
    [0.10,   0,  4, 0.80, 200, -8, -2,   0, -4, 0.66],
    [0.18,   0,  0, 0.74, 360,  3,  0,   0, -8, 0.60],
    [0.22,   0,  0, 0.74, 360,  3,  0,   0, -8, 0.60],
    [0.26,  24,  0, 0.68, 344,  4,  0,   0,-14, 0.52],
    [0.44,  24,  0, 0.68, 338,  4,  0,   0,-14, 0.52],
    [0.48,   0,  2, 0.92, 360,  2,  0,   0,-10, 0.62],
    [0.62,   0,  2, 0.92, 360,  2,  0,   0,-10, 0.62],
    [0.68, -24,  0, 0.64, 352,  3,  0,   0,-22, 0.40],
    [0.82, -24,  0, 0.64, 352,  3,  0,   0,-22, 0.40],
    [0.88, -22, -2, 0.58, 356,  4,  0,   0,-20, 0.38],
    [0.94,  24,  0, 0.70, 360,  3,  0,   0,-20, 0.44],
    [1.00,  24,  0, 0.70, 360,  3,  0,   0,-20, 0.44]
  ];
  // Calendário: p, x, y, s, op (computador) e x, y, s (celular).
  const KB = [
    [0.00, 75, 0, 0.90, 0,  0, 60, 0.80],
    [0.64, 75, 0, 0.90, 0,  0, 60, 0.80],
    [0.70, 24, 0, 0.90, 1,  0, 20, 0.70],
    [0.88, 24, 0, 0.90, 1,  0, 20, 0.70],
    [0.92, 40, 0, 0.80, 0,  0, 40, 0.60],
    [1.00, 40, 0, 0.80, 0,  0, 40, 0.60]
  ];
  const FRASES = [[0.27, 0.33], [0.33, 0.39], [0.39, 0.45]];
  const PAGINAS = [[0.47, "capitulos"], [0.505, "questoes"], [0.54, "simulados"], [0.575, "taf"], [0.62, "capa"]];

  function chave(tab, d, cols) {
    let i = 0;
    while (i < tab.length - 2 && d > tab[i + 1][0]) i++;
    const a = tab[i], b = tab[i + 1], t = ease(fase(d, a[0], b[0]));
    return cols.map(c => mix(a[c], b[c], t));
  }

  // Poses das seções: lado do texto oposto ao da apostila; uma volta inteira a cada seção.
  const ancoras = [...document.querySelectorAll("[data-livro]")];
  const poses = ancoras.map((el, i) => {
    const lado = el.dataset.lado;
    return { x: lado === "esq" ? -26 : 26, y: 0, s: lado === "some" ? 0.5 : 0.62, ry: 360 * (i + 2), rx: 2, rz: 0, bo: lado === "some" ? 0 : 1 };
  });

  // Luz: escurece cada face conforme ela se afasta da luz (alto, à esquerda, à frente).
  const L = [-0.35, -0.45, 0.82];
  function luz(el, ry, rx) {
    const a = ry * Math.PI / 180, b = rx * Math.PI / 180;
    const lam = (x, y, z) => {
      const x1 = x * Math.cos(a) + z * Math.sin(a), z1 = -x * Math.sin(a) + z * Math.cos(a);
      const y2 = y * Math.cos(b) - z1 * Math.sin(b), z2 = y * Math.sin(b) + z1 * Math.cos(b);
      return Math.max(0, x1 * L[0] + y2 * L[1] + z2 * L[2]);
    };
    sete(el, "--sf", 0.55 * (1 - lam(0, 0, 1)));
    sete(el, "--sb", 0.75 * (1 - lam(0, 0, -1)));
  }
  function aplica(el, p) {
    sete(el, "--x", p.x); sete(el, "--y", p.y); sete(el, "--s", p.s);
    sete(el, "--ry", p.ry); sete(el, "--rx", p.rx); sete(el, "--rz", p.rz);
    luz(el, p.ry, p.rx);
  }
  const pags = [...livro.querySelectorAll(".pag")];
  let pagAtual = "capa";
  function pagina(nome) {
    if (nome === pagAtual) return;
    pagAtual = nome;
    pags.forEach(p => p.classList.toggle("on", p.dataset.t === nome));
    if (!reduzir && marcosLigados) whoosh(true);
  }

  const feixe = $("#feixe"), cabeca = est.querySelector(".sinal"), anel = est.querySelector(".impacto");
  const frases = [...est.querySelectorAll(".frase")], fecho = cena.querySelector(".fecho"), rolar = est.querySelector(".rolar");
  const barra = $("#barra"), oferta = $("#oferta");
  const particulas = [...est.querySelectorAll(".fundo i")].map((el, i) => ({ el, y0: 0, prof: 0.08 + (i % 4) * 0.07 }));
  let marcosLigados = false;

  function desenha(d) {
    const mv = estreito.matches, vw = innerWidth / 100, vh = innerHeight / 100;
    const W = palco.offsetWidth, H = palco.offsetHeight;
    // Tamanho pela altura útil: celular baixo encolhe; tela grande aumenta.
    const kAlt = mv ? Math.min(1, innerHeight / 800) : Math.min(1.35, Math.max(1, innerHeight / 640));
    const [x, y, s, ry, rx, rz, mx, my, ms] = chave(KA, d, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const [bx, by, bs, bop, bmx, bmy, bms] = chave(KB, d, [1, 2, 3, 4, 5, 6, 7]);
    const a = { x: mv ? mx : x, y: mv ? my : y, s: (mv ? ms : s) * kAlt, ry, rx, rz };
    const b = { x: mv ? bmx : bx, y: mv ? bmy : by, s: (mv ? bms : bs) * kAlt, ry: -14, rx: 4, rz: 0 };

    // Progresso de cada seção: 0 quando entra por baixo, 1 perto do topo.
    const ts = ancoras.map(el => {
      const t = clamp((0.95 * innerHeight - el.getBoundingClientRect().top) / (0.6 * innerHeight));
      return reduzir ? (t > 0.5 ? 1 : 0) : t;
    });
    const t0 = ts[0] || 0, sai = ease(t0);

    // Apostila: pose da cena, depois cada seção por cima (no celular as seções cobrem o palco).
    let pa = { ...a, bo: 1 }, nome = "capa";
    let off = reduzir ? 0 : 1 - fase(d, 0.22, 0.26);
    if (!mv) ts.forEach((t, i) => {
      if (t <= 0) return;
      const alvo = poses[i], e = ease(t);
      pa = { x: mix(pa.x, alvo.x, e), y: mix(pa.y, alvo.y, e), s: mix(pa.s, alvo.s * kAlt, e), ry: mix(pa.ry, alvo.ry, e), rx: mix(pa.rx, alvo.rx, e), rz: mix(pa.rz, alvo.rz, e), bo: mix(pa.bo, alvo.bo, e) };
      if (t >= 0.5) nome = ancoras[i].dataset.livro;
      // a capa apaga na troca e acende quando a apostila chega
      if (!reduzir) off = Math.max(i === 0 ? off * (1 - fase(t, 0, 0.4)) : 0, Math.min(fase(t, 0.05, 0.4), 1 - fase(t, 0.6, 0.95)));
    });
    if (t0 < 0.5) for (const [p, n] of PAGINAS) if (d >= p) nome = n; else break;

    // Toque no brasão (ação) com tremor curto.
    const toque = fase(d, 0.63, 0.637) * (1 - fase(d, 0.642, 0.66));
    const sacode = reduzir ? 0 : toque * Math.sin((d - 0.63) * 5200);
    aplica(livro, { ...pa, x: pa.x + sacode * 0.8, y: pa.y + sacode * 0.3 });
    sete(livro, "--off", off);
    sete(livro, "--bo", pa.bo);
    sete(livro, "--glow", Math.max(fase(d, 0.24, 0.27) * (1 - fase(d, 0.30, 0.36)), toque) * (1 - sai));
    sete(livro, "--pscale", 1 - 0.1 * toque);
    pagina(nome);

    // Calendário e carimbo.
    const impacto = fase(d, 0.775, 0.785) * (1 - fase(d, 0.785, 0.81));
    aplica(cal, { ...b, x: mix(b.x, 80, sai), s: b.s * (1 + 0.06 * impacto) });
    sete(cal, "--op", bop * (1 - sai));
    sete(cal, "--off", 1 - fase(d, 0.70, 0.72));
    sete(cal, "--st", reduzir ? 0 : ease(fase(d, 0.775, 0.79)));

    // Textos.
    const vis = 1 - fase(t0, 0, 0.35);
    frases.forEach((f, i) => { const [s0, s1] = FRASES[i]; sete(f, "--o", Math.min(fase(d, s0, s0 + 0.008), 1 - fase(d, s1 - 0.008, s1)) * vis); });
    const of = reduzir ? 1 : ease(fase(d, 0.92, 0.96));
    if (fecho) { sete(fecho, "--o", of); fecho.classList.toggle("ativo", of > 0.5); }
    if (rolar) sete(rolar, "--o", 1 - fase(d, 0, 0.03));

    // Sinal: centros em px no palco; a cabeça viaja da apostila ao calendário.
    const cA = { x: W / 2 + a.x * vw, y: H / 2 + a.y * vh }, cB = { x: W / 2 + b.x * vw, y: H / 2 + b.y * vh };
    const tt = ease(fase(d, 0.69, 0.775)), hx = mix(cA.x, cB.x, tt), hy = mix(cA.y, cB.y, tt);
    sete(feixe, "--fx", cA.x + "px"); sete(feixe, "--fy", cA.y + "px");
    sete(feixe, "--len", Math.hypot(cB.x - cA.x, cB.y - cA.y) + "px");
    sete(feixe, "--ang", Math.atan2(cB.y - cA.y, cB.x - cA.x) * 180 / Math.PI + "deg");
    sete(feixe, "--fe", tt * (1 - fase(d, 0.84, 0.865)) * (1 - sai));
    sete(cabeca, "--hx", hx + "px"); sete(cabeca, "--hy", hy + "px");
    sete(cabeca, "--hop", fase(d, 0.685, 0.69) * (1 - fase(d, 0.775, 0.78)));
    sete(anel, "--ix", cB.x + "px"); sete(anel, "--iy", cB.y + "px");
    sete(anel, "--ir", 0.3 + 3.2 * fase(d, 0.775, 0.81));
    sete(anel, "--io", fase(d, 0.775, 0.778) * (1 - fase(d, 0.785, 0.81)));

    // Câmera: segue o sinal, close no calendário, impacto e recuo.
    const zMax = mv ? 1.2 : 1.6;
    let z = 1;
    if (d >= 0.68) z = d < 0.73 ? mix(1, 1.35, ease(fase(d, 0.68, 0.73))) : d < 0.775 ? mix(1.35, zMax, ease(fase(d, 0.73, 0.775))) : d < 0.82 ? zMax : mix(zMax, 1, ease(fase(d, 0.82, 0.87)));
    let fx = mix(W / 2, hx, ease(fase(d, 0.68, 0.71))), fy = mix(H / 2, hy, ease(fase(d, 0.68, 0.71)));
    fx = mix(fx, cB.x, ease(fase(d, 0.765, 0.78))); fy = mix(fy, cB.y, ease(fase(d, 0.765, 0.78)));
    fx = mix(fx, W / 2, ease(fase(d, 0.82, 0.87))); fy = mix(fy, H / 2, ease(fase(d, 0.82, 0.87)));
    const tremor = !reduzir && d >= 0.775 && d < 0.80 ? 12 * (1 - fase(d, 0.775, 0.80)) * Math.sin((d - 0.775) * 2400) : 0;
    z = mix(z, 1, sai);
    const tx = mix(W / 2 - z * fx + tremor, 0, sai), ty = mix(H / 2 - z * fy + tremor * 0.5, 0, sai);
    palco.style.transform = "translate(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px) scale(" + z.toFixed(3) + ")";

    sete(est, "--flash", Math.max(toque * 0.3, impacto * 0.8) * (1 - sai));
    sete(est, "--halo", 0.6 - 0.25 * fase(d, 0.78, 0.9));
    sete(est, "--hxv", pa.x); sete(est, "--hyv", pa.y);
    sete(est, "--est", mv ? 1 - fase(t0, 0.3, 1) : 1); // no celular o palco some sob as seções

    // Profundidade: partículas douradas sobem em velocidades diferentes (parallax).
    const sy = scrollY, alt = innerHeight * 1.4;
    particulas.forEach(p => {
      if (!p.y0) p.y0 = p.el.offsetTop || 1;
      const yy = ((p.y0 - sy * p.prof) % alt + alt) % alt - innerHeight * 0.2;
      p.el.style.transform = "translate3d(0," + (yy - p.y0).toFixed(1) + "px,0)";
    });

    // Barra de compra no celular: aparece depois da cena e some na oferta.
    if (barra && oferta) {
      const r = oferta.getBoundingClientRect();
      barra.classList.toggle("on", t0 > 0.3 && !(r.top < innerHeight && r.bottom > 0));
    }

    if (!reduzir) { marcosLigados = true; marcosEm(d); }
  }

  // ---- Som sintetizado (Web Audio). Começa ligado; o navegador só libera com clique, toque ou tecla. ----
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, ruido = null, somOn = true;
  try { somOn = localStorage.getItem("gmbc-som") !== "0"; } catch (e) { somOn = true; }
  function audio() {
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      const n = ctx.sampleRate * 2, buf = ctx.createBuffer(1, n, ctx.sampleRate), dd = buf.getChannelData(0);
      for (let i = 0; i < n; i++) dd[i] = Math.random() * 2 - 1;
      ruido = buf;
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  const pronto = () => ctx && ctx.state === "running" && somOn;
  function varredura(ini, fim, dur, vol, tipo) {
    if (!pronto()) return;
    const c = ctx, t = c.currentTime, src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
    src.buffer = ruido; flt.type = tipo; flt.Q.value = 0.9;
    flt.frequency.setValueAtTime(ini, t); flt.frequency.exponentialRampToValueAtTime(fim, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt).connect(g).connect(c.destination); src.start(t, Math.random(), dur);
  }
  const whoosh = sobe => sobe ? varredura(300, 4200, 0.9, 0.09, "bandpass") : varredura(4000, 260, 0.9, 0.09, "bandpass");
  const riser = () => varredura(200, 6000, 1.4, 0.06, "highpass");
  function grave() {
    if (!pronto()) return;
    const c = ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.7);
    g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.95);
    varredura(2500, 400, 0.35, 0.12, "lowpass");
  }
  function clique() {
    if (!pronto()) return;
    const c = ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = "square"; o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(600, t + 0.06);
    g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.1);
  }
  const somBtn = $("#somBtn"), somTxt = somBtn && somBtn.querySelector(".txt");
  let rotula = () => {};
  if (somBtn) {
    if (!AC) somBtn.remove();
    else {
      rotula = () => {
        const txt = !somOn ? "Ativar som" : !ctx || ctx.state !== "running" ? "Toque para ativar o som" : "Som ligado";
        if (somTxt) somTxt.textContent = txt;
        somBtn.setAttribute("aria-label", txt);
        somBtn.setAttribute("aria-pressed", somOn && ctx && ctx.state === "running" ? "true" : "false");
      };
      rotula();
      somBtn.addEventListener("click", () => {
        const travado = somOn && (!ctx || ctx.state !== "running");
        if (!travado) somOn = !somOn;
        try { localStorage.setItem("gmbc-som", somOn ? "1" : "0"); } catch (e) { /* sem armazenamento */ }
        if (somOn) audio();
        setTimeout(() => { rotula(); whoosh(true); }, 60);
      });
    }
  }
  const GESTOS = ["pointerdown", "keydown", "touchend"];
  const liberar = () => { if (somOn) audio(); GESTOS.forEach(ev => removeEventListener(ev, liberar)); setTimeout(rotula, 60); };
  GESTOS.forEach(ev => addEventListener(ev, liberar, { passive: true }));

  const marcos = [
    { at: 0.04, fn: () => whoosh(true) },   // apostila sobe
    { at: 0.19, fn: () => whoosh(false) },  // vira de frente
    { at: 0.60, fn: riser },                // tensão
    { at: 0.63, fn: clique },               // ação no brasão
    { at: 0.665, fn: () => whoosh(true) },  // calendário entra
    { at: 0.69, fn: () => whoosh(true) },   // sinal sai
    { at: 0.775, fn: grave },               // carimbo
    { at: 0.88, fn: () => whoosh(false) }   // recua
  ];
  let dAnt = 0;
  function marcosEm(d) {
    if (d > dAnt) marcos.forEach(m => { if (dAnt < m.at && d >= m.at) m.fn(); });
    dAnt = d;
  }

  // ---- Laço: d persegue o alvo da rolagem com suavização (~0,12 s) ----
  const alvoCena = () => {
    const r = cena.getBoundingClientRect(), h = cena.offsetHeight - innerHeight;
    return h > 0 ? clamp(-r.top / h) : 1;
  };
  let d = reduzir ? 1 : alvoCena(), ultimo = 0, pedido = 0;
  dAnt = d;
  function quadro(agora) {
    pedido = 0;
    const dt = ultimo ? Math.min(0.05, (agora - ultimo) / 1000) : 0.016;
    ultimo = agora;
    const alvo = reduzir ? 1 : alvoCena(), dif = alvo - d;
    if (reduzir || Math.abs(dif) < 0.0004) d = alvo; else d += dif * (1 - Math.exp(-dt / 0.12));
    desenha(d);
    if (d !== alvo) pedido = requestAnimationFrame(quadro); else ultimo = 0;
  }
  const agenda = () => { if (!pedido) pedido = requestAnimationFrame(quadro); };
  addEventListener("scroll", agenda, { passive: true });
  addEventListener("resize", () => { particulas.forEach(p => { p.el.style.transform = ""; p.y0 = 0; }); agenda(); });
  agenda();
})();
// Assinatura (não remover): PS-2026-12-17-893455acb514
