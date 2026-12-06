import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { Ambiente } from "./types";
import { brl, semAcento, subtotalItem, totalAmbiente, totalGeral } from "./format";
import { LOGO } from "./logo";

interface DadosOS {
  titulo: string;
  cliente: string;
  obs: string;
}

function nomeArquivo(titulo: string): string {
  const slug =
    semAcento(titulo).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) ||
    "ordem-de-servico";
  return "OS-" + slug + ".pdf";
}

export function gerarPDF(ambientes: Ambiente[], dados: DadosOS): { doc: jsPDF; nome: string } {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 40;

  const titulo = dados.titulo.trim() || "Ordem de Serviço";
  const cliente = dados.cliente.trim();
  const obs = dados.obs.trim();
  const dataStr = new Date().toLocaleDateString("pt-BR");

  doc.setFillColor(14, 22, 38);
  doc.rect(0, 0, W, 90, "F");
  if (LOGO) {
    try { doc.addImage(LOGO, "JPEG", M, 22, 46, 46); } catch (e) { /* ignore */ }
  }
  doc.setTextColor(210, 173, 102);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("GET QUALITY", M + 58, 44);
  doc.setTextColor(200, 215, 225);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Ordem de Serviço  •  " + dataStr, M + 58, 62);

  const g = doc as unknown as { setGState?: Function; GState?: any };
  if (LOGO && g.setGState && g.GState) {
    try {
      g.setGState(new g.GState({ opacity: 0.05 }));
      const wm = 330;
      doc.addImage(LOGO, "JPEG", (W - wm) / 2, (H - wm) / 2, wm, wm);
      g.setGState(new g.GState({ opacity: 1 }));
    } catch (e) { /* ignore */ }
  }

  let y = 118;
  doc.setTextColor(20, 20, 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(titulo, M, y);
  y += 18;
  doc.setFontSize(11);
  if (cliente) {
    doc.setFont("helvetica", "bolditalic");
    doc.text("Cliente: " + cliente, M, y);
    doc.setFont("helvetica", "normal");
    y += 16;
  }
  y += 4;

  ambientes.forEach((a) => {
    if (a.itens.length === 0) return;
    const body = a.itens.map((it) => [
      it.nome,
      String(it.quantidade),
      brl(it.preco),
      brl(subtotalItem(it))
    ]);
    autoTable(doc, {
      startY: y,
      head: [[(a.nome || "Ambiente").toUpperCase(), "Qtd", "Unit.", "Subtotal"]],
      body,
      foot: [["", "", "Subtotal", brl(totalAmbiente(a))]],
      theme: "grid",
      margin: { left: M, right: M },
      headStyles: { fillColor: [169, 131, 63], textColor: 255, fontStyle: "bold", halign: "left" },
      footStyles: { fillColor: [244, 238, 224], textColor: 30, fontStyle: "bold" },
      bodyStyles: { fontSize: 10 },
      columnStyles: {
        0: { cellWidth: "auto" },
        1: { cellWidth: 40, halign: "center" },
        2: { cellWidth: 75, halign: "right" },
        3: { cellWidth: 85, halign: "right" }
      }
    });
    y = (doc as any).lastAutoTable.finalY + 14;
  });

  doc.setDrawColor(169, 131, 63);
  doc.setLineWidth(1);
  doc.line(M, y, W - M, y);
  y += 24;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(150, 110, 45);
  doc.text("TOTAL GERAL", M, y);
  doc.text(brl(totalGeral(ambientes)), W - M, y, { align: "right" });
  y += 30;

  if (obs) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(20, 20, 20);
    doc.text("Observações", M, y);
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(60, 60, 60);
    doc.text(doc.splitTextToSize(obs, W - M * 2), M, y);
  }

  return { doc, nome: nomeArquivo(titulo) };
}

export function mensagemCurta(ambientes: Ambiente[], dados: DadosOS): string {
  const titulo = dados.titulo.trim() || "Ordem de Serviço";
  const cliente = dados.cliente.trim();
  const ola = cliente ? "Olá, " + cliente + "! " : "Olá! ";
  return ola + "Segue o orçamento *" + titulo + "*.\nTotal: " + brl(totalGeral(ambientes));
}
