import { redirect } from 'next/navigation'
import { logout } from '@/app/actions/auth'
import { getSessao } from '@/lib/auth'
import Link from 'next/link'
import IndicadoresPanel from './IndicadoresPanel'
import IndicadoresImoveis from './IndicadoresImoveis'
import BreakEven from './BreakEven'
import GraficoEvolucao from './GraficoEvolucao'
import SoNoFinanceiro from './SoNoFinanceiro'
import SoNosImoveis from './SoNosImoveis'
import PainelColapsavel from './PainelColapsavel'
import { getBreakEven, getEvolucaoPatrimonio } from '@/lib/financeiro/carregar'

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const sessao = await getSessao()
  if (!sessao) redirect('/login')
  const ehAdmin = sessao.ehAdmin
  const podeImoveis = sessao.podeImoveis
  const podeFinanceiro = sessao.podeFinanceiro
  const podeFrota = sessao.podeFrota
  const podeRelatorios = sessao.podeRelatorios
  // Break Even do mês corrente (RNX auto + valores salvos) — só para quem vê o Financeiro.
  const breakEven = podeFinanceiro ? await getBreakEven() : null
  // Evolução do patrimônio total (gráfico) — só para quem vê o Financeiro.
  const evolucao = podeFinanceiro ? await getEvolucaoPatrimonio() : []

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* Topo: apenas o logotipo. No desktop, um espaçador invisível com a MESMA largura da
          barra lateral (mesmo botão mais largo + o gap) empurra o logo para que ele fique
          centralizado SOBRE O CONTEÚDO, não sobre a tela inteira. No mobile (sem barra) o
          espaçador some e o logo centraliza na tela. */}
      <header className="bg-white shadow-sm px-4 md:px-6 py-2 flex items-center">
        <div aria-hidden className="hidden md:block mr-4 shrink-0 invisible">
          <span className="block px-4 py-2 text-sm font-medium border rounded-lg whitespace-nowrap">📊 Relatório e Documentos</span>
        </div>
        <div className="flex-1 flex justify-center">
          <Link href="/" className="shrink-0">
            <img src="/logo-hase.png" alt="HASE Management" className="h-48 w-auto object-contain" />
          </Link>
        </div>
      </header>

      {/* Conteúdo: botões compactos à esquerda, ao lado das empresas */}
      <div className="flex-1 flex gap-4 p-4 md:p-6 pb-24 md:pb-6">
        <nav className="hidden md:flex flex-col gap-2 shrink-0">
          <Link href="/" className="px-4 py-2 text-sm font-medium text-blue-700 border border-blue-200 rounded-lg bg-white hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all whitespace-nowrap">
            🏠 Início
          </Link>
          {podeImoveis && (
            <Link href="/imoveis" className="px-4 py-2 text-sm font-medium text-blue-700 border border-blue-200 rounded-lg bg-white hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all whitespace-nowrap">
              🏢 Imóveis
            </Link>
          )}
          {podeFrota && (
            <Link href="/frota" className="px-4 py-2 text-sm font-medium text-amber-700 border border-amber-200 rounded-lg bg-white hover:bg-amber-600 hover:text-white hover:border-amber-600 transition-all whitespace-nowrap">
              🚗 Frota
            </Link>
          )}
          {podeFinanceiro && (
            <Link href="/financeiro" className="px-4 py-2 text-sm font-medium text-green-700 border border-green-200 rounded-lg bg-white hover:bg-green-600 hover:text-white hover:border-green-600 transition-all whitespace-nowrap">
              💰 Financeiro
            </Link>
          )}
          {podeRelatorios && (
            <Link href="/relatorios" className="px-4 py-2 text-sm font-medium text-indigo-700 border border-indigo-200 rounded-lg bg-white hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all whitespace-nowrap">
              📊 Relatório e Documentos
            </Link>
          )}
          {ehAdmin && (
            <Link href="/sucessao" className="px-4 py-2 text-sm font-medium text-rose-700 border border-rose-200 rounded-lg bg-white hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-all whitespace-nowrap">
              🧬 Sucessão
            </Link>
          )}
          {ehAdmin && (
            <Link href="/usuarios" className="px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg bg-white hover:bg-gray-700 hover:text-white hover:border-gray-700 transition-all whitespace-nowrap">
              👥 Usuários
            </Link>
          )}
          <form action={logout} className="mt-1">
            <button type="submit" className="w-full px-4 py-2 text-sm text-gray-500 border border-gray-200 rounded-lg bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all">
              Sair
            </button>
          </form>

          {/* Indicadores da parte de IMÓVEIS: só CUB, IPCA, IGP-M, CDI e Selic (índices de
              reajuste). Aparece na seção de Imóveis, para quem tem Imóveis. */}
          {podeImoveis && (
            <SoNosImoveis>
              <PainelColapsavel titulo="📊 Indicadores" defaultOpen>
                <IndicadoresImoveis />
              </PainelColapsavel>
            </SoNosImoveis>
          )}

          {/* Indicadores, Break Even e Gráfico: só na seção Financeiro (não no Início/Imóveis) */}
          {podeFinanceiro && (
            <SoNoFinanceiro>
              {/* Indicadores (câmbio, juros, CUB, Treasury, Tesouro IPCA+) — sanfona */}
              <PainelColapsavel titulo="📊 Indicadores">
                <IndicadoresPanel />
              </PainelColapsavel>
              {/* Break Even: distribuição de lucros (% ÷ 3) — sanfona */}
              {breakEven && (
                <PainelColapsavel titulo="💸 Break Even">
                  <BreakEven ano={breakEven.ano} mes={breakEven.mes} rnxRendimento={breakEven.rnxRendimento}
                    serginho={breakEven.serginho} eduardo={breakEven.eduardo} percentual={breakEven.percentual} />
                </PainelColapsavel>
              )}
              {/* Gráfico da evolução do patrimônio total */}
              {evolucao.length >= 2 && <GraficoEvolucao pontos={evolucao} />}
            </SoNoFinanceiro>
          )}
        </nav>

        <main className="flex-1 min-w-0">{children}</main>
      </div>

      {/* Menu inferior (mobile) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-10 bg-white border-t border-gray-200 flex items-center justify-around px-1 py-2">
        <Link href="/" className="flex flex-col items-center gap-0.5 px-3 py-1 text-blue-700">
          <span className="text-xl">🏠</span>
          <span className="text-[10px] font-medium">Início</span>
        </Link>
        {podeImoveis && (
          <Link href="/imoveis" className="flex flex-col items-center gap-0.5 px-3 py-1 text-blue-700">
            <span className="text-xl">🏢</span>
            <span className="text-[10px] font-medium">Imóveis</span>
          </Link>
        )}
        {podeFrota && (
          <Link href="/frota" className="flex flex-col items-center gap-0.5 px-3 py-1 text-amber-700">
            <span className="text-xl">🚗</span>
            <span className="text-[10px] font-medium">Frota</span>
          </Link>
        )}
        {podeFinanceiro && (
          <Link href="/financeiro" className="flex flex-col items-center gap-0.5 px-3 py-1 text-green-700">
            <span className="text-xl">💰</span>
            <span className="text-[10px] font-medium">Financeiro</span>
          </Link>
        )}
        {podeRelatorios && (
          <Link href="/relatorios" className="flex flex-col items-center gap-0.5 px-3 py-1 text-indigo-700">
            <span className="text-xl">📊</span>
            <span className="text-[10px] font-medium">Relat. e Docs</span>
          </Link>
        )}
        {ehAdmin && (
          <Link href="/sucessao" className="flex flex-col items-center gap-0.5 px-3 py-1 text-rose-700">
            <span className="text-xl">🧬</span>
            <span className="text-[10px] font-medium">Sucessão</span>
          </Link>
        )}
        {ehAdmin && (
          <Link href="/usuarios" className="flex flex-col items-center gap-0.5 px-3 py-1 text-gray-600">
            <span className="text-xl">👥</span>
            <span className="text-[10px] font-medium">Usuários</span>
          </Link>
        )}
        <form action={logout}>
          <button type="submit" className="flex flex-col items-center gap-0.5 px-4 py-1 text-gray-500">
            <span className="text-xl">🚪</span>
            <span className="text-[10px] font-medium">Sair</span>
          </button>
        </form>
      </nav>
    </div>
  )
}
