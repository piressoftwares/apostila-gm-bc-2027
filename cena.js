// Cenas roladas: (1) a luz revela o brasão, que voa para o selo do cartão-postal de Balneário Camboriú;
// o cartão cresce até virar a tela, com parallax do dia para a noite; (2) o giroflex acende, cresce e abre a página.
// Sem JS ou com "reduzir movimento", o CSS mostra tudo parado e legível.
(() => {
  const doc = document.documentElement;
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = s => document.querySelector(s);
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
    document.querySelectorAll(".sec .rotulo, .sec h2, .sec .texto, .num, .subj li, .ficha, .fit > div, .box, details, .final .wrap > *")
      .forEach(el => { el.classList.add("rev"); obs.observe(el); });
  }

  // Barra de compra no celular: depois do giroflex, fora da oferta e do final.
  const barra = $("#barra"), giro = $("#giro"), oferta = $("#oferta"), final = $("#final");
  const visivel = el => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
  function atualizaBarra() {
    if (!barra || !giro) return;
    barra.classList.toggle("on", giro.getBoundingClientRect().bottom < innerHeight * 0.5 && !visivel(oferta) && !visivel(final));
  }
  addEventListener("scroll", atualizaBarra, { passive: true });
  atualizaBarra();

  if (reduzir) return;

  const abertura = $("#abertura"), palcoA = $("#palcoA"), postal = $("#postal"), foto = $("#foto");
  const brasao = $("#brasao"), seloImg = $("#seloImg"), postmark = $("#postmark"), guarda = $("#guarda"), sombra = $("#sombra"), coqueiro = $("#coqueiro");
  const celular = matchMedia("(max-width: 899px)");
  const escuro = $("#escuro"), luz = $("#luz"), titulo = $("#tituloA");
  const caps = [postal.querySelector(".saud"), postal.querySelector(".selo")];
  const camadas = [...foto.querySelectorAll(".cam")].map(el => ({ el, k: +el.dataset.k }));
  const hud = $("#hud"), mira = $("#mira"), hudTempo = $("#hudTempo");
  // mensagens do rádio presas a pontos da rolagem
  const MARCOS_A = [[0.44, "a1"], [0.56, "a2"], [0.68, "a3"], [0.80, "a4"]];
  const avisa = id => document.dispatchEvent(new CustomEvent("radio", { detail: id }));
  let dAnt = 0, gAnt = 0;
  const palcoG = $("#palcoG"), giroflex = $("#giroflex"), alerta = $("#alerta");

  // Medidas que não mudam com transform (offset*): recalculadas no resize.
  let M = {};
  function mede() {
    const rel = (el, anc) => { let x = 0, y = 0; while (el && el !== anc) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return { x, y }; };
    const p = rel(seloImg, postal);
    M = {
      W: palcoA.offsetWidth, H: palcoA.offsetHeight,
      cw: postal.offsetWidth, ch: postal.offsetHeight,
      fw: foto.offsetWidth, fh: foto.offsetHeight,
      lx: p.x + seloImg.offsetWidth / 2 - postal.offsetWidth / 2,
      ly: p.y + seloImg.offsetHeight / 2 - postal.offsetHeight / 2,
      sw: seloImg.offsetWidth, bw: brasao.offsetWidth,
      bx: brasao.offsetLeft, by: brasao.offsetTop
    };
    M.zoom = Math.max(M.W / M.fw, M.H / M.fh) * 1.02;
  }

  function cenaA(d, t) {
    const { W, H, fw, fh } = M;
    // Cartão: sobe e se endireita (0,12–0,30), recebe o carimbo (0,31), cresce até virar a tela (0,38–0,54).
    const e1 = ease(fase(d, 0.12, 0.30)), e2 = ease(fase(d, 0.38, 0.54));
    const baque = fase(d, 0.31, 0.325) * (1 - fase(d, 0.325, 0.345));
    const ty = mix(H * 0.85, 0, e1) + baque * 6, rot = mix(-7, 0, e1), s = mix(0.72, 1, e1) * mix(1, M.zoom, e2);
    postal.style.transform = `translate(-50%,-50%) translateY(${ty.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(4)})`;
    sete(postal, "--po", fase(d, 0.12, 0.15));

    // Brasão: vida própria parado; depois voa até o selo, acompanhando o cartão.
    const e3 = ease(fase(d, 0.16, 0.30)), vida = 1 - e3;
    const r = rot * Math.PI / 180;
    const alvoX = W / 2 + s * (M.lx * Math.cos(r) - M.ly * Math.sin(r));
    const alvoY = H / 2 + ty + s * (M.lx * Math.sin(r) + M.ly * Math.cos(r));
    const dx = (alvoX - M.bx) * e3, dy = (alvoY - M.by) * e3 + Math.sin(t * 0.9) * 6 * vida;
    const esc = mix(1, (M.sw * s) / M.bw, e3) * (1 + Math.sin(t * 1.3) * 0.008 * vida);
    const giro = rot * e3 + Math.sin(t * 0.6) * 1.4 * vida;
    const ry = Math.sin(t * 0.7) * 14 * vida; // giro em 3D enquanto está parado
    brasao.style.transform = `translate(-50%,-50%) translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) perspective(900px) rotateY(${ry.toFixed(2)}deg) rotate(${giro.toFixed(2)}deg) scale(${esc.toFixed(4)})`;
    const chegou = d >= 0.30;
    brasao.style.opacity = chegou ? 0 : 1;
    sete(postal, "--selo", chegou ? 1 : 0);

    sete(escuro, "--esc", Math.max(1 - fase(d, 0.14, 0.28), fase(d, 0.94, 1)));
    sete(luz, "--luzo", 1 - fase(d, 0.10, 0.22));
    sete(titulo, "--tit", 1 - fase(d, 0.04, 0.12));
    sete(postmark, "--pm", fase(d, 0.31, 0.32) * (1 - fase(d, 0.40, 0.48)));
    sete(postmark, "--pms", mix(1.8, 1, ease(fase(d, 0.31, 0.33))));
    caps.forEach(c => sete(c, "--cap", 1 - fase(d, 0.40, 0.48)));

    // Dentro do cartão: a foto se aproxima devagar; guarda e coqueiro na frente andam mais (parallax).
    const cam = fase(d, 0.34, 1);
    camadas.forEach(({ el, k }) => {
      el.style.transform = `translateX(${((0.5 - cam) * k * fw * 0.1).toFixed(1)}px) scale(${(1 + cam * 0.08).toFixed(4)})`;
    });
    const entra = ease(fase(d, 0.46, 0.58));
    const gx = (0.5 - cam) * fw * 0.12;
    guarda.style.transform = `translate(${gx.toFixed(1)}px,${mix(fh * 0.06, 0, entra).toFixed(1)}px) scale(${mix(0.94, 1, entra).toFixed(3)}) scaleY(${(1 + Math.sin(t * 1.6) * 0.005).toFixed(4)})`;
    guarda.style.opacity = entra;
    sombra.style.transform = `translateX(${gx.toFixed(1)}px)`;
    sombra.style.opacity = entra;
    // coqueiro balança com o vento
    coqueiro.style.transform = `translateX(${((0.5 - cam) * fw * 0.26).toFixed(1)}px) rotate(${(Math.sin(t * 0.7) * 0.9 + Math.sin(t * 1.9) * 0.3).toFixed(2)}deg)`;
    const noite = fase(d, 0.58, 0.86);
    sete(foto, "--noite", noite);
    sete(foto, "--bd", 1 - (celular.matches ? 0.6 : 0.15) * noite);
    sete(foto, "--b", 1 - 0.5 * noite);
    sete(foto, "--sol", (1 - noite) * (0.85 + 0.15 * Math.sin(t * 1.2)));
    sete(foto, "--sols", 1 + 0.04 * Math.sin(t * 0.8));

    // Aberração cromática no baque do carimbo.
    postal.style.filter = baque > 0.02 ? `drop-shadow(${(baque * 5).toFixed(1)}px 0 rgba(255,0,60,.55)) drop-shadow(${(-baque * 5).toFixed(1)}px 0 rgba(0,200,255,.55))` : "";

    // Interface tática: aparece com o guarda; a mira trava nele.
    const hv = fase(d, 0.5, 0.56) * (1 - fase(d, 0.9, 0.95));
    sete(hud, "--hud", hv);
    if (hv > 0) {
      const r = guarda.getBoundingClientRect(), trava = ease(fase(d, 0.52, 0.6)), folga = mix(80, 14, trava);
      sete(mira, "--mx", (r.left - folga).toFixed(1) + "px"); sete(mira, "--my", (r.top - folga).toFixed(1) + "px");
      sete(mira, "--mw", (r.width + folga * 2).toFixed(1) + "px"); sete(mira, "--mh", (r.height + folga * 2).toFixed(1) + "px");
      mira.classList.toggle("travada", trava > 0.98);
      const seg = Math.floor(t);
      hudTempo.textContent = [seg / 3600, (seg / 60) % 60, seg % 60].map(v => String(Math.floor(v)).padStart(2, "0")).join(":");
    }

    if (d > dAnt) MARCOS_A.forEach(([p, id]) => { if (dAnt < p && d >= p) avisa(id); });
    dAnt = d;
  }

  function cenaG(g) {
    const H = palcoG.offsetHeight;
    const entra = ease(fase(g, 0, 0.22));
    const cresce = mix(1, 3.2, ease(fase(g, 0.56, 0.86)));
    sete(giroflex, "--gty", mix(H * 0.5, 0, entra).toFixed(1) + "px");
    sete(giroflex, "--gs", mix(0.6, 1, entra) * cresce);
    sete(giroflex, "--grx", mix(35, 0, entra).toFixed(1) + "deg");
    sete(giroflex, "--go", 1 - fase(g, 0.76, 0.85));
    const fo = (0.55 * fase(g, 0.05, 0.25) + 0.45 * fase(g, 0.5, 0.78)) * (1 - fase(g, 0.86, 0.92));
    palcoG.querySelectorAll(".feixe").forEach(f => sete(f, "--fo", fo));
    sete(alerta, "--ao", fase(g, 0.18, 0.28) * (1 - fase(g, 0.5, 0.58)));
    // um clarão só, sem piscar a tela
    sete(palcoG, "--cl", fase(g, 0.80, 0.86) * (1 - fase(g, 0.87, 0.94)));
    sete(palcoG, "--fh", fase(g, 0.1, 0.3) * (1 - fase(g, 0.8, 0.88)));
    if (gAnt < 0.15 && g >= 0.15) avisa("giro");
    gAnt = g;
  }

  // Progresso de cada cena pela rolagem.
  const prog = sec => { const r = sec.getBoundingClientRect(), h = sec.offsetHeight - innerHeight; return h > 0 ? clamp(-r.top / h) : 1; };

  // Laço: roda enquanto alguma cena está na tela. d e g perseguem a rolagem com suavização (~0,1 s).
  let d = prog(abertura), g = prog(giro), ultimo = 0, pedido = 0;
  const naTela = new Set();
  function quadro(agora) {
    const dt = ultimo ? Math.min(0.05, (agora - ultimo) / 1000) : 0.016;
    ultimo = agora;
    const k = 1 - Math.exp(-dt / 0.1);
    const ad = prog(abertura), ag = prog(giro);
    d = Math.abs(ad - d) < 0.0003 ? ad : d + (ad - d) * k;
    g = Math.abs(ag - g) < 0.0003 ? ag : g + (ag - g) * k;
    if (naTela.has(abertura)) cenaA(d, agora / 1000);
    if (naTela.has(giro)) cenaG(g);
    pedido = naTela.size ? requestAnimationFrame(quadro) : 0;
    if (!pedido) ultimo = 0;
  }
  const liga = () => { if (!pedido && naTela.size) pedido = requestAnimationFrame(quadro); };
  const obs = new IntersectionObserver(es => es.forEach(e => {
    e.isIntersecting ? naTela.add(e.target) : naTela.delete(e.target);
    if (e.target === giro) giro.classList.toggle("ativo", e.isIntersecting); // giroflex só gira na tela
    liga();
  }));
  obs.observe(abertura); obs.observe(giro);

  mede();
  addEventListener("resize", () => { mede(); liga(); });
  // as imagens mudam o tamanho do brasão quando carregam
  addEventListener("load", mede);
})();
// Assinatura (não remover): PS-2026-12-17-893455acb514
