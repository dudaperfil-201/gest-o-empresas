import Link from 'next/link'
import { exigirRelatorios } from '@/lib/auth'

// Hub da área RELATÓRIOS. Dois "cards divididos" (cada um = um assunto, com 2 metades
// clicáveis) + o Break Even como card inteiro embaixo:
//   [ ALUGUÉIS: Mês a mês | Em atraso ]   [ APLICAÇÕES: Detalhado | Por Pessoa ]
//   [ ------------------ BREAK EVEN (largura total) ------------------ ]

type Meia = { href: string; emoji: string; titulo: string; desc: string }
type Cor = { header: string; headerTxt: string; titulo: string; hover: string }

const CORES: Record<string, Cor> = {
  indigo: { header: 'bg-indigo-50 border-indigo-100', headerTxt: 'text-indigo-700', titulo: 'text-indigo-700', hover: 'hover:bg-indigo-50' },
  rose: { header: '', headerTxt: '', titulo: 'text-rose-700', hover: 'hover:bg-rose-50' },
  emerald: { header: 'bg-emerald-50 border-emerald-100', headerTxt: 'text-emerald-700', titulo: 'text-emerald-700', hover: 'hover:bg-emerald-50' },
}

function Metade({ m, cor }: { m: Meia; cor: Cor }) {
  return (
    <Link href={m.href}
      className={`group flex-1 p-5 flex flex-col items-center text-center transition-colors ${cor.hover}`}>
      <span className="text-4xl">{m.emoji}</span>
      <span className={`mt-2 text-base font-bold ${cor.titulo}`}>{m.titulo}</span>
      <span className="mt-1 text-xs text-gray-500">{m.desc}</span>
    </Link>
  )
}

function CartaoDividido({ titulo, emoji, corHeader, esquerda, corEsq, direita, corDir }: {
  titulo: string; emoji: string; corHeader: Cor; esquerda: Meia; corEsq: Cor; direita: Meia; corDir: Cor
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden hover:shadow-md transition-all">
      <div className={`px-4 py-2 text-center text-sm font-bold uppercase tracking-wide border-b ${corHeader.header} ${corHeader.headerTxt}`}>
        {emoji} {titulo}
      </div>
      <div className="flex divide-x divide-gray-200">
        <Metade m={esquerda} cor={corEsq} />
        <Metade m={direita} cor={corDir} />
      </div>
    </div>
  )
}

export default async function RelatoriosCardsPage() {
  await exigirRelatorios()

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <Link href="/" className="hover:text-blue-600">Início</Link>
        <span>/</span>
        <Link href="/relatorios" className="hover:text-blue-600">Relatório e Documentos</Link>
        <span>/</span>
        <span className="text-gray-900 font-medium">Relatórios</span>
      </div>

      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Relatórios</h2>
        <p className="text-sm text-gray-500 mt-1">Qual relatório você quer abrir?</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* ALUGUÉIS: mês a mês | em atraso */}
        <CartaoDividido
          titulo="Aluguéis" emoji="📄" corHeader={CORES.indigo}
          esquerda={{ href: '/relatorio/mensal', emoji: '📄', titulo: 'Mês a mês', desc: 'Recebidos e pendentes' }} corEsq={CORES.indigo}
          direita={{ href: '/relatorio-atraso', emoji: '⚠️', titulo: 'Em atraso', desc: 'Inquilinos atrasados' }} corDir={CORES.rose}
        />

        {/* APLICAÇÕES: detalhado | por pessoa */}
        <CartaoDividido
          titulo="Aplicações" emoji="💰" corHeader={CORES.emerald}
          esquerda={{ href: '/relatorio/aplicacoes', emoji: '📋', titulo: 'Detalhado', desc: 'Por instituição e ativo' }} corEsq={CORES.emerald}
          direita={{ href: '/relatorio/aplicacoes/instituicao', emoji: '🏦', titulo: 'Por Pessoa', desc: 'Só o total de cada carteira' }} corDir={CORES.emerald}
        />

        {/* BREAK EVEN: card inteiro, largura total */}
        <Link href="/break-even"
          className="sm:col-span-2 group bg-white border border-gray-200 rounded-2xl p-6 flex flex-col items-center text-center hover:shadow-md hover:border-amber-400 transition-all">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center text-4xl group-hover:bg-amber-100 transition-colors">💸</div>
          <h3 className="mt-3 text-xl font-bold text-amber-700">BREAK EVEN</h3>
          <p className="mt-1 text-sm text-gray-500">Distribuição de lucros e ponto de equilíbrio.</p>
        </Link>
      </div>
    </div>
  )
}
