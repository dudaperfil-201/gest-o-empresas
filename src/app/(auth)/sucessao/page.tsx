import { exigirAdmin } from '@/lib/auth'
import { getDocsSucessao } from '@/lib/sucessao/docs'

// ─────────────────────────────────────────────────────────────────────────────
// SUCESSÃO FAMILIAR — infográfico da estrutura patrimonial/sucessória mapeada até
// aqui (holdings, regimes de bens, blindagem e pontas soltas). ADMIN-ONLY (dado
// sensível: CPFs, valores, regimes). É APOIO para levar ao advogado/planejador do
// Itaú Private — NÃO é parecer jurídico/tributário.
// Fonte dos dados: contratos sociais + certidões lidos em 2026-11-30.
// ─────────────────────────────────────────────────────────────────────────────

export const dynamic = 'force-dynamic'

// Badge de status reutilizável
function Selo({ tom, children }: { tom: 'ok' | 'alerta' | 'risco' | 'neutro'; children: React.ReactNode }) {
  const cores = {
    ok: 'bg-green-100 text-green-800 border-green-200',
    alerta: 'bg-amber-100 text-amber-800 border-amber-200',
    risco: 'bg-red-100 text-red-800 border-red-200',
    neutro: 'bg-slate-100 text-slate-700 border-slate-200',
  }[tom]
  return <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full border ${cores}`}>{children}</span>
}

// Link para o documento-fonte (signed URL). Só aparece quando o arquivo existe no bucket.
function LinkDoc({ href, label = 'Ver documento', icon = '📄' }: { href?: string; label?: string; icon?: string }) {
  if (!href) return null
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline whitespace-nowrap">
      {icon} {label}
    </a>
  )
}

// Link do cartão CNPJ (aparece só quando o arquivo cnpj/<slug>.pdf existe no bucket).
function LinkCnpj({ href }: { href?: string }) {
  return <LinkDoc href={href} label="Cartão CNPJ" icon="🪪" />
}

// Cabeçalho de seção numerado (estilo infográfico)
function Secao({ n, titulo, cor, children }: { n: string; titulo: string; cor: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <div className="flex items-center gap-3 mb-4">
        <div className={`w-9 h-9 rounded-xl ${cor} text-white flex items-center justify-center font-bold shrink-0`}>{n}</div>
        <h2 className="text-lg font-bold text-slate-800">{titulo}</h2>
      </div>
      {children}
    </section>
  )
}

export default async function SucessaoPage() {
  await exigirAdmin()
  const docs = await getDocsSucessao()

  return (
    <div className="max-w-5xl mx-auto">
      {/* Título */}
      <div className="text-center mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900">🧬 Sucessão Familiar</h1>
        <p className="text-sm text-slate-500 mt-1">Estrutura patrimonial e sucessória mapeada — famílias, holdings, blindagem e pendências</p>
      </div>

      {/* Aviso */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-8 text-sm text-amber-900">
        ⚠️ <strong>Material de apoio.</strong> Resumo do que levantamos a partir dos contratos sociais e certidões (nov/2026) para levar ao <strong>advogado / planejador do Itaú Private</strong>. Não é parecer jurídico nem tributário.
      </div>

      {/* 1 — AS 3 FAMÍLIAS / REGIMES DE BENS */}
      <Secao n="1" titulo="As 3 famílias e os regimes de bens" cor="bg-rose-500">
        <div className="grid gap-4 md:grid-cols-3">
          {/* Patriarcas */}
          <div className="bg-white border border-rose-200 rounded-2xl p-4 flex flex-col">
            <p className="text-xs font-semibold text-rose-600 uppercase tracking-wide mb-1">Patriarcas</p>
            <p className="font-bold text-slate-800">Sérgio Coelho <span className="text-slate-400">(pai)</span></p>
            <p className="font-bold text-slate-800">⚭ Roseli Maria Morelli</p>
            <p className="text-xs text-slate-500 mt-1">casados em 1977</p>
            <div className="mt-2"><Selo tom="alerta">Comunhão universal</Selo></div>
            <p className="text-xs text-slate-600 mt-2">Roseli já é co-titular de <strong>50% de tudo</strong>. Na sucessão: 50% meação + 50% herança; cônjuge <strong>não</strong> concorre com os filhos.</p>
            <div className="mt-auto pt-2"><LinkDoc href={docs['casamentos/sergio-roseli']} label="Certidão de casamento" /></div>
          </div>
          {/* Eduardo */}
          <div className="bg-white border border-blue-200 rounded-2xl p-4 flex flex-col">
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-1">Filho</p>
            <p className="font-bold text-slate-800">Eduardo Coelho</p>
            <p className="font-bold text-slate-800">⚭ Janara R. Venturelli</p>
            <p className="text-xs text-slate-500 mt-1">casados em 2016 · pacto antenupcial</p>
            <div className="mt-2"><Selo tom="ok">Separação total</Selo></div>
            <p className="text-xs text-slate-600 mt-2">Meação blindada (divórcio não mistura quotas). Na herança, cônjuge <strong>concorre</strong> com descendentes (sep. convencional).</p>
            <div className="mt-auto pt-2"><LinkDoc href={docs['casamentos/eduardo-janara']} label="Certidão de casamento" /></div>
          </div>
          {/* Sérgio Filho */}
          <div className="bg-white border border-indigo-200 rounded-2xl p-4 flex flex-col">
            <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wide mb-1">Filho</p>
            <p className="font-bold text-slate-800">Sérgio Coelho Filho</p>
            <p className="font-bold text-slate-800">⚭ Ana Carolina Sarti</p>
            <p className="text-xs text-slate-500 mt-1">casados em 2011 · pacto antenupcial</p>
            <div className="mt-2"><Selo tom="ok">Separação total</Selo></div>
            <p className="text-xs text-slate-600 mt-2">Meação blindada. Na herança, cônjuge <strong>concorre</strong> com descendentes (sep. convencional).</p>
            <div className="mt-auto pt-2"><LinkDoc href={docs['casamentos/sergio-filho-ana']} label="Certidão de casamento" /></div>
          </div>
        </div>
      </Secao>

      {/* 2 — ORGANOGRAMA SOCIETÁRIO */}
      <Secao n="2" titulo="Estrutura societária (holdings → operacionais)" cor="bg-blue-600">
        <div className="grid gap-4 md:grid-cols-2">
          {/* OB Holding */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-slate-800">OB Holding <span className="font-normal text-slate-400 text-sm">(Ocean Black)</span></p>
              <Selo tom="ok">Blindada ✅</Selo>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Eduardo 50% · Sérgio Filho 50% · 25.000 quotas</p>
            <p className="text-xs text-green-700 mt-1">Doada aos filhos em 2020 c/ usufruto vitalício (pais) + incomunicabilidade, impenhorabilidade, inalienabilidade e reversão.</p>
            <div className="mt-3 pl-3 border-l-2 border-slate-200 space-y-1.5">
              <p className="text-xs text-slate-400">detém 100% de ↓</p>
              <div className="bg-slate-50 rounded-lg px-3 py-1.5 text-sm text-slate-700 flex items-center justify-between gap-2"><span><strong>EME</strong> — Emergência Médica <span className="text-slate-400">(8.129.424 q)</span></span><span className="flex items-center gap-3"><LinkDoc href={docs['empresas/eme']} label="contrato" /><LinkCnpj href={docs['cnpj/eme']} /></span></div>
              <div className="bg-slate-50 rounded-lg px-3 py-1.5 text-sm text-slate-700 flex items-center justify-between gap-2"><span><strong>Metvisa</strong> <span className="text-slate-400">(1.200.000 q)</span></span><span className="flex items-center gap-3"><LinkDoc href={docs['empresas/metvisa']} label="contrato" /><LinkCnpj href={docs['cnpj/metvisa']} /></span></div>
            </div>
            <div className="mt-3 flex flex-wrap gap-4"><LinkDoc href={docs['empresas/ob-holding']} label="Ver contrato (OB Holding)" /><LinkCnpj href={docs['cnpj/ob-holding']} /></div>
          </div>

          {/* Black Fortune */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-slate-800">Black Fortune</p>
              <Selo tom="ok">Blindada ✅</Selo>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Eduardo 50% · Sérgio Filho 50% · 25.000 quotas</p>
            <p className="text-xs text-green-700 mt-1">Mesma doação + usufruto + gravames (2020), com cláusula anti-diluição.</p>
            <div className="mt-3 pl-3 border-l-2 border-slate-200">
              <p className="text-xs text-slate-400">holding patrimonial</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-4"><LinkDoc href={docs['empresas/black-fortune']} label="Ver contrato (Black Fortune)" /><LinkCnpj href={docs['cnpj/black-fortune']} /></div>
          </div>

          {/* PAN */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-slate-800">PAN</p>
              <Selo tom="ok">Blindada ✅</Selo>
            </div>
            <p className="text-xs text-slate-500 mt-0.5"><strong>100% da Black Fortune Holding</strong> (1.920.000 q). Desde ago/2022 o Sérgio pai se retirou e cedeu as quotas à Black Fortune.</p>
            <p className="text-xs text-green-700 mt-1">Como a Black Fortune é dos filhos (usufruto + gravames), a PAN entrou <strong>na estrutura blindada</strong> — não está mais no nome pessoal do patriarca.</p>
            <div className="mt-3 pl-3 border-l-2 border-slate-200 space-y-1.5">
              <p className="text-xs text-slate-400">detém 100% de ↓</p>
              <div className="bg-slate-50 rounded-lg px-3 py-1.5 text-sm text-slate-700 flex items-center justify-between gap-2"><span><strong>IMG</strong> — Ind. Máquinas <span className="text-slate-400">(2.120.000 q)</span></span><span className="flex items-center gap-3"><LinkDoc href={docs['empresas/img']} label="contrato" /><LinkCnpj href={docs['cnpj/img']} /></span></div>
              <p className="text-xs text-slate-500">IMG tem cláusula de <strong>apuração de haveres</strong> (herdeiro/incapaz recebe valor, não entra). É a cedente do FIDC.</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-4"><LinkDoc href={docs['empresas/pan']} label="Ver contrato (PAN)" /><LinkCnpj href={docs['cnpj/pan']} /></div>
          </div>

          {/* Oyster */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-slate-800">Oyster</p>
              <Selo tom="neutro">Fora da estrutura</Selo>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Soc. unipessoal · <strong>100% Janara</strong> (150.000 q) — empresa operacional da esposa do Eduardo.</p>
            <p className="text-xs text-amber-700 mt-1">⚠️ Contrato qualifica o regime como “comunhão parcial”, mas é <strong>separação total</strong> — corrigir.</p>
            <div className="mt-2 flex flex-wrap gap-4"><LinkDoc href={docs['empresas/oyster']} label="Ver contrato (Oyster)" /><LinkCnpj href={docs['cnpj/oyster']} /></div>
          </div>

          {/* Seastar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-slate-800">Seastar</p>
              <Selo tom="neutro">Fora da estrutura</Selo>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Soc. unipessoal · <strong>100% Ana Carolina</strong> (150.000 q) — empresa operacional da esposa do Sérgio Filho (constituída 2024).</p>
            <p className="text-xs text-slate-500 mt-1">Par da Oyster — cada nora tem a sua. Regime <strong>separação de bens</strong> (consta certo aqui ✅).</p>
            <div className="mt-2 flex flex-wrap gap-4"><LinkDoc href={docs['empresas/seastar']} label="Ver contrato (Seastar)" /><LinkCnpj href={docs['cnpj/seastar']} /></div>
          </div>

          {/* Summit */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-slate-800">Summit</p>
              <Selo tom="neutro">Fora da estrutura</Selo>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Soc. unipessoal · <strong>100% Roseli</strong> (110.000 q) — confecção/vestuário e pranchas de surf. Era da Ana Carolina, passou p/ a Roseli em 2023.</p>
            <p className="text-xs text-slate-500 mt-1">Empresa operacional da matriarca. Comunhão universal → <strong>50% é do Sérgio pai</strong> (massa comum).</p>
            <div className="mt-2 flex flex-wrap gap-4"><LinkDoc href={docs['empresas/summit']} label="Ver contrato (Summit)" /><LinkCnpj href={docs['cnpj/summit']} /></div>
          </div>
        </div>
      </Secao>

      {/* 3 — ATIVOS E CADEIA DE INVESTIMENTO */}
      <Secao n="3" titulo="Ativos e cadeia de investimento" cor="bg-emerald-600">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="font-bold text-slate-800">Sérgio Coelho (pai) — Itaú PF</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">≈ R$ 11,16 mi</p>
            <p className="text-xs text-slate-500 mt-1">posição a mercado 30/10/2026 · registrado no Financeiro (por classe de ativo)</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Selo tom="alerta">76% Previdência/VGBL</Selo>
              <Selo tom="neutro">50% é da Roseli (comunhão universal)</Selo>
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="font-bold text-slate-800">FIM Golden Sky</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">≈ R$ 16,6 mi</p>
            <p className="text-xs text-slate-500 mt-1">no nome pessoal de Eduardo + Sérgio Filho</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Selo tom="risco">Fora da blindagem</Selo>
              <Selo tom="alerta">Ilíquido (fundo fechado)</Selo>
            </div>
            <div className="mt-2"><LinkDoc href={docs['fundos/fim-golden-sky']} label="Ver regulamento (FIM)" /></div>
          </div>
        </div>
        {/* Cadeia FIDC/FIM */}
        <div className="mt-4 bg-slate-50 border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Cadeia de investimento</p>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 font-medium">IMG (cedente)</span>
            <span className="text-slate-400">→</span>
            <span className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 font-medium">FIDC ID Financial</span>
            <span className="text-slate-400">→</span>
            <span className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 font-medium">FIM Golden Sky</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">Tributação toda diferida (sem come-cotas; 15% só na realização). <strong>RNX</strong> é um FIDC de terceiros à parte — a família só investe.</p>
          <div className="mt-2 flex flex-wrap gap-4">
            <LinkDoc href={docs['fundos/fidc-id-financial']} label="Regulamento FIDC ID Financial" />
            <LinkDoc href={docs['fundos/fim-golden-sky']} label="Regulamento FIM Golden Sky" />
          </div>
        </div>

        {/* Exterior — La Jolla Ltd. (offshore) */}
        <div className="mt-4 bg-white border border-slate-200 rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-bold text-slate-800">Exterior — La Jolla Ltd. (offshore)</p>
            <Selo tom="ok">Sucessão embutida ✅</Selo>
          </div>
          <p className="text-xs text-slate-500 mt-0.5"><strong>IBC nº 210199 B</strong> — Commonwealth of The Bahamas (constituída 09/12/2022, via BPtax). Capital autorizado US$ 50.000 (50.000 ações s/ valor nominal). Diretores: <strong>Eduardo + Sérgio Filho</strong>. Aporte ≈ US$ 3 mi. Brokerage de origem na XP International (Miami); <strong>hoje consolidada no Itaú Miami</strong>.</p>
          <div className="mt-2 pl-3 border-l-2 border-slate-200 space-y-1">
            <p className="text-xs text-slate-700">Eduardo <strong>50%</strong> — 25.000 ações, joint tenancy c/ <strong>Sofia</strong></p>
            <p className="text-xs text-slate-700">Sérgio Filho <strong>50%</strong> — 12.500 c/ <strong>Luisa</strong> + 12.500 c/ <strong>Pedro</strong></p>
          </div>
          <p className="text-xs text-green-700 mt-1.5">✅ <strong>Joint tenancy with rights of survivorship</strong>: na morte do sócio, as ações passam ao filho co-titular <strong>automaticamente, fora de inventário</strong> — sucessão aos netos já montada.</p>
          <p className="text-xs text-slate-500 mt-1">Sócios não-residentes nos EUA + IBC Bahamas classificada “Non-Included Entity” (substância econômica) → mitiga US estate tax/probate.</p>
          <p className="text-xs text-green-700 mt-1">✅ <strong>Custodiante hoje: Itaú Miami</strong> — todo o offshore está consolidado ali (bate com o Financeiro). <strong>XP e Avenue zeradas</strong> (sem saldo). <em>Sérgio pai não é sócio nem diretor da La Jolla.</em></p>
          <div className="mt-2 flex flex-wrap gap-4">
            <LinkDoc href={docs['exterior/la-jolla-certificado']} label="Certificado de incorporação" />
            <LinkDoc href={docs['exterior/la-jolla-estatuto']} label="Estatuto (M&A)" />
            <LinkDoc href={docs['exterior/la-jolla-registro-socios']} label="Registro de sócios" />
            <LinkDoc href={docs['exterior/la-jolla-brokerage-xp']} label="Brokerage (origem XP)" />
          </div>
        </div>
      </Secao>

      {/* 4 — AÇÃO CENTRAL */}
      <Secao n="4" titulo="Ação central (patriarca) — FEITA nas 3 holdings" cor="bg-violet-600">
        <div className="bg-white border border-violet-200 rounded-2xl p-4">
          <p className="text-sm text-slate-700">
            A recomendação principal era <strong>doar as quotas aos filhos com reserva de usufruto vitalício + cláusulas de blindagem</strong> (trava o ITCMD na alíquota de hoje, antecipa a sucessão, evita inventário e mantém o controle/renda dos pais).
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Selo tom="ok">✅ OB Holding — doada (2020)</Selo>
            <Selo tom="ok">✅ Black Fortune — doada (2020)</Selo>
            <Selo tom="ok">✅ PAN — via Black Fortune (2022)</Selo>
          </div>
          <p className="text-xs text-slate-500 mt-3">As <strong>três holdings</strong> estão dentro da estrutura blindada (quotas dos filhos, usufruto dos pais). A PAN entrou em 2022, quando o patriarca se retirou e passou as quotas à Black Fortune. O risco da comunhão universal do patriarca sobre o <strong>núcleo empresarial</strong> está <strong>neutralizado</strong>.</p>
        </div>
      </Secao>

      {/* 5 — PONTAS SOLTAS / PLANO DE AÇÃO */}
      <Secao n="5" titulo="Pontas soltas e plano de ação" cor="bg-orange-500">
        <div className="space-y-2.5">
          {[
            { tom: 'risco' as const, t: 'FIM Golden Sky no nome pessoal', d: '≈ R$ 16,6 mi de Eduardo + Sérgio Filho, fora da blindagem e ilíquido. Avaliar alojar em holding e/ou cobrir com seguro. (É a maior ponta que sobrou no núcleo empresarial.)' },
            { tom: 'alerta' as const, t: 'Corrigir o regime nos contratos', d: 'Metvisa, Oyster e PAN qualificam Eduardo e Sérgio Filho como “comunhão parcial”, mas as certidões são separação total. Ajustar nas próximas alterações.' },
            { tom: 'alerta' as const, t: 'Geração seguinte', d: 'Após extinto o usufruto, a plena propriedade dos filhos passa normalmente na morte deles (cônjuge concorre com os netos). Pede testamento e acordo de sócios entre as 3 famílias.' },
            { tom: 'ok' as const, t: 'Exterior — resolvido', d: 'La Jolla (IBC Bahamas) tem joint tenancy com os netos = sucessão resolvida. Custodiante hoje é o Itaú Miami (XP e Avenue zeradas). Só manter o compliance anual de substância econômica.' },
            { tom: 'alerta' as const, t: 'Declaração de Curatela', d: 'Incapacidade de um administrador trava a holding (procurações cessam). Definir administrador substituto no contrato + Declaração de Curatela.' },
            { tom: 'alerta' as const, t: 'Seguro de vida p/ ITCMD', d: 'Patrimônio ilíquido (imóveis, FIM, La Jolla) → herdeiros podem ter que vender a toque de caixa para pagar o imposto. Dimensionar um seguro.' },
          ].map((item, i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-3 flex items-start gap-3">
              <div className="mt-0.5"><Selo tom={item.tom}>{item.tom === 'risco' ? 'Prioridade' : item.tom === 'ok' ? 'Feito ✅' : 'A fazer'}</Selo></div>
              <div>
                <p className="font-semibold text-slate-800 text-sm">{item.t}</p>
                <p className="text-xs text-slate-600 mt-0.5">{item.d}</p>
              </div>
            </div>
          ))}
        </div>
      </Secao>

      <p className="text-center text-xs text-slate-400 mt-8 mb-4">Estrutura mapeada a partir dos contratos sociais e certidões · atualizado em nov/2026</p>
    </div>
  )
}
