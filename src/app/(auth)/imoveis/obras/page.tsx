import Link from 'next/link'
import { exigirImoveis } from '@/lib/auth'
import { listarObrasComTotais } from '@/app/actions/obras'
import { STATUS_OBRA, brlObra, type ObraComGasto } from '@/lib/obras'
import NovaObraForm from './NovaObraForm'

const BADGE: Record<string, string> = {
  gray: 'bg-gray-100 text-gray-700',
  blue: 'bg-blue-100 text-blue-700',
  amber: 'bg-amber-100 text-amber-800',
  emerald: 'bg-emerald-100 text-emerald-700',
}

function ObraCard({ o }: { o: ObraComGasto }) {
  const st = STATUS_OBRA[o.status] ?? STATUS_OBRA.planejamento
  const pct = o.orcamento && o.orcamento > 0 ? Math.min(100, (o.gasto / o.orcamento) * 100) : null
  const estourou = o.orcamento != null && o.gasto > o.orcamento
  return (
    <Link href={`/imoveis/obras/${o.id}`}
      className="group bg-white border border-gray-200 rounded-2xl p-5 hover:shadow-md hover:border-amber-300 transition-all flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-1">
        <h3 className="font-semibold text-lg text-gray-900 leading-tight">{o.nome}</h3>
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${BADGE[st.cor]}`}>{st.label}</span>
      </div>
      <p className="text-xs text-gray-500 mb-3">
        {o.num_unidades != null && <>{o.num_unidades} unid.</>}
        {o.num_unidades != null && o.tipo_unidade && <span className="text-gray-300"> · </span>}
        {o.tipo_unidade}
        {o.proprietario && <> · {o.proprietario}</>}
      </p>

      <div className="mt-auto space-y-1">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Gasto</span>
          <span className="font-semibold text-gray-900">{brlObra(o.gasto)}</span>
        </div>
        {o.orcamento != null && (
          <div className="flex justify-between text-xs">
            <span className="text-gray-400">Orçamento</span>
            <span className="text-gray-500">{brlObra(o.orcamento)}</span>
          </div>
        )}
        {pct != null && (
          <div className="h-2 rounded-full bg-gray-100 overflow-hidden mt-1">
            <div className={`h-full rounded-full ${estourou ? 'bg-red-500' : 'bg-amber-500'}`} style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>
    </Link>
  )
}

export default async function ObrasPage() {
  await exigirImoveis()
  const todas = await listarObrasComTotais(true)
  const ativas = todas.filter(o => !o.oculto)
  const arquivadas = todas.filter(o => o.oculto)

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <Link href="/" className="hover:text-blue-600">Início</Link>
        <span>/</span>
        <Link href="/imoveis" className="hover:text-blue-600">Imóveis</Link>
        <span>/</span>
        <span className="text-gray-900 font-medium">Obras</span>
      </div>

      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🏗️</span>
          <h2 className="text-xl font-semibold text-gray-900">Obras</h2>
        </div>
        <NovaObraForm />
      </div>

      {ativas.length === 0 ? (
        <div className="text-center py-16 bg-white border border-dashed border-gray-300 rounded-2xl">
          <p className="text-4xl mb-2">🏗️</p>
          <p className="text-gray-500">Nenhuma obra ainda. Clique em <b>Nova obra</b> para começar.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {ativas.map(o => <ObraCard key={o.id} o={o} />)}
        </div>
      )}

      {arquivadas.length > 0 && (
        <div className="mt-10">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">🗄️ Arquivadas</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 opacity-70">
            {arquivadas.map(o => <ObraCard key={o.id} o={o} />)}
          </div>
        </div>
      )}
    </div>
  )
}
