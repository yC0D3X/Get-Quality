// Geração do PDF (jsPDF + autotable) e envio pelo WhatsApp.

import { state, $, brl, semAcento, subtotalItem, totalAmbiente, totalGeral } from "./store.js";

function nomeArquivo(titulo){
  const slug = semAcento(titulo).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "ordem-de-servico";
  return "OS-" + slug + ".pdf";
}

function gerarPDF(){
  const jsPDF = window.jspdf.jsPDF;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 40;
  const LOGO = (document.querySelector("header.app img.logo") || {}).src || "";

  const titulo = ($("osTitulo").value || "").trim() || "Ordem de Serviço";
  const cliente = ($("osCliente").value || "").trim();
  const obs = ($("osObs").value || "").trim();
  const dataStr = new Date().toLocaleDateString("pt-BR");

  doc.setFillColor(14, 22, 38); doc.rect(0, 0, W, 90, "F");
  if (LOGO) try { doc.addImage(LOGO, "JPEG", M, 22, 46, 46); } catch (e){}
  doc.setTextColor(210, 173, 102); doc.setFont("helvetica", "bold"); doc.setFontSize(20);
  doc.text("GET QUALITY", M + 58, 44);
  doc.setTextColor(200, 215, 225); doc.setFont("helvetica", "normal"); doc.setFontSize(10);
  doc.text("Ordem de Serviço  •  " + dataStr, M + 58, 62);

  // Marca d'água (logo ao fundo).
  if (LOGO && doc.setGState && doc.GState){
    try {
      doc.setGState(new doc.GState({ opacity: 0.05 }));
      const wm = 330;
      doc.addImage(LOGO, "JPEG", (W - wm) / 2, (H - wm) / 2, wm, wm);
      doc.setGState(new doc.GState({ opacity: 1 }));
    } catch (e){}
  }

  let y = 118;
  doc.setTextColor(20, 20, 20); doc.setFont("helvetica", "bold"); doc.setFontSize(14);
  doc.text(titulo, M, y); y += 18;
  doc.setFontSize(11);
  if (cliente){ doc.setFont("helvetica", "bolditalic"); doc.text("Cliente: " + cliente, M, y); doc.setFont("helvetica", "normal"); y += 16; }
  y += 4;

  state.ambientes.forEach(function(a){
    if (a.itens.length === 0) return;
    const body = a.itens.map(function(it){
      return [it.nome, String(it.quantidade), brl(it.preco), brl(subtotalItem(it))];
    });
    doc.autoTable({
      startY: y,
      head: [[(a.nome || "Ambiente").toUpperCase(), "Qtd", "Unit.", "Subtotal"]],
      body: body,
      foot: [["", "", "Subtotal", brl(totalAmbiente(a))]],
      theme: "grid",
      margin: { left: M, right: M },
      headStyles: { fillColor: [169, 131, 63], textColor: 255, fontStyle: "bold", halign: "left" },
      footStyles: { fillColor: [244, 238, 224], textColor: 30, fontStyle: "bold" },
      bodyStyles: { fontSize: 10 },
      columnStyles: { 0: { cellWidth: "auto" }, 1: { cellWidth: 40, halign: "center" }, 2: { cellWidth: 75, halign: "right" }, 3: { cellWidth: 85, halign: "right" } }
    });
    y = doc.lastAutoTable.finalY + 14;
  });

  doc.setDrawColor(169, 131, 63); doc.setLineWidth(1); doc.line(M, y, W - M, y);
  y += 24;
  doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor(150, 110, 45);
  doc.text("TOTAL GERAL", M, y);
  doc.text(brl(totalGeral()), W - M, y, { align: "right" });
  y += 30;

  if (obs){
    doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(20, 20, 20);
    doc.text("Observações", M, y); y += 16;
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(60, 60, 60);
    doc.text(doc.splitTextToSize(obs, W - M * 2), M, y);
  }

  return { doc: doc, nome: nomeArquivo(titulo) };
}

function mensagemCurta(){
  const titulo = ($("osTitulo").value || "").trim() || "Ordem de Serviço";
  const cliente = ($("osCliente").value || "").trim();
  const ola = cliente ? ("Olá, " + cliente + "! ") : "Olá! ";
  return ola + "Segue o orçamento *" + titulo + "*.\nTotal: " + brl(totalGeral());
}

export function iniciarPDF(){
  $("btnGerar").addEventListener("click", function(){
    if (totalGeral() <= 0) return;
    try { const r = gerarPDF(); r.doc.save(r.nome); }
    catch (e){ alert("Não consegui gerar o PDF. Verifique se há internet para carregar a biblioteca."); }
  });

  $("btnWpp").addEventListener("click", async function(){
    if (totalGeral() <= 0) return;
    const texto = mensagemCurta();
    let r, blob, file;
    try {
      r = gerarPDF();
      blob = r.doc.output("blob");
      file = new File([blob], r.nome, { type: "application/pdf" });
    } catch (e){
      alert("Não consegui gerar o PDF. Verifique a internet e tente de novo.");
      return;
    }

    if (navigator.canShare && navigator.canShare({ files: [file] })){
      try {
        await navigator.share({ files: [file], text: texto, title: "Orçamento Get Quality" });
        return;
      } catch (e){
        if (e && e.name === "AbortError") return;
      }
    }

    try { r.doc.save(r.nome); } catch (e){}
    window.open("https://wa.me/?text=" + encodeURIComponent(texto + "\n\n(PDF em anexo)"), "_blank");
  });
}
