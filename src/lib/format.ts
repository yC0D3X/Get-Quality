import type { Ambiente, Item } from "./types";

export function uid(): string {
  return Math.random().toString(36).slice(2, 9);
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
