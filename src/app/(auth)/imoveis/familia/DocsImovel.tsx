'use client'

import { useRef, useState } from 'react'
import { listarDocsImovel, uploadDocImovel, removerDocImovel, type DocImovel } from '@/app/actions/imoveis-docs'

// Botão "📎 Documentos" + painel para guardar escrituras/contratos/matrículas de UM imóvel.
// Carrega a lista do Storage ao abrir; sobe vários arquivos por ARRASTAR-E-SOLTAR ou clique;
// abre (URL assinada) e remove.
const fmtTam = (n: number) => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`
const fmtData = (iso: string) => { try { return new Date(iso).toLocaleDateString('pt-BR') } catch { return '' } }

export default function DocsImovel({ imovelId, descricao }: { imovelId: string; descricao: string | null }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [aberto, setAberto] = useState(false)
  const [docs, setDocs] = useState<DocImovel[]>([])
  const [carregando, setCarregando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [arrastando, setArrastando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function recarregar() {
    setCarregando(true)
    try { setDocs(await listarDocsImovel(imovelId)) } finally { setCarregando(false) }
  }
  function abrir() { setAberto(true); setErro(null); recarregar() }

  async function enviarArquivos(lista: FileList | File[]) {
    const arquivos = Array.from(lista).filter(f => f && f.size > 0)
    if (arquivos.length === 0) return
    const fd = new FormData()
    fd.set('imovelId', imovelId)
    for (const f of arquivos) fd.append('arquivos', f)
    setEnviando(true); setErro(null)
    const r = await uploadDocImovel(fd)
    setEnviando(false)
    if (inputRef.current) inputRef.current.value = ''
    if (!r.ok) { setErro(r.erro); return }
    recarregar()
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault(); setArrastando(false)
    if (!enviando && e.dataTransfer.files?.length) enviarArquivos(e.dataTransfer.files)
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
              {/* Drop zone: arrastar-e-soltar OU clicar para escolher */}
              <div
                role="button" tabIndex={0}
                onClick={() => !enviando && inputRef.current?.click()}
                onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && !enviando) { e.preventDefault(); inputRef.current?.click() } }}
                onDragOver={e => { e.preventDefault(); if (!arrastando) setArrastando(true) }}
                onDragLeave={e => { e.preventDefault(); setArrastando(false) }}
                onDrop={onDrop}
                aria-disabled={enviando}
                className={`rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors ${
                  arrastando ? 'border-sky-500 bg-sky-100' : 'border-sky-300 bg-sky-50/50 hover:bg-sky-50'
                } ${enviando ? 'opacity-60 pointer-events-none' : ''}`}>
                <input ref={inputRef} type="file" multiple className="hidden"
                  onChange={e => { if (e.target.files?.length) enviarArquivos(e.target.files) }} />
                <p className="text-3xl mb-1">{enviando ? '⏳' : '📎'}</p>
                <p className="text-sm font-medium text-gray-700">
                  {enviando ? 'Enviando…' : arrastando ? 'Solte para enviar' : 'Arraste os arquivos aqui'}
                </p>
                {!enviando && <p className="text-[11px] text-gray-400 mt-1">ou clique para escolher · escritura, contrato, matrícula… até 25 MB cada</p>}
              </div>

              {erro && <p className="text-sm text-red-600">{erro}</p>}

              {/* Lista */}
              {carregando ? (
                <p className="text-sm text-gray-400 text-center py-4">Carregando…</p>
              ) : docs.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">Nenhum documento ainda.</p>
              ) : (
                <>
                  {docs.length > 1 && (
                    <a href={`/api/imoveis/docs-zip?imovelId=${encodeURIComponent(imovelId)}`} download="documentos.zip"
                      className="flex items-center justify-center gap-1.5 text-sm font-semibold text-white bg-sky-600 rounded-lg px-3 py-2 hover:bg-sky-700 transition-colors">
                      ⬇️ Baixar todos ({docs.length}) em .zip
                    </a>
                  )}
                  <ul className="divide-y divide-gray-100">
                    {docs.map(d => (
                      <li key={d.path} className="flex items-center justify-between gap-3 py-2.5">
                        <a href={d.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 group">
                          <span className="text-sm text-sky-700 group-hover:underline block truncate">{d.nome}</span>
                          <span className="text-[11px] text-gray-400">{fmtTam(d.tamanho)}{d.criadoEm ? ` · ${fmtData(d.criadoEm)}` : ''}</span>
                        </a>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a href={d.urlDownload} download={d.nome}
                            className="text-xs font-medium text-sky-700 border border-sky-200 rounded-lg px-2.5 py-1 hover:bg-sky-50 transition-colors">
                            ⬇️ Baixar
                          </a>
                          <button onClick={() => excluir(d.path, d.nome)}
                            className="text-xs font-medium text-red-600 border border-red-200 rounded-lg px-2.5 py-1 hover:bg-red-50 transition-colors">
                            Remover
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
