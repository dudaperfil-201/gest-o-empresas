import Link from 'next/link'
import { exigirImoveis } from '@/lib/auth'
import { listarObrasComTotais } from '@/app/actions/obras'
import { type ObraComGasto } from '@/lib/obras'
import NovaObraForm from './NovaObraForm'

// Card limpo: só o ícone + o nome da obra. Todos os detalhes (status, unidades,
// custos, orçamento, retorno, documentos) ficam dentro, no detalhe da obra.
function ObraCard({ o }: { o: ObraComGasto }) {
  return (
    <Link href={`/imoveis/obras/${o.id}`}
      className="group bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-md hover:border-amber-300 transition-all flex flex-col items-center text-center">
      <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center text-4xl group-hover:bg-amber-100 transition-colors">🏗️</div>
      <h3 className="mt-4 font-bold text-lg text-gray-900 leading-tight">{o.nome}</h3>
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
