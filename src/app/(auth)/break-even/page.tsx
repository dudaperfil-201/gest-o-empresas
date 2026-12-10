import Link from 'next/link'
import { exigirRelatorios } from '@/lib/auth'
import { getBreakEven } from '@/lib/financeiro/carregar'
import AbasRelatorios from '../AbasRelatorios'

const brl = (n: number) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Relatório BREAK EVEN (somente leitura): distribuição de lucros do mês corrente.
// A edição dos valores (Serginho/Eduardo) continua no painel da barra lateral do
// Financeiro — aqui é só consulta, para quem tem a categoria Relatórios.
export default async function BreakEvenPage() {
  await exigirRelatorios()

  const be = await getBreakEven()
  const total = be ? be.serginho + be.eduardo + be.rnxRendimento : 0
  const percentual = be?.percentual ?? 0.50
  const dezPct = total * percentual
  const porPessoa = dezPct / 3
  const pctLabel = (percentual * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%'
  const nomeMes = be ? new Date(be.ano, be.mes - 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) : ''

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <Link href="/" className="hover:text-blue-600">Início</Link>
        <span>/</span>
        <Link href="/relatorios" className="hover:text-blue-600">Relatório e Documentos</Link>
      </div>

      <AbasRelatorios atual="breakeven" />

      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">💸 Break Even</h2>
          <p className="text-sm text-gray-500 capitalize mt-0.5">{nomeMes || 'Sem dados ainda'}</p>
        </div>
        <a
          href="/api/break-even/export"
          className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
        >
          📥 Exportar Excel
        </a>
      </div>

      {!be ? (
        <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
          <p className="text-gray-500">Ainda não há dados de rendimento para calcular o Break Even.</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Itaú Serginho</span>
            <span className="text-sm font-semibold text-gray-800">{brl(be.serginho)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Itaú Eduardo</span>
            <span className="text-sm font-semibold text-gray-800">{brl(be.eduardo)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">RNX <span className="text-purple-500 text-xs">(auto)</span></span>
            <span className="text-sm font-semibold text-gray-800">{brl(be.rnxRendimento)}</span>
          </div>

          <div className="pt-3 mt-1 border-t border-gray-100 space-y-2">
            <div className="flex items-center justify-between text-gray-500">
              <span className="text-sm">Total rendido</span>
              <span className="font-semibold text-gray-800">{brl(total)}</span>
            </div>
            <div className="flex items-center justify-between text-gray-500">
              <span className="text-sm">{pctLabel}</span>
              <span className="font-semibold text-gray-800">{brl(dezPct)}</span>
            </div>
            <div className="flex items-center justify-between bg-purple-50 rounded-lg px-3 py-3 mt-1">
              <span className="text-sm font-semibold text-purple-700">Cada um (÷3)</span>
              <span className="text-lg font-bold text-purple-700">{brl(porPessoa)}</span>
            </div>
          </div>
        </div>
      )}

      <p className="text-xs text-gray-400 mt-4">
        Valores do mês corrente. RNX é calculado automaticamente pela diferença dos dois últimos meses de rendimento.
      </p>
    </div>
  )
}
