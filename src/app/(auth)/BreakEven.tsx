'use client'

// Quadro BREAK EVEN: distribuição de lucros do MÊS CORRENTE. Serginho e Eduardo são
// digitados; RNX vem automático (diferença dos 2 últimos meses). Calcula `percentual` ÷ 3.
// O percentual é POR MÊS: mês novo nasce em 50% (regra atual); meses já salvos mantêm o seu
// (10% nos antigos). Cada mês é salvo no banco (tabela break_even) — o mês novo começa em
// branco e os anteriores ficam guardados. Salva no botão Salvar (e também ao sair do campo).

import { useState, useEffect } from 'react'
import { salvarBreakEven } from '@/app/actions/financeiro'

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

type Props = { ano: number; mes: number; rnxRendimento: number; serginho: number; eduardo: number; percentual: number }

export default function BreakEven({ ano, mes, rnxRendimento, serginho: serginhoSalvo, eduardo: eduardoSalvo, percentual }: Props) {
  const [serginho, setSerginho] = useState(paraTexto(serginhoSalvo))
  const [eduardo, setEduardo] = useState(paraTexto(eduardoSalvo))
  const [status, setStatus] = useState<'' | 'pendente' | 'salvando' | 'salvo' | 'erro'>('')

  // Ao trocar de mês (props mudam), recarrega os valores daquele mês (em branco se novo).
  useEffect(() => {
    setSerginho(paraTexto(serginhoSalvo))
    setEduardo(paraTexto(eduardoSalvo))
    setStatus('')
  }, [ano, mes, serginhoSalvo, eduardoSalvo])

  async function salvar() {
    setStatus('salvando')
    const r = await salvarBreakEven(ano, mes, toNum(serginho), toNum(eduardo), rnxRendimento, percentual)
    setStatus(r.ok ? 'salvo' : 'erro')
  }

  // Ao editar: guarda o texto cru e marca "pendente".
  function editar(set: (v: string) => void, v: string) {
    set(v)
    setStatus('pendente')
  }
  // Ao sair do campo: reformata bonito (com milhar) e salva.
  function sairCampo(valor: string, set: (v: string) => void) {
    set(paraTexto(toNum(valor)))
    salvar()
  }

  const total = toNum(serginho) + toNum(eduardo) + rnxRendimento
  const dezPct = total * percentual
  const porPessoa = dezPct / 3
  const pctLabel = (percentual * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%'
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
          onBlur={() => sairCampo(valor, set)}
          placeholder="0,00"
          className="w-full min-w-0 text-sm text-right text-gray-800 bg-transparent outline-none"
        />
      </div>
    </div>
  )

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
            <span className="w-full text-sm text-right font-semibold text-gray-700 truncate">{num(rnxRendimento)}</span>
          </div>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-gray-100 space-y-1.5 text-sm">
        <div className="flex justify-between items-baseline text-gray-500">
          <span className="text-xs">Total rendido</span><span className="font-semibold text-gray-800">{brl(total)}</span>
        </div>
        <div className="flex justify-between items-baseline text-gray-500">
          <span className="text-xs">{pctLabel}</span><span className="font-semibold text-gray-800">{brl(dezPct)}</span>
        </div>
        <div className="flex justify-between items-center bg-purple-50 rounded-md px-2.5 py-2 mt-1.5">
          <span className="text-xs font-semibold text-purple-700">Cada um (÷3)</span>
          <span className="text-base font-bold text-purple-700">{brl(porPessoa)}</span>
        </div>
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

      {/* Exportar histórico (todos os meses) para Excel — enviar à contabilidade */}
      <a
        href="/api/break-even/export"
        className="mt-1 flex items-center justify-center gap-1 w-full px-3 py-2 rounded-md text-sm font-semibold bg-green-600 text-white hover:bg-green-700 transition-colors"
      >
        📥 Exportar Excel
      </a>
    </>
  )
}
