// Estado compartilhado + utilidades + barramento de eventos simples.
// Todos os módulos importam o MESMO objeto `state` e o mutam.

export const state = {
  PRODUTOS: [],        // itens vindos do banco (Firestore) ou cópia local
  ambientes: [],       // ambientes da OS atual
  ambienteAlvo: null,  // id do ambiente ao qual o modal vai adicionar item
  ADMIN: false,        // tem acesso ao app (liberado OU admin)
  SUPERADMIN: false    // é admin: pode liberar/bloquear e promover outros
};

// Donos iniciais: no 1º login já entram como admin (precisa das regras do
// Firestore permitindo — veja o README). Qualquer outro entra pendente.
export const OWNERS = ["higordmeneses@gmail.com"];

/* ---- barramento de eventos (desacopla os módulos) ---- */
const ouvintes = {};
export function on(ev, fn){ (ouvintes[ev] || (ouvintes[ev] = [])).push(fn); }
export function emit(ev, dado){ (ouvintes[ev] || []).forEach(function(fn){ fn(dado); }); }

/* ---- helpers de DOM e formato ---- */
export function $(id){ return document.getElementById(id); }
export function uid(){ return Math.random().toString(36).slice(2, 9); }
export function brl(n){ return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n); }
export function semAcento(s){ return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }

export function parseValor(s){
  s = String(s == null ? "" : s).trim().replace(/\s/g, "").replace(/r\$/gi, "");
  if (!s) return null;
  if (s.indexOf(",") !== -1){ s = s.replace(/\./g, "").replace(",", "."); }
  const n = parseFloat(s);
  return (isNaN(n) || n < 0) ? null : n;
}

/* ---- totais ---- */
export function subtotalItem(it){ return it.preco * it.quantidade; }
export function totalAmbiente(a){ let s = 0; a.itens.forEach(function(it){ s += subtotalItem(it); }); return s; }
export function totalGeral(){ let s = 0; state.ambientes.forEach(function(a){ s += totalAmbiente(a); }); return s; }

/* ---- cópia local do banco (fallback quando o Firestore não responde) ---- */
export function lerBancoEmbutido(){
  try {
    const el = $("banco-itens");
    const j = JSON.parse(el.textContent);
    return (j && j.itens) ? j.itens : [];
  } catch (e){ return []; }
}
