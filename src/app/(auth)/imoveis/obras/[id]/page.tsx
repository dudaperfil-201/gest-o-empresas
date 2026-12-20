import Link from 'next/link'
import { notFound } from 'next/navigation'
import { exigirImoveis } from '@/lib/auth'
import { getObra } from '@/app/actions/obras'
import { listarDocsObra } from '@/app/actions/obras-docs'
import { STATUS_OBRA, brlObra } from '@/lib/obras'
import ObraAcoes from './ObraAcoes'
import CustosObra from './CustosObra'
import AnexosObra from './AnexosObra'

const BADGE: Record<string, string> = {
  gray: 'bg-gray-100 text-gray-700',
  blue: 'bg-blue-100 text-blue-700',
  amber: 'bg-amber-100 text-amber-800',
  emerald: 'bg-emerald-100 text-emerald-700',
}
const fmtData = (iso: string | null) => {
  if (!iso) return '—'
  try { return new Date(iso + 'T00:00:00').toLocaleDateString('pt-BR') } catch { return iso }
}

export default async function ObraPage({ params }: { params: Promise<{ id: string }> }) {
  await exigirImoveis()
  const { id } = await params
  const data = await getObra(id)
  if (!data) notFound()
  const { obra, custos } = data
  const docs = await listarDocsObra(id)

  const gasto = custos.reduce((s, c) => s + (Number(c.valor) || 0), 0)
  const saldo = obra.orcamento != null ? obra.orcamento - gasto : null
  const pct = obra.orcamento && obra.orcamento > 0 ? Math.min(100, (gasto / obra.orcamento) * 100) : null
  const estourou = obra.orcamento != null && gasto > obra.orcamento
  const st = STATUS_OBRA[obra.status] ?? STATUS_OBRA.planejamento

  const Tile = ({ rotulo, valor, cor }: { rotulo: string; valor: string; cor?: string }) => (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <p className="text-xs text-gray-500">{rotulo}</p>
      <p className={`text-lg font-bold mt-0.5 ${cor ?? 'text-gray-900'}`}>{valor}</p>
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <Link href="/" className="hover:text-blue-600">Início</Link>
        <span>/</span>
        <Link href="/imoveis" className="hover:text-blue-600">Imóveis</Link>
        <span>/</span>
        <Link href="/imoveis/obras" className="hover:text-blue-600">Obras</Link>
        <span>/</span>
        <span className="text-gray-900 font-medium truncate">{obra.nome}</span>
      </div>

      <div className="flex items-start justify-between gap-3 mb-5 flex-wrap">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🏗️</span>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-semibold text-gray-900">{obra.nome}</h2>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${BADGE[st.cor]}`}>{st.label}</span>
              {obra.oculto && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">Arquivada</span>}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {obra.num_unidades != null && <>{obra.num_unidades} unidades</>}
              {obra.tipo_unidade && <> · {obra.tipo_unidade}</>}
              {obra.proprietario && <> · {obra.proprietario}</>}
            </p>
          </div>
        </div>
        <ObraAcoes obra={obra} />
      </div>

      {/* Resumo financeiro */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-2">
        <Tile rotulo="Orçamento previsto" valor={obra.orcamento != null ? brlObra(obra.orcamento) : '—'} />
        <Tile rotulo="Total gasto" valor={brlObra(gasto)} cor="text-amber-700" />
        <Tile rotulo="Saldo" valor={saldo != null ? brlObra(saldo) : '—'} cor={saldo != null && saldo < 0 ? 'text-red-600' : 'text-emerald-700'} />
        <Tile rotulo="Nº de unidades" valor={obra.num_unidades != null ? String(obra.num_unidades) : '—'} />
      </div>
      {pct != null && (
        <div className="mb-6">
          <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
            <div className={`h-full rounded-full ${estourou ? 'bg-red-500' : 'bg-amber-500'}`} style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {pct.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% do orçamento
            {estourou && <span className="text-red-600 font-semibold"> · estourou o orçamento</span>}
          </p>
        </div>
      )}

      {/* Detalhes */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
        <div className="flex justify-between gap-3"><span className="text-gray-500">Endereço</span><span className="text-gray-900 text-right">{obra.endereco || '—'}</span></div>
        <div className="flex justify-between gap-3"><span className="text-gray-500">Início</span><span className="text-gray-900">{fmtData(obra.data_inicio)}</span></div>
        <div className="flex justify-between gap-3"><span className="text-gray-500">Previsão de término</span><span className="text-gray-900">{fmtData(obra.data_prev_fim)}</span></div>
        <div className="flex justify-between gap-3"><span className="text-gray-500">Proprietário</span><span className="text-gray-900 text-right">{obra.proprietario || '—'}</span></div>
        {obra.observacoes && (
          <div className="sm:col-span-2 pt-1 border-t border-gray-100 mt-1">
            <p className="text-gray-500 mb-0.5">Observações</p>
            <p className="text-gray-900 whitespace-pre-line">{obra.observacoes}</p>
          </div>
        )}
      </div>

      {/* Custos */}
      <CustosObra obraId={obra.id} custos={custos} orcamento={obra.orcamento} />

      {/* Anexos / projetos */}
      <div className="mt-6">
        <AnexosObra obraId={obra.id} docsIniciais={docs} />
      </div>
    </div>
  )
}
