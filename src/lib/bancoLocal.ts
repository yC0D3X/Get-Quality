import type { Produto } from "./types";

// Cópia de segurança usada quando o Firestore não responde.
export const BANCO_LOCAL: Produto[] = [
  { id: "vaso", nome: "Vaso sanitário", preco: 250 },
  { id: "sifao", nome: "Sifão", preco: 50 },
  { id: "valvula", nome: "Válvula de escoamento", preco: 50 },
  { id: "torn_mono", nome: "Torneira mono comando", preco: 250 },
  { id: "torn_simp", nome: "Torneira simples", preco: 120 },
  { id: "acab_reg", nome: "Acabamento de registro", preco: 70 },
  { id: "acab_polo", nome: "Acabamento registro polo da Deca", preco: 120 },
  { id: "chuveiro", nome: "Chuveiro", preco: 150 },
  { id: "ducha", nome: "Ducha higiênica", preco: 120 },
  { id: "toalheiro", nome: "Toalheiro elétrico", preco: 350 },
  { id: "acessorio", nome: "Acessório (cada item)", preco: 90 },
  { id: "dispenser", nome: "Dispenser", preco: 70 },
  { id: "acab_14", nome: "Acabamento de registro 1/4", preco: 80 }
];
