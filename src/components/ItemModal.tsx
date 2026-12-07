import { useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Ambiente, Produto } from "@/lib/types";
import { brl, parseValor, semAcento } from "@/lib/format";
import { BANCO_LOCAL } from "@/lib/bancoLocal";
import { CirclePlus } from "@/components/animate-ui/icons/hugeicons/circle-plus";
import { Trash } from "@/components/animate-ui/icons/trash";

interface ItemModalProps {
  produtos: Produto[];
  online: boolean;
  superadmin: boolean;
  ambiente: Ambiente | null;
  onClose: () => void;
  onPick: (p: Produto) => void;
}

export default function ItemModal(props: ItemModalProps) {
  const [busca, setBusca] = useState("");
  const [nome, setNome] = useState("");
  const [preco, setPreco] = useState("");

  const lista = useMemo(() => {
    const q = semAcento(busca.trim());
    if (!q) return props.produtos;
    return props.produtos.filter((p) => semAcento(p.nome).indexOf(q) !== -1);
  }, [busca, props.produtos]);

  const criar = async () => {
    const n = nome.trim();
    const v = parseValor(preco);
    if (!n || v == null) {
      alert("Informe nome e preço válidos.");
      return;
    }
    try {
      await addDoc(collection(db, "itens"), { nome: n, preco: v });
      setNome("");
      setPreco("");
    } catch (e) {
      alert("Não foi possível salvar (verifique seu acesso de admin).");
    }
  };

  const remover = async (p: Produto) => {
    if (!confirm('Remover "' + p.nome + '" do banco?')) return;
    try {
      await deleteDoc(doc(db, "itens", p.id));
    } catch (e) {
      alert("Não foi possível remover.");
    }
  };

  const importarPadrao = async () => {
    if (!confirm("Importar os itens padrão para o banco?")) return;
    try {
      const batch = writeBatch(db);
      BANCO_LOCAL.forEach((p) => {
        batch.set(doc(collection(db, "itens")), { nome: p.nome, preco: p.preco });
      });
      await batch.commit();
    } catch (e) {
      alert("Não foi possível importar.");
    }
  };

  return (
    <div className="modal">
      <div className="scrim" onClick={props.onClose} />
      <div className="sheet">
        <h3>Adicionar item</h3>

        {props.superadmin && (
          <div className="novo">
            <input
              className="num n-nome"
              type="text"
              placeholder="Novo item"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
            <input
              className="num n-preco"
              type="text"
              inputMode="decimal"
              placeholder="R$"
              value={preco}
              onChange={(e) => setPreco(e.target.value)}
            />
            <button onClick={criar} title="Salvar item">
              <CirclePlus size={20} animateOnHover animateOnTap animation="default" />
            </button>
          </div>
        )}

        {props.superadmin && (
          <div className={"fonte-banco " + (props.online ? "on" : "off")}>
            {props.online ? "Conectado ao banco de itens" : "Usando banco local (offline)"}
          </div>
        )}

        <div className="search">
          <input
            type="text"
            placeholder="Buscar item…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>

        <div className="list">
          {lista.length === 0 && props.superadmin && props.online && props.produtos.length === 0 ? (
            <div className="empty" style={{ padding: 16 }}>
              Banco vazio.{" "}
              <button
                className="btn add-item"
                style={{ marginTop: 10 }}
                onClick={importarPadrao}
              >
                Importar itens padrão
              </button>
            </div>
          ) : lista.length === 0 ? (
            <div className="empty" style={{ padding: 16 }}>Nenhum item encontrado.</div>
          ) : (
            lista.map((p) => {
              const n =
                props.ambiente?.itens.find((it) => it.nome === p.nome && !it.editado)
                  ?.quantidade ?? 0;
              return (
              <div className={"prow" + (n > 0 ? " no-carrinho" : "")} key={p.id}>
                <div className="main" onClick={() => props.onPick(p)}>
                  <span className="t">
                    {p.nome}
                    {n > 0 && <span className="cart-badge">{n}x</span>}
                  </span>
                  <span className="p">{brl(p.preco)}</span>
                </div>
                {props.superadmin && (
                  <button className="rmc" title="Remover do banco" onClick={() => remover(p)}>
                    <Trash size={18} animateOnHover animateOnTap animation="default" />
                  </button>
                )}
              </div>
              );
            })
          )}
        </div>

        <button className="close" onClick={props.onClose}>Fechar</button>
      </div>
    </div>
  );
}
