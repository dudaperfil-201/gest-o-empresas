import Link from 'next/link'
import { exigirRelatorios } from '@/lib/auth'
import { montarRelatorioApps, type CarteiraRel } from '@/lib/financeiro/relatorioApps'
import AbasRelatorios from '../../AbasRelatorios'
import AbasAplicacoes from './AbasAplicacoes'
import BotaoPdfApps from './BotaoPdfApps'

const brl = (n: number) => 'R$ ' + (n ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
const usd = (n: number) => 'US$ ' + (n ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
const pct1 = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const fmtCambio = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })

export default async function RelatorioAplicacoesPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  await exigirRelatorios()
  const sp = await searchParams
  const d = await montarRelatorioApps(sp.mes ? parseInt(sp.mes, 10) : undefined)

  const ultimoNavegavel = d.navMeses.length - 1
  const mesAnterior = d.i > 0 ? d.i : null
  const mesProximo = d.i < ultimoNavegavel ? d.i + 2 : null

  const Detalhe = (c: CarteiraRel) => (
    <div key={c.slug} className="bg-white border border-gray-200 rounded-xl mb-4 overflow-hidden break-inside-avoid">
      <div className={`px-5 py-3 flex items-center justify-between gap-3 ${c.tipo === 'brasil' ? 'bg-blue-600' : 'bg-teal-600'} text-white`}>
        <h3 className="font-semibold">{c.nome}</h3>
        <div className="text-right">
          {c.temMes ? (
            <>
              <span className="font-bold">{brl(c.saldo)}</span>
              {c.saldoUsd > 0 && <span className="text-white/80 text-xs ml-2">{usd(c.saldoUsd)}</span>}
              {c.variacaoPct != null && (
                <span className="ml-2 text-xs bg-black/20 rounded px-1.5 py-0.5">
                  {c.subiu ? '▲' : '▼'} {c.subiu ? '+' : '−'}{pct1(Math.abs(c.variacaoPct))}%
                </span>
              )}
            </>
          ) : <span className="text-white/80 text-sm">Aguardando extrato</span>}
        </div>
      </div>
      {c.instituicoes.length > 0 ? (
        <table className="w-full text-sm">
          <tbody>
            {c.instituicoes.map(inst => (
              <FragmentoInstituicao key={inst.banco} inst={inst} />
            ))}
          </tbody>
        </table>
      ) : (
        <p className="px-5 py-3 text-sm text-gray-400 italic">Sem lançamentos no mês.</p>
      )}
    </div>
  )

  function FragmentoInstituicao({ inst }: { inst: CarteiraRel['instituicoes'][number] }) {
    if (inst.pendente) {
      return (
        <tr className="border-b border-gray-50">
          <td className="px-5 py-2 text-red-600 italic" colSpan={3}>{inst.banco} — aguardando extrato</td>
        </tr>
      )
    }
    return (
      <>
        <tr className="bg-gray-50 border-b border-gray-100 font-semibold text-gray-800">
          <td className="px-5 py-2">{inst.banco}</td>
          <td className="px-5 py-2 text-right whitespace-nowrap">{brl(inst.subtotal)}</td>
          <td className="px-5 py-2"></td>
        </tr>
        {inst.ativos.map((a, idx) => {
          const orig = a.moeda === 'US$' && a.valorMoeda ? usd(a.valorMoeda) : a.moeda === '€' && a.valorMoeda ? `€ ${a.valorMoeda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : null
          return (
            <tr key={idx} className="border-b border-gray-50 last:border-0 text-gray-700">
              <td className="px-5 py-1.5 pl-8">{a.nome}{orig && <span className="text-gray-400 text-xs ml-2">{orig}</span>}</td>
              <td className="px-5 py-1.5 text-right whitespace-nowrap">{brl(a.valor)}</td>
              <td className="px-5 py-1.5 text-right whitespace-nowrap text-xs">
                {a.variacaoPct != null && (
                  <span className={a.variacaoPct >= 0 ? 'text-green-600' : 'text-red-500'}>
                    {a.variacaoPct >= 0 ? '+' : '−'}{pct1(Math.abs(a.variacaoPct))}%
                  </span>
                )}
              </td>
            </tr>
          )
        })}
      </>
    )
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <Link href="/" className="hover:text-blue-600">Início</Link>
        <span>/</span>
        <Link href="/relatorios" className="hover:text-blue-600">Relatório e Documentos</Link>
      </div>

      <AbasRelatorios atual="aplicacoes" />
      <AbasAplicacoes atual="detalhado" />

      <div className="flex items-center justify-between mb-5 gap-3 flex-wrap">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">💰 Relatório de Aplicações</h2>
          <p className="text-sm text-gray-500 capitalize mt-0.5">{d.nomeMes}/{d.navMeses[d.i].ano}</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/api/relatorio/aplicacoes/export?mes=${d.i + 1}`}
            className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
          >
            📥 Exportar Excel
          </a>
          <BotaoPdfApps dados={d} />
        </div>
      </div>

      {/* Patrimônio total + navegação */}
      <div className="bg-green-600 text-white rounded-xl p-5 mb-3 flex items-center justify-between gap-3 text-xl font-bold tracking-wide">
        <span className="uppercase flex items-center gap-2">
          Patrimônio total
          {d.parcial && <span className="text-[10px] font-semibold bg-yellow-400 text-yellow-900 px-1.5 py-0.5 rounded">PARCIAL</span>}
        </span>
        <span className="flex items-center gap-2 sm:gap-4">
          {mesAnterior ? (
            <Link href={`/relatorio/aplicacoes?mes=${mesAnterior}`} aria-label="Mês anterior"
              className="w-8 h-8 flex items-center justify-center rounded-full bg-green-700 hover:bg-green-800 text-2xl leading-none">‹</Link>
          ) : <span className="w-8 h-8 flex items-center justify-center rounded-full bg-green-700/40 text-2xl leading-none opacity-40">‹</span>}
          <span className="min-w-[9rem] text-center">{d.mesAno}</span>
          {mesProximo ? (
            <Link href={`/relatorio/aplicacoes?mes=${mesProximo}`} aria-label="Próximo mês"
              className="w-8 h-8 flex items-center justify-center rounded-full bg-green-700 hover:bg-green-800 text-2xl leading-none">›</Link>
          ) : <span className="w-8 h-8 flex items-center justify-center rounded-full bg-green-700/40 text-2xl leading-none opacity-40">›</span>}
        </span>
        <span className="flex flex-col items-end leading-tight">
          <span>{brl(d.totalGeral)}</span>
          {d.totalAnterior != null && d.variacaoPct != null && (
            <span className="text-xs font-normal text-white/85 mt-1">
              {d.mesAnteriorAbrev}: {brl(d.totalAnterior)}
              <span className="ml-2 bg-green-800/60 rounded px-1.5 py-0.5">
                {d.subiu ? '▲' : '▼'} {d.subiu ? '+' : '−'}{pct1(Math.abs(d.variacaoPct))}%
              </span>
            </span>
          )}
        </span>
      </div>

      {d.parcial && (
        <div className="mb-4 text-sm text-yellow-700 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2">
          Mês em construção — {d.nPendentes} carteira(s) ainda incompleta(s). O total soma só o que já foi importado.
        </div>
      )}

      {/* Brasil × Internacional */}
      <div className="grid grid-cols-2 gap-4 mb-2">
        <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
          <p className="text-sm text-gray-500">🇧🇷 Brasil</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{brl(d.totalBrasil)}</p>
          <p className="text-xs text-gray-400 mt-0.5">{pct1(d.pctBrasil)}% da carteira</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
          <p className="text-sm text-gray-500">🌎 Internacional</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{brl(d.totalIntl)}</p>
          <p className="text-xs text-gray-400 mt-0.5">{pct1(d.pctIntl)}% da carteira</p>
        </div>
      </div>
      {(d.cambioDolar || d.cambioEuro) && (
        <p className="text-xs text-gray-600 mb-6 text-right">
          💵 Câmbio do mês:
          {d.cambioDolar && <> US$&nbsp;1&nbsp;=&nbsp;R$&nbsp;{fmtCambio(d.cambioDolar)}</>}
          {d.cambioDolar && d.cambioEuro && <span className="text-gray-300"> · </span>}
          {d.cambioEuro && <> €&nbsp;1&nbsp;=&nbsp;R$&nbsp;{fmtCambio(d.cambioEuro)}</>}
        </p>
      )}

      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3 mt-2">🇧🇷 Brasil</h3>
      {d.brasil.map(Detalhe)}

      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3 mt-6">🌎 Internacional</h3>
      {d.internacional.map(Detalhe)}
    </div>
  )
}
