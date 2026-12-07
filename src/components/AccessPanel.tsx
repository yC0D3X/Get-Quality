import { useEffect, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Usuario } from "@/lib/types";
import { rotuloConta } from "@/lib/format";
import { Trash } from "@/components/animate-ui/icons/trash";

interface AccessPanelProps {
  meuUid: string | null;
  onClose: () => void;
}

const chip = (cor: string): React.CSSProperties => ({
  fontSize: 11,
  fontWeight: 700,
  padding: "2px 8px",
  borderRadius: 999,
  color: cor,
  border: "1px solid " + cor
});

const miniBtn = (ativo: boolean): React.CSSProperties => ({
  flex: 1,
  padding: "10px",
  borderRadius: 10,
  fontSize: 13,
  fontWeight: 700,
  cursor: "pointer",
  border: "1px solid var(--line)",
  background: ativo ? "var(--card2)" : "transparent",
  color: "var(--ink)"
});

export default function AccessPanel(props: AccessPanelProps) {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "usuarios"),
      (snap) => {
        setErro("");
        setUsuarios(
          snap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              email: x.email || "(sem e-mail)",
              aprovado: !!x.aprovado,
              admin: !!x.admin
            };
          })
        );
      },
      () => setErro("Sem permissão para listar usuários.")
    );
    return () => unsub();
  }, []);

  const set = async (u: Usuario, campo: "aprovado" | "admin", valor: boolean) => {
    try {
      await updateDoc(doc(db, "usuarios", u.id), { [campo]: valor });
    } catch (e) {
      alert("Não foi possível atualizar.");
    }
  };

  const remover = async (u: Usuario) => {
    if (!confirm('Remover a conta "' + rotuloConta(u.email) + '"?\nEla volta como pendente se entrar de novo.')) return;
    try {
      await deleteDoc(doc(db, "usuarios", u.id));
    } catch (e) {
      alert("Não foi possível remover.");
    }
  };

  return (
    <div className="modal">
      <div className="scrim" onClick={props.onClose} />
      <div className="sheet">
        <h3>Configuração — Acessos</h3>
        <div className="fonte-banco off">Libere, bloqueie e defina administradores.</div>

        <div className="list" style={{ padding: "0 14px 14px" }}>
          {erro && <div className="empty">{erro}</div>}
          {!erro && usuarios.length === 0 && <div className="empty">Nenhum usuário ainda.</div>}

          {usuarios.map((u) => {
            const souEu = u.id === props.meuUid;
            return (
              <div
                key={u.id}
                style={{
                  background: "var(--card2)",
                  border: "1px solid var(--line)",
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 10,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 14, fontWeight: 700, wordBreak: "break-all", flex: 1 }}>
                    {rotuloConta(u.email)}{souEu ? " (você)" : ""}
                  </span>
                  <span style={chip(u.aprovado ? "var(--wpp)" : "var(--dim)")}>
                    {u.aprovado ? "liberado" : "pendente"}
                  </span>
                  {u.admin && <span style={chip("var(--gold)")}>admin</span>}
                  <button
                    className="rmc"
                    title="Remover conta"
                    disabled={souEu}
                    style={{ opacity: souEu ? 0.35 : 1 }}
                    onClick={() => remover(u)}
                  >
                    <Trash size={16} animateOnHover animateOnTap animation="default" />
                  </button>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    style={miniBtn(u.aprovado)}
                    onClick={() => set(u, "aprovado", !u.aprovado)}
                  >
                    {u.aprovado ? "Bloquear" : "Liberar"}
                  </button>
                  <button
                    style={miniBtn(u.admin)}
                    disabled={souEu}
                    onClick={() => set(u, "admin", !u.admin)}
                  >
                    {u.admin ? "− Admin" : "+ Admin"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <button className="close" onClick={props.onClose}>Fechar</button>
      </div>
    </div>
  );
}
