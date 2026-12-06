// MÓDULO DE LOGIN (portão de acesso).
// Enquanto o acesso não é confirmado, o <body> NÃO recebe a classe
// "app-ready", então o CSS esconde todo o app e mostra só o #gate.
// A liberação real de dados é garantida pelas regras do Firestore — aqui
// é só a camada de interface.

import { db, auth, firebase } from "./firebase.js";
import { state, OWNERS, $, emit } from "./store.js";

const DEBUG = (typeof location !== "undefined") && location.search.indexOf("debug=1") !== -1;
const diag = { email: "", uid: "", exists: "?", admin: "?", aprovado: "?", erroLer: "-", erroGravar: "-" };
function mostrarDiag(){
  const u = auth && auth.currentUser;
  const info = {
    firebase: auth ? "ok" : "FALHOU",
    logado: !!u,
    email: u ? (u.email || "(sem)") : "-",
    flag_lembrado: (function(){ try { return localStorage.getItem("gq_acesso"); } catch (e){ return "indisponivel"; } })(),
    doc_existe: diag.exists,
    admin: diag.admin,
    aprovado: diag.aprovado,
    ACESSO: state.ADMIN,
    SUPERADMIN: state.SUPERADMIN,
    erro_ler: diag.erroLer,
    erro_gravar: diag.erroGravar,
    OWNERS: OWNERS
  };
  // Sempre no console, pra facilitar o diagnóstico.
  console.log("%c[GET QUALITY] estado de acesso", "color:#d2ad66;font-weight:bold", info);
  if (!DEBUG) return;
  const el = $("dbg"); if (!el) return;
  el.style.display = "block";
  el.textContent = "DIAGNÓSTICO\n" + JSON.stringify(info, null, 2);
}

function setGateMsg(txt, cls){
  const el = $("gateMsg"); if (!el) return;
  el.innerHTML = txt || "";
  el.className = cls || "";
}

// Cria o doc do usuário no 1º login. Dono (OWNERS) já nasce admin+liberado.
async function garantirUsuario(user){
  try {
    const ref = db.collection("usuarios").doc(user.uid);
    const snap = await ref.get();
    const ehDono = OWNERS.indexOf((user.email || "").toLowerCase()) !== -1;
    if (!snap.exists){
      await ref.set({
        email: user.email || "",
        nome: user.displayName || "",
        aprovado: ehDono,
        admin: ehDono,
        criado: Date.now()
      });
    } else if (ehDono){
      const d = snap.data();
      if (!d.admin || !d.aprovado){ await ref.update({ admin: true, aprovado: true }); }
    }
  } catch (e){ diag.erroGravar = (e && e.code) || (e && e.message) || String(e); }
}

// Lê do Firestore se a pessoa está liberada e/ou é admin.
async function checarAcesso(user){
  let admin = false, aprovado = false;
  try {
    const s = await db.collection("usuarios").doc(user.uid).get();
    diag.exists = s.exists;
    if (s.exists){ const d = s.data(); admin = !!d.admin; aprovado = !!d.aprovado; }
  } catch (e){ diag.erroLer = (e && e.code) || (e && e.message) || String(e); }
  diag.admin = admin; diag.aprovado = aprovado;
  state.SUPERADMIN = admin;
  state.ADMIN = admin || aprovado;
}

// Ajusta o portão conforme o estado atual.
function aplicarEstado(){
  const user = auth && auth.currentUser;
  if (state.ADMIN){
    document.body.classList.add("app-ready");
    try { localStorage.setItem("gq_acesso", "1"); } catch (e){}
  } else {
    document.body.classList.remove("app-ready");
    try { localStorage.removeItem("gq_acesso"); } catch (e){}
  }

  const logado = !!user;
  const bl = $("btnLogin"), bs = $("btnGateSair");
  if (bl) bl.style.display = logado ? "none" : "flex";
  if (bs) bs.style.display = (logado && !state.ADMIN) ? "block" : "none";

  if (!auth){
    setGateMsg("Sem conexão com o servidor de login. Recarregue a página.", "err");
  } else if (!logado){
    setGateMsg("Entre com sua conta Google para acessar o sistema.", "");
  } else if (!state.ADMIN){
    const mail = user.email ? ("<b>" + user.email + "</b>") : "Sua conta";
    setGateMsg(mail + " está aguardando liberação do administrador.", "pend");
  } else {
    setGateMsg("", "");
  }

  mostrarDiag();
}

async function fazerLogin(){
  if (!auth){ setGateMsg("Sem conexão com o servidor. Recarregue a página.", "err"); return; }
  const provider = new firebase.auth.GoogleAuthProvider();
  setGateMsg("Entrando com Google...", "");
  try {
    await auth.signInWithPopup(provider);
  } catch (e){
    const c = e && e.code;
    if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request"){ aplicarEstado(); return; }
    if (c === "auth/popup-blocked" || c === "auth/operation-not-supported-in-this-environment"){
      try { await auth.signInWithRedirect(provider); return; } catch (e2){}
    }
    console.error("[GET QUALITY] erro no login:", (e && e.code) || "", (e && e.message) || e);
    setGateMsg("Não consegui entrar: " + ((e && e.message) || e), "err");
  }
}

export async function fazerLogout(){
  if (!auth) return;
  try { await auth.signOut(); } catch (e){}
}

export function iniciarLogin(){
  // Sem flash: quem já tinha acesso vê o app na hora, sem o portão piscar.
  // Só volta ao portão se a verificação do Firebase negar o acesso.
  try { if (localStorage.getItem("gq_acesso") === "1") document.body.classList.add("app-ready"); } catch (e){}

  const bl = $("btnLogin"); if (bl) bl.addEventListener("click", fazerLogin);
  const bs = $("btnGateSair"); if (bs) bs.addEventListener("click", fazerLogout);

  // Logo do portão = mesma do cabeçalho.
  const hl = document.querySelector("header.app img.logo");
  const gl = $("gateLogo");
  if (hl && gl) gl.src = hl.src;

  if (!auth){ aplicarEstado(); return; }

  console.log("[GET QUALITY] iniciando. firebase=" + (auth ? "ok" : "FALHOU") + " db=" + (db ? "ok" : "FALHOU"));
  auth.getRedirectResult().catch(function(e){ console.error("[GET QUALITY] getRedirectResult:", (e && e.code) || e); });
  auth.onAuthStateChanged(async function(user){
    console.log("[GET QUALITY] onAuthStateChanged ->", user ? (user.email || user.uid) : "deslogado");
    if (user && db){ await garantirUsuario(user); await checarAcesso(user); }
    else { state.ADMIN = false; state.SUPERADMIN = false; }
    aplicarEstado();
    // Avisa o resto do app que o nível de acesso mudou.
    emit("acesso", { logado: !!user });
  });
}
