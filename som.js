"use strict";

/* Ondas, gaivotas e ukulele gerados com Web Audio (sem arquivos de áudio). */
(() => {
  let ctx, saida, timer;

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

  // Melodia original de ukulele (síntese Karplus-Strong), pré-renderizada em loop
  function criarMusica() {
    const taxa = ctx.sampleRate;
    const colcheia = 60 / 96 / 2; // 96 BPM
    const acordes = [ // C, G, Am, F (frequências em Hz)
      [261.63, 329.63, 392.00, 523.25],
      [246.94, 293.66, 392.00, 493.88],
      [261.63, 329.63, 440.00, 523.25],
      [261.63, 349.23, 440.00, 523.25]
    ];
    const padrao = [0, null, 2, 1, null, 3, 2, 1]; // índice da nota; null = pausa
    const total = Math.round(taxa * colcheia * padrao.length * acordes.length);
    const buffer = ctx.createBuffer(1, total, taxa);
    const mix = buffer.getChannelData(0);

    function corda(freq, inicio, volume) {
      const onda = Float32Array.from({ length: Math.round(taxa / freq) }, () => Math.random() * 2 - 1);
      const duracao = Math.round(taxa * 1.6);
      const começo = Math.round(inicio * taxa);
      for (let i = 0; i < duracao; i++) {
        const p = i % onda.length;
        const amostra = onda[p];
        onda[p] = 0.498 * (amostra + onda[(p + 1) % onda.length]);
        const envelope = Math.min(1, i / 80) * (1 - i / duracao);
        mix[(começo + i) % total] += amostra * envelope * volume; // a cauda volta ao início: loop sem corte
      }
    }

    acordes.forEach((notas, c) => padrao.forEach((nota, i) => {
      if (nota === null) return;
      corda(notas[nota], (c * padrao.length + i) * colcheia, i === 0 ? 0.5 : 0.35);
    }));

    const fonte = new AudioBufferSourceNode(ctx, { buffer, loop: true });
    const filtro = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 2800 });
    fonte.connect(filtro).connect(new GainNode(ctx, { gain: 0.22 })).connect(saida);
    fonte.start();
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

  // Liga ou pausa as gaivotas conforme o estado real do áudio
  function atualizar() {
    const ativo = ctx.state === "running";
    saida.gain.setTargetAtTime(ativo ? 1 : 0, ctx.currentTime, 0.3);
    clearTimeout(timer);
    if (ativo) agendarGaivota(1500);
  }

  // Se o navegador bloquear o autoplay, libera na primeira interação
  function tocar() {
    if (ctx.state !== "running") ctx.resume();
  }

  ctx = new AudioContext();
  saida = new GainNode(ctx, { gain: 0 });
  saida.connect(ctx.destination);
  criarMar();
  criarMusica();
  ctx.addEventListener("statechange", atualizar);
  ["click", "touchend", "keydown"].forEach(tipo => document.addEventListener(tipo, tocar, true));
  if (ctx.state === "running") atualizar();
  tocar(); // tenta tocar ao abrir a página
})();
