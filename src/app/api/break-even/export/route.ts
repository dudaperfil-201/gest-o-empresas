import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getSessao } from '@/lib/auth'
import { calcularBreakEven, BREAK_EVEN_PERCENTUAL_PADRAO } from '@/lib/financeiro/breakEven'

// Exporta o BREAK EVEN (todos os meses salvos) como planilha — tabela HTML com MIME de
// Excel. Total = Itaú Serginho + Itaú Eduardo + RNX; distribui o percentual do mês
// (Eduardo 45%, Sérgio Filho 45%, Roseli 10%). Para quem tem a categoria Relatórios.
export async function GET(_request: NextRequest) {
  const sessao = await getSessao()
  if (!sessao) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!sessao.podeRelatorios) return NextResponse.json({ error: 'Sem permissão' }, { status: 403 })

  const supabase = await createClient()
  // Lê com o percentual por mês; se a coluna ainda não existir (migração 026), relê sem ela
  // e assume 10% (comportamento antigo), para a exportação nunca quebrar.
  let rows: Array<{ ano: number; mes: number; serginho: number; eduardo: number; rnx: number; percentual?: number }> | null = null
  const r1 = await supabase
    .from('break_even')
    .select('ano, mes, serginho, eduardo, rnx, percentual')
    .order('ano', { ascending: true })
    .order('mes', { ascending: true })
  if (r1.error) {
    const r2 = await supabase
      .from('break_even')
      .select('ano, mes, serginho, eduardo, rnx')
      .order('ano', { ascending: true })
      .order('mes', { ascending: true })
    rows = (r2.data ?? []).map(r => ({ ...r, percentual: 0.10 }))
  } else {
    rows = r1.data
  }

  const brl = (n: number) => 'R$ ' + (n ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const pctTxt = (p: number) => (p * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%'
  const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const nomeMes = (ano: number, mes: number) => new Date(ano, mes - 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

  // Totais das colunas.
  let tSer = 0, tEdu = 0, tRnx = 0, tTotal = 0, tDistrib = 0, tpEdu = 0, tpSer = 0, tpRos = 0
  let corpo = ''
  for (const r of rows ?? []) {
    const be = {
      ano: r.ano, mes: r.mes,
      serginho: Number(r.serginho) || 0,
      eduardo: Number(r.eduardo) || 0,
      rnx: Number(r.rnx) || 0,
      percentual: r.percentual != null ? Number(r.percentual) : BREAK_EVEN_PERCENTUAL_PADRAO,
    }
    const c = calcularBreakEven(be)
    tSer += be.serginho; tEdu += be.eduardo; tRnx += be.rnx; tTotal += c.total; tDistrib += c.distribuir
    tpEdu += c.eduardo; tpSer += c.sergioFilho; tpRos += c.roseli
    corpo += `<tr>
      <td style="text-transform:capitalize">${esc(nomeMes(r.ano, r.mes))}</td>
      <td>${brl(be.serginho)}</td>
      <td>${brl(be.eduardo)}</td>
      <td>${brl(be.rnx)}</td>
      <td>${brl(c.total)}</td>
      <td style="text-align:center">${pctTxt(c.percentual)}</td>
      <td>${brl(c.distribuir)}</td>
      <td style="color:#6d28d9;font-weight:bold">${brl(c.eduardo)}</td>
      <td style="color:#6d28d9;font-weight:bold">${brl(c.sergioFilho)}</td>
      <td style="color:#be185d;font-weight:bold">${brl(c.roseli)}</td></tr>`
  }

  const html = `<html><head><meta charset="utf-8"></head><body>
    <h2>Break Even — distribuição familiar por mês</h2>
    <p style="font-family:Arial,sans-serif;font-size:11px;color:#555">
      Total = Itaú Serginho + Itaú Eduardo + RNX. Distribui-se o percentual do mês sobre o total:
      Eduardo 45%, Sérgio Filho 45%, Roseli 10%.
    </p>
    <table border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:12px">
      <tr style="background:#ede9fe;font-weight:bold">
        <td>Mês</td><td>Itaú Serginho</td><td>Itaú Eduardo</td><td>RNX</td><td>Total</td><td>%</td><td>A distribuir</td>
        <td>Eduardo (45%)</td><td>Sérgio Filho (45%)</td><td>Roseli (10%)</td>
      </tr>
      ${corpo || '<tr><td colspan="10" style="text-align:center;color:#999">Nenhum mês salvo ainda.</td></tr>'}
      <tr style="background:#f9fafb;font-weight:bold;border-top:2px solid #999">
        <td>TOTAL</td>
        <td>${brl(tSer)}</td><td>${brl(tEdu)}</td><td>${brl(tRnx)}</td><td>${brl(tTotal)}</td><td></td><td>${brl(tDistrib)}</td>
        <td style="color:#6d28d9">${brl(tpEdu)}</td><td style="color:#6d28d9">${brl(tpSer)}</td><td style="color:#be185d">${brl(tpRos)}</td>
      </tr>
    </table>
  </body></html>`

  const buffer = Buffer.from('﻿' + html, 'utf8')
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/vnd.ms-excel; charset=utf-8',
      'Content-Disposition': `attachment; filename="break-even.xls"`,
    },
  })
}
