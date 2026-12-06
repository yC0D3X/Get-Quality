import { useState } from "react";
import type { User } from "firebase/auth";
import { LOGO } from "@/lib/logo";

interface GateProps {
  user: User | null;
  pendente: boolean;
  carregando: boolean;
  onLogin: () => Promise<void>;
  onSair: () => Promise<void>;
}

export default function Gate(props: GateProps) {
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);

  const entrar = async () => {
    setErro("");
    setIndo(true);
    try {
      await props.onLogin();
    } catch (e: any) {
      setErro("Não foi possível entrar. Tente novamente.");
    } finally {
      setIndo(false);
    }
  };

  return (
    <div className="gate">
      <div className="gate-card">
        <img src={LOGO} alt="Get Quality" />
        <h1>GET <b>QUALITY</b></h1>
        <p className="sub">Gerador de Ordem de Serviço</p>

        {props.pendente ? (
          <>
            <div className="gate-msg pend">
              Seu acesso está <b>pendente</b>.<br />
              Peça a um administrador para liberar sua conta.
            </div>
            <button className="gate-sair" onClick={() => props.onSair()}>Sair da conta</button>
          </>
        ) : (
          <>
            <button className="gate-login" onClick={entrar} disabled={indo}>
              {indo ? "Entrando…" : "Entrar com Google"}
            </button>
            {erro && <div className="gate-msg err">{erro}</div>}
            {props.carregando && !erro && (
              <div className="gate-msg">Verificando acesso…</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
