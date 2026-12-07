import { useState } from "react";
import type { User } from "firebase/auth";
import { LOGO } from "@/lib/logo";
import type { Provedor } from "@/hooks/useAuth";

interface GateProps {
  user: User | null;
  pendente: boolean;
  carregando: boolean;
  onLogin: (provedor?: Provedor) => Promise<void>;
  onLoginUsuario: (usuario: string, senha: string) => Promise<void>;
  onCadastrar: (usuario: string, senha: string) => Promise<void>;
  onSair: () => Promise<void>;
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path fill="#4285F4" d="M23.52 12.27c0-.86-.08-1.7-.22-2.5H12v4.73h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.57-5.17 3.57-8.86z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.37-2.29v-3.1H1.26A12 12 0 0 0 0 12c0 1.94.46 3.77 1.26 5.39l4.01-3.1z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.61l4.01 3.1C6.22 6.86 8.87 4.75 12 4.75z" />
    </svg>
  );
}

function mapErro(e: any): string {
  const c: string = e?.code || "";
  if (c.includes("usuario-invalido")) return "Usuário inválido (mín. 3 caracteres, sem espaços).";
  if (c.includes("email-already-in-use")) return "Esse usuário já existe. Faça login.";
  if (c.includes("weak-password")) return "Senha fraca (mínimo 6 caracteres).";
  if (c.includes("missing-password")) return "Informe a senha.";
  if (c.includes("user-not-found") || c.includes("wrong-password") || c.includes("invalid-credential"))
    return "Usuário ou senha incorretos.";
  if (c.includes("too-many-requests")) return "Muitas tentativas. Tente mais tarde.";
  if (c.includes("network")) return "Sem conexão. Tente de novo.";
  return "Não foi possível concluir. Tente novamente.";
}

export default function Gate(props: GateProps) {
  const [modo, setModo] = useState<"entrar" | "cadastrar">("entrar");
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState<{ tipo: "err" | "ok"; texto: string } | null>(null);
  const [indo, setIndo] = useState<"google" | "usuario" | null>(null);

  const entrarGoogle = async () => {
    setMsg(null);
    setIndo("google");
    try {
      await props.onLogin("google");
    } catch (e) {
      setMsg({ tipo: "err", texto: "Não foi possível entrar com o Google." });
    } finally {
      setIndo(null);
    }
  };

  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setMsg(null);
    if (!usuario.trim()) {
      setMsg({ tipo: "err", texto: "Informe o usuário." });
      return;
    }
    if (modo === "cadastrar" && senha.length < 6) {
      setMsg({ tipo: "err", texto: "A senha precisa de pelo menos 6 caracteres." });
      return;
    }
    setIndo("usuario");
    try {
      if (modo === "entrar") await props.onLoginUsuario(usuario, senha);
      else await props.onCadastrar(usuario, senha);
      // onAuthStateChanged assume o resto (acesso ou pendente)
    } catch (e) {
      setMsg({ tipo: "err", texto: mapErro(e) });
    } finally {
      setIndo(null);
    }
  };

  return (
    <div className="gate">
      <div className="gate-card">
        <img src={LOGO} alt="Get Quality" />
        <h1>GET <b>QUALITY</b></h1>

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
            <button
              className="prov-btn google"
              onClick={entrarGoogle}
              disabled={indo !== null}
            >
              <GoogleGlyph />
              <span>{indo === "google" ? "Entrando…" : "Continuar com Google"}</span>
            </button>

            <div className="gate-ou"><span>ou</span></div>

            <form className="gate-form" onSubmit={enviar}>
              <input
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="Usuário"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
              />
              <input
                type="password"
                autoComplete={modo === "entrar" ? "current-password" : "new-password"}
                placeholder="Senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
              <button className="gate-primary" type="submit" disabled={indo !== null}>
                {indo === "usuario"
                  ? "Aguarde…"
                  : modo === "entrar"
                  ? "Entrar"
                  : "Criar conta"}
              </button>
            </form>

            <div className="gate-links">
              <button
                className="gate-link"
                onClick={() => {
                  setModo((m) => (m === "entrar" ? "cadastrar" : "entrar"));
                  setMsg(null);
                }}
              >
                {modo === "entrar" ? "Criar conta" : "Já tenho conta"}
              </button>
            </div>

            {msg && <div className={"gate-msg " + (msg.tipo === "err" ? "err" : "ok")}>{msg.texto}</div>}
          </>
        )}
      </div>
    </div>
  );
}
