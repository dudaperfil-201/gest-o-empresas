'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { salvarCusto, removerCusto } from '@/app/actions/obras'
import { CATEGORIAS_CUSTO, brlObra, type ObraCusto } from '@/lib/obras'

const fmtData = (iso: string | null) => {
  if (!iso) return ''
  try { return new Date(iso + 'T00:00:00').toLocaleDateString('pt-BR') } catch { return iso }
}

export default function CustosObra({ obraId, custos, orcamento }: { obraId: string; custos: ObraCusto[]; orcamento: number | null }) {
  const router = useRouter()
  const [editando, setEditando] = useState<ObraCusto | 'novo' | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const total = custos.reduce((s, c) => s + (Number(c.valor) || 0), 0)
  const pago = custos.filter(c => c.pago).reduce((s, c) => s + (Number(c.valor) || 0), 0)
  const pendente = total - pago
  const saldo = orcamento != null ? orcamento - total : null
  const pct = orcamento && orcamento > 0 ? Math.min(100, (total / orcamento) * 100) : null
  const estourou = orcamento != null && total > orcamento

  // Totais por categoria (maior primeiro).
  const porCat = new Map<string, number>()
  for (const c of custos) {
    const k = c.categoria || 'Sem categoria'
    porCat.set(k, (porCat.get(k) ?? 0) + (Number(c.valor) || 0))
  }
  const categorias = [...porCat.entries()].sort((a, b) => b[1] - a[1])

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSalvando(true); setErro(null)
    const r = await salvarCusto(new FormData(e.currentTarget))
    setSalvando(false)
    if (!r.ok) { setErro(r.erro); return }
    setEditando(null)
    router.refresh()
  }

  async function excluir(c: ObraCusto) {
    if (!confirm(`Excluir o gasto "${c.descricao}" (${brlObra(Number(c.valor))})?`)) return
    const r = await removerCusto(c.id, obraId)
    if (!r.ok) { alert(r.erro); return }
    router.refresh()
  }

  const inp = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400'
  const lbl = 'block text-xs font-medium text-gray-600 mb-1'
  const atual = editando === 'novo' ? null : editando

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <h3 className="font-semibold text-gray-900 flex items-center gap-2">💰 Custos</h3>
        <button onClick={() => { setEditando('novo'); setErro(null) }}
          className="bg-amber-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-amber-700 transition-colors">
          ➕ Lançar gasto
        </button>
      </div>

      {/* Resumo: orçamento / gasto / saldo + pago / a pagar */}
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

      {/* Por categoria */}
      {categorias.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {categorias.map(([cat, v]) => (
            <span key={cat} className="text-[11px] bg-gray-100 text-gray-600 rounded-full px-2.5 py-1">
              {cat}: <b className="text-gray-800">{brlObra(v)}</b>
            </span>
          ))}
        </div>
      )}

      {/* Lista */}
      {custos.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-6">Nenhum gasto lançado ainda.</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {custos.map(c => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="text-sm text-gray-900 truncate">
                  {c.descricao}
                  {!c.pago && <span className="ml-2 text-[10px] font-semibold text-amber-700 bg-amber-100 rounded px-1.5 py-0.5">A pagar</span>}
                </p>
                <p className="text-[11px] text-gray-400">
                  {c.categoria && <>{c.categoria} · </>}
                  {fmtData(c.data) && <>{fmtData(c.data)} · </>}
                  {c.fornecedor || ''}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-semibold text-gray-900">{brlObra(Number(c.valor))}</span>
                <button onClick={() => { setEditando(c); setErro(null) }} className="text-gray-400 hover:text-amber-600 text-sm" aria-label="Editar">✏️</button>
                <button onClick={() => excluir(c)} className="text-gray-400 hover:text-red-600 text-sm" aria-label="Excluir">🗑️</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Form (novo / editar) */}
      {editando && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/40 p-4 overflow-y-auto"
          onClick={() => !salvando && setEditando(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md my-8" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900">{atual ? '✏️ Editar gasto' : '➕ Lançar gasto'}</h3>
              <button onClick={() => !salvando && setEditando(null)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
            </div>
            <form onSubmit={enviar} className="p-5 space-y-3">
              <input type="hidden" name="obra_id" value={obraId} />
              {atual && <input type="hidden" name="id" value={atual.id} />}
              <div>
                <label className={lbl}>Descrição *</label>
                <input name="descricao" required defaultValue={atual?.descricao ?? ''} className={inp} placeholder="Ex.: Compra de 18 containers" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={lbl}>Categoria</label>
                  <input name="categoria" list="cats-obra" defaultValue={atual?.categoria ?? ''} className={inp} placeholder="Containers…" />
                  <datalist id="cats-obra">
                    {CATEGORIAS_CUSTO.map(c => <option key={c} value={c} />)}
                  </datalist>
                </div>
                <div>
                  <label className={lbl}>Valor (R$) *</label>
                  <input name="valor" required inputMode="decimal" defaultValue={atual?.valor ?? ''} className={inp} placeholder="0,00" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={lbl}>Data</label>
                  <input name="data" type="date" defaultValue={atual?.data ?? ''} className={inp} />
                </div>
                <div>
                  <label className={lbl}>Fornecedor</label>
                  <input name="fornecedor" defaultValue={atual?.fornecedor ?? ''} className={inp} placeholder="Opcional" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" name="pago" defaultChecked={atual?.pago ?? false} className="w-4 h-4 accent-amber-600" />
                Já foi pago
              </label>

              {erro && <p className="text-sm text-red-600">{erro}</p>}

              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => !salvando && setEditando(null)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100">Cancelar</button>
                <button type="submit" disabled={salvando}
                  className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-700 disabled:opacity-60">
                  {salvando ? 'Salvando…' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
