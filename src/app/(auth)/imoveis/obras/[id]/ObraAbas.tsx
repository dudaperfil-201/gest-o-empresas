'use client'

import { useState } from 'react'
import type { Obra, ObraCusto } from '@/lib/obras'
import type { DocObra } from '@/app/actions/obras-docs'
import CustosObra from './CustosObra'
import AnexosObra from './AnexosObra'

const fmtData = (iso: string | null) => {
  if (!iso) return '—'
  try { return new Date(iso + 'T00:00:00').toLocaleDateString('pt-BR') } catch { return iso }
}

type AbaId = 'observacoes' | 'custos' | 'retorno' | 'documentos'

const ABAS: { id: AbaId; label: string; icone: string }[] = [
  { id: 'observacoes', label: 'Observações', icone: '📝' },
  { id: 'custos', label: 'Custos', icone: '💰' },
  { id: 'retorno', label: 'Retorno esperado', icone: '📊' },
  { id: 'documentos', label: 'Documentos e contratos', icone: '📎' },
]

export default function ObraAbas({
  obra, custos, docsIniciais,
}: {
  obra: Obra
  custos: ObraCusto[]
  docsIniciais: DocObra[]
}) {
  const [aba, setAba] = useState<AbaId>('observacoes')

  const nCustos = custos.length
  const nDocs = docsIniciais.length
  const contagem: Partial<Record<AbaId, number>> = { custos: nCustos, documentos: nDocs }

  return (
    <div>
      {/* Barra de abas */}
      <div className="flex gap-1.5 overflow-x-auto pb-px -mb-px border-b border-gray-200">
        {ABAS.map(a => {
          const ativa = aba === a.id
          const n = contagem[a.id]
          return (
            <button
              key={a.id}
              onClick={() => setAba(a.id)}
              className={`flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2.5 text-sm font-medium rounded-t-lg border-b-2 transition-colors ${
                ativa
                  ? 'border-amber-500 text-amber-700 bg-amber-50/60'
                  : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50'
              }`}
            >
              <span>{a.icone}</span>
              <span>{a.label}</span>
              {n != null && n > 0 && (
                <span className={`text-[10px] font-semibold rounded-full px-1.5 py-px ${
                  ativa ? 'bg-amber-200 text-amber-800' : 'bg-gray-200 text-gray-600'
                }`}>{n}</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Painéis (mantidos montados; só o ativo aparece) */}
      <div className="pt-4">
        {/* OBSERVAÇÕES */}
        <div className={aba === 'observacoes' ? '' : 'hidden'}>
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">📝 Observações</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <div className="flex justify-between gap-3"><span className="text-gray-500">Endereço</span><span className="text-gray-900 text-right">{obra.endereco || '—'}</span></div>
              <div className="flex justify-between gap-3"><span className="text-gray-500">Proprietário</span><span className="text-gray-900 text-right">{obra.proprietario || '—'}</span></div>
              <div className="flex justify-between gap-3"><span className="text-gray-500">Início</span><span className="text-gray-900">{fmtData(obra.data_inicio)}</span></div>
              <div className="flex justify-between gap-3"><span className="text-gray-500">Previsão de término</span><span className="text-gray-900">{fmtData(obra.data_prev_fim)}</span></div>
            </div>
            <div className="pt-3 mt-3 border-t border-gray-100">
              {obra.observacoes ? (
                <p className="text-sm text-gray-900 whitespace-pre-line leading-relaxed">{obra.observacoes}</p>
              ) : (
                <p className="text-sm text-gray-400">Sem observações. Use ✏️ Editar para incluir.</p>
              )}
            </div>
          </div>
        </div>

        {/* CUSTOS */}
        <div className={aba === 'custos' ? '' : 'hidden'}>
          <CustosObra obraId={obra.id} custos={custos} orcamento={obra.orcamento} />
        </div>

        {/* RETORNO ESPERADO */}
        <div className={aba === 'retorno' ? '' : 'hidden'}>
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">📊 Retorno esperado</h3>
            {obra.retorno_esperado ? (
              <p className="text-sm text-gray-900 whitespace-pre-line leading-relaxed">{obra.retorno_esperado}</p>
            ) : (
              <p className="text-sm text-gray-400">Nenhum estudo de retorno lançado. Use ✏️ Editar para incluir.</p>
            )}
          </div>
        </div>

        {/* DOCUMENTOS E CONTRATOS */}
        <div className={aba === 'documentos' ? '' : 'hidden'}>
          <AnexosObra obraId={obra.id} docsIniciais={docsIniciais} />
        </div>
      </div>
    </div>
  )
}
