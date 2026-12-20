'use client'

import { useState } from 'react'

// Gera e baixa, em 1 clique, o PDF do Break Even do mês com a MESMA cara do card
// (cabeçalho roxo, Itaú Serginho/Eduardo, RNX, total, % a distribuir e as 3 caixas
// Eduardo/Sérgio Filho/Roseli). jsPDF importado dinamicamente só ao clicar.

const brl = (n: number) => 'R$ ' + (n ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

type Props = {
  ano: number
  mes: number
  serginho: number
  eduardo: number
  rnx: number
  total: number
  percentual: number // fração (ex.: 0,5)
  distribuir: number
  pEduardo: number
  pSergioFilho: number
  pRoseli: number
  className?: string
}

export default function BotaoPdfBreakEven(p: Props) {
  const [gerando, setGerando] = useState(false)

  async function gerar() {
    setGerando(true)
    try {
      const { jsPDF } = await import('jspdf')
      const doc = new jsPDF({ unit: 'pt', format: 'a4' })
      const larg = doc.internal.pageSize.getWidth()
      const ROXO: [number, number, number] = [109, 40, 217]
      const ROXO_BG: [number, number, number] = [245, 243, 255]
      const ROSA: [number, number, number] = [190, 24, 93]
      const ROSA_BG: [number, number, number] = [253, 242, 248]
      const CINZA: [number, number, number] = [107, 114, 128]
      const ESCURO: [number, number, number] = [31, 41, 55]

      const pctLabel = (p.percentual * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })
      const nomeMes = new Date(p.ano, p.mes - 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

      const cardW = 380
      const x0 = (larg - cardW) / 2
      const xL = x0 + 18, xR = x0 + cardW - 18
      let y = 70

      // Cabeçalho roxo
      doc.setFillColor(...ROXO); doc.roundedRect(x0, y, cardW, 54, 6, 6, 'F')
      doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(16)
      doc.text('Break Even', xL, y + 24)
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10)
      doc.text('Distribuição familiar', xL, y + 40)
      doc.setTextColor(237, 233, 254)
      doc.text(nomeMes.replace(/^./, s => s.toUpperCase()), xR, y + 40, { align: 'right' })
      y += 54

      const corpoTop = y
      const linha = (label: string, valor: string, opt: { bold?: boolean } = {}) => {
        y += 22
        doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...CINZA)
        doc.text(label, xL, y)
        doc.setFont('helvetica', opt.bold ? 'bold' : 'normal'); doc.setTextColor(...ESCURO)
        doc.text(valor, xR, y, { align: 'right' })
      }
      const divisoria = () => { y += 12; doc.setDrawColor(229, 231, 235); doc.setLineWidth(0.6); doc.line(xL, y, xR, y) }

      y += 6
      linha('Itaú Serginho', brl(p.serginho))
      linha('Itaú Eduardo', brl(p.eduardo))
      linha('RNX (auto)', brl(p.rnx))
      divisoria()
      linha('Total rendido', brl(p.total), { bold: true })
      linha('% a distribuir', `${pctLabel}%`)
      linha(`${pctLabel}% a distribuir`, brl(p.distribuir), { bold: true })
      y += 16

      const caixa = (nome: string, pct: string, valor: number, cor: [number, number, number], bg: [number, number, number]) => {
        const h = 30
        doc.setFillColor(...bg); doc.roundedRect(x0, y, cardW, h, 5, 5, 'F')
        doc.setTextColor(...cor); doc.setFont('helvetica', 'bold'); doc.setFontSize(10)
        doc.text(`${nome}  ${pct}`, xL, y + 19)
        doc.setFontSize(11); doc.text(brl(valor), xR, y + 19, { align: 'right' })
        y += h + 8
      }
      caixa('Eduardo', '45%', p.pEduardo, ROXO, ROXO_BG)
      caixa('Sérgio Filho', '45%', p.pSergioFilho, ROXO, ROXO_BG)
      caixa('Roseli', '10%', p.pRoseli, ROSA, ROSA_BG)

      doc.setDrawColor(226, 232, 240); doc.setLineWidth(1)
      doc.roundedRect(x0, corpoTop, cardW, y - corpoTop - 2, 6, 6, 'S')

      const agora = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...CINZA)
      doc.text('Gestão de Empresas — Break Even', x0, y + 16)
      doc.text(`Gerado em ${agora}`, xR, y + 16, { align: 'right' })

      doc.save(`break-even-${String(p.mes).padStart(2, '0')}-${p.ano}.pdf`)
    } finally {
      setGerando(false)
    }
  }

  return (
    <button
      onClick={gerar}
      disabled={gerando}
      className={p.className ?? 'bg-rose-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-rose-700 transition-colors disabled:opacity-60'}
    >
      {gerando ? 'Gerando…' : '📄 Exportar PDF'}
    </button>
  )
}
