// Cálculo do BREAK EVEN — distribuição mensal entre os filhos (Eduardo e Sérgio Filho).
// Módulo PURO (sem acesso a banco), pra ser usado no servidor e no cliente.
//
// Os valores do mês (Serginho, Eduardo digitados; RNX automático) são somados → TOTAL.
// Distribui-se `percentual` desse total (ex.: 0,5 = 50%), repartido em partes iguais:
//   Eduardo 50% · Sérgio Filho 50%.

export type BreakEvenMes = { ano: number; mes: number; serginho: number; eduardo: number; rnx: number; percentual: number }

// Rateio da parcela a distribuir (soma = 100%). 50% para cada filho.
export const BREAK_EVEN_RATEIO = { eduardo: 0.5, sergioFilho: 0.5 } as const
// Percentual padrão de um mês novo (até ser ajustado no painel).
export const BREAK_EVEN_PERCENTUAL_PADRAO = 0.5

export function calcularBreakEven(be: { serginho: number; eduardo: number; rnx: number; percentual: number }) {
  const total = be.serginho + be.eduardo + be.rnx
  const distribuir = total * be.percentual
  return {
    total,
    percentual: be.percentual,
    distribuir,
    eduardo: distribuir * BREAK_EVEN_RATEIO.eduardo,
    sergioFilho: distribuir * BREAK_EVEN_RATEIO.sergioFilho,
  }
}
