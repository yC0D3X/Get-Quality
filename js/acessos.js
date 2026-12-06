// Painel do admin: liberar/bloquear acesso e tornar/remover admin.
// Só abre para quem é admin (state.SUPERADMIN). A gravação é no doc
// usuarios/{uid} do Firestore — é ali que fica registrado quem é admin.

import { db, auth } from "./firebase.js";
import { state, $ } from "./store.js";

let unsub = null;

function fechar(){
  $("modalAcessos").classList.remove("open");
  if (unsub){ unsub(); unsub = null; }
}

function abrir(){
  if (!state.SUPERADMIN || !db) return;
  $("modalAcessos").classList.add("open");
  if (unsub) unsub();
  unsub = db.collection("usuarios").onSnapshot(function(snap){
    render(snap.docs.map(function(d){
      const x = d.data();
      return { id: d.id, email: x.email || "(sem e-mail)", aprovado: !!x.aprovado, admin: !!x.admin };
    }));
  }, function(){ render([]); });
}

function render(users){
  const lista = $("listaAcessos"); lista.innerHTML = "";
  if (!users.length){
    const e = document.createElement("div"); e.className = "empty"; e.textContent = "Ninguém entrou ainda.";
    lista.appendChild(e); return;
  }
  users.sort(function(a, b){ return (a.aprovado === b.aprovado) ? 0 : (a.aprovado ? 1 : -1); });
  const meu = (auth && auth.currentUser) ? auth.currentUser.uid : null;

  users.forEach(function(u){
    const row = document.createElement("div"); row.className = "prow";
    // Empilha no mobile: e-mail em cima, botões embaixo (sem sobreposição).
    row.style.flexDirection = "column";
    row.style.alignItems = "stretch";
    row.style.gap = "10px";

    const left = document.createElement("div"); left.style.minWidth = "0";
    const t = document.createElement("div"); t.className = "t";
    t.style.wordBreak = "break-word";
    t.textContent = u.email + (u.id === meu ? " (você)" : "");
    const st = document.createElement("div"); st.style.fontSize = "11.5px"; st.style.fontWeight = "700";
    st.textContent = u.admin ? "Admin" : (u.aprovado ? "Liberado" : "Pendente");
    st.style.color = u.admin ? "var(--gold)" : (u.aprovado ? "var(--wpp)" : "var(--dim)");
    left.appendChild(t); left.appendChild(st);
    row.appendChild(left);

    const acoes = document.createElement("div");
    acoes.style.display = "flex"; acoes.style.gap = "8px";

    // Liberar / bloquear acesso.
    const bAcesso = document.createElement("button");
    bAcesso.className = "rmc"; bAcesso.style.width = "auto"; bAcesso.style.flex = "1"; bAcesso.style.padding = "11px 10px";
    if (u.aprovado){ bAcesso.textContent = "Bloquear"; }
    else { bAcesso.textContent = "Liberar"; bAcesso.style.borderColor = "var(--wpp)"; bAcesso.style.color = "var(--wpp)"; }
    bAcesso.addEventListener("click", function(){
      db.collection("usuarios").doc(u.id).update({ aprovado: !u.aprovado })
        .catch(function(e){ alert("Não consegui alterar: " + ((e && e.message) || e)); });
    });
    acoes.appendChild(bAcesso);

    // Tornar / remover admin.
    const bAdmin = document.createElement("button");
    bAdmin.className = "rmc"; bAdmin.style.width = "auto"; bAdmin.style.flex = "1"; bAdmin.style.padding = "11px 10px";
    if (u.admin){ bAdmin.textContent = "− Admin"; }
    else { bAdmin.textContent = "+ Admin"; bAdmin.style.borderColor = "var(--gold)"; bAdmin.style.color = "var(--gold)"; }
    bAdmin.addEventListener("click", function(){
      const vira = !u.admin;
      const msg = vira
        ? ('Tornar "' + u.email + '" administrador? Poderá liberar e bloquear outras pessoas.')
        : ('Remover admin de "' + u.email + '"?');
      if (!confirm(msg)) return;
      const upd = { admin: vira };
      if (vira) upd.aprovado = true; // admin sempre tem acesso
      db.collection("usuarios").doc(u.id).update(upd)
        .catch(function(e){ alert("Não consegui alterar: " + ((e && e.message) || e)); });
    });
    acoes.appendChild(bAdmin);

    row.appendChild(acoes);
    lista.appendChild(row);
  });
}

export function iniciarAcessos(){
  $("btnConfig").addEventListener("click", abrir);
  $("acessosScrim").addEventListener("click", fechar);
  $("acessosClose").addEventListener("click", fechar);
}
