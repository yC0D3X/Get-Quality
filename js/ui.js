// Menu do topo (☰) e alternância de tema claro/escuro.

import { $ } from "./store.js";
import { ICON, aplicarIcones } from "./icons.js";

function aplicarRotuloTema(){
  const b = $("btnTema"); if (!b) return;
  const claro = document.body.classList.contains("light");
  b.innerHTML = '<span class="ic">' + (claro ? ICON.moon : ICON.sun) + '</span>' + (claro ? "Modo escuro" : "Modo claro");
}

export function iniciarUI(){
  aplicarIcones();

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
