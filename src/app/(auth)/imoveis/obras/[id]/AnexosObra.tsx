'use client'

import { useRef, useState } from 'react'
import { listarDocsObra, uploadDocObra, removerDocObra, type DocObra } from '@/app/actions/obras-docs'

// Projetos e anexos da obra (plantas, projeto, ARTs, orçamentos, fotos…). Seção fixa na
// página, com arrastar-e-soltar. Mesmo padrão de storage dos documentos de imóvel.
export default function AnexosObra({ obraId, docsIniciais }: { obraId: string; docsIniciais: DocObra[] }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [docs, setDocs] = useState<DocObra[]>(docsIniciais)
  const [enviando, setEnviando] = useState(false)
  const [arrastando, setArrastando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function recarregar() {
    setDocs(await listarDocsObra(obraId))
  }

  async function enviarArquivos(lista: FileList | File[]) {
    const arquivos = Array.from(lista).filter(f => f && f.size > 0)
    if (arquivos.length === 0) return
    const fd = new FormData()
    fd.set('obraId', obraId)
    for (const f of arquivos) fd.append('arquivos', f)
    setEnviando(true); setErro(null)
    const r = await uploadDocObra(fd)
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
    if (!confirm(`Remover "${nome}"?\n\nEssa ação não pode ser desfeita.`)) return
    setErro(null)
    const r = await removerDocObra(path)
    if (!r.ok) { setErro(r.erro); return }
    recarregar()
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">📎 Projetos & anexos</h3>

      <div
        role="button" tabIndex={0}
        onClick={() => !enviando && inputRef.current?.click()}
        onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && !enviando) { e.preventDefault(); inputRef.current?.click() } }}
        onDragOver={e => { e.preventDefault(); if (!arrastando) setArrastando(true) }}
        onDragLeave={e => { e.preventDefault(); setArrastando(false) }}
        onDrop={onDrop}
        aria-disabled={enviando}
        className={`rounded-lg border-2 border-dashed px-4 py-2.5 flex items-center justify-center gap-2 cursor-pointer transition-colors ${
          arrastando ? 'border-amber-500 bg-amber-100' : 'border-amber-300 bg-amber-50/50 hover:bg-amber-50'
        } ${enviando ? 'opacity-60 pointer-events-none' : ''}`}>
        <input ref={inputRef} type="file" multiple className="hidden"
          onChange={e => { if (e.target.files?.length) enviarArquivos(e.target.files) }} />
        <span className="text-lg">{enviando ? '⏳' : '📎'}</span>
        <span className="text-sm font-medium text-gray-700">
          {enviando ? 'Enviando…' : arrastando ? 'Solte para enviar' : 'Arraste os arquivos aqui'}
        </span>
      </div>

      {erro && <p className="text-sm text-red-600 mt-3">{erro}</p>}

      {docs.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-4">Nenhum anexo ainda.</p>
      ) : (
        <ul className="divide-y divide-gray-100 mt-3">
          {docs.map(d => (
            <li key={d.path} className="flex items-center justify-between gap-3 py-2.5">
              <a href={d.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 group">
                <span className="text-sm text-amber-700 group-hover:underline block truncate">{d.nome}</span>
              </a>
              <div className="flex items-center gap-1.5 shrink-0">
                <a href={d.urlDownload} download={d.nome}
                  className="text-xs font-medium text-amber-700 border border-amber-200 rounded-lg px-2.5 py-1 hover:bg-amber-50 transition-colors">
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
      )}
    </div>
  )
}
