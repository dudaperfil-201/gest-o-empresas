import Link from 'next/link'

// Sub-alternador das duas visões de Aplicações: Detalhado (com ativos) × Por Instituição/Pessoa
// (só o total de cada carteira). `atual` destaca a visão da página.
const ABAS = [
  { chave: 'detalhado', href: '/relatorio/aplicacoes', label: '📋 Detalhado' },
  { chave: 'instituicao', href: '/relatorio/aplicacoes/instituicao', label: '🏦 Por Instituição/Pessoa' },
] as const

export default function AbasAplicacoes({ atual }: { atual: 'detalhado' | 'instituicao' }) {
  return (
    <div className="flex flex-wrap gap-2 mb-5">
      {ABAS.map(a => (
        <Link key={a.chave} href={a.href}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
            a.chave === atual
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50'
          }`}>
          {a.label}
        </Link>
      ))}
    </div>
  )
}
