'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { criarObra } from '@/app/actions/obras'
import { STATUS_OBRA, type StatusObra } from '@/lib/obras'

// Botão "➕ Nova obra" + modal com os campos. Ao salvar, vai direto para a obra criada.
export default function NovaObraForm() {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [aberto, setAberto] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSalvando(true); setErro(null)
    const r = await criarObra(new FormData(e.currentTarget))
    setSalvando(false)
    if (!r.ok) { setErro(r.erro); return }
    setAberto(false)
    if (r.id) router.push(`/imoveis/obras/${r.id}`)
    else router.refresh()
  }

  const inp = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400'
  const lbl = 'block text-xs font-medium text-gray-600 mb-1'

  return (
    <>
      <button onClick={() => { setAberto(true); setErro(null) }}
        className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-700 transition-colors">
        ➕ Nova obra
      </button>

      {aberto && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/40 p-4 overflow-y-auto"
          onClick={() => !salvando && setAberto(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg my-8" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900">🏗️ Nova obra</h3>
              <button onClick={() => !salvando && setAberto(false)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
            </div>

            <form ref={formRef} onSubmit={enviar} className="p-5 space-y-3">
              <div>
                <label className={lbl}>Nome da obra *</label>
                <input name="nome" required className={inp} placeholder="Ex.: Lofts Container — 18 unidades" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={lbl}>Nº de unidades</label>
                  <input name="num_unidades" type="number" min="0" className={inp} placeholder="18" />
                </div>
                <div>
                  <label className={lbl}>Tipo de unidade</label>
                  <input name="tipo_unidade" className={inp} placeholder="Loft / Kitnet" />
                </div>
              </div>
              <div>
                <label className={lbl}>Endereço</label>
                <input name="endereco" className={inp} placeholder="Endereço da obra" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={lbl}>Status</label>
                  <select name="status" defaultValue="planejamento" className={inp}>
                    {(Object.keys(STATUS_OBRA) as StatusObra[]).map(s => (
                      <option key={s} value={s}>{STATUS_OBRA[s].label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={lbl}>Orçamento previsto (R$)</label>
                  <input name="orcamento" inputMode="decimal" className={inp} placeholder="0,00" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={lbl}>Início</label>
                  <input name="data_inicio" type="date" className={inp} />
                </div>
                <div>
                  <label className={lbl}>Previsão de término</label>
                  <input name="data_prev_fim" type="date" className={inp} />
                </div>
              </div>
              <div>
                <label className={lbl}>Proprietário / responsável</label>
                <input name="proprietario" className={inp} placeholder="Opcional" />
              </div>
              <div>
                <label className={lbl}>Observações</label>
                <textarea name="observacoes" rows={2} className={inp} placeholder="Opcional" />
              </div>

              {erro && <p className="text-sm text-red-600">{erro}</p>}

              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => !salvando && setAberto(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100">Cancelar</button>
                <button type="submit" disabled={salvando}
                  className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-700 disabled:opacity-60">
                  {salvando ? 'Criando…' : 'Criar obra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
