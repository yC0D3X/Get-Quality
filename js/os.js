// Ordem de serviço: ambientes, itens da OS e render da tela principal.

import {
  state, $, uid, brl, parseValor,
  subtotalItem, totalAmbiente, totalGeral, on, emit
} from "./store.js";
import { ICON } from "./icons.js";

const elAmb      = () => $("ambientes");
const elTotal    = () => $("totalGeral");
const elBtnGerar = () => $("btnGerar");
const elBtnWpp   = () => $("btnWpp");

// Editar preço de um item (vale só nesta OS).
function editarPreco(it){
  const atual = String(it.preco).replace(".", ",");
  const novo = prompt('Valor unitário de "' + it.nome + '" nesta OS:', atual);
  if (novo === null) return;
  const v = parseValor(novo);
  if (v === null){ alert("Valor inválido."); return; }
  it.preco = v; it.editado = true; render();
}

export function render(){
  const cont = elAmb();
  if (!cont) return;
  cont.innerHTML = "";

  if (state.ambientes.length === 0){
    const d = document.createElement("div");
    d.className = "empty";
    d.textContent = "Nenhum ambiente ainda. Toque em “Adicionar ambiente”.";
    cont.appendChild(d);
  }

  state.ambientes.forEach(function(a){
    const card = document.createElement("div");
    card.className = "ambiente";

    const head = document.createElement("div");
    head.className = "amb-head";
    const nameIn = document.createElement("input");
    nameIn.type = "text"; nameIn.value = a.nome; nameIn.placeholder = "Nome do ambiente";
    nameIn.addEventListener("input", function(){ a.nome = nameIn.value; });
    head.appendChild(nameIn);
    card.appendChild(head);

    if (a.itens.length === 0){
      const sub0 = document.createElement("div");
      sub0.className = "amb-sub"; sub0.textContent = "Sem itens. Adicione abaixo.";
      card.appendChild(sub0);
    }

    a.itens.forEach(function(it){
      const row = document.createElement("div");
      row.className = "item";

      const nm = document.createElement("div");
      nm.className = "nm";
      const t = document.createElement("div"); t.className = "t"; t.textContent = it.nome;
      const pr = document.createElement("div");
      pr.className = "p" + (it.editado ? " edit" : "");
      const valTxt = document.createElement("span"); valTxt.textContent = brl(it.preco) + " / un";
      const pen = document.createElement("span"); pen.className = "pen"; pen.innerHTML = '<span class="ic" data-anim="wiggle">' + ICON.pencil + '</span>';
      pr.appendChild(valTxt); pr.appendChild(pen);
      pr.title = "Tocar para editar o valor nesta OS";
      pr.addEventListener("click", function(){ editarPreco(it); });
      nm.appendChild(t); nm.appendChild(pr);
      row.appendChild(nm);

      const step = document.createElement("div");
      step.className = "stepper";
      const minus = document.createElement("button"); minus.innerHTML = '<span class="ic">' + ICON.minus + '</span>';
      minus.addEventListener("click", function(){ it.quantidade = Math.max(1, it.quantidade - 1); render(); });
      const q = document.createElement("div"); q.className = "q"; q.textContent = String(it.quantidade);
      const plus = document.createElement("button"); plus.innerHTML = '<span class="ic">' + ICON.plus + '</span>';
      plus.addEventListener("click", function(){ it.quantidade += 1; render(); });
      step.appendChild(minus); step.appendChild(q); step.appendChild(plus);
      row.appendChild(step);

      const sub = document.createElement("div");
      sub.className = "sub"; sub.textContent = brl(subtotalItem(it));
      sub.title = "Tocar para editar o valor nesta OS";
      sub.addEventListener("click", function(){ editarPreco(it); });
      row.appendChild(sub);

      const del = document.createElement("button");
      del.className = "del"; del.innerHTML = '<span class="ic" data-anim="rot90">' + ICON.close + '</span>'; del.title = "Remover item";
      del.addEventListener("click", function(){
        a.itens = a.itens.filter(function(x){ return x !== it; });
        render();
      });
      row.appendChild(del);

      card.appendChild(row);
    });

    const addItem = document.createElement("button");
    addItem.className = "btn add-item"; addItem.innerHTML = '<span class="ic">' + ICON.plus + '</span>Adicionar item';
    addItem.addEventListener("click", function(){ emit("abrirModal", a.id); });
    card.appendChild(addItem);

    const foot = document.createElement("div");
    foot.className = "amb-foot";
    const lbl = document.createElement("div");
    lbl.className = "lbl"; lbl.textContent = "Subtotal do ambiente ";
    const rm = document.createElement("button");
    rm.className = "amb-remove"; rm.textContent = "remover ambiente";
    rm.addEventListener("click", function(){
      state.ambientes = state.ambientes.filter(function(x){ return x !== a; }); render();
    });
    lbl.appendChild(rm);
    const val = document.createElement("div");
    val.className = "val"; val.textContent = brl(totalAmbiente(a));
    foot.appendChild(lbl); foot.appendChild(val);
    card.appendChild(foot);

    cont.appendChild(card);
  });

  const t = totalGeral();
  elTotal().textContent = brl(t);
  elBtnGerar().disabled = t <= 0;
  elBtnWpp().disabled = t <= 0;
}

export function iniciarOS(){
  $("btnNovaOS").addEventListener("click", function(){
    if (!confirm("Iniciar uma nova ordem? Os dados da ordem atual serão apagados.")) return;
    $("osTitulo").value = ""; $("osCliente").value = ""; $("osObs").value = "";
    state.ambientes = [{ id: uid(), nome: "Banheiro social", itens: [] }];
    render();
    window.scrollTo(0, 0);
  });

  $("btnAddAmb").addEventListener("click", function(){
    state.ambientes.push({ id: uid(), nome: "Ambiente " + (state.ambientes.length + 1), itens: [] });
    render();
  });

  // Primeiro ambiente padrão.
  state.ambientes.push({ id: uid(), nome: "Banheiro social", itens: [] });

  // Outros módulos pedem re-render pelo barramento.
  on("render", render);
  render();
}
