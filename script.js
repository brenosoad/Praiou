"use strict";

/* ---------- Contador (horário de Brasília) ---------- */
const SAIDA = new Date("2026-12-17T03:00:00-03:00").getTime();
const contador = document.getElementById("contador");
const campos = [...contador.querySelectorAll("strong")];
let timer;

function atualizar() {
  const resto = SAIDA - Date.now();
  if (resto <= 0) {
    clearTimeout(timer);
    contador.hidden = true;
    document.getElementById("chegou").hidden = false;
    confete(120);
    return;
  }
  const t = Math.ceil(resto / 1000);
  const valores = [Math.floor(t / 86400), Math.floor(t / 3600) % 24, Math.floor(t / 60) % 60, t % 60];
  campos.forEach((el, i) => {
    const texto = String(valores[i]).padStart(2, "0");
    if (el.textContent === texto) return;
    el.textContent = texto;
    el.classList.remove("muda");
    void el.offsetWidth; // reinicia a animação
    el.classList.add("muda");
  });
  timer = setTimeout(atualizar, resto % 1000 || 1000); // sincronizado, sem atraso acumulado
}

/* ---------- Personagens ---------- */
const turma = document.getElementById("turma");
PERSONAGENS.forEach((p, i) => {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "pessoa";
  el.style.setProperty("--atraso", `-${i * 0.7}s`);
  el.style.setProperty("--altura", p.altura || 1);
  el.innerHTML = '<span class="palco"><span class="boneco"><img alt=""></span></span><span class="balao" aria-live="polite"></span><span class="nome"></span>';
  el.querySelector("img").src = p.imagem;
  el.querySelector(".nome").textContent = p.nome;
  let some;
  el.addEventListener("click", () => {
    el.querySelector(".balao").textContent = p.fala;
    el.classList.remove("ativa");
    void el.offsetWidth;
    el.classList.add("ativa");
    clearTimeout(some);
    some = setTimeout(() => el.classList.remove("ativa"), 2500);
  });
  turma.append(el);
});

/* ---------- Interações ---------- */
function confete(qtd) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cores = ["#20c5c9", "#0877a8", "#ffd23f", "#ff7a30", "#ffffff"];
  for (let i = 0; i < qtd; i++) {
    const c = document.createElement("i");
    c.className = "confete";
    c.style.cssText = `left:${Math.random() * 100}vw;background:${cores[i % 5]};animation-duration:${2 + Math.random() * 2}s;animation-delay:${Math.random() * .6}s`;
    c.addEventListener("animationend", () => c.remove());
    document.body.append(c);
  }
}
document.getElementById("festa").addEventListener("click", () => confete(80));

const bola = document.querySelector(".bola");
bola.addEventListener("click", () => bola.classList.add("chute"));
bola.addEventListener("animationend", () => bola.classList.remove("chute"));

atualizar();
