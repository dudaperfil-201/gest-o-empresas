import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { montarRelatorioApps } from '@/lib/financeiro/relatorioApps'

// Exporta o relatório de APLICAÇÕES de um mês como planilha. Tabela HTML com MIME de
// Excel (application/vnd.ms-excel) — abre já formatada, sem biblioteca. BOM UTF-8 p/ acentos.
export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const mes = searchParams.get('mes') ? parseInt(searchParams.get('mes')!, 10) : undefined
  const d = await montarRelatorioApps(mes)

  const brl = (n: number) => 'R$ ' + (n ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
  const usd = (n: number) => 'US$ ' + (n ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
  const pct1 = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%'
  const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const vTxt = (c: { variacaoPct: number | null; subiu: boolean }) =>
    c.variacaoPct == null ? '—' : `${c.subiu ? '+' : '−'}${Math.abs(c.variacaoPct).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`

  const todas = [...d.brasil, ...d.internacional]

  // Bloco resumo
  let resumo = `<tr style="font-weight:bold;font-size:14px"><td colspan="3">APLICAÇÕES FINANCEIRAS — ${esc(d.mesAno)}${d.parcial ? ' (PARCIAL)' : ''}</td></tr>`
  resumo += `<tr style="font-weight:bold;background:#16803d;color:#fff"><td>PATRIMÔNIO TOTAL</td><td colspan="2">${brl(d.totalGeral)}</td></tr>`
  resumo += `<tr><td>Brasil</td><td>${brl(d.totalBrasil)}</td><td>${pct1(d.pctBrasil)}</td></tr>`
  resumo += `<tr><td>Internacional</td><td>${brl(d.totalIntl)}</td><td>${pct1(d.pctIntl)}</td></tr>`
  if (d.totalAnterior != null) resumo += `<tr><td>${esc(d.mesAnteriorAbrev)} (anterior)</td><td>${brl(d.totalAnterior)}</td><td>${d.variacaoPct != null ? (d.subiu ? '+' : '−') + Math.abs(d.variacaoPct).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%' : ''}</td></tr>`
  if (d.cambioDolar) resumo += `<tr><td>Câmbio US$</td><td colspan="2">R$ ${d.cambioDolar.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}</td></tr>`
  if (d.cambioEuro) resumo += `<tr><td>Câmbio €</td><td colspan="2">R$ ${d.cambioEuro.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}</td></tr>`

  // Tabela-resumo das carteiras
  let listaCart = `<tr><td colspan="3"></td></tr><tr style="font-weight:bold;background:#f3f4f6"><td>Carteira</td><td>Saldo</td><td>% / Variação</td></tr>`
  for (const c of todas) {
    listaCart += `<tr><td>${esc(c.nome)} (${c.tipo === 'brasil' ? 'BR' : 'Int'})</td><td>${c.temMes ? brl(c.saldo) : 'Aguardando'}</td><td>${c.temMes && d.totalGeral > 0 ? pct1((c.saldo / d.totalGeral) * 100) : '—'} / ${vTxt(c)}</td></tr>`
  }

  // Detalhe por carteira: instituição e ativo
  let detalhe = `<tr><td colspan="3"></td></tr><tr style="font-weight:bold;font-size:13px"><td colspan="3">DETALHE POR CARTEIRA</td></tr>`
  for (const c of todas) {
    detalhe += `<tr style="font-weight:bold;background:${c.tipo === 'brasil' ? '#dbeafe' : '#ccfbf1'}"><td>${esc(c.nome)}</td><td>${c.temMes ? brl(c.saldo) : 'Aguardando'}${c.saldoUsd ? ' (' + usd(c.saldoUsd) + ')' : ''}</td><td>${vTxt(c)}</td></tr>`
    for (const inst of c.instituicoes) {
      if (inst.pendente) { detalhe += `<tr><td colspan="3" style="color:#dc2626;font-style:italic">${esc(inst.banco)} — aguardando extrato</td></tr>`; continue }
      detalhe += `<tr style="font-weight:bold;background:#f9fafb"><td>${esc(inst.banco)}</td><td>${brl(inst.subtotal)}</td><td></td></tr>`
      for (const a of inst.ativos) {
        const orig = a.moeda === 'US$' && a.valorMoeda ? usd(a.valorMoeda) : a.moeda === '€' && a.valorMoeda ? '€ ' + a.valorMoeda.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : ''
        detalhe += `<tr><td>   ${esc(a.nome)}${orig ? ' (' + esc(orig) + ')' : ''}</td><td>${brl(a.valor)}</td><td>${a.variacaoPct != null ? (a.variacaoPct >= 0 ? '+' : '−') + Math.abs(a.variacaoPct).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%' : ''}</td></tr>`
      }
    }
    detalhe += `<tr><td colspan="3"></td></tr>`
  }

  const html = `<html><head><meta charset="utf-8"></head><body>
    <table border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:12px">
      ${resumo}${listaCart}${detalhe}
    </table>
    <p style="font-family:Arial;font-size:10px;color:#6b7280">Gerado em ${esc(d.geradoEm)}</p>
  </body></html>`

  const buffer = Buffer.from('﻿' + html, 'utf8')
  const mm = String(d.navMeses[d.i].mes).padStart(2, '0')
  const nomeArquivo = `aplicacoes-${mm}-${d.navMeses[d.i].ano}.xls`
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/vnd.ms-excel; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nomeArquivo}"`,
    },
  })
}
