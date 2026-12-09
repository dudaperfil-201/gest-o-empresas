import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { exigirGestao } from '@/lib/auth'
import ListaImoveisFamilia, { type Imovel } from './ListaImoveisFamilia'

// IMÓVEIS FAMÍLIA — registro-mestre de todos os imóveis do grupo (locados e não locados),
// vindo da tabela `imoveis_grupo` (importada da planilha). Exibido AGRUPADO POR PROPRIETÁRIO.
// A lista (grupos recolhíveis + busca) é renderizada pelo client component ListaImoveisFamilia.

export default async function ImoveisFamiliaPage() {
  await exigirGestao()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('imoveis_grupo')
    .select('id, ordem, numero, descricao, proprietario, status, cidade, cad_imob, insc_imob, matricula, valor_texto, endereco')
    .order('ordem', { ascending: true })

  const imoveis = (data ?? []) as Imovel[]

  // Agrupa por proprietário (preserva a ordem da planilha dentro de cada grupo) e
  // ordena os grupos do maior para o menor.
  const mapa = new Map<string, Imovel[]>()
  for (const im of imoveis) {
    const chave = (im.proprietario ?? '').trim() || '(sem proprietário)'
    const arr = mapa.get(chave) ?? []
    arr.push(im)
    mapa.set(chave, arr)
  }
  const grupos = [...mapa.entries()].sort((a, b) => b[1].length - a[1].length)

  // Sugestões para os <datalist> do formulário de edição (proprietários e cidades já usados).
  const proprietariosLista = [...new Set(imoveis.map(i => (i.proprietario ?? '').trim()).filter(Boolean))].sort()
  const cidadesLista = [...new Set(imoveis.map(i => (i.cidade ?? '').trim()).filter(Boolean))].sort()

  const up = (s: string | null) => (s ?? '').toUpperCase()
  // Da família = patrimônio comum (IMOVEL DA FAMILIA); pessoal = de um membro específico.
  const totalFamilia = imoveis.filter(i => { const s = up(i.status); return (s.includes('FAMILIA') || s.includes('FAMÍLIA')) && !s.includes('PESSOAL') }).length
  const totalPessoal = imoveis.filter(i => up(i.status).includes('PESSOAL')).length

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <Link href="/" className="hover:text-blue-600">Início</Link>
        <span>/</span>
        <Link href="/imoveis" className="hover:text-blue-600">Imóveis</Link>
        <span>/</span>
        <span className="text-gray-900 font-medium">Imóveis Família</span>
      </div>

      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900">🏠 Imóveis Família</h2>
        <p className="text-sm text-gray-500 mt-0.5">Todos os imóveis do grupo, agrupados por proprietário.</p>
      </div>

      {error ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 text-sm text-amber-800">
          Não consegui carregar os imóveis ({error.message}). Verifique se a tabela
          <code className="mx-1 px-1 rounded bg-amber-100">imoveis_grupo</code> já foi criada.
        </div>
      ) : imoveis.length === 0 ? (
        <div className="bg-white border border-dashed border-emerald-300 rounded-2xl p-10 text-center">
          <p className="text-5xl mb-3">🏠</p>
          <h3 className="text-lg font-semibold text-gray-900">Nenhum imóvel cadastrado ainda</h3>
          <p className="text-sm text-gray-500 mt-2">Assim que a planilha for importada, os imóveis aparecem aqui.</p>
        </div>
      ) : (
        <>
          {/* Resumo */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            <div className="text-center bg-emerald-50 rounded-lg py-4 px-2">
              <p className="text-2xl font-bold text-emerald-600">{imoveis.length}</p>
              <p className="text-xs text-emerald-700 font-medium mt-0.5">IMÓVEIS</p>
            </div>
            <div className="text-center bg-slate-100 rounded-lg py-4 px-2">
              <p className="text-2xl font-bold text-slate-600">{grupos.length}</p>
              <p className="text-xs text-slate-700 font-medium mt-0.5">PROPRIETÁRIOS</p>
            </div>
            <div className="text-center bg-teal-50 rounded-lg py-4 px-2">
              <p className="text-2xl font-bold text-teal-600">{totalFamilia}</p>
              <p className="text-xs text-teal-700 font-medium mt-0.5">DA FAMÍLIA</p>
            </div>
            <div className="text-center bg-blue-50 rounded-lg py-4 px-2">
              <p className="text-2xl font-bold text-blue-600">{totalPessoal}</p>
              <p className="text-xs text-blue-700 font-medium mt-0.5">PESSOAL</p>
            </div>
          </div>

          {/* Grupos recolhíveis por proprietário (fechados por padrão) + busca. */}
          <ListaImoveisFamilia grupos={grupos} proprietarios={proprietariosLista} cidades={cidadesLista} />
        </>
      )}
    </div>
  )
}
