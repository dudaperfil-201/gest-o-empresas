'use client'

import { Fragment, useState } from 'react'
import { useRouter } from 'next/navigation'
import { salvarCusto, removerCusto } from '@/app/actions/obras'
import { brlObra, type ObraCusto } from '@/lib/obras'

type Rascunho = { descricao: string; categoria: string; fornecedor: string; data: string; valor: string; pago: boolean }
const VAZIO: Rascunho = { descricao: '', categoria: '', fornecedor: '', data: '', valor: '', pago: false }

export default function CustosObra({ obraId, custos, orcamento }: { obraId: string; custos: ObraCusto[]; orcamento: number | null }) {
  const router = useRouter()
  const [editId, setEditId] = useState<string | null>(null)   // linha existente em edição
  const [novo, setNovo] = useState(false)                     // linha nova em edição
  const [d, setD] = useState<Rascunho>(VAZIO)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [statusDe, setStatusDe] = useState<ObraCusto | null>(null)  // custo com o modal de status aberto

  const total = custos.reduce((s, c) => s + (Number(c.valor) || 0), 0)
  const pago = custos.filter(c => c.pago).reduce((s, c) => s + (Number(c.valor) || 0), 0)
  const pendente = total - pago
  const saldo = orcamento != null ? orcamento - total : null
  const pct = orcamento && orcamento > 0 ? Math.min(100, (total / orcamento) * 100) : null
  const estourou = orcamento != null && total > orcamento

  function abrirEdicao(c: ObraCusto) {
    setEditId(c.id); setNovo(false); setErro(null)
    setD({
      descricao: c.descricao ?? '', categoria: c.categoria ?? '', fornecedor: c.fornecedor ?? '',
      data: c.data ?? '', valor: String(c.valor ?? ''), pago: !!c.pago,
    })
  }
  function abrirNovo() { setNovo(true); setEditId(null); setErro(null); setD(VAZIO) }
  function cancelar() { setNovo(false); setEditId(null); setErro(null); setD(VAZIO) }

  async function salvar() {
    if (!d.descricao.trim()) { setErro('Descreva o gasto.'); return }
    if (!d.valor.trim()) { setErro('Informe o valor.'); return }
    const fd = new FormData()
    fd.set('obra_id', obraId)
    if (editId) fd.set('id', editId)
    fd.set('descricao', d.descricao)
    fd.set('categoria', d.categoria)
    fd.set('fornecedor', d.fornecedor)
    fd.set('data', d.data)
    fd.set('valor', d.valor)
    if (d.pago) fd.set('pago', 'on')
    setSalvando(true); setErro(null)
    const r = await salvarCusto(fd)
    setSalvando(false)
    if (!r.ok) { setErro(r.erro); return }
    cancelar()
    router.refresh()
  }

  // Troca só o status pago/a pagar a partir do modal (reenvia os campos da linha).
  async function mudarPago(c: ObraCusto, pago: boolean) {
    const fd = new FormData()
    fd.set('obra_id', obraId)
    fd.set('id', c.id)
    fd.set('descricao', c.descricao ?? '')
    fd.set('categoria', c.categoria ?? '')
    fd.set('fornecedor', c.fornecedor ?? '')
    fd.set('data', c.data ?? '')
    fd.set('valor', String(c.valor ?? ''))
    if (pago) fd.set('pago', 'on')
    setSalvando(true)
    const r = await salvarCusto(fd)
    setSalvando(false)
    setStatusDe(null)
    if (!r.ok) { setErro(r.erro); return }
    router.refresh()
  }

  async function excluir(c: ObraCusto) {
    if (!confirm(`Excluir o gasto "${c.descricao}" (${brlObra(Number(c.valor))})?`)) return
    const r = await removerCusto(c.id, obraId)
    if (!r.ok) { alert(r.erro); return }
    router.refresh()
  }

  const inp = 'w-full border border-gray-300 rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400'
  const th = 'text-left font-medium text-gray-500 px-2.5 py-2 whitespace-nowrap'
  const td = 'px-2.5 py-2 align-top'

  // Linha de edição (reutilizada por "novo" e por "editar existente").
  const LinhaEdicao = (
    <tr className="bg-amber-50/50">
      <td className={td}>
        <input className={inp} value={d.descricao} onChange={e => setD({ ...d, descricao: e.target.value })}
          placeholder="Descrição *" autoFocus />
      </td>
      <td className={td}>
        <input className={`${inp} text-right`} inputMode="decimal" value={d.valor}
          onChange={e => setD({ ...d, valor: e.target.value })} placeholder="0,00" />
      </td>
      <td className={`${td} text-center`}>
        <input type="checkbox" className="w-4 h-4 accent-amber-600" checked={d.pago}
          onChange={e => setD({ ...d, pago: e.target.checked })} />
      </td>
      <td className={`${td} whitespace-nowrap text-right`}>
        <button onClick={salvar} disabled={salvando}
          className="text-xs font-semibold text-white bg-amber-600 rounded-md px-2 py-1 hover:bg-amber-700 disabled:opacity-60">
          {salvando ? '…' : '✓ Salvar'}
        </button>
        <button onClick={cancelar} disabled={salvando}
          className="ml-1 text-xs text-gray-500 rounded-md px-2 py-1 hover:bg-gray-100">✕</button>
      </td>
    </tr>
  )

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <h3 className="font-semibold text-gray-900 flex items-center gap-2">💰 Custos</h3>
        <button onClick={abrirNovo}
          className="bg-amber-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-amber-700 transition-colors">
          ➕ Lançar gasto
        </button>
      </div>

      {/* Resumo: orçamento / gasto / saldo */}
      <div className="grid grid-cols-3 gap-3 mb-3">
        <div className="rounded-lg bg-gray-50 p-3 text-center">
          <p className="text-[11px] text-gray-500">Orçamento</p>
          <p className="text-sm font-bold text-gray-900">{orcamento != null ? brlObra(orcamento) : '—'}</p>
        </div>
        <div className="rounded-lg bg-gray-50 p-3 text-center">
          <p className="text-[11px] text-gray-500">Total gasto</p>
          <p className="text-sm font-bold text-gray-900">{brlObra(total)}</p>
        </div>
        <div className={`rounded-lg p-3 text-center ${saldo != null && saldo < 0 ? 'bg-red-50' : 'bg-emerald-50'}`}>
          <p className={`text-[11px] ${saldo != null && saldo < 0 ? 'text-red-600' : 'text-emerald-700'}`}>Saldo</p>
          <p className={`text-sm font-bold ${saldo != null && saldo < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{saldo != null ? brlObra(saldo) : '—'}</p>
        </div>
      </div>

      {/* Barra do orçamento */}
      {pct != null && (
        <div className="mb-3">
          <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
            <div className={`h-full rounded-full ${estourou ? 'bg-red-500' : 'bg-amber-500'}`} style={{ width: `${pct}%` }} />
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            {pct.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% do orçamento
            {estourou && <span className="text-red-600 font-semibold"> · estourou o orçamento</span>}
          </p>
        </div>
      )}

      {/* Pago × a pagar */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="rounded-lg bg-emerald-50 p-3 text-center">
          <p className="text-[11px] text-emerald-700">Pago</p>
          <p className="text-sm font-bold text-emerald-700">{brlObra(pago)}</p>
        </div>
        <div className="rounded-lg bg-amber-50 p-3 text-center">
          <p className="text-[11px] text-amber-700">A pagar</p>
          <p className="text-sm font-bold text-amber-700">{brlObra(pendente)}</p>
        </div>
      </div>

      {erro && <p className="text-sm text-red-600 mb-2">{erro}</p>}

      {/* Tabela editável */}
      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-xs border-b border-gray-200">
              <th className={th}>Descrição</th>
              <th className={`${th} text-right`}>Valor</th>
              <th className={`${th} text-center`}>Pago</th>
              <th className={`${th} text-right`}>Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {custos.length === 0 && !novo && (
              <tr><td colSpan={4} className="text-center text-gray-400 py-6">Nenhum gasto lançado ainda.</td></tr>
            )}
            {custos.map(c => (
              editId === c.id ? (
                <Fragment key={c.id}>{LinhaEdicao}</Fragment>
              ) : (
                <tr key={c.id} className="hover:bg-gray-50/60">
                  <td className={td}>
                    <span className="text-gray-900">{c.descricao}</span>
                  </td>
                  <td className={`${td} text-right font-semibold text-gray-900 tabular-nums whitespace-nowrap`}>{brlObra(Number(c.valor))}</td>
                  <td className={`${td} text-center`}>
                    <button onClick={() => setStatusDe(c)} title="Clique para mudar o status"
                      className={`text-[10px] font-semibold rounded px-1.5 py-0.5 hover:ring-2 transition-all ${
                        c.pago ? 'text-emerald-700 bg-emerald-100 hover:ring-emerald-300' : 'text-amber-700 bg-amber-100 hover:ring-amber-300'
                      }`}>
                      {c.pago ? 'Pago' : 'A pagar'} ▾
                    </button>
                  </td>
                  <td className={`${td} text-right whitespace-nowrap`}>
                    <button onClick={() => abrirEdicao(c)} className="text-gray-400 hover:text-amber-600" aria-label="Editar">✏️</button>
                    <button onClick={() => excluir(c)} className="ml-2 text-gray-400 hover:text-red-600" aria-label="Excluir">🗑️</button>
                  </td>
                </tr>
              )
            ))}
            {novo && LinhaEdicao}
          </tbody>
          {custos.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-200 bg-gray-50 font-semibold">
                <td className={`${td} text-gray-700`}>Total</td>
                <td className={`${td} text-right text-gray-900 tabular-nums`}>{brlObra(total)}</td>
                <td className={td} colSpan={2}></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {!novo && (
        <button onClick={abrirNovo}
          className="mt-2 text-sm font-medium text-amber-700 hover:text-amber-800">
          ➕ Adicionar linha
        </button>
      )}

      {/* Modal de escolha do status (Pago / A pagar) */}
      {statusDe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => !salvando && setStatusDe(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xs p-5" onClick={e => e.stopPropagation()}>
            <p className="text-sm font-semibold text-gray-900">{statusDe.descricao}</p>
            <p className="text-xs text-gray-500 mb-4">{brlObra(Number(statusDe.valor))} — escolha o status:</p>
            <div className="grid grid-cols-1 gap-2">
              <button onClick={() => mudarPago(statusDe, true)} disabled={salvando}
                className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold border transition-colors disabled:opacity-60 ${
                  statusDe.pago ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50'
                }`}>
                ✅ Pago
              </button>
              <button onClick={() => mudarPago(statusDe, false)} disabled={salvando}
                className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold border transition-colors disabled:opacity-60 ${
                  !statusDe.pago ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-amber-700 border-amber-300 hover:bg-amber-50'
                }`}>
                ⏳ A pagar
              </button>
            </div>
            <button onClick={() => setStatusDe(null)} disabled={salvando}
              className="mt-3 w-full text-xs text-gray-500 hover:text-gray-700 disabled:opacity-60">Cancelar</button>
          </div>
        </div>
      )}
    </div>
  )
}
