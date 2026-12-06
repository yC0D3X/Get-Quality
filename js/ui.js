// Menu do topo (☰) e alternância de tema claro/escuro.

import { $ } from "./store.js";
import { ICON, aplicarIcones } from "./icons.js";

function aplicarRotuloTema(){
  const b = $("btnTema"); if (!b) return;
  const claro = document.body.classList.contains("light");
  b.innerHTML = '<span class="ic" data-anim="spin">' + (claro ? ICON.moon : ICON.sun) + '</span>' + (claro ? "Modo escuro" : "Modo claro");
}

// Reinicia a animação de um ícone (hover no desktop, toque no mobile).
function tocar(ic){
  if (!ic || ic.classList.contains("play")) return;
  ic.classList.add("play");
}
function iniciarAnimacoesIcones(){
  document.addEventListener("pointerover", function(e){
    if (e.pointerType && e.pointerType !== "mouse") return;
    const b = e.target.closest("button"); if (!b) return;
    tocar(b.querySelector(".ic"));
  });
  document.addEventListener("click", function(e){
    const b = e.target.closest("button"); if (!b) return;
    tocar(b.querySelector(".ic"));
  });
  document.addEventListener("animationend", function(e){
    const el = e.target;
    if (el && el.classList && el.classList.contains("play")) el.classList.remove("play");
  });
}

export function iniciarUI(){
  aplicarIcones();
  iniciarAnimacoesIcones();

  const menu = $("menu"), btn = $("btnMenu");
  if (btn && menu){
    btn.addEventListener("click", function(e){ e.stopPropagation(); menu.classList.toggle("open"); });
    document.addEventListener("click", function(e){
      if (menu.classList.contains("open") && !menu.contains(e.target) && e.target !== btn){
        menu.classList.remove("open");
      }
    });
    // Clicar em qualquer item fecha o menu.
    menu.addEventListener("click", function(e){ if (e.target.closest(".menu-item")) menu.classList.remove("open"); });
  }

  const tema = $("btnTema");
  if (tema){
    tema.addEventListener("click", function(){
      const vira = !document.body.classList.contains("light");
      document.body.classList.toggle("light", vira);
      try { localStorage.setItem("gq_tema", vira ? "claro" : "escuro"); } catch (e){}
      aplicarRotuloTema();
    });
    aplicarRotuloTema();
  }
}
