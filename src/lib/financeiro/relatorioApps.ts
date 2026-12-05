// Monta o RELATÓRIO MENSAL DAS APLICAÇÕES FINANCEIRAS do grupo — o retrato de um mês:
// patrimônio total, divisão Brasil × Internacional, e cada carteira aberta por
// instituição e ativo (com variação do mês e câmbio). É a fonte única da tela, do
// export Excel e do PDF — todos leem daqui para não divergirem.

import {
  saldoCarteira, saldoConta, carteiraTemMes, carteiraParcial,
  contaRelevanteNoMes, contaTemMes, saldoCarteiraUsd, type Carteira,
} from './dados'
import { carregarFinanceiro, proximoMes, type Mes } from './carregar'

export type AtivoRel = { nome: string; valor: number; moeda?: string; valorMoeda?: number; variacaoPct?: number }
export type InstituicaoRel = { banco: string; temMes: boolean; pendente: boolean; subtotal: number; ativos: AtivoRel[] }
export type CarteiraRel = {
  slug: string; nome: string; tipo: 'brasil' | 'internacional'
  temMes: boolean; parcial: boolean; saldo: number; saldoUsd: number
  saldoAnterior: number | null; variacaoPct: number | null; subiu: boolean
  instituicoes: InstituicaoRel[]; pendentes: string[]
}
export type RelatorioApps = {
  i: number; meses: Mes[]; navMeses: Mes[]
  nomeMes: string; mesAno: string; geradoEm: string
  totalGeral: number; totalBrasil: number; totalIntl: number; pctBrasil: number; pctIntl: number
  totalAnterior: number | null; variacaoPct: number | null; subiu: boolean; mesAnteriorAbrev: string | null
  cambioDolar: number | null; cambioEuro: number | null
  parcial: boolean; nPendentes: number
  brasil: CarteiraRel[]; internacional: CarteiraRel[]
  evolucao: PontoEvolucao[]
}

// Patrimônio total do grupo em cada mês COM dado — alimenta o gráfico de evolução do PDF.
export type PontoEvolucao = { abrev: string; mes: number; ano: number; total: number; parcial: boolean }

// Último mês COM dado da carteira (para ordenar por grandeza real mesmo com o mês atual pendente).
function ultimoComDado(c: Carteira, meses: Mes[]): number {
  for (let k = meses.length - 1; k >= 0; k--) if (carteiraTemMes(c, k)) return k
  return -1
}

function montarCarteira(c: Carteira, i: number): CarteiraRel {
  const temMes = carteiraTemMes(c, i)
  const parcial = carteiraParcial(c, i)
  const saldo = saldoCarteira(c, i)
  const saldoUsd = saldoCarteiraUsd(c, i)

  // Variação vs mês anterior — só quando ambos os meses da carteira estão completos.
  const podeVar = temMes && i > 0 && !parcial && !carteiraParcial(c, i - 1) && carteiraTemMes(c, i - 1)
  const saldoAnterior = podeVar ? saldoCarteira(c, i - 1) : null
  const variacaoPct = saldoAnterior && saldoAnterior !== 0 ? ((saldo - saldoAnterior) / saldoAnterior) * 100 : null
  const subiu = saldoAnterior !== null && saldo >= saldoAnterior

  const instituicoes: InstituicaoRel[] = []
  const pendentes: string[] = []
  for (const ct of c.contas) {
    if (!contaRelevanteNoMes(ct, i)) continue
    const tem = contaTemMes(ct, i)
    if (!tem) { pendentes.push(ct.banco); instituicoes.push({ banco: ct.banco, temMes: false, pendente: true, subtotal: 0, ativos: [] }); continue }
    const ativos: AtivoRel[] = []
    for (const inv of ct.investimentos) {
      const v = inv.valores?.[i]
      if (v == null) continue
      ativos.push({
        nome: inv.nome, valor: v, moeda: inv.moeda,
        valorMoeda: inv.valoresMoeda?.[i] ?? undefined,
        variacaoPct: inv.variacoes?.[i] ?? undefined,
      })
    }
    instituicoes.push({ banco: ct.banco, temMes: true, pendente: false, subtotal: saldoConta(ct, i), ativos })
  }

  return { slug: c.slug, nome: c.nome, tipo: c.tipo, temMes, parcial, saldo, saldoUsd, saldoAnterior, variacaoPct, subiu, instituicoes, pendentes }
}

export async function montarRelatorioApps(mesParam?: number): Promise<RelatorioApps> {
  const { carteiras, meses } = await carregarFinanceiro()
  const navMeses = [...meses, proximoMes(meses)]
  const ultimoReal = meses.length - 1
  const ultimoNavegavel = navMeses.length - 1
  let i = mesParam ? mesParam - 1 : ultimoReal
  if (isNaN(i) || i < 0) i = 0
  if (i > ultimoNavegavel) i = ultimoNavegavel

  const ordenadas = [...carteiras].sort((a, b) => {
    const ka = ultimoComDado(a, meses), kb = ultimoComDado(b, meses)
    return (kb >= 0 ? saldoCarteira(b, kb) : 0) - (ka >= 0 ? saldoCarteira(a, ka) : 0)
  })

  const brasil = ordenadas.filter(c => c.tipo === 'brasil').map(c => montarCarteira(c, i))
  const internacional = ordenadas.filter(c => c.tipo === 'internacional').map(c => montarCarteira(c, i))

  const totalBrasil = brasil.filter(c => c.temMes).reduce((s, c) => s + c.saldo, 0)
  const totalIntl = internacional.filter(c => c.temMes).reduce((s, c) => s + c.saldo, 0)
  const totalGeral = totalBrasil + totalIntl
  const pct = (v: number) => totalGeral > 0 ? (v / totalGeral) * 100 : 0

  // Patrimônio total do mês anterior — só quando TODAS as carteiras estão completas nos dois meses.
  const mesCompleto = (k: number) => k >= 0 && carteiras.every(c => carteiraTemMes(c, k) && !carteiraParcial(c, k))
  const podeVar = i > 0 && mesCompleto(i) && mesCompleto(i - 1)
  const totalAnterior = podeVar ? carteiras.reduce((s, c) => s + saldoCarteira(c, i - 1), 0) : null
  const variacaoPct = totalAnterior && totalAnterior !== 0 ? ((totalGeral - totalAnterior) / totalAnterior) * 100 : null
  const subiu = totalAnterior !== null && totalGeral >= totalAnterior

  // Câmbio efetivamente usado no mês (R$ ÷ moeda original de algum ativo internacional).
  let cambioDolar: number | null = null
  let cambioEuro: number | null = null
  for (const c of internacional) {
    for (const inst of c.instituicoes) {
      for (const a of inst.ativos) {
        if (!a.valor || !a.valorMoeda) continue
        if (a.moeda === 'US$' && cambioDolar === null) cambioDolar = a.valor / a.valorMoeda
        if (a.moeda === '€' && cambioEuro === null) cambioEuro = a.valor / a.valorMoeda
      }
    }
  }

  const todas = [...brasil, ...internacional]
  const parcial = todas.some(c => !c.temMes || c.parcial)
  const nPendentes = todas.filter(c => !c.temMes || c.parcial).length

  // Evolução do patrimônio total mês a mês (só os meses reais com dado — exclui o mês
  // "fantasma" de navegação). Marca cada mês como parcial se alguma carteira falta/incompleta.
  const evolucao: PontoEvolucao[] = meses.map((m, j) => ({
    abrev: m.abrev, mes: m.mes, ano: m.ano,
    total: carteiras.reduce((s, c) => s + saldoCarteira(c, j), 0),
    parcial: !carteiras.every(c => carteiraTemMes(c, j) && !carteiraParcial(c, j)),
  }))

  const nomeMes = navMeses[i].nome.charAt(0) + navMeses[i].nome.slice(1).toLowerCase()
  const mesAno = `${navMeses[i].nome}/${navMeses[i].ano}`
  const geradoEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

  return {
    i, meses, navMeses, nomeMes, mesAno, geradoEm,
    totalGeral, totalBrasil, totalIntl, pctBrasil: pct(totalBrasil), pctIntl: pct(totalIntl),
    totalAnterior, variacaoPct, subiu, mesAnteriorAbrev: i > 0 ? navMeses[i - 1].abrev : null,
    cambioDolar, cambioEuro, parcial, nPendentes, brasil, internacional, evolucao,
  }
}
