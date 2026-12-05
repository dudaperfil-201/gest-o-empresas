'use client'

import { useState } from 'react'
import type { RelatorioApps, CarteiraRel } from '@/lib/financeiro/relatorioApps'

// Gera e baixa o PDF do relatório de aplicações em 1 clique (jsPDF + autotable,
// importados dinamicamente só quando clica, pra não pesar o bundle inicial).

const brl = (n: number) => 'R$ ' + (n ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const usd = (n: number) => 'US$ ' + (n ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const pct1 = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
// ASCII puro: a fonte padrão do jsPDF não tem emoji, ▲▼ nem o sinal − (U+2212).
const varTxt = (c: { variacaoPct: number | null; subiu: boolean }) =>
  c.variacaoPct == null ? '-' : `${c.subiu ? '+' : '-'}${pct1(Math.abs(c.variacaoPct))}%`

export default function BotaoPdfApps({ dados }: { dados: RelatorioApps }) {
  const [gerando, setGerando] = useState(false)

  async function gerar() {
    setGerando(true)
    try {
      const { jsPDF } = await import('jspdf')
      const autoTable = (await import('jspdf-autotable')).default

      const doc = new jsPDF({ unit: 'pt', format: 'a4' })
      const larg = doc.internal.pageSize.getWidth()
      const margem = 40
      const VERDE: [number, number, number] = [22, 128, 61]
      const CINZA: [number, number, number] = [107, 114, 128]

      // Cabeçalho
      doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(17, 24, 39)
      doc.text('Relatório de Aplicações Financeiras', margem, 46)
      doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(...VERDE)
      doc.text(dados.mesAno, margem, 64)
      doc.setFontSize(8); doc.setTextColor(...CINZA)
      doc.text(`Gerado em ${dados.geradoEm}`, larg - margem, 46, { align: 'right' })
      if (dados.parcial) {
        doc.setTextColor(161, 98, 7)
        doc.text(`Mês parcial — ${dados.nPendentes} carteira(s) incompleta(s)`, larg - margem, 60, { align: 'right' })
      }

      // Patrimônio total + Brasil × Internacional + câmbio
      doc.setFillColor(...VERDE); doc.rect(margem, 78, larg - margem * 2, 34, 'F')
      doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(10)
      doc.text('PATRIMÔNIO TOTAL', margem + 12, 99)
      doc.setFontSize(14); doc.text(brl(dados.totalGeral), larg - margem - 12, 100, { align: 'right' })

      const linhaResumo: string[] = [
        `Brasil: ${brl(dados.totalBrasil)} (${pct1(dados.pctBrasil)}%)`,
        `Internacional: ${brl(dados.totalIntl)} (${pct1(dados.pctIntl)}%)`,
      ]
      if (dados.totalAnterior != null && dados.variacaoPct != null)
        linhaResumo.push(`${dados.mesAnteriorAbrev}: ${brl(dados.totalAnterior)} (${dados.subiu ? '+' : '-'}${pct1(Math.abs(dados.variacaoPct))}%)`)
      doc.setTextColor(55, 65, 81); doc.setFont('helvetica', 'normal'); doc.setFontSize(9)
      doc.text(linhaResumo.join('     •     '), margem, 128)
      if (dados.cambioDolar || dados.cambioEuro) {
        const cb: string[] = []
        if (dados.cambioDolar) cb.push(`US$ 1 = R$ ${dados.cambioDolar.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`)
        if (dados.cambioEuro) cb.push(`€ 1 = R$ ${dados.cambioEuro.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`)
        doc.setTextColor(...CINZA); doc.text('Câmbio do mês:  ' + cb.join('   ·   '), margem, 142)
      }

      // Tabela-resumo: todas as carteiras
      const todas = [...dados.brasil, ...dados.internacional]
      autoTable(doc, {
        startY: 154,
        head: [['Carteira', 'Local', 'Saldo (R$)', '% total', 'Variação']],
        body: todas.map(c => [
          c.nome,
          c.tipo === 'brasil' ? 'Brasil' : 'Internacional',
          c.temMes ? brl(c.saldo) : 'Aguardando',
          c.temMes && dados.totalGeral > 0 ? `${pct1((c.saldo / dados.totalGeral) * 100)}%` : '—',
          varTxt(c),
        ]),
        theme: 'striped',
        headStyles: { fillColor: [31, 41, 55], fontSize: 9 },
        bodyStyles: { fontSize: 9 },
        columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
        margin: { left: margem, right: margem },
      })

      // Detalhe por carteira (Brasil, depois Internacional)
      const secao = (titulo: string, lista: CarteiraRel[]) => {
        if (lista.length === 0) return
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let y = (doc as any).lastAutoTable.finalY + 24
        if (y > doc.internal.pageSize.getHeight() - 80) { doc.addPage(); y = 50 }
        doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(17, 24, 39)
        doc.text(titulo, margem, y)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(doc as any).lastAutoTable.finalY = y + 4

        for (const c of lista) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const body: any[] = []
          for (const inst of c.instituicoes) {
            if (inst.pendente) {
              body.push([{ content: `${inst.banco} — aguardando extrato`, colSpan: 3, styles: { fontStyle: 'italic', textColor: [220, 38, 38] } }])
              continue
            }
            body.push([{ content: `${inst.banco}`, styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } },
                       { content: brl(inst.subtotal), styles: { fontStyle: 'bold', fillColor: [243, 244, 246], halign: 'right' } },
                       { content: '', styles: { fillColor: [243, 244, 246] } }])
            for (const a of inst.ativos) {
              const orig = a.moeda === 'US$' && a.valorMoeda ? usd(a.valorMoeda) : a.moeda === '€' && a.valorMoeda ? `EUR ${a.valorMoeda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : ''
              const v = a.variacaoPct != null ? `${a.variacaoPct >= 0 ? '+' : '-'}${pct1(Math.abs(a.variacaoPct))}%` : ''
              body.push([`   ${a.nome}${orig ? `  (${orig})` : ''}`, { content: brl(a.valor), styles: { halign: 'right' } }, { content: v, styles: { halign: 'right' } }])
            }
          }
          const sub = c.temMes
            ? `${brl(c.saldo)}${c.saldoUsd ? `  (${usd(c.saldoUsd)})` : ''}${c.variacaoPct != null ? `   ${varTxt(c)}` : ''}`
            : 'Aguardando extrato'
          autoTable(doc, {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            startY: (doc as any).lastAutoTable.finalY + 10,
            head: [[{ content: c.nome, styles: { halign: 'left' } }, { content: sub, colSpan: 2, styles: { halign: 'right' } }]],
            body: body.length ? body : [[{ content: 'Sem lançamentos no mês', colSpan: 3, styles: { textColor: CINZA, fontStyle: 'italic' } }]],
            theme: 'grid',
            headStyles: { fillColor: c.tipo === 'brasil' ? [37, 99, 235] : [13, 148, 136], fontSize: 9 },
            bodyStyles: { fontSize: 8 },
            columnStyles: { 0: { cellWidth: 300 }, 1: { halign: 'right' }, 2: { halign: 'right' } },
            margin: { left: margem, right: margem },
          })
        }
      }
      secao('Brasil', dados.brasil)
      secao('Internacional', dados.internacional)

      // Rodapé com numeração
      const n = doc.getNumberOfPages()
      for (let p = 1; p <= n; p++) {
        doc.setPage(p); doc.setFontSize(8); doc.setTextColor(...CINZA)
        doc.text(`Gestão de Empresas — Aplicações Financeiras · ${dados.mesAno}`, margem, doc.internal.pageSize.getHeight() - 20)
        doc.text(`${p}/${n}`, larg - margem, doc.internal.pageSize.getHeight() - 20, { align: 'right' })
      }

      const mm = String(dados.navMeses[dados.i].mes).padStart(2, '0')
      doc.save(`aplicacoes-${mm}-${dados.navMeses[dados.i].ano}.pdf`)
    } finally {
      setGerando(false)
    }
  }

  return (
    <button onClick={gerar} disabled={gerando}
      className="bg-rose-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-rose-700 transition-colors disabled:opacity-60">
      {gerando ? 'Gerando…' : '📄 Exportar PDF'}
    </button>
  )
}
