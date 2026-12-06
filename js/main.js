// Ponto de entrada: liga os módulos e controla o boot.
// A TRAVA: o banco de dados (itens em tempo real) só é conectado DEPOIS que
// o acesso é confirmado. Sem login liberado, o app nem monta e nenhum dado
// é carregado. A garantia de verdade está nas regras do Firestore.

import { state, on } from "./store.js";
import { iniciarLogin } from "./auth.js";
import { iniciarOS } from "./os.js";
import { iniciarBancoUI, conectarBanco, seedSeVazio } from "./banco.js";
import { iniciarAcessos } from "./acessos.js";
import { iniciarPDF } from "./pdf.js";
import { iniciarUI } from "./ui.js";

// Interface (listeners prontos antes do login disparar os eventos).
iniciarOS();
iniciarBancoUI();
iniciarAcessos();
iniciarPDF();
iniciarUI();

// Só conecta o banco quando o acesso é liberado — uma vez só.
let conectado = false;
on("acesso", function(){
  if (state.ADMIN && !conectado){
    conectado = true;
    conectarBanco();
    seedSeVazio();
  }
});

// Por último: dispara o fluxo de login/estado.
iniciarLogin();
