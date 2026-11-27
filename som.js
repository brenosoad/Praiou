"use strict";

/* Ondas e gaivotas geradas com Web Audio (sem arquivos de áudio). */
(() => {
  const botao = document.getElementById("som");
  let ctx, saida, timer, ligado = false;

  function criarMar() {
    // Ruído marrom em loop: base do som do mar
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    let ultimo = 0;
    for (let i = 0; i < dados.length; i++) {
      ultimo = (ultimo + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      dados[i] = ultimo * 3.5;
    }

    // Duas camadas com ritmos diferentes para as ondas não soarem repetidas
    [[0.11, 700, 0.35], [0.17, 1400, 0.18]].forEach(([ritmo, corte, volume], i) => {
      const fonte = new AudioBufferSourceNode(ctx, { buffer, loop: true });
      const filtro = new BiquadFilterNode(ctx, { type: "lowpass", frequency: corte });
      const ganho = new GainNode(ctx, { gain: volume });
      const lfo = new OscillatorNode(ctx, { frequency: ritmo });
      const força = new GainNode(ctx, { gain: volume * 0.8 });
      const brilho = new GainNode(ctx, { gain: corte * 0.6 });
      lfo.connect(força).connect(ganho.gain);
      lfo.connect(brilho).connect(filtro.frequency);
      fonte.connect(filtro).connect(ganho).connect(saida);
      fonte.start(0, i * 3);
      lfo.start();
    });
  }

  function gaivota() {
    const pios = 2 + Math.floor(Math.random() * 3);
    const tom = 1100 + Math.random() * 300;
    for (let i = 0; i < pios; i++) {
      const t = ctx.currentTime + i * 0.32;
      const osc = new OscillatorNode(ctx, { type: "triangle" });
      const ganho = new GainNode(ctx, { gain: 0 });
      osc.frequency.setValueAtTime(tom, t);
      osc.frequency.exponentialRampToValueAtTime(tom * 1.6, t + 0.07);
      osc.frequency.exponentialRampToValueAtTime(tom * 0.85, t + 0.26);
      ganho.gain.setValueAtTime(0, t);
      ganho.gain.linearRampToValueAtTime(0.07, t + 0.04);
      ganho.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
      osc.connect(ganho).connect(saida);
      osc.start(t);
      osc.stop(t + 0.3);
    }
  }

  function agendarGaivota(espera) {
    timer = setTimeout(() => {
      gaivota();
      agendarGaivota(5000 + Math.random() * 7000);
    }, espera);
  }

  const tocando = () => ligado && ctx.state === "running";

  // Ajusta botão, volume e gaivotas conforme o estado real do áudio
  function atualizar() {
    const ativo = tocando();
    botao.textContent = ativo ? "🔇 Desligar som" : "🔊 Som da praia";
    botao.setAttribute("aria-pressed", ativo);
    saida.gain.setTargetAtTime(ativo ? 1 : 0, ctx.currentTime, 0.3);
    clearTimeout(timer);
    if (ativo) agendarGaivota(1500);
  }

  function iniciar() {
    ctx = new AudioContext();
    saida = new GainNode(ctx, { gain: 0 });
    saida.connect(ctx.destination);
    criarMar();
    ctx.addEventListener("statechange", atualizar);
  }

  function tocar() {
    ligado = true;
    ctx.resume().then(atualizar);
  }

  // Se o navegador bloquear o autoplay, libera na primeira interação
  function desbloquear(e) {
    if (ligado && ctx.state !== "running" && !botao.contains(e.target)) tocar();
  }
  ["click", "touchend", "keydown"].forEach(tipo => document.addEventListener(tipo, desbloquear, true));

  botao.addEventListener("click", () => {
    if (!tocando()) return tocar();
    ligado = false;
    atualizar();
  });

  iniciar();
  tocar(); // tenta tocar ao abrir a página
})();
