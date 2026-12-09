'use client'

import { useMemo, useState } from 'react'
import EditarImovel from './EditarImovel'
import DocsImovel from './DocsImovel'

// Lista interativa dos imóveis família: grupos por proprietário RECOLHIDOS por padrão
// (clique abre) + busca que filtra por poucas letras. Durante a busca, os grupos com
// resultado abrem sozinhos. Recebe os dados já agrupados do server component.

export type Imovel = {
  id: string
  ordem: number | null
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

// Cor do selo = DE QUEM é o imóvel. Ordem importa: membros antes do "PESSOAL"/"FAMILIA" genéricos.
function corStatus(status: string | null): string {
  const s = (status ?? '').toUpperCase()
  if (s.includes('SERGIO PAI')) return 'bg-amber-100 text-amber-800'
  if (s.includes('SERGIO FILHO')) return 'bg-rose-100 text-rose-700'
  if (s.includes('EDUARDO')) return 'bg-violet-100 text-violet-700'
  if (s.includes('PESSOAL')) return 'bg-slate-100 text-slate-700'
  if (s.includes('FAMILIA') || s.includes('FAMÍLIA')) return 'bg-teal-100 text-teal-700'
  return 'bg-gray-100 text-gray-600'
}

// Mostra o valor só quando parece um valor de verdade (ignora "X", vazio…).
function valorExibivel(v: string | null): string | null {
  const t = (v ?? '').trim()
  if (!t || t.toUpperCase() === 'X') return null
  return t
}

// Normaliza p/ busca tolerante (minúsculas, sem acento).
const norm = (s: string | null) =>
  (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export default function ListaImoveisFamilia({
  grupos,
  proprietarios,
  cidades,
}: {
  grupos: [string, Imovel[]][]
  proprietarios: string[]
  cidades: string[]
}) {
  const [busca, setBusca] = useState('')
  const nq = norm(busca).trim()
  const buscando = nq.length > 0

  const gruposFiltrados = useMemo(() => {
    if (!nq) return grupos
    const res: [string, Imovel[]][] = []
    for (const [prop, lista] of grupos) {
      const filtrada = lista.filter(im => {
        const campos = norm(
          [im.descricao, im.endereco, im.cidade, im.proprietario, im.status, im.matricula, im.cad_imob, im.numero]
            .filter(Boolean)
            .join(' ')
        )
        return campos.includes(nq)
      })
      if (filtrada.length) res.push([prop, filtrada])
    }
    return res
  }, [grupos, nq])

  const totalEncontrados = gruposFiltrados.reduce((s, [, l]) => s + l.length, 0)

  return (
    <>
      {/* Busca */}
      <div className="relative mb-4">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">🔍</span>
        <input
          type="text"
          value={busca}
          onChange={e => setBusca(e.target.value)}
          placeholder="Buscar imóvel por descrição, endereço, cidade, matrícula…"
          className="w-full pl-9 pr-9 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
        />
        {busca && (
          <button
            type="button"
            onClick={() => setBusca('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            aria-label="Limpar busca"
          >
            ✕
          </button>
        )}
      </div>

      {buscando && (
        <p className="text-xs text-gray-500 mb-3">
          {totalEncontrados} imóve{totalEncontrados === 1 ? 'l' : 'is'} encontrado{totalEncontrados === 1 ? '' : 's'}
        </p>
      )}

      <div className="space-y-3">
        {gruposFiltrados.length === 0 ? (
          <div className="bg-white border border-dashed border-gray-300 rounded-xl p-8 text-center text-sm text-gray-500">
            Nenhum imóvel encontrado para “{busca.trim()}”.
          </div>
        ) : (
          gruposFiltrados.map(([proprietario, lista]) => (
            // Fechado por padrão; durante a busca abre p/ mostrar os resultados.
            <details
              key={proprietario}
              open={buscando}
              className="bg-white border border-gray-200 rounded-xl overflow-hidden group"
            >
              <summary className="flex items-center justify-between gap-3 px-5 py-3 cursor-pointer select-none hover:bg-gray-50">
                <span className="flex items-center gap-2 font-semibold text-gray-900">
                  <span className="text-gray-400 group-open:rotate-90 transition-transform">▸</span>
                  {proprietario}
                </span>
                <span className="text-sm text-gray-500">{lista.length} imóve{lista.length === 1 ? 'l' : 'is'}</span>
              </summary>

              <div className="border-t border-gray-100 divide-y divide-gray-100">
                {lista.map(im => {
                  const valor = valorExibivel(im.valor_texto)
                  return (
                    <div key={im.id} className="px-5 py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="font-medium text-gray-900">{im.descricao || '—'}</span>
                          {im.status && (
                            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${corStatus(im.status)}`}>
                              {im.status}
                            </span>
                          )}
                          {im.cidade && <span className="text-[11px] text-gray-500">📍 {im.cidade}</span>}
                        </div>
                        {im.endereco && <p className="text-sm text-gray-500 mt-0.5 truncate">{im.endereco}</p>}
                        {(im.matricula || im.cad_imob) && (
                          <p className="text-xs text-gray-400 mt-0.5">
                            {im.matricula ? `Matrícula ${im.matricula}` : ''}
                            {im.matricula && im.cad_imob ? ' · ' : ''}
                            {im.cad_imob ? `Cad. ${im.cad_imob}` : ''}
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 flex flex-col items-end gap-1.5">
                        {valor && <span className="text-sm font-semibold text-gray-700 whitespace-nowrap">{valor}</span>}
                        <EditarImovel imovel={im} proprietarios={proprietarios} cidades={cidades} />
                        <DocsImovel imovelId={im.id} descricao={im.descricao} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </details>
          ))
        )}
      </div>
    </>
  )
}
