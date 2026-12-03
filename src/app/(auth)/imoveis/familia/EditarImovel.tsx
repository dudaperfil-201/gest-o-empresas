'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { atualizarImovelGrupo, excluirImovelGrupo } from '@/app/actions/imoveis-grupo'

export type ImovelGrupo = {
  id: string
  numero: string | null
  descricao: string | null
  proprietario: string | null
  status: string | null
  cidade: string | null
  cad_imob: string | null
  insc_imob: string | null
  matricula: string | null
  valor_texto: string | null
  endereco: string | null
}

// Selos (status) disponíveis. LOCADO = imóvel alugado; os demais classificam os não-alugados
// (da família em geral, ou pessoal de cada membro). Valor legado fora da lista (ex.: "PESSOAL"
// puro) é preservado e aparece como opção extra até ser reclassificado.
export const STATUS_OPCOES = [
  'LOCADO',
  'IMOVEL DA FAMILIA',
  'PESSOAL FAMILIA SERGIO PAI',
  'PESSOAL FAMILIA EDUARDO',
  'PESSOAL FAMILIA SERGIO FILHO',
]

// Botão "Editar" + modal com o formulário do imóvel. Salva via server action e atualiza a lista.
// proprietarios/cidades alimentam <datalist> (sugestões) sem travar — dá pra digitar um novo.
export default function EditarImovel({ imovel, proprietarios, cidades }: {
  imovel: ImovelGrupo
  proprietarios: string[]
  cidades: string[]
}) {
  const router = useRouter()
  const [aberto, setAberto] = useState(false)
  const [loading, setLoading] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const ocupado = loading || excluindo

  // Selo atual + opções (inclui valor legado fora da lista para não perdê-lo no select).
  const statusAtual = imovel.status ?? ''
  const opcoesStatus = statusAtual && !STATUS_OPCOES.includes(statusAtual)
    ? [statusAtual, ...STATUS_OPCOES]
    : STATUS_OPCOES

  async function salvar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setErro(null)
    const fd = new FormData(e.currentTarget)
    const r = await atualizarImovelGrupo(imovel.id, fd)
    setLoading(false)
    if (!r.ok) { setErro(r.erro); return }
    setAberto(false)
    router.refresh()
  }

  async function excluir() {
    if (!confirm(
      `Excluir o imóvel "${imovel.descricao || 'sem descrição'}"?\n\n` +
      `Essa ação é permanente e não pode ser desfeita.`
    )) return
    setExcluindo(true)
    setErro(null)
    const r = await excluirImovelGrupo(imovel.id)
    setExcluindo(false)
    if (!r.ok) { setErro(r.erro); return }
    setAberto(false)
    router.refresh()
  }

  const campo = (name: keyof ImovelGrupo, label: string, opts?: { list?: string; full?: boolean; placeholder?: string }) => (
    <div className={opts?.full ? 'sm:col-span-2' : ''}>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <input name={name} defaultValue={imovel[name] ?? ''} list={opts?.list} placeholder={opts?.placeholder}
        autoComplete="off"
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
    </div>
  )

  return (
    <>
      <button onClick={() => { setAberto(true); setErro(null) }}
        className="text-xs font-medium text-emerald-700 border border-emerald-200 rounded-lg px-2.5 py-1 hover:bg-emerald-50 transition-colors whitespace-nowrap">
        ✏️ Editar
      </button>

      {aberto && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/40 p-4 overflow-y-auto"
          onClick={() => !loading && setAberto(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg my-8" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900">Editar imóvel</h3>
              <button onClick={() => !loading && setAberto(false)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
            </div>

            <form onSubmit={salvar} className="p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {campo('descricao', 'Descrição / identificação', { full: true })}
                {campo('proprietario', 'Proprietário', { list: 'lista-proprietarios' })}
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Selo (status)</label>
                  <select name="status" defaultValue={statusAtual}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500">
                    <option value="">— sem selo —</option>
                    {opcoesStatus.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                {campo('cidade', 'Cidade', { list: 'lista-cidades' })}
                {campo('valor_texto', 'Valor', { placeholder: 'R$ 000.000,00' })}
                {campo('endereco', 'Endereço', { full: true })}
                {campo('matricula', 'Matrícula')}
                {campo('numero', 'Número')}
                {campo('cad_imob', 'Cadastro imobiliário')}
                {campo('insc_imob', 'Inscrição imobiliária')}
              </div>

              <datalist id="lista-proprietarios">{proprietarios.map(p => <option key={p} value={p} />)}</datalist>
              <datalist id="lista-cidades">{cidades.map(c => <option key={c} value={c} />)}</datalist>

              {erro && <p className="text-sm text-red-600">{erro}</p>}

              <div className="flex items-center gap-2 pt-1">
                <button type="submit" disabled={ocupado}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors disabled:opacity-60">
                  {loading ? 'Salvando…' : 'Salvar'}
                </button>
                <button type="button" onClick={() => setAberto(false)} disabled={ocupado}
                  className="px-4 py-2 border border-gray-300 text-gray-600 rounded-lg text-sm hover:bg-gray-50 transition-colors disabled:opacity-60">
                  Cancelar
                </button>
                <button type="button" onClick={excluir} disabled={ocupado}
                  className="ml-auto px-3 py-2 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-60">
                  {excluindo ? 'Excluindo…' : '🗑️ Excluir'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
