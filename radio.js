// Rádio da central: narra a página. Cada cena ou seção transmite uma mensagem (texto digitado no visor),
// com chiado e bipes sintetizados no navegador. O som só começa depois de um clique, toque ou tecla.
(() => {
  const $ = s => document.querySelector(s);
  const radio = $("#radio"), texto = $("#radioTexto"), sr = $("#radioSr"), somBtn = $("#radioSom"), abre = $("#radioAbre");
  if (!radio || !texto) return;
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 899px)");

  const dias = Math.ceil((new Date("2027-02-28T08:00:00-03:00") - Date.now()) / 864e5);
  const MSG = {
    inicio: "Central para candidato. Na escuta? Role a tela para receber a missão.",
    a1: "Balneário Camboriú vai contratar guardas municipais. Câmbio.",
    a2: "Edital 001/2026 publicado. Prova objetiva em 28 de fevereiro.",
    a3: "Quatro matérias, TAF e cinco etapas até a farda.",
    a4: "Quem se prepara com método assume o posto. Câmbio.",
    giro: "Atenção, todas as unidades: o concurso já tem data.",
    conteudo: "Inventário conferido: 347 páginas, 620 questões e 2 simulados.",
    materias: "Ordem de estudo: primeiro o que vale mais ponto. Toque nos cards.",
    etapas: "Dossiê das etapas liberado. Leia antes de avançar.",
    paraquem: "Confirme seu perfil antes de seguir para a oferta.",
    oferta: "Equipamento completo disponível por R$ 27, pagamento único.",
    duvidas: "Dúvidas? O manual de perguntas está logo abaixo.",
    final: (dias > 0 ? `Faltam ${dias} dias para a prova. ` : "") + "Candidato pronto para a missão. Câmbio, desligo."
  };

  // ---- som ----
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, ruido = null, chiado = null, somOn = true;
  try { somOn = localStorage.getItem("gmbc-radio-som") !== "0"; } catch (e) { /* sem armazenamento */ }
  function audio() {
    if (!AC || !somOn) return null;
    if (!ctx) {
      ctx = new AC();
      const n = ctx.sampleRate, buf = ctx.createBuffer(1, n, n), dd = buf.getChannelData(0);
      for (let i = 0; i < n; i++) dd[i] = Math.random() * 2 - 1;
      ruido = buf;
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx.state === "running" ? ctx : null;
  }
  const pronto = () => ctx && ctx.state === "running" && somOn;
  function tom(freq, ini, dur, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + ini;
    o.type = "square"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function rajada(ini, dur, vol) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + ini;
    s.buffer = ruido; f.type = "bandpass"; f.frequency.value = 1700; f.Q.value = 0.8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(ctx.destination); s.start(t, Math.random() * 0.5, dur + 0.05);
  }
  function abreCanal() { if (!pronto()) return; rajada(0, 0.12, 0.09); tom(1250, 0.05, 0.07, 0.03); liga(); }
  function fechaCanal() { if (!pronto()) return; desliga(); tom(1000, 0, 0.07, 0.03); tom(1450, 0.08, 0.08, 0.03); rajada(0.17, 0.18, 0.07); }
  function liga() {
    if (chiado || !pronto()) return;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    s.buffer = ruido; s.loop = true; f.type = "bandpass"; f.frequency.value = 1500; f.Q.value = 0.7;
    g.gain.value = 0.018; lfo.frequency.value = 7; lg.gain.value = 0.008; // chiado oscilando como rádio
    lfo.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(ctx.destination); s.start(); lfo.start();
    chiado = { s, lfo };
  }
  function desliga() { if (chiado) { try { chiado.s.stop(); chiado.lfo.stop(); } catch (e) { /* já parado */ } chiado = null; } }

  function rotula() {
    somBtn.setAttribute("aria-pressed", somOn ? "true" : "false");
    somBtn.textContent = somOn ? "Som" : "Mudo";
    somBtn.setAttribute("aria-label", somOn ? "Desligar som do rádio" : "Ligar som do rádio");
  }
  if (!AC) somBtn.hidden = true;
  rotula();
  somBtn.addEventListener("click", () => {
    somOn = !somOn;
    try { localStorage.setItem("gmbc-radio-som", somOn ? "1" : "0"); } catch (e) { /* sem armazenamento */ }
    if (somOn) { audio(); setTimeout(() => { if (falando) liga(); }, 60); } else desliga();
    rotula();
  });
  const GESTOS = ["pointerdown", "keydown", "touchend"];
  const libera = () => { audio(); if (falando) setTimeout(liga, 60); GESTOS.forEach(ev => removeEventListener(ev, libera)); };
  GESTOS.forEach(ev => addEventListener(ev, libera, { passive: true }));

  // ---- transmissão ----
  let falando = false, timer = 0, recolhe = 0;
  const ditas = new Set();
  function abrir(sim) {
    radio.classList.toggle("fechado", !sim);
    abre.setAttribute("aria-expanded", sim ? "true" : "false");
  }
  abre.addEventListener("click", () => { clearTimeout(recolhe); abrir(radio.classList.contains("fechado")); });

  function transmite(id) {
    const msg = MSG[id];
    if (!msg || ditas.has(id)) return;
    ditas.add(id);
    clearTimeout(timer); clearTimeout(recolhe);
    abrir(true);
    sr.textContent = msg;
    radio.classList.add("tx");
    falando = true;
    abreCanal();
    if (reduzir) { texto.textContent = msg; return termina(); }
    texto.textContent = "";
    let i = 0;
    const passo = () => {
      i += 1 + (Math.random() < 0.3 ? 1 : 0);
      texto.textContent = msg.slice(0, i);
      if (i < msg.length) timer = setTimeout(passo, 22 + Math.random() * 30);
      else termina();
    };
    timer = setTimeout(passo, 220);
  }
  function termina() {
    falando = false;
    radio.classList.remove("tx");
    fechaCanal();
    // no celular o rádio se recolhe para não cobrir o conteúdo
    if (celular.matches) recolhe = setTimeout(() => abrir(false), 5000);
  }

  // cenas avisam pelo evento "radio"; seções avisam ao aparecer na tela
  document.addEventListener("radio", e => transmite(e.detail));
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) transmite(e.target.dataset.radio); }), { rootMargin: "-40% 0px -40% 0px" }); // dispara quando a seção cruza o meio da tela
    document.querySelectorAll("[data-radio]").forEach(el => obs.observe(el));
  }
  setTimeout(() => { if (scrollY < innerHeight) transmite("inicio"); }, reduzir ? 300 : 3200);
})();
// Assinatura (não remover): PS-2026-12-17-d62890b1e787
