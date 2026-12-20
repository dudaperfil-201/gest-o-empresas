import Link from 'next/link'
import { exigirRelatorios } from '@/lib/auth'
import { getBreakEven } from '@/lib/financeiro/carregar'
import { calcularBreakEven } from '@/lib/financeiro/breakEven'
import AbasRelatorios from '../AbasRelatorios'
import BotaoPdfBreakEven from '../BotaoPdfBreakEven'

const brl = (n: number) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const pct = (p: number) => (p * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%'

// Relatório BREAK EVEN (somente leitura): distribuição familiar do mês corrente.
// A edição dos valores (Serginho/Eduardo/percentual) continua no painel da barra lateral
// do Financeiro — aqui é só consulta, para quem tem a categoria Relatórios.
export default async function BreakEvenPage() {
  await exigirRelatorios()

  const be = await getBreakEven()
  const c = be ? calcularBreakEven(be) : null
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
        <div className="flex items-center gap-2 flex-wrap">
          {be && c && (
            <BotaoPdfBreakEven
              ano={be.ano} mes={be.mes}
              serginho={be.serginho} eduardo={be.eduardo} rnx={be.rnx}
              total={c.total} percentual={c.percentual} distribuir={c.distribuir}
              pEduardo={c.eduardo} pSergioFilho={c.sergioFilho} pRoseli={c.roseli}
            />
          )}
          <a
            href="/api/break-even/export"
            className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
          >
            📥 Exportar Excel
          </a>
        </div>
      </div>

      {!be || !c ? (
        <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
          <p className="text-gray-500">Ainda não há dados para calcular o Break Even.</p>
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
            <span className="text-sm font-semibold text-gray-800">{brl(be.rnx)}</span>
          </div>

          <div className="pt-3 mt-1 border-t border-gray-100 space-y-2">
            <div className="flex items-center justify-between text-gray-500">
              <span className="text-sm">Total rendido</span>
              <span className="font-semibold text-gray-800">{brl(c.total)}</span>
            </div>
            <div className="flex items-center justify-between text-gray-500">
              <span className="text-sm">{pct(c.percentual)} a distribuir</span>
              <span className="font-semibold text-gray-800">{brl(c.distribuir)}</span>
            </div>
          </div>

          <div className="pt-3 mt-1 border-t border-gray-100 space-y-2">
            <div className="flex items-center justify-between bg-purple-50 rounded-lg px-3 py-3">
              <span className="text-sm font-semibold text-purple-700">Eduardo <span className="text-purple-400 text-xs">45%</span></span>
              <span className="text-lg font-bold text-purple-700">{brl(c.eduardo)}</span>
            </div>
            <div className="flex items-center justify-between bg-purple-50 rounded-lg px-3 py-3">
              <span className="text-sm font-semibold text-purple-700">Sérgio Filho <span className="text-purple-400 text-xs">45%</span></span>
              <span className="text-lg font-bold text-purple-700">{brl(c.sergioFilho)}</span>
            </div>
            <div className="flex items-center justify-between bg-pink-50 rounded-lg px-3 py-3">
              <span className="text-sm font-semibold text-pink-700">Roseli <span className="text-pink-400 text-xs">10%</span></span>
              <span className="text-lg font-bold text-pink-700">{brl(c.roseli)}</span>
            </div>
          </div>
        </div>
      )}

      <p className="text-xs text-gray-400 mt-4">
        Serginho e Eduardo digitados; RNX automático (diferença dos dois últimos meses). Distribui-se o percentual
        do mês sobre o total: Eduardo 45%, Sérgio Filho 45%, Roseli 10%.
      </p>
    </div>
  )
}
