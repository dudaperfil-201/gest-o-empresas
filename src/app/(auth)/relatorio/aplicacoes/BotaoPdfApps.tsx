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

      // ----- Gráfico de evolução do patrimônio (linha + área, vetorial) -----
      const ev = dados.evolucao
      if (ev.length >= 2) {
        const compact = (n: number) => {
          const a = Math.abs(n)
          if (a >= 1e9) return 'R$ ' + (n / 1e9).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' bi'
          if (a >= 1e6) return 'R$ ' + (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi'
          if (a >= 1e3) return 'R$ ' + Math.round(n / 1e3).toLocaleString('pt-BR') + ' mil'
          return 'R$ ' + Math.round(n).toLocaleString('pt-BR')
        }
        const alturaBloco = 180
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let gy = (doc as any).lastAutoTable.finalY + 26
        if (gy + alturaBloco > doc.internal.pageSize.getHeight() - 50) { doc.addPage(); gy = 50 }
        doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(17, 24, 39)
        doc.text('Evolução do patrimônio', margem, gy)
        gy += 14

        const plotX = margem + 56
        const plotTop = gy
        const plotH = 118
        const baseline = plotTop + plotH
        const plotRight = larg - margem - 8
        const plotW = plotRight - plotX
        const maxV = (Math.max(...ev.map(p => p.total)) || 1) * 1.12
        const px = (i: number) => ev.length === 1 ? plotX + plotW / 2 : plotX + (plotW * i) / (ev.length - 1)
        const py = (v: number) => baseline - plotH * (v / maxV)

        // Grades horizontais + rótulos no eixo Y
        doc.setFontSize(7); doc.setTextColor(...CINZA); doc.setDrawColor(229, 231, 235); doc.setLineWidth(0.5)
        for (let g = 0; g <= 4; g++) {
          const yy = baseline - (plotH * g) / 4
          doc.line(plotX, yy, plotRight, yy)
          doc.text(compact((maxV * g) / 4), plotX - 6, yy + 2, { align: 'right' })
        }
        // Área sob a linha (verde claro), por trapézios
        doc.setFillColor(220, 252, 231)
        for (let i = 0; i < ev.length - 1; i++) {
          const x1 = px(i), y1 = py(ev[i].total), x2 = px(i + 1), y2 = py(ev[i + 1].total)
          doc.triangle(x1, baseline, x1, y1, x2, y2, 'F')
          doc.triangle(x1, baseline, x2, y2, x2, baseline, 'F')
        }
        // Linha
        doc.setDrawColor(22, 128, 61); doc.setLineWidth(1.5)
        for (let i = 0; i < ev.length - 1; i++) doc.line(px(i), py(ev[i].total), px(i + 1), py(ev[i + 1].total))
        // Marcadores + rótulos do eixo X: INICIAL do mês (J F M…) + ano sob cada janeiro
        // (mês parcial = bolinha vazada). Com muitos meses, só 1º/último levam marcador.
        const INIC = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
        const muitos = ev.length > 18
        for (let i = 0; i < ev.length; i++) {
          const X = px(i), Y = py(ev[i].total)
          if (!muitos || i === 0 || i === ev.length - 1) {
            doc.setDrawColor(22, 128, 61); doc.setLineWidth(1)
            if (ev[i].parcial) doc.setFillColor(255, 255, 255); else doc.setFillColor(22, 128, 61)
            doc.circle(X, Y, 2.2, 'FD')
          }
          doc.setTextColor(...CINZA); doc.setFontSize(7)
          doc.text(INIC[ev[i].mes - 1], X, baseline + 11, { align: 'center' })
          if (ev[i].mes === 1 || i === 0) {
            doc.setFontSize(6); doc.setTextColor(148, 163, 184)
            doc.text(`'${String(ev[i].ano).slice(2)}`, X, baseline + 20, { align: 'center' })
          }
        }
        // Rótulo do último ponto
        const ult = ev[ev.length - 1]
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(22, 128, 61)
        doc.text(compact(ult.total), px(ev.length - 1), py(ult.total) - 6, { align: 'right' })
        doc.setFont('helvetica', 'normal')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(doc as any).lastAutoTable.finalY = baseline + 22
      }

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
