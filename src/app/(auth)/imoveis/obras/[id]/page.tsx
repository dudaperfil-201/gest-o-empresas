import Link from 'next/link'
import { notFound } from 'next/navigation'
import { exigirImoveis } from '@/lib/auth'
import { getObra } from '@/app/actions/obras'
import { listarDocsObra } from '@/app/actions/obras-docs'
import ObraAcoes from './ObraAcoes'
import ObraAbas from './ObraAbas'

export default async function ObraPage({ params }: { params: Promise<{ id: string }> }) {
  await exigirImoveis()
  const { id } = await params
  const data = await getObra(id)
  if (!data) notFound()
  const { obra, custos } = data
  const docs = await listarDocsObra(id)

  return (
    <div className="max-w-4xl mx-auto">
      {/* Caminho + ações (só o essencial; toda informação mora nos 4 cards) */}
      <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
        <div className="flex items-center gap-2 text-sm text-gray-500 min-w-0">
          <Link href="/imoveis/obras" className="hover:text-blue-600">Obras</Link>
          <span>/</span>
          <span className="text-gray-900 font-medium truncate">{obra.nome}</span>
          {obra.oculto && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">Arquivada</span>}
        </div>
        <ObraAcoes obra={obra} />
      </div>

      {/* Os 4 cards: Observações · Custos · Retorno esperado · Documentos e contratos */}
      <ObraAbas obra={obra} custos={custos} docsIniciais={docs} />
    </div>
  )
}
