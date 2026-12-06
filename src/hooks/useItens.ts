import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { BANCO_LOCAL } from "@/lib/bancoLocal";
import type { Produto } from "@/lib/types";

export function useItens(ativo: boolean): { produtos: Produto[]; online: boolean } {
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [online, setOnline] = useState(false);

  useEffect(() => {
    if (!ativo) return;
    const q = query(collection(db, "itens"), orderBy("nome"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setProdutos(
          snap.docs.map((d) => ({
            id: d.id,
            nome: d.data().nome,
            preco: Number(d.data().preco) || 0
          }))
        );
        setOnline(true);
      },
      () => {
        setProdutos(BANCO_LOCAL);
        setOnline(false);
      }
    );
    return () => unsub();
  }, [ativo]);

  return { produtos, online };
}
