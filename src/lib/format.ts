import type { Ambiente, Item } from "./types";

export function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}

// Login por usuário: montamos um "e-mail fake" interno para o Firebase.
export const DOMINIO_CONTA = "getquality.app";

export function usuarioParaEmail(usuario: string): string | null {
  const slug = semAcento(usuario).trim().replace(/\s+/g, "").replace(/[^a-z0-9._-]/g, "");
  if (slug.length < 3) return null;
  return slug + "@" + DOMINIO_CONTA;
}

// Rótulo mostrado no painel: usuário puro quando for conta por usuário; e-mail real caso contrário.
export function rotuloConta(email: string): string {
  const e = (email || "").toLowerCase();
  const suf = "@" + DOMINIO_CONTA;
  if (e.endsWith(suf)) return e.slice(0, e.length - suf.length);
  return email || "(sem conta)";
}

export function brl(n: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);
}

export function semAcento(s: string): string {
  return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function parseValor(s: string): number | null {
  let v = String(s == null ? "" : s).trim().replace(/\s/g, "").replace(/r\$/gi, "");
  if (!v) return null;
  if (v.indexOf(",") !== -1) v = v.replace(/\./g, "").replace(",", ".");
  const n = parseFloat(v);
  return isNaN(n) || n < 0 ? null : n;
}

export function subtotalItem(it: Item): number {
  return it.preco * it.quantidade;
}

export function totalAmbiente(a: Ambiente): number {
  return a.itens.reduce((s, it) => s + subtotalItem(it), 0);
}

export function totalGeral(ambientes: Ambiente[]): number {
  return ambientes.reduce((s, a) => s + totalAmbiente(a), 0);
}
