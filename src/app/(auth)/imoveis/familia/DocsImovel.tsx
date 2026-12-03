'use client'

import { useState } from 'react'
import { listarDocsImovel, uploadDocImovel, removerDocImovel, type DocImovel } from '@/app/actions/imoveis-docs'

// Botão "📎 Documentos" + painel para guardar escrituras/contratos/matrículas de UM imóvel.
// Carrega a lista do Storage ao abrir; sobe vários arquivos; abre (URL assinada) e remove.
const fmtTam = (n: number) => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`
const fmtData = (iso: string) => { try { return new Date(iso).toLocaleDateString('pt-BR') } catch { return '' } }

export default function DocsImovel({ imovelId, descricao }: { imovelId: string; descricao: string | null }) {
  const [aberto, setAberto] = useState(false)
  const [docs, setDocs] = useState<DocImovel[]>([])
  const [carregando, setCarregando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function recarregar() {
    setCarregando(true)
    try { setDocs(await listarDocsImovel(imovelId)) } finally { setCarregando(false) }
  }
  function abrir() { setAberto(true); setErro(null); recarregar() }

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    fd.set('imovelId', imovelId)
    if ((fd.getAll('arquivos') as File[]).every(f => !f || f.size === 0)) { setErro('Selecione ao menos um arquivo.'); return }
    setEnviando(true); setErro(null)
    const r = await uploadDocImovel(fd)
    setEnviando(false)
    if (!r.ok) { setErro(r.erro); return }
    form.reset()
    recarregar()
  }

  async function excluir(path: string, nome: string) {
    if (!confirm(`Remover o documento "${nome}"?\n\nEssa ação não pode ser desfeita.`)) return
    setErro(null)
    const r = await removerDocImovel(path)
    if (!r.ok) { setErro(r.erro); return }
    recarregar()
  }

  return (
    <>
      <button onClick={abrir}
        className="text-xs font-medium text-sky-700 border border-sky-200 rounded-lg px-2.5 py-1 hover:bg-sky-50 transition-colors whitespace-nowrap">
        📎 Documentos
      </button>

      {aberto && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/40 p-4 overflow-y-auto"
          onClick={() => !enviando && setAberto(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg my-8" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <div className="min-w-0">
                <h3 className="font-semibold text-gray-900 truncate">📎 Documentos</h3>
                <p className="text-xs text-gray-500 truncate">{descricao || 'Imóvel'}</p>
              </div>
              <button onClick={() => !enviando && setAberto(false)} className="text-gray-400 hover:text-gray-600 text-xl leading-none shrink-0 ml-3">×</button>
            </div>

            <div className="p-5 space-y-4">
              {/* Upload */}
              <form onSubmit={enviar} className="rounded-xl border border-dashed border-sky-300 bg-sky-50/50 p-4">
                <label className="block text-xs font-medium text-gray-600 mb-2">Adicionar documentos (escritura, contrato, matrícula…)</label>
                <input type="file" name="arquivos" multiple
                  className="block w-full text-sm text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-sky-600 file:text-white hover:file:bg-sky-700" />
                <div className="flex items-center justify-between mt-3">
                  <span className="text-[11px] text-gray-400">PDF, imagem, Word… até 25 MB cada.</span>
                  <button type="submit" disabled={enviando}
                    className="px-4 py-1.5 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors disabled:opacity-60">
                    {enviando ? 'Enviando…' : 'Enviar'}
                  </button>
                </div>
              </form>

              {erro && <p className="text-sm text-red-600">{erro}</p>}

              {/* Lista */}
              {carregando ? (
                <p className="text-sm text-gray-400 text-center py-4">Carregando…</p>
              ) : docs.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">Nenhum documento ainda.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {docs.map(d => (
                    <li key={d.path} className="flex items-center justify-between gap-3 py-2.5">
                      <a href={d.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 group">
                        <span className="text-sm text-sky-700 group-hover:underline block truncate">{d.nome}</span>
                        <span className="text-[11px] text-gray-400">{fmtTam(d.tamanho)}{d.criadoEm ? ` · ${fmtData(d.criadoEm)}` : ''}</span>
                      </a>
                      <button onClick={() => excluir(d.path, d.nome)}
                        className="text-xs font-medium text-red-600 border border-red-200 rounded-lg px-2.5 py-1 hover:bg-red-50 transition-colors shrink-0">
                        Remover
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
