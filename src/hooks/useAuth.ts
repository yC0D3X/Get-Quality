import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  type AuthProvider,
  type User
} from "firebase/auth";
import { usuarioParaEmail } from "@/lib/format";

export type Provedor = "google" | "apple";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { auth, db, OWNERS } from "@/lib/firebase";

export interface AuthState {
  user: User | null;
  acesso: boolean; // liberado (admin || aprovado)
  superadmin: boolean; // admin
  carregando: boolean;
  pendente: boolean; // logado mas sem acesso
  login: (provedor?: Provedor) => Promise<void>;
  loginUsuario: (usuario: string, senha: string) => Promise<void>;
  cadastrarUsuario: (usuario: string, senha: string) => Promise<void>;
  logout: () => Promise<void>;
}

async function garantirUsuario(user: User): Promise<void> {
  try {
    const ref = doc(db, "usuarios", user.uid);
    const snap = await getDoc(ref);
    const ehDono = OWNERS.indexOf((user.email || "").toLowerCase()) !== -1;
    if (!snap.exists()) {
      await setDoc(ref, {
        email: user.email || "",
        nome: user.displayName || "",
        aprovado: ehDono,
        admin: ehDono,
        criado: Date.now()
      });
    } else if (ehDono) {
      const d = snap.data();
      if (!d.admin || !d.aprovado) await updateDoc(ref, { admin: true, aprovado: true });
    }
  } catch (e) {
    /* regras do Firestore podem bloquear; segue pendente */
  }
}

async function checarAcesso(user: User): Promise<{ admin: boolean; aprovado: boolean }> {
  try {
    const snap = await getDoc(doc(db, "usuarios", user.uid));
    if (snap.exists()) {
      const d = snap.data();
      return { admin: !!d.admin, aprovado: !!d.aprovado };
    }
  } catch (e) {
    /* sem permissão de leitura = sem acesso */
  }
  return { admin: false, aprovado: false };
}

export function useAuth(): AuthState {
  const [user, setUser] = useState<User | null>(null);
  // Otimista: se o navegador já lembra o acesso, mostra o app na hora (sem flash).
  const [acesso, setAcesso] = useState<boolean>(() => {
    try { return localStorage.getItem("gq_acesso") === "1"; } catch { return false; }
  });
  const [superadmin, setSuperadmin] = useState(false);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    getRedirectResult(auth).catch(() => {});
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        await garantirUsuario(u);
        const { admin, aprovado } = await checarAcesso(u);
        const temAcesso = admin || aprovado;
        setUser(u);
        setSuperadmin(admin);
        setAcesso(temAcesso);
        try {
          if (temAcesso) localStorage.setItem("gq_acesso", "1");
          else localStorage.removeItem("gq_acesso");
        } catch {}
      } else {
        setUser(null);
        setSuperadmin(false);
        setAcesso(false);
        try { localStorage.removeItem("gq_acesso"); } catch {}
      }
      setCarregando(false);
    });
    return () => unsub();
  }, []);

  const login = async (provedor: Provedor = "google") => {
    let provider: AuthProvider;
    if (provedor === "apple") {
      const ap = new OAuthProvider("apple.com");
      ap.addScope("email");
      ap.addScope("name");
      provider = ap;
    } else {
      provider = new GoogleAuthProvider();
    }
    try {
      await signInWithPopup(auth, provider);
    } catch (e: any) {
      const c = e?.code;
      if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request") return;
      if (c === "auth/popup-blocked" || c === "auth/operation-not-supported-in-this-environment") {
        try { await signInWithRedirect(auth, provider); return; } catch {}
      }
      throw e;
    }
  };

  const loginUsuario = async (usuario: string, senha: string) => {
    const email = usuarioParaEmail(usuario);
    if (!email) throw { code: "gq/usuario-invalido" };
    await signInWithEmailAndPassword(auth, email, senha);
  };

  const cadastrarUsuario = async (usuario: string, senha: string) => {
    const email = usuarioParaEmail(usuario);
    if (!email) throw { code: "gq/usuario-invalido" };
    await createUserWithEmailAndPassword(auth, email, senha);
  };

  const logout = async () => {
    try { await signOut(auth); } catch {}
  };

  const pendente = !!user && !acesso && !carregando;
  return {
    user, acesso, superadmin, carregando, pendente,
    login, loginUsuario, cadastrarUsuario, logout
  };
}
