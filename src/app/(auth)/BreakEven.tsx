'use client'

// Quadro BREAK EVEN: distribuição familiar do MÊS CORRENTE. Serginho e Eduardo são
// digitados; RNX vem automático (diferença dos 2 últimos meses). Soma os três = total;
// distribui um PERCENTUAL editável desse total (ex.: 50%), repartido em Eduardo 45%,
// Sérgio Filho 45% e Roseli 10%. Cada mês é salvo no banco (tabela break_even) — o mês
// novo começa em branco. Salva no botão Salvar (e também ao sair de um campo).

import { useState, useEffect } from 'react'
import { salvarBreakEven } from '@/app/actions/financeiro'
import { calcularBreakEven } from '@/lib/financeiro/breakEven'

const brl = (n: number) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
// só o número, com milhar (o "R$" fica fixo antes do campo).
const num = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function toNum(s: string): number {
  const c = (s ?? '').trim().replace(/\s/g, '')
  if (!c) return 0
  const norm = c.includes(',') ? c.replace(/\./g, '').replace(',', '.') : c
  const n = parseFloat(norm)
  return isFinite(n) ? n : 0
}
// número salvo → texto editável já com milhar (vazio se 0).
const paraTexto = (n: number) => (n && n !== 0 ? num(n) : '')
// percentual salvo (0,5) → texto do campo em % (ex.: "50"); e de volta.
const pctParaTexto = (p: number) => (p * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const pctToNum = (s: string) => toNum(s) / 100

type Props = { ano: number; mes: number; rnx: number; serginho: number; eduardo: number; percentual: number }

export default function BreakEven({ ano, mes, rnx, serginho: serginhoSalvo, eduardo: eduardoSalvo, percentual: percentualSalvo }: Props) {
  const [serginho, setSerginho] = useState(paraTexto(serginhoSalvo))
  const [eduardo, setEduardo] = useState(paraTexto(eduardoSalvo))
  const [percentual, setPercentual] = useState(pctParaTexto(percentualSalvo))
  const [status, setStatus] = useState<'' | 'pendente' | 'salvando' | 'salvo' | 'erro'>('')
  const [gerandoPdf, setGerandoPdf] = useState(false)

  // Ao trocar de mês (props mudam), recarrega os valores daquele mês (em branco se novo).
  useEffect(() => {
    setSerginho(paraTexto(serginhoSalvo))
    setEduardo(paraTexto(eduardoSalvo))
    setPercentual(pctParaTexto(percentualSalvo))
    setStatus('')
  }, [ano, mes, serginhoSalvo, eduardoSalvo, percentualSalvo])

  async function salvar() {
    setStatus('salvando')
    const r = await salvarBreakEven(ano, mes, toNum(serginho), toNum(eduardo), rnx, pctToNum(percentual))
    setStatus(r.ok ? 'salvo' : 'erro')
  }

  // Ao editar: guarda o texto cru e marca "pendente".
  function editar(set: (v: string) => void, v: string) {
    set(v)
    setStatus('pendente')
  }
  // Ao sair do campo: reformata bonito e salva.
  function sairCampo(valor: string, set: (v: string) => void, fmt: (n: number) => string, toN: (s: string) => number) {
    set(fmt(toN(valor)))
    salvar()
  }

  const c = calcularBreakEven({ serginho: toNum(serginho), eduardo: toNum(eduardo), rnx, percentual: pctToNum(percentual) })
  const pctLabel = pctParaTexto(pctToNum(percentual))
  const nomeMes = new Date(ano, mes - 1).toLocaleDateString('pt-BR', { month: 'long' })

  // Linha com rótulo à esquerda e campo (R$ + input) à direita, tudo na mesma linha.
  const campo = (label: string, valor: string, set: (v: string) => void) => (
    <div className="flex items-center justify-between gap-2">
      <label className="text-xs text-gray-600 shrink-0">{label}</label>
      <div className="flex items-center gap-1 flex-1 min-w-0 border border-gray-300 rounded px-2 py-1 focus-within:ring-2 focus-within:ring-purple-200 focus-within:border-purple-300">
        <span className="text-xs text-gray-400 shrink-0">R$</span>
        <input
          type="text" inputMode="decimal" value={valor}
          onChange={e => editar(set, e.target.value)}
          onBlur={() => sairCampo(valor, set, paraTexto, toNum)}
          placeholder="0,00"
          className="w-full min-w-0 text-sm text-right text-gray-800 bg-transparent outline-none"
        />
      </div>
    </div>
  )

  const pessoa = (nome: string, pct: string, valor: number, tom: 'roxo' | 'rosa') => (
    <div className={`flex items-center justify-between rounded-md px-2.5 py-2 ${tom === 'roxo' ? 'bg-purple-50' : 'bg-pink-50'}`}>
      <span className={`text-xs font-semibold ${tom === 'roxo' ? 'text-purple-700' : 'text-pink-700'}`}>
        {nome} <span className={tom === 'roxo' ? 'text-purple-400' : 'text-pink-400'}>{pct}</span>
      </span>
      <span className={`text-sm font-bold ${tom === 'roxo' ? 'text-purple-700' : 'text-pink-700'}`}>{brl(valor)}</span>
    </div>
  )

  // Gera um PDF com a MESMA cara do card (roxo/rosa), com os valores atuais da tela.
  async function gerarPdf() {
    setGerandoPdf(true)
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
      doc.setFontSize(10); doc.setTextColor(237, 233, 254)
      doc.text(`${nomeMes}/${ano}`.replace(/^./, s => s.toUpperCase()), xR, y + 40, { align: 'right' })
      y += 54

      // Moldura do corpo
      const corpoTop = y
      const linha = (label: string, valor: string, opt: { bold?: boolean; cinza?: boolean } = {}) => {
        y += 22
        doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...CINZA)
        doc.text(label, xL, y)
        doc.setFont('helvetica', opt.bold ? 'bold' : 'normal')
        doc.setTextColor(...(opt.cinza ? CINZA : ESCURO))
        doc.text(valor, xR, y, { align: 'right' })
      }
      const divisoria = () => { y += 12; doc.setDrawColor(229, 231, 235); doc.setLineWidth(0.6); doc.line(xL, y, xR, y) }

      y += 6
      linha('Itaú Serginho', brl(toNum(serginho)))
      linha('Itaú Eduardo', brl(toNum(eduardo)))
      linha('RNX (auto)', brl(rnx))
      divisoria()
      linha('Total rendido', brl(c.total), { bold: true })
      linha('% a distribuir', `${pctLabel}%`)
      linha(`${pctLabel}% a distribuir`, brl(c.distribuir), { bold: true })
      y += 16

      // Caixas das 3 pessoas
      const caixa = (nome: string, pct: string, valor: number, cor: [number, number, number], bg: [number, number, number]) => {
        const h = 30
        doc.setFillColor(...bg); doc.roundedRect(x0, y, cardW, h, 5, 5, 'F')
        doc.setTextColor(...cor); doc.setFont('helvetica', 'bold'); doc.setFontSize(10)
        doc.text(`${nome}  ${pct}`, xL, y + 19)
        doc.setFontSize(11); doc.text(brl(valor), xR, y + 19, { align: 'right' })
        y += h + 8
      }
      caixa('Eduardo', '45%', c.eduardo, ROXO, ROXO_BG)
      caixa('Sérgio Filho', '45%', c.sergioFilho, ROXO, ROXO_BG)
      caixa('Roseli', '10%', c.roseli, ROSA, ROSA_BG)

      // Borda do corpo
      doc.setDrawColor(226, 232, 240); doc.setLineWidth(1)
      doc.roundedRect(x0, corpoTop, cardW, y - corpoTop - 2, 6, 6, 'S')

      // Rodapé
      const agora = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...CINZA)
      doc.text('Gestão de Empresas — Break Even', x0, y + 16)
      doc.text(`Gerado em ${agora}`, xR, y + 16, { align: 'right' })

      doc.save(`break-even-${String(mes).padStart(2, '0')}-${ano}.pdf`)
    } finally {
      setGerandoPdf(false)
    }
  }

  return (
    <>
      <p className="text-[10px] text-gray-400 capitalize text-right mb-2">{nomeMes}/{ano}</p>

      <div className="space-y-2">
        {campo('Itaú Serginho', serginho, setSerginho)}
        {campo('Itaú Eduardo', eduardo, setEduardo)}
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs text-gray-600 shrink-0">RNX <span className="text-purple-500">(auto)</span></label>
          <div className="flex items-center gap-1 flex-1 min-w-0 bg-gray-50 border border-gray-200 rounded px-2 py-1">
            <span className="text-xs text-gray-400 shrink-0">R$</span>
            <span className="w-full text-sm text-right font-semibold text-gray-700 truncate">{num(rnx)}</span>
          </div>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-gray-100 space-y-1.5 text-sm">
        <div className="flex justify-between items-baseline text-gray-500">
          <span className="text-xs">Total rendido</span><span className="font-semibold text-gray-800">{brl(c.total)}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs text-gray-600 shrink-0">% a distribuir</label>
          <div className="flex items-center gap-1 w-24 border border-gray-300 rounded px-2 py-1 focus-within:ring-2 focus-within:ring-purple-200 focus-within:border-purple-300">
            <input
              type="text" inputMode="decimal" value={percentual}
              onChange={e => editar(setPercentual, e.target.value)}
              onBlur={() => sairCampo(percentual, setPercentual, pctParaTexto, pctToNum)}
              placeholder="50"
              className="w-full min-w-0 text-sm text-right text-gray-800 bg-transparent outline-none"
            />
            <span className="text-xs text-gray-400 shrink-0">%</span>
          </div>
        </div>
        <div className="flex justify-between items-baseline text-gray-500">
          <span className="text-xs">{pctLabel}% a distribuir</span><span className="font-semibold text-gray-800">{brl(c.distribuir)}</span>
        </div>
      </div>

      <div className="mt-3 space-y-1.5">
        {pessoa('Eduardo', '45%', c.eduardo, 'roxo')}
        {pessoa('Sérgio Filho', '45%', c.sergioFilho, 'roxo')}
        {pessoa('Roseli', '10%', c.roseli, 'rosa')}
      </div>

      <button
        onClick={salvar}
        disabled={status === 'salvando'}
        className={`w-full mt-3 px-3 py-2 rounded-md text-sm font-semibold transition-colors disabled:opacity-60 ${
          status === 'pendente'
            ? 'bg-purple-600 text-white hover:bg-purple-700'
            : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
        }`}
      >
        {status === 'salvando' ? 'Salvando…' : status === 'salvo' ? '✓ Salvo' : '💾 Salvar'}
      </button>
      <p className="text-[10px] mt-1 h-3 text-right">
        {status === 'pendente' && <span className="text-purple-500">alterações não salvas</span>}
        {status === 'erro' && <span className="text-red-500">erro ao salvar — tente de novo</span>}
      </p>

      {/* Exportar o mês atual em PDF (mesma cara do card) — enviar à família */}
      <button
        onClick={gerarPdf}
        disabled={gerandoPdf}
        className="mt-1 flex items-center justify-center gap-1 w-full px-3 py-2 rounded-md text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors disabled:opacity-60"
      >
        {gerandoPdf ? 'Gerando…' : '📄 Exportar PDF'}
      </button>

      {/* Exportar histórico (todos os meses) para Excel — enviar à contabilidade */}
      <a
        href="/api/break-even/export"
        className="mt-2 flex items-center justify-center gap-1 w-full px-3 py-2 rounded-md text-sm font-semibold bg-green-600 text-white hover:bg-green-700 transition-colors"
      >
        📥 Exportar Excel
      </a>
    </>
  )
}
