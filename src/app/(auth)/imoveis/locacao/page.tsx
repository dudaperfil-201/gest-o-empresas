import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { contarWhatsAppPendentes } from '@/lib/lembretes'
import { exigirGestao } from '@/lib/auth'
import GraficoImoveis from '../GraficoImoveis'

export default async function LocacaoPage({ searchParams }: { searchParams: Promise<{ mes?: string; ano?: string }> }) {
  const supabase = await createClient()

  // Bloqueia "somente relatórios" (manda pros relatórios).
  await exigirGestao()

  // Quantos WhatsApp de lembrete estão pendentes de envio (para acender o botão).
  const whatsPendentes = await contarWhatsAppPendentes(supabase)

  const { data: empresas } = await supabase
    .from('empresas')
    .select('id, nome')
    .order('nome')

  // Mês exibido: vem da URL (?mes=&ano=) ou, se não houver, o mês atual.
  const sp = await searchParams
  const agora = new Date()
  const mesAtual = sp.mes ? parseInt(sp.mes, 10) : agora.getMonth() + 1
  const anoAtual = sp.ano ? parseInt(sp.ano, 10) : agora.getFullYear()

  // Mês anterior / próximo para as setas de navegação
  const mesAnterior = mesAtual === 1 ? 12 : mesAtual - 1
  const anoAnterior = mesAtual === 1 ? anoAtual - 1 : anoAtual
  const mesProximo = mesAtual === 12 ? 1 : mesAtual + 1
  const anoProximo = mesAtual === 12 ? anoAtual + 1 : anoAtual

  const resumos = await Promise.all((empresas ?? []).map(async empresa => {
    const { data: imoveis } = await supabase
      .from('imoveis')
      .select('id, valor_aluguel, inquilinos(id, ativo)')
      .eq('empresa_id', empresa.id)
      .eq('ativo', true)
      .eq('oculto', false)

    // Só conta inquilino ATIVO (quem saiu, ativo=false, não conta → imóvel disponível).
    const temInquilino = (im: { inquilinos: unknown }) => {
      const inq = Array.isArray(im.inquilinos) ? im.inquilinos : (im.inquilinos ? [im.inquilinos] : [])
      return inq.some((i: { ativo?: boolean | null }) => i.ativo !== false)
    }

    // Regra do usuário: se há dado no cadastro, o imóvel está locado.
    // Locado = imóvel com dado no cadastro (valor de aluguel preenchido) ou com inquilino.
    // Disponível = sem nenhum dado (aluguel zerado e sem inquilino).
    const estaLocado = (im: { inquilinos: unknown; valor_aluguel: number | null }) =>
      temInquilino(im) || (im.valor_aluguel ?? 0) > 0

    const locados = (imoveis ?? []).filter(estaLocado).length
    const disponiveis = (imoveis?.length ?? 0) - locados

    // Potencial = soma dos aluguéis dos imóveis locados (o que entraria se todos pagassem)
    const potencial = (imoveis ?? []).reduce((s, im) => estaLocado(im) ? s + (im.valor_aluguel ?? 0) : s, 0)

    const ids = (imoveis ?? []).map(i => i.id)
    if (ids.length === 0) return { ...empresa, total: 0, locados: 0, disponiveis: 0, potencial: 0, pagamentos: 0, pagaram: 0 }

    // PAGAMENTOS = soma de tudo que foi recebido no mês (aluguel + extras − descontos).
    const [{ data: pagamentos }, { data: extras }, { data: descontos }] = await Promise.all([
      supabase.from('pagamentos').select('imovel_id, valor_pago, status').in('imovel_id', ids).eq('mes', mesAtual).eq('ano', anoAtual),
      supabase.from('extras_itens').select('valor').in('imovel_id', ids).eq('mes', mesAtual).eq('ano', anoAtual),
      supabase.from('descontos_itens').select('valor').in('imovel_id', ids).eq('mes', mesAtual).eq('ano', anoAtual),
    ])

    const totalPago = (pagamentos ?? []).reduce((s, p) => s + (p.valor_pago ?? 0), 0)
      + (extras ?? []).reduce((s, e) => s + (e.valor ?? 0), 0)
      - (descontos ?? []).reduce((s, d) => s + (d.valor ?? 0), 0)
    // Quantos inquilinos PAGARAM no mês = imóveis distintos com status 'pago' (em dia) ou
    // 'atrasado' (pagou com atraso) — mesma regra de "pagou" usada no resto do sistema.
    const pagaram = new Set(
      (pagamentos ?? []).filter(p => p.status === 'pago' || p.status === 'atrasado').map(p => p.imovel_id)
    ).size
    return { ...empresa, total: ids.length, locados, disponiveis, potencial, pagamentos: totalPago, pagaram }
  }))

  const nomeMes = new Date(anoAtual, mesAtual - 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  const mesAnoFormatado = `${new Date(anoAtual, mesAtual - 1).toLocaleDateString('pt-BR', { month: 'long' }).toUpperCase()}/${anoAtual}`

  // TOTAL = soma dos pagamentos de TODAS as empresas no mês selecionado
  const totalGeral = resumos.reduce((s, e) => s + e.pagamentos, 0)

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <Link href="/" className="hover:text-blue-600">Início</Link>
        <span>/</span>
        <Link href="/imoveis" className="hover:text-blue-600">Imóveis</Link>
        <span>/</span>
        <span className="text-gray-900 font-medium">Locação</span>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Empresas</h2>
          <p className="text-sm text-gray-500 capitalize mt-0.5">Resumo de {nomeMes}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/lembretes"
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${
              whatsPendentes > 0
                ? 'bg-red-600 text-white border-red-600 hover:bg-red-700 animate-pulse'
                : 'border-amber-200 text-amber-700 hover:bg-amber-50'
            }`}
          >
            🔔 Lembretes{whatsPendentes > 0 ? ` (${whatsPendentes})` : ''}
          </Link>
          <Link href="/relatorio" className="border border-blue-200 text-blue-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-50 transition-colors">
            📊 Relatório
          </Link>
          <Link href="/relatorio-atraso" className="border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors">
            ⚠️ Em Atraso
          </Link>
          <Link href="/comissao" className="border border-purple-200 text-purple-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-50 transition-colors">
            💰 Comissão
          </Link>
          <Link href="/empresas/nova" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
            + Nova empresa
          </Link>
        </div>
      </div>

      <div className="bg-green-600 text-white rounded-xl p-5 mb-4 flex items-center justify-between gap-3 text-xl font-bold tracking-wide">
        <span className="uppercase">Total recebido</span>
        <span className="flex items-center gap-2 sm:gap-4">
          <Link href={`/imoveis/locacao?mes=${mesAnterior}&ano=${anoAnterior}`} aria-label="Mês anterior"
            className="w-8 h-8 flex items-center justify-center rounded-full bg-green-700 hover:bg-green-800 transition-colors text-2xl leading-none">
            ‹
          </Link>
          <span className="min-w-[9rem] text-center">{mesAnoFormatado}</span>
          <Link href={`/imoveis/locacao?mes=${mesProximo}&ano=${anoProximo}`} aria-label="Próximo mês"
            className="w-8 h-8 flex items-center justify-center rounded-full bg-green-700 hover:bg-green-800 transition-colors text-2xl leading-none">
            ›
          </Link>
        </span>
        <span>R$ {totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(resumos ?? []).map(e => (
          <Link key={e.id} href={`/empresas/${e.id}?mes=${mesAtual}&ano=${anoAtual}`} className="bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-300 hover:shadow-sm transition-all">
            <h3 className="font-semibold text-gray-900 text-lg mb-4">{e.nome}</h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="text-center bg-blue-50 rounded-lg py-4 px-2">
                <p className="text-2xl font-bold text-blue-600">{e.total}</p>
                <p className="text-xs text-blue-600 font-medium mt-0.5">IMÓVEIS</p>
                <div className="mt-2 pt-2 border-t border-blue-100 flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-sm">
                  <span className="text-green-700">Locados: <b>{e.locados}</b></span>
                  <span className={e.disponiveis > 0 ? 'text-red-600 font-semibold' : 'text-gray-500'}>Disponíveis: <b>{e.disponiveis}</b></span>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  💰 Pagaram: <b className={e.pagaram >= e.locados && e.locados > 0 ? 'text-green-700' : 'text-gray-700'}>{e.pagaram}</b> de {e.locados}
                </p>
              </div>
              <div className="text-center bg-green-50 rounded-lg py-4 px-2">
                <p className="text-xl font-bold text-green-600">
                  R$ {e.pagamentos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
                <p className="text-xs text-green-600 font-medium mt-0.5">PAGAMENTOS</p>
                <div className="mt-2 pt-2 border-t border-green-100 text-sm text-gray-500">
                  Potencial: <b className="text-green-700">R$ {e.potencial.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</b>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Gráfico: potencial de ganho × recebido, uma dupla de barras por empresa */}
      <div className="mt-4">
        <GraficoImoveis
          dados={(resumos ?? []).map(e => ({ nome: e.nome, potencial: e.potencial, recebido: e.pagamentos }))}
          mesLabel={nomeMes}
        />
      </div>
    </div>
  )
}
