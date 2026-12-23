'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { STATUS_OBRA, brlObra, type Obra, type ObraCusto } from '@/lib/obras'
import type { DocObra } from '@/app/actions/obras-docs'
import { salvarBaseRetorno } from '@/app/actions/obras'
import CustosObra from './CustosObra'
import AnexosObra from './AnexosObra'

// "1.000.000,00" / "1000000" → 1000000
const parseBRL = (s: string): number | null => {
  const t = s.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')
  if (!t) return null
  const n = Number(t)
  return isFinite(n) ? n : null
}

const fmtData = (iso: string | null) => {
  if (!iso) return '—'
  try { return new Date(iso + 'T00:00:00').toLocaleDateString('pt-BR') } catch { return iso }
}
const pctFmt = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%'

// Estrutura do estudo de retorno (planilha Iron Village), guardada em obra.retorno_esperado como JSON.
type RetornoCenario = { titulo: string; unidades: number; alugueis: number[] }
type RetornoDados = {
  tipo: 'retorno-containers-v1'
  fonte?: string
  baseInvestFixo?: number   // se ausente, usa o total de custos lançados
  impostoNF?: number        // imposto/NF que entraria no investimento (ex.: 12% dos contêineres)
  principal: RetornoCenario
  alternativo?: RetornoCenario
  notas?: string[]
}

function lerRetorno(txt: string | null): RetornoDados | null {
  if (!txt) return null
  try {
    const o = JSON.parse(txt)
    if (o && o.tipo === 'retorno-containers-v1' && o.principal) return o as RetornoDados
  } catch { /* texto livre antigo */ }
  return null
}

function TabelaCenario({ c, base }: { c: RetornoCenario; base: number }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 text-gray-500 text-xs">
            <th className="text-left font-medium px-3 py-2">Aluguel / unidade</th>
            <th className="text-right font-medium px-3 py-2">Receita / mês ({c.unidades} un.)</th>
            <th className="text-right font-medium px-3 py-2">Retorno bruto / mês</th>
            <th className="text-right font-medium px-3 py-2">Payback</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {c.alugueis.map(a => {
            const receita = a * c.unidades
            const pct = base > 0 ? (receita / base) * 100 : 0
            const anos = receita > 0 ? base / (receita * 12) : 0
            return (
              <tr key={a}>
                <td className="px-3 py-2 text-gray-700">{brlObra(a)}</td>
                <td className="px-3 py-2 text-right font-semibold text-gray-900 tabular-nums">{brlObra(receita)}</td>
                <td className="px-3 py-2 text-right font-semibold text-emerald-700 tabular-nums">{pctFmt(pct)}</td>
                <td className="px-3 py-2 text-right text-gray-700 tabular-nums">{anos.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} anos</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function BaseEditavel({ obraId, baseFixo, custoLancado, onSalvo }: {
  obraId: string; baseFixo?: number; custoLancado: number; onSalvo: (v: number | null) => void
}) {
  const router = useRouter()
  const base = baseFixo ?? custoLancado
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const abrir = () => { setValor(String(base)); setErro(null); setEditando(true) }

  async function salvar() {
    const n = parseBRL(valor)
    if (n == null || n <= 0) { setErro('Informe um valor válido.'); return }
    setSalvando(true); setErro(null)
    const r = await salvarBaseRetorno(obraId, n)
    setSalvando(false)
    if (!r.ok) { setErro(r.erro); return }
    onSalvo(n); setEditando(false); router.refresh()
  }

  async function usarCusto() {
    setSalvando(true); setErro(null)
    const r = await salvarBaseRetorno(obraId, null) // volta a seguir o custo lançado
    setSalvando(false)
    if (!r.ok) { setErro(r.erro); return }
    onSalvo(null); setEditando(false); router.refresh()
  }

  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wide">Custo da obra · base do retorno</p>
          {!editando && (
            <p className="mt-0.5 text-2xl font-bold text-emerald-900 tabular-nums">{brlObra(base)}</p>
          )}
          {!editando && (
            <p className="mt-0.5 text-[11px] text-emerald-700/80">
              {baseFixo != null
                ? 'Valor fixo definido por você. Todos os % abaixo são calculados sobre ele.'
                : `Seguindo o total de custos lançados (${brlObra(custoLancado)}). Edite para fixar um valor.`}
            </p>
          )}
        </div>
        {!editando && (
          <button onClick={abrir} className="text-xs font-semibold text-emerald-700 border border-emerald-300 rounded-lg px-3 py-1.5 hover:bg-emerald-100 transition-colors">
            ✏️ Editar base
          </button>
        )}
      </div>

      {editando && (
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm text-emerald-900 font-medium">R$</span>
            <input
              autoFocus
              value={valor}
              onChange={e => setValor(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') salvar(); if (e.key === 'Escape') setEditando(false) }}
              inputMode="decimal"
              placeholder="1.000.000,00"
              className="w-44 rounded-lg border border-emerald-300 px-3 py-1.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
            <button onClick={salvar} disabled={salvando} className="text-xs font-semibold text-white bg-emerald-600 rounded-lg px-3 py-1.5 hover:bg-emerald-700 disabled:opacity-50 transition-colors">
              {salvando ? 'Salvando…' : '✓ Salvar'}
            </button>
            <button onClick={() => setEditando(false)} disabled={salvando} className="text-xs font-semibold text-gray-600 border border-gray-300 rounded-lg px-3 py-1.5 hover:bg-gray-100 disabled:opacity-50 transition-colors">
              ✕
            </button>
          </div>
          <button onClick={usarCusto} disabled={salvando} className="text-[11px] text-emerald-700 underline hover:text-emerald-900 disabled:opacity-50">
            Usar o total de custos lançados ({brlObra(custoLancado)})
          </button>
          {erro && <p className="text-xs text-red-600">{erro}</p>}
        </div>
      )}
    </div>
  )
}

function RetornoView({ obraId, dados, investTotal }: { obraId: string; dados: RetornoDados; investTotal: number }) {
  // base local pra refletir a edição na hora, sem esperar o refresh do servidor
  const [baseFixoLocal, setBaseFixoLocal] = useState<number | null | undefined>(dados.baseInvestFixo)
  const base = (baseFixoLocal ?? dados.baseInvestFixo) ?? investTotal
  const baseFixo = baseFixoLocal === null ? undefined : (baseFixoLocal ?? dados.baseInvestFixo)

  return (
    <div className="space-y-5">
      <BaseEditavel obraId={obraId} baseFixo={baseFixo} custoLancado={investTotal} onSalvo={setBaseFixoLocal} />

      {/* Receita e retorno — cenário principal */}
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Receita e retorno mensal · {dados.principal.titulo}
        </p>
        <TabelaCenario c={dados.principal} base={base} />
      </div>

      {/* Cenário alternativo */}
      {dados.alternativo && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            Alternativa · {dados.alternativo.titulo}
          </p>
          <TabelaCenario c={dados.alternativo} base={base} />
        </div>
      )}
    </div>
  )
}

type AbaId = 'observacoes' | 'custos' | 'retorno' | 'documentos'

// Classes literais (Tailwind não gera classes montadas dinamicamente).
const CORES: Record<string, { borda: string; ring: string; texto: string; bg: string; bgHover: string; cardAtivo: string }> = {
  slate:   { borda: 'hover:border-slate-400',   ring: 'border-slate-400 ring-2 ring-slate-200',     texto: 'text-slate-700',   bg: 'bg-slate-100',   bgHover: 'group-hover:bg-slate-200',   cardAtivo: 'bg-slate-50' },
  amber:   { borda: 'hover:border-amber-400',   ring: 'border-amber-400 ring-2 ring-amber-200',     texto: 'text-amber-700',   bg: 'bg-amber-50',    bgHover: 'group-hover:bg-amber-100',    cardAtivo: 'bg-amber-50/60' },
  emerald: { borda: 'hover:border-emerald-400', ring: 'border-emerald-400 ring-2 ring-emerald-200', texto: 'text-emerald-700', bg: 'bg-emerald-50',  bgHover: 'group-hover:bg-emerald-100',  cardAtivo: 'bg-emerald-50/60' },
  blue:    { borda: 'hover:border-blue-400',    ring: 'border-blue-400 ring-2 ring-blue-200',       texto: 'text-blue-700',    bg: 'bg-blue-50',     bgHover: 'group-hover:bg-blue-100',     cardAtivo: 'bg-blue-50/60' },
}

const ABAS: { id: AbaId; emoji: string; titulo: string; desc: string; cor: keyof typeof CORES }[] = [
  { id: 'observacoes', emoji: '📝', titulo: 'OBSERVAÇÕES', desc: 'Dados, matrícula e notas técnicas.', cor: 'slate' },
  { id: 'custos',      emoji: '💰', titulo: 'CUSTOS',      desc: 'Gastos lançados: pago e a pagar.',    cor: 'amber' },
  { id: 'retorno',     emoji: '📊', titulo: 'RETORNO ESPERADO', desc: 'Estudo de retorno da obra.',     cor: 'emerald' },
  { id: 'documentos',  emoji: '📎', titulo: 'DOCUMENTOS E CONTRATOS', desc: 'Projetos, contratos e anexos.', cor: 'blue' },
]

export default function ObraAbas({
  obra, custos, docsIniciais,
}: {
  obra: Obra
  custos: ObraCusto[]
  docsIniciais: DocObra[]
}) {
  const [aba, setAba] = useState<AbaId>('observacoes')

  const retorno = lerRetorno(obra.retorno_esperado)
  const investTotal = custos.reduce((s, c) => s + (Number(c.valor) || 0), 0)
  const contagem: Partial<Record<AbaId, number>> = { custos: custos.length, documentos: docsIniciais.length }

  return (
    <div>
      {/* Cards de seção */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        {ABAS.map(a => {
          const cor = CORES[a.cor]
          const ativa = aba === a.id
          const n = contagem[a.id]
          return (
            <button
              key={a.id}
              onClick={() => setAba(a.id)}
              aria-pressed={ativa}
              className={`group relative bg-white border rounded-2xl p-4 sm:p-5 flex flex-col items-center text-center transition-all hover:shadow-md ${
                ativa ? cor.ring + ' ' + cor.cardAtivo : 'border-gray-200 ' + cor.borda
              }`}
            >
              {n != null && n > 0 && (
                <span className={`absolute top-2.5 right-2.5 text-[10px] font-bold rounded-full px-1.5 py-px ${cor.bg} ${cor.texto}`}>{n}</span>
              )}
              <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl ${cor.bg} flex items-center justify-center text-3xl sm:text-4xl ${cor.bgHover} transition-colors`}>
                {a.emoji}
              </div>
              <h3 className={`mt-3 text-xs sm:text-sm font-bold leading-tight ${ativa ? cor.texto : 'text-gray-800'}`}>{a.titulo}</h3>
              <p className="mt-1 text-[11px] text-gray-500 hidden sm:block leading-snug">{a.desc}</p>
            </button>
          )
        })}
      </div>

      {/* Painéis (mantidos montados; só o ativo aparece) */}
      <div>
        {/* OBSERVAÇÕES */}
        <div className={aba === 'observacoes' ? '' : 'hidden'}>
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">📝 Observações</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <div className="flex justify-between gap-3"><span className="text-gray-500">Status</span><span className="text-gray-900 text-right">{(STATUS_OBRA[obra.status] ?? STATUS_OBRA.planejamento).label}</span></div>
              <div className="flex justify-between gap-3"><span className="text-gray-500">Unidades</span><span className="text-gray-900 text-right">{obra.num_unidades != null ? obra.num_unidades : '—'}{obra.tipo_unidade ? ` · ${obra.tipo_unidade}` : ''}</span></div>
              <div className="flex justify-between gap-3"><span className="text-gray-500">Endereço</span><span className="text-gray-900 text-right">{obra.endereco || '—'}</span></div>
              <div className="flex justify-between gap-3"><span className="text-gray-500">Proprietário</span><span className="text-gray-900 text-right">{obra.proprietario || '—'}</span></div>
              <div className="flex justify-between gap-3"><span className="text-gray-500">Início</span><span className="text-gray-900">{fmtData(obra.data_inicio)}</span></div>
              <div className="flex justify-between gap-3"><span className="text-gray-500">Previsão de término</span><span className="text-gray-900">{fmtData(obra.data_prev_fim)}</span></div>
            </div>
            <div className="pt-3 mt-3 border-t border-gray-100">
              {obra.observacoes ? (
                <p className="text-sm text-gray-900 whitespace-pre-line leading-relaxed">{obra.observacoes}</p>
              ) : (
                <p className="text-sm text-gray-400">Sem observações. Use ✏️ Editar para incluir.</p>
              )}
            </div>
          </div>
        </div>

        {/* CUSTOS */}
        <div className={aba === 'custos' ? '' : 'hidden'}>
          <CustosObra obraId={obra.id} custos={custos} orcamento={obra.orcamento} />
        </div>

        {/* RETORNO ESPERADO */}
        <div className={aba === 'retorno' ? '' : 'hidden'}>
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">📊 Retorno esperado</h3>
            {retorno ? (
              <RetornoView obraId={obra.id} dados={retorno} investTotal={investTotal} />
            ) : obra.retorno_esperado ? (
              <p className="text-sm text-gray-900 whitespace-pre-line leading-relaxed">{obra.retorno_esperado}</p>
            ) : (
              <p className="text-sm text-gray-400">Nenhum estudo de retorno lançado. Use ✏️ Editar para incluir.</p>
            )}
          </div>
        </div>

        {/* DOCUMENTOS E CONTRATOS */}
        <div className={aba === 'documentos' ? '' : 'hidden'}>
          <AnexosObra obraId={obra.id} docsIniciais={docsIniciais} />
        </div>
      </div>
    </div>
  )
}
