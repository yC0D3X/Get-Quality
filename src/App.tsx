import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useItens } from "@/hooks/useItens";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import type { Ambiente, Produto } from "@/lib/types";
import { brl, parseValor, totalAmbiente, totalGeral, uid } from "@/lib/format";
import { gerarPDF, mensagemCurta } from "@/lib/pdf";
import Gate from "@/components/Gate";
import Header from "@/components/Header";
import ItemModal from "@/components/ItemModal";
import AccessPanel from "@/components/AccessPanel";
import { CirclePlus } from "@/components/animate-ui/icons/hugeicons/circle-plus";
import { Minus } from "@/components/animate-ui/icons/minus";
import { Pencil } from "@/components/animate-ui/icons/pencil";
import { X } from "@/components/animate-ui/icons/x";
import { FileText } from "@/components/animate-ui/icons/file-text";
import { AnimateIcon } from "@animate-ui/react/icons";

function novoAmbiente(nome: string): Ambiente {
  return { id: uid(), nome, itens: [] };
}

export default function App() {
  const auth = useAuth();
  const { produtos, online } = useItens(auth.acesso);

  const [claro, setClaro] = useState(() =>
    document.documentElement.classList.contains("light")
  );
  const [titulo, setTitulo] = useState("");
  const [cliente, setCliente] = useState("");
  const [obs, setObs] = useState("");
  const [ambientes, setAmbientes] = useState<Ambiente[]>([novoAmbiente("Ambiente 1")]);
  const [modalAlvo, setModalAlvo] = useState<string | null>(null);
  const [acessosAberto, setAcessosAberto] = useState(false);

  const dados = { titulo, cliente, obs };
  const total = totalGeral(ambientes);

  // ---- tema ----
  const toggleTema = () => {
    const novo = !claro;
    setClaro(novo);
    document.documentElement.classList.toggle("light", novo);
    try { localStorage.setItem("gq_tema", novo ? "claro" : "escuro"); } catch {}
  };

  // ---- ordem de serviço ----
  const novaOS = () => {
    if (total > 0 && !confirm("Começar uma nova ordem? Os itens atuais serão apagados.")) return;
    setTitulo("");
    setCliente("");
    setObs("");
    setAmbientes([novoAmbiente("Ambiente 1")]);
  };

  const pull = usePullToRefresh(novaOS, !!auth.acesso && !modalAlvo && !acessosAberto);

  const addAmbiente = () =>
    setAmbientes((p) => [...p, novoAmbiente("Ambiente " + (p.length + 1))]);

  const removeAmbiente = (id: string) =>
    setAmbientes((p) => (p.length <= 1 ? p : p.filter((a) => a.id !== id)));

  const renomear = (id: string, nome: string) =>
    setAmbientes((p) => p.map((a) => (a.id === id ? { ...a, nome } : a)));

  const alterarQtd = (id: string, idx: number, d: number) =>
    setAmbientes((p) =>
      p.map((a) => {
        if (a.id !== id) return a;
        const itens = a.itens.slice();
        const q = itens[idx].quantidade + d;
        if (q <= 0) itens.splice(idx, 1);
        else itens[idx] = { ...itens[idx], quantidade: q };
        return { ...a, itens };
      })
    );

  const removerItem = (id: string, idx: number) =>
    setAmbientes((p) =>
      p.map((a) => (a.id !== id ? a : { ...a, itens: a.itens.filter((_, i) => i !== idx) }))
    );

  const editarPreco = (id: string, idx: number) => {
    const a = ambientes.find((x) => x.id === id);
    if (!a) return;
    const it = a.itens[idx];
    const v = window.prompt("Preço de " + it.nome, String(it.preco));
    if (v == null) return;
    const n = parseValor(v);
    if (n == null) {
      alert("Valor inválido.");
      return;
    }
    setAmbientes((p) =>
      p.map((x) =>
        x.id !== id
          ? x
          : { ...x, itens: x.itens.map((y, i) => (i === idx ? { ...y, preco: n, editado: true } : y)) }
      )
    );
  };

  const escolherProduto = (prod: Produto) => {
    const alvo = modalAlvo;
    if (!alvo) return;
    setAmbientes((p) =>
      p.map((a) => {
        if (a.id !== alvo) return a;
        const i = a.itens.findIndex((it) => it.nome === prod.nome && !it.editado);
        if (i !== -1) {
          const itens = a.itens.slice();
          itens[i] = { ...itens[i], quantidade: itens[i].quantidade + 1 };
          return { ...a, itens };
        }
        return {
          ...a,
          itens: [...a.itens, { nome: prod.nome, preco: prod.preco, quantidade: 1, editado: false }]
        };
      })
    );
  };

  // ---- saída ----
  const baixarPdf = () => {
    if (total <= 0) {
      alert("Adicione itens antes de gerar o PDF.");
      return;
    }
    const { doc, nome } = gerarPDF(ambientes, dados);
    doc.save(nome);
  };

  const enviarWpp = async () => {
    if (total <= 0) {
      alert("Adicione itens antes de enviar.");
      return;
    }
    const { doc, nome } = gerarPDF(ambientes, dados);
    const texto = mensagemCurta(ambientes, dados);
    try {
      const blob = doc.output("blob");
      const file = new File([blob], nome, { type: "application/pdf" });
      const nav = navigator as any;
      if (nav.canShare && nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], text: texto });
        return;
      }
    } catch (e) {
      /* usa fallback */
    }
    doc.save(nome);
    window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank");
  };

  const backup = () => {
    const payload = JSON.stringify(
      { itens: produtos, geradoEm: new Date().toISOString() },
      null,
      2
    );
    const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "backup-itens-get-quality.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  // ---- render ----
  if (!auth.acesso) {
    return (
      <Gate
        user={auth.user}
        pendente={auth.pendente}
        carregando={auth.carregando}
        onLogin={auth.login}
        onLoginUsuario={auth.loginUsuario}
        onCadastrar={auth.cadastrarUsuario}
        onSair={auth.logout}
      />
    );
  }

  return (
    <>
      <div
        className={"ptr" + (pull.pronto ? " pronto" : "")}
        style={{ transform: `translate(-50%, ${pull.puxado - 50}px)`, opacity: Math.min(1, pull.puxado / 60) }}
        aria-hidden="true"
      >
        <svg
          width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"
          style={{ transform: `rotate(${pull.puxado * 3}deg)` }}
        >
          <path d="M21 12a9 9 0 1 1-3-6.7" />
          <path d="M21 3v6h-6" />
        </svg>
        <span>{pull.pronto ? "Solte para nova ordem" : "Puxe para nova ordem"}</span>
      </div>

      <div className="wrap">
        <Header
          superadmin={auth.superadmin}
          claro={claro}
          onNovaOS={novaOS}
          onToggleTema={toggleTema}
          onConfig={() => setAcessosAberto(true)}
          onBackup={backup}
          onSair={auth.logout}
        />

        <div className="field">
          <label>Título da ordem</label>
          <input
            type="text"
            placeholder="Ex.: Instalação de banheiro"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Cliente</label>
          <input
            type="text"
            placeholder="Nome do cliente"
            value={cliente}
            onChange={(e) => setCliente(e.target.value)}
          />
        </div>

        {ambientes.map((a) => (
          <div className="ambiente" key={a.id}>
            <div className="amb-head">
              <input
                type="text"
                value={a.nome}
                onChange={(e) => renomear(a.id, e.target.value)}
                placeholder="Nome do ambiente"
              />
              {ambientes.length > 1 && (
                <button className="amb-remove" onClick={() => removeAmbiente(a.id)}>
                  Remover
                </button>
              )}
            </div>

            {a.itens.length === 0 ? (
              <div className="empty">Nenhum item ainda.</div>
            ) : (
              a.itens.map((it, idx) => (
                <div className="item" key={idx}>
                  <div className="nm">
                    <div className="t">{it.nome}</div>
                    <span
                      className={"p" + (it.editado ? " edit" : "")}
                      onClick={() => editarPreco(a.id, idx)}
                    >
                      {brl(it.preco)}
                      <span className="pen">
                        <Pencil size={13} animateOnHover animateOnTap animation="default" />
                      </span>
                    </span>
                  </div>
                  <div className="stepper">
                    <button onClick={() => alterarQtd(a.id, idx, -1)} aria-label="menos">
                      <Minus size={16} animateOnHover animateOnTap animation="default" />
                    </button>
                    <span className="q">{it.quantidade}</span>
                    <button onClick={() => alterarQtd(a.id, idx, 1)} aria-label="mais">
                      <CirclePlus size={16} animateOnHover animateOnTap animation="default" />
                    </button>
                  </div>
                  <span className="sub" onClick={() => editarPreco(a.id, idx)}>
                    {brl(it.preco * it.quantidade)}
                  </span>
                  <button className="del" onClick={() => removerItem(a.id, idx)} aria-label="remover">
                    <X size={16} animateOnHover animateOnTap animation="default" />
                  </button>
                </div>
              ))
            )}

            <AnimateIcon asChild animateOnHover animateOnTap animation="default">
              <button className="btn add-item" onClick={() => setModalAlvo(a.id)}>
                <CirclePlus size={18} />
                Adicionar item
              </button>
            </AnimateIcon>

            <div className="amb-foot">
              <span className="lbl">Subtotal</span>
              <span className="val">{brl(totalAmbiente(a))}</span>
            </div>
          </div>
        ))}

        <AnimateIcon asChild animateOnHover animateOnTap animation="default">
          <button className="btn add-amb" onClick={addAmbiente}>
            <CirclePlus size={18} />
            Adicionar ambiente
          </button>
        </AnimateIcon>

        <div className="field" style={{ marginTop: 14 }}>
          <label>Observações</label>
          <textarea
            placeholder="Condições, prazos, garantia…"
            value={obs}
            onChange={(e) => setObs(e.target.value)}
          />
        </div>

        <p className="hint">
          Os itens ficam salvos no <b>banco compartilhado</b>. Toque no preço para ajustar o valor.
        </p>
      </div>

      <div className="bar">
        <div className="inner">
          <div className="row1">
            <div className="tot">
              <div className="l">Total geral</div>
              <div className="v">{brl(total)}</div>
            </div>
          </div>
          <div className="actions">
            <button className="pdf" onClick={baixarPdf} disabled={total <= 0}>
              <FileText size={20} animateOnHover animateOnTap animation="default" />
              Gerar PDF
            </button>
            <button className="wpp" onClick={enviarWpp} disabled={total <= 0}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 018.413 3.488 11.82 11.82 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.82 9.82 0 001.511 5.26l-.999 3.648 3.736-.979a9.903 9.903 0 00.74.372zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.372-.025-.521-.074-.148-.669-1.611-.916-2.206-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
              </svg>
              WhatsApp
            </button>
          </div>
        </div>
      </div>

      {modalAlvo && (
        <ItemModal
          produtos={produtos}
          online={online}
          superadmin={auth.superadmin}
          ambiente={ambientes.find((a) => a.id === modalAlvo) ?? null}
          onClose={() => setModalAlvo(null)}
          onPick={escolherProduto}
        />
      )}

      {acessosAberto && (
        <AccessPanel meuUid={auth.user?.uid ?? null} onClose={() => setAcessosAberto(false)} />
      )}
    </>
  );
}
