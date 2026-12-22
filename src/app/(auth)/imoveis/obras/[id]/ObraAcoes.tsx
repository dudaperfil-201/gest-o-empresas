'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { salvarObra, setObraOculto, excluirObra } from '@/app/actions/obras'
import { STATUS_OBRA, type Obra, type StatusObra } from '@/lib/obras'

export default function ObraAcoes({ obra }: { obra: Obra }) {
  const router = useRouter()
  const [editando, setEditando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSalvando(true); setErro(null)
    const r = await salvarObra(new FormData(e.currentTarget))
    setSalvando(false)
    if (!r.ok) { setErro(r.erro); return }
    setEditando(false)
    router.refresh()
  }

  async function arquivar() {
    if (ocupado) return
    setOcupado(true)
    const r = await setObraOculto(obra.id, !obra.oculto)
    setOcupado(false)
    if (!r.ok) { alert(r.erro); return }
    router.refresh()
  }

  async function excluir() {
    if (!confirm(`Excluir a obra "${obra.nome}"?\n\nTodos os custos lançados serão apagados. Esta ação não pode ser desfeita. (Para só tirar das listas, use Arquivar.)`)) return
    setOcupado(true)
    const r = await excluirObra(obra.id)
    if (!r.ok) { setOcupado(false); alert(r.erro); return }
    router.push('/imoveis/obras')
  }

  const inp = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400'
  const lbl = 'block text-xs font-medium text-gray-600 mb-1'
  const btn = 'text-xs font-medium border rounded-lg px-2.5 py-1.5 transition-colors whitespace-nowrap'

  // O retorno pode ser uma tabela estruturada (JSON). Se for, não mostramos JSON cru
  // no textarea — preservamos o valor num campo oculto e exibimos um aviso.
  const retornoEhTabela = (() => {
    try { return JSON.parse(obra.retorno_esperado || '')?.tipo === 'retorno-containers-v1' } catch { return false }
  })()

  return (
    <>
      <div className="flex items-center gap-1.5">
        <button onClick={() => { setEditando(true); setErro(null) }}
          className={`${btn} text-amber-700 border-amber-200 hover:bg-amber-50`}>✏️ Editar</button>
        <button onClick={arquivar} disabled={ocupado}
          className={`${btn} text-gray-600 border-gray-200 hover:bg-gray-50 disabled:opacity-60`}>
          {obra.oculto ? '♻️ Desarquivar' : '🗄️ Arquivar'}
        </button>
        <button onClick={excluir} disabled={ocupado}
          className={`${btn} text-red-600 border-red-200 hover:bg-red-50 disabled:opacity-60`}>🗑️ Excluir</button>
      </div>

      {editando && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/40 p-4 overflow-y-auto"
          onClick={() => !salvando && setEditando(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg my-8" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900">✏️ Editar obra</h3>
              <button onClick={() => !salvando && setEditando(false)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
            </div>
            <form onSubmit={enviar} className="p-5 space-y-3">
              <input type="hidden" name="id" value={obra.id} />
              <div>
                <label className={lbl}>Nome da obra *</label>
                <input name="nome" required defaultValue={obra.nome} className={inp} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={lbl}>Nº de unidades</label>
                  <input name="num_unidades" type="number" min="0" defaultValue={obra.num_unidades ?? ''} className={inp} />
                </div>
                <div>
                  <label className={lbl}>Tipo de unidade</label>
                  <input name="tipo_unidade" defaultValue={obra.tipo_unidade ?? ''} className={inp} />
                </div>
              </div>
              <div>
                <label className={lbl}>Endereço</label>
                <input name="endereco" defaultValue={obra.endereco ?? ''} className={inp} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={lbl}>Status</label>
                  <select name="status" defaultValue={obra.status} className={inp}>
                    {(Object.keys(STATUS_OBRA) as StatusObra[]).map(s => (
                      <option key={s} value={s}>{STATUS_OBRA[s].label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={lbl}>Orçamento previsto (R$)</label>
                  <input name="orcamento" inputMode="decimal" defaultValue={obra.orcamento ?? ''} className={inp} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={lbl}>Início</label>
                  <input name="data_inicio" type="date" defaultValue={obra.data_inicio ?? ''} className={inp} />
                </div>
                <div>
                  <label className={lbl}>Previsão de término</label>
                  <input name="data_prev_fim" type="date" defaultValue={obra.data_prev_fim ?? ''} className={inp} />
                </div>
              </div>
              <div>
                <label className={lbl}>Proprietário / responsável</label>
                <input name="proprietario" defaultValue={obra.proprietario ?? ''} className={inp} />
              </div>
              <div>
                <label className={lbl}>Observações</label>
                <textarea name="observacoes" rows={4} defaultValue={obra.observacoes ?? ''} className={inp}
                  placeholder="Dados técnicos, matrícula, responsável, imposto/NF…" />
              </div>
              <div>
                <label className={lbl}>📊 Retorno esperado</label>
                {retornoEhTabela ? (
                  <>
                    <input type="hidden" name="retorno_esperado" value={obra.retorno_esperado ?? ''} />
                    <p className="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                      📊 Tabela de retorno estruturada (planilha Iron Village). Para ajustar os números, peça ao assistente.
                    </p>
                  </>
                ) : (
                  <textarea name="retorno_esperado" rows={5} defaultValue={obra.retorno_esperado ?? ''} className={inp}
                    placeholder="Estudo de retorno: investimento, aluguel previsto, % ao mês/ano, payback…" />
                )}
              </div>

              {erro && <p className="text-sm text-red-600">{erro}</p>}

              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => !salvando && setEditando(false)}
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
    </>
  )
}
