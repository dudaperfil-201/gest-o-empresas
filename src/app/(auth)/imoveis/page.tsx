import Link from 'next/link'
import { exigirGestao } from '@/lib/auth'

// Hub da seção IMÓVEIS: dois cards de entrada.
//  • LOCAÇÃO        → a carteira de imóveis alugados (empresas, inquilinos, pagamentos).
//  • IMÓVEIS FAMÍLIA → os imóveis próprios da família, que NÃO estão locados.
const CARDS = [
  {
    href: '/imoveis/locacao',
    emoji: '🔑',
    titulo: 'LOCAÇÃO',
    desc: 'Carteira de imóveis alugados: empresas, inquilinos e pagamentos.',
    cor: 'blue',
  },
  {
    href: '/imoveis/familia',
    emoji: '🏠',
    titulo: 'IMÓVEIS FAMÍLIA',
    desc: 'Imóveis próprios da família (não locados), reunidos num só lugar.',
    cor: 'emerald',
  },
  {
    href: '/imoveis/obras',
    emoji: '🏗️',
    titulo: 'OBRAS',
    desc: 'Projetos de construção: custos, projetos e anexos de cada obra.',
    cor: 'amber',
  },
] as const

// Classes literais (Tailwind não gera classes montadas dinamicamente).
const CORES: Record<string, { borda: string; texto: string; bg: string; bgHover: string }> = {
  blue: { borda: 'hover:border-blue-400', texto: 'text-blue-700', bg: 'bg-blue-50', bgHover: 'group-hover:bg-blue-100' },
  emerald: { borda: 'hover:border-emerald-400', texto: 'text-emerald-700', bg: 'bg-emerald-50', bgHover: 'group-hover:bg-emerald-100' },
  amber: { borda: 'hover:border-amber-400', texto: 'text-amber-700', bg: 'bg-amber-50', bgHover: 'group-hover:bg-amber-100' },
}

export default async function ImoveisHubPage() {
  // Bloqueia "somente relatórios" (manda pros relatórios).
  await exigirGestao()

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <Link href="/" className="hover:text-blue-600">Início</Link>
        <span>/</span>
        <span className="text-gray-900 font-medium">Imóveis</span>
      </div>

      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Imóveis</h2>
        <p className="text-sm text-gray-500 mt-1">Escolha o que deseja ver.</p>
      </div>

      <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6">
        {CARDS.map(c => {
          const cor = CORES[c.cor]
          return (
            <Link key={c.href} href={c.href}
              className={`group bg-white border border-gray-200 rounded-2xl p-8 flex flex-col items-center text-center hover:shadow-md transition-all ${cor.borda}`}>
              <div className={`w-20 h-20 rounded-2xl ${cor.bg} flex items-center justify-center text-5xl ${cor.bgHover} transition-colors`}>
                {c.emoji}
              </div>
              <h3 className={`mt-5 text-xl font-bold ${cor.texto}`}>{c.titulo}</h3>
              <p className="mt-2 text-sm text-gray-500">{c.desc}</p>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
