// Banco de itens: lista do Firestore (tempo real), modal de seleção,
// criação e exclusão de itens. Editar o banco exige acesso (state.ADMIN).

import { db, auth } from "./firebase.js";
import {
  state, $, brl, semAcento, parseValor, lerBancoEmbutido, on, emit
} from "./store.js";
import { fazerLogout } from "./auth.js";
import { ICON } from "./icons.js";

const modal = () => $("modal");

function statusBanco(txt, cls){
  const el = $("fonteBanco"); if (!el) return;
  el.textContent = txt || "";
  el.className = "fonte-banco " + (cls || "");
  el.style.display = txt ? "block" : "none";
}

function abrirModal(ambId){
  state.ambienteAlvo = ambId;
  $("busca").value = "";
  $("novoNome").value = ""; $("novoPreco").value = "";
  renderLista("");
  modal().classList.add("open");
}
function fecharModal(){ modal().classList.remove("open"); state.ambienteAlvo = null; }

function renderLista(filtro){
  const lista = $("listaProdutos");
  if (!lista) return;
  lista.innerHTML = "";
  const f = semAcento(filtro);
  const achou = state.PRODUTOS.filter(function(p){ return semAcento(p.nome).indexOf(f) !== -1; });

  if (achou.length === 0){
    const vazio = document.createElement("div");
    vazio.className = "empty"; vazio.textContent = "Nenhum item encontrado.";
    lista.appendChild(vazio); return;
  }

  achou.forEach(function(p){
    const row = document.createElement("div");
    row.className = "prow";

    const main = document.createElement("div");
    main.className = "main";
    const t = document.createElement("span"); t.className = "t"; t.textContent = p.nome;
    const pr = document.createElement("span"); pr.className = "p"; pr.textContent = brl(p.preco);
    main.appendChild(t); main.appendChild(pr);
    main.addEventListener("click", function(){
      let a = null;
      for (let i = 0; i < state.ambientes.length; i++){ if (state.ambientes[i].id === state.ambienteAlvo){ a = state.ambientes[i]; break; } }
      if (!a) return;
      let existente = null;
      for (let j = 0; j < a.itens.length; j++){ if (!a.itens[j].editado && a.itens[j].nome === p.nome && a.itens[j].preco === p.preco){ existente = a.itens[j]; break; } }
      if (existente) existente.quantidade += 1;
      else a.itens.push({ nome: p.nome, preco: p.preco, quantidade: 1, editado: false });
      fecharModal(); emit("render");
    });
    row.appendChild(main);

    const rmc = document.createElement("button");
    rmc.className = "rmc"; rmc.innerHTML = '<span class="ic" data-anim="shake">' + ICON.trash + '</span>'; rmc.title = "Excluir item do banco";
    rmc.addEventListener("click", async function(ev){
      ev.stopPropagation();
      if (!state.ADMIN){ alert("Você não tem permissão para editar o banco."); return; }
      if (!confirm('Excluir "' + p.nome + '" do banco de todos?')) return;
      try { await db.collection("itens").doc(p.id).delete(); statusBanco("✓ Item removido do banco", "on"); }
      catch (e){
        if (e && e.code === "permission-denied") alert("Esta conta não tem permissão para editar o banco.");
        else alert("Não consegui excluir: " + ((e && e.message) || e));
      }
    });
    row.appendChild(rmc);

    lista.appendChild(row);
  });
}

function iniciarBancoUI(){
  $("modalScrim").addEventListener("click", fecharModal);
  $("modalClose").addEventListener("click", fecharModal);
  $("busca").addEventListener("input", function(e){ renderLista(e.target.value); });

  // Criar item novo no banco.
  $("btnNovoItem").addEventListener("click", async function(){
    if (!state.ADMIN){ alert("Você não tem permissão para editar o banco."); return; }
    const nome = ($("novoNome").value || "").trim();
    const preco = parseValor($("novoPreco").value);
    if (!nome){ alert("Informe o nome do item."); return; }
    if (preco === null){ alert("Informe um valor válido."); return; }
    if (!db){ alert("Sem conexão com o banco."); return; }
    statusBanco("Salvando...", "off");
    try {
      await db.collection("itens").add({ nome: nome, preco: preco, criado: Date.now() });
      $("novoNome").value = ""; $("novoPreco").value = "";
      statusBanco("✓ Item adicionado ao banco", "on");
    } catch (e){
      if (e && e.code === "permission-denied") alert("Esta conta não tem permissão para editar o banco.");
      else alert("Não consegui salvar: " + ((e && e.message) || e));
      statusBanco("Falha ao salvar", "dirty");
    }
  });

  // Backup: baixa a lista atual como itens.json.
  $("btnBaixarBanco").addEventListener("click", function(){
    const dados = { itens: state.PRODUTOS.map(function(p){ return { id: p.id, nome: p.nome, preco: p.preco }; }) };
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "itens.json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 3000);
  });

  // Dentro do modal: sair da conta.
  $("btnAdmin").addEventListener("click", function(){
    if (confirm("Sair da sua conta?")) fazerLogout();
  });

  // Pedido de abertura vindo da OS.
  on("abrirModal", abrirModal);

  // Quando o acesso muda, atualiza textos e a lista (se aberta).
  on("acesso", function(){
    // Configuração e Backup só para admin; Sair/Tema ficam sempre visíveis.
    const cfg = $("btnConfig"); if (cfg) cfg.style.display = state.SUPERADMIN ? "" : "none";
    const bkp = $("btnBaixarBanco"); if (bkp) bkp.style.display = state.SUPERADMIN ? "" : "none";
    if (modal().classList.contains("open")) renderLista($("busca").value);
  });
}

// Importa os 13 itens padrão se o banco estiver vazio (só admin).
async function seedSeVazio(){
  if (!db || !state.ADMIN) return;
  try {
    const snap = await db.collection("itens").limit(1).get();
    if (!snap.empty) return;
    if (!confirm("O banco está vazio. Importar os 13 itens padrão agora?")) return;
    const base = lerBancoEmbutido();
    const batch = db.batch();
    base.forEach(function(p){ const ref = db.collection("itens").doc(); batch.set(ref, { nome: p.nome, preco: p.preco, criado: Date.now() }); });
    await batch.commit();
    statusBanco("✓ Itens padrão importados", "on");
  } catch (e){}
}

// Começa a ouvir o Firestore (tempo real) assim que o app é liberado.
function conectarBanco(){
  if (!db){ state.PRODUTOS = lerBancoEmbutido(); return; }
  db.collection("itens").orderBy("nome").onSnapshot(function(snap){
    state.PRODUTOS = snap.docs.map(function(d){ const x = d.data(); return { id: d.id, nome: x.nome, preco: Number(x.preco) || 0 }; });
    statusBanco(state.ADMIN ? "✓ Conectado — você pode editar o banco" : "Linkado ao Banco de Dados ✓", "on");
    if (modal().classList.contains("open")) renderLista($("busca").value);
  }, function(){
    state.PRODUTOS = lerBancoEmbutido();
    statusBanco("Banco offline — usando cópia local", "off");
    if (modal().classList.contains("open")) renderLista($("busca").value);
  });
}

export { iniciarBancoUI, conectarBanco, seedSeVazio };
