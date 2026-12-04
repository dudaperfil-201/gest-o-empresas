// Dados de investimentos extraídos da planilha INVESTIMENTOS.xlsx — posição mensal de 2026.
// valores[i] corresponde a MESES_2026[i] (Jan..Mai/2026). Blank na planilha = 0.
// Enquanto os saldos vêm da planilha, ficam aqui embutidos; ao migrarmos para
// atualização em app, isso vira tabela no Supabase.

export const MESES_2026 = [
  { abrev: 'JAN', nome: 'JANEIRO' },
  { abrev: 'FEV', nome: 'FEVEREIRO' },
  { abrev: 'MAR', nome: 'MARÇO' },
  { abrev: 'ABR', nome: 'ABRIL' },
  { abrev: 'MAI', nome: 'MAIO' },
  { abrev: 'JUN', nome: 'JUNHO' },
]

// Cada carteira/conta pode ter menos meses que o total (dados chegam por extrato,
// mês a mês). valores[i] === undefined = "ainda sem extrato" para aquele mês.

// `tributavel`: true = o rendimento é tributado (IR); false = isento/incentivado
// (CRI, CRA, LIG, debênture incentivada, FI-Infra, FII, ISEN…); undefined = não
// classificado (caixa, títulos sem rendimento tributável, meses antigos). Vem da
// coluna "IR + IOF" do extrato "Posição a mercado" do Itaú (IR>0 → tributável).
export interface Investimento { nome: string; valores: number[]; moeda?: string; valoresMoeda?: number[]; variacoes?: number[]; tributavel?: boolean }
// `historico: true` = conta "aposentada" (foi substituída por outras contas). Ela só
// aparece/conta nos meses em que realmente tem dado; nunca é cobrada como "aguardando
// extrato" nos meses seguintes. Ex.: o "Saldo" único da La Jolla, trocado pelas 6 classes.
export interface Conta { banco: string; investimentos: Investimento[]; historico?: boolean }
// `constante: true` = carteira de valor que não muda por conta própria (ex.: imóvel).
// O app CARREGA sozinho cada mês novo: repete o valor em moeda do mês anterior e recalcula
// o R$ pelo câmbio do mês (derivado da La Jolla). Um valor lançado à mão prevalece.
export interface Carteira { slug: string; nome: string; tipo: 'brasil' | 'internacional'; contas: Conta[]; constante?: boolean }

export const CARTEIRAS: Carteira[] = [
  {
    slug: 'ob-holding', nome: 'OB Holding', tipo: 'brasil', contas: [
      { banco: 'XP', investimentos: [
        { nome: 'Ações', valores: [128743.20, 103929.90, 114167.10, 119321.70, 119318.10, 119123.50] },
        { nome: 'COE', valores: [1195.75, 1216.53, 1226.12, 1242.90, 1256.48, 1282.84] },
        { nome: 'Dividendos', valores: [467.52, 336.00, 0, 0, 604.80, 0] },
        { nome: 'Em conta', valores: [0, 1213.17, 381.72, 462.27, 481.20, 1097.17] },
      ] },
      { banco: 'Inter', investimentos: [
        { nome: 'Em conta', valores: [5593.22, 18294.83, 52847.43, 8049.20, 108842.09, 0] },
      ] },
      { banco: 'Itaú', investimentos: [
        { nome: 'Saldo', valores: [0, 0, 74396.50, 183482.91, 101939.92, 51577.18] },
      ] },
    ],
  },
  {
    slug: 'metvisa', nome: 'METVISA', tipo: 'brasil', contas: [
      // Junho/2026 (índice 5) importado do extrato XP (posição 30/06/2026).
      { banco: 'XP', investimentos: [
        { nome: 'Renda Fixa', valores: [270761.18, 283028.06, 285134.16, 288832.21, 292373.81, 224764.14] },
        { nome: 'COE', valores: [100225.39, 101690.44, 102559.32, 103863.43, 104942.76, 106155.18] },
        { nome: 'Proventos', valores: [216.36, 216.36, 216.36, 0, 0, 0] },
        { nome: 'Em conta', valores: [0, 0, 0, 183.91, 0, 3230.97] },
      ] },
      // Junho: extrato Inter veio atrasado → usado o saldo atual (12/07) R$ 38.407,09.
      { banco: 'Inter', investimentos: [
        { nome: 'Em conta', valores: [235762.26, 235762.26, 52960.45, 0, 0, 38407.09] },
      ] },
      { banco: 'Itaú', investimentos: [
        { nome: 'Saldo', valores: [1348.41, 188750.69, 260119.86, 62671.12, 288409.36, 377485.11] },
      ] },
    ],
  },
  {
    slug: 'eme', nome: 'E.M.E', tipo: 'brasil', contas: [
      { banco: 'XP', investimentos: [
        { nome: 'Renda Fixa', valores: [413127.71, 413439.05, 415696.12, 419428.81, 421321.24, 291567.39] },
        { nome: 'COE', valores: [354767.20, 355978.17, 359015.04, 364081.93, 367156.46, 373383.96] },
        { nome: 'Dividendos', valores: [173.09, 173.09, 173.09, 0, 0, 0] },
        { nome: 'Em conta', valores: [0, 6313.17, 6313.17, 6914.41, 0, 3663.35] },
      ] },
      { banco: 'Inter', investimentos: [
        { nome: 'Em conta', valores: [151650.29, 201228.88, 157803.36, 8859.98, 0, 8904.13] },
      ] },
      { banco: 'Itaú', investimentos: [
        { nome: 'Saldo', valores: [24964.81, 22846.80, 99310.63, 39192.17, 101939.92, 103075.51] },
      ] },
    ],
  },
  {
    slug: 'summit', nome: 'Summit', tipo: 'brasil', contas: [
      { banco: 'Itaú', investimentos: [
        { nome: 'Saldo', valores: [31008.89, 43225.23, 52322.27, 5788.41, 9154.56, 1795.28] },
      ] },
    ],
  },
  {
    slug: 'img-brasil', nome: 'IMG-Brasil', tipo: 'brasil', contas: [
      // Junho: posição XP atual (12/07) — extrato do mês (saldo atual, extrato atrasado).
      { banco: 'XP', investimentos: [
        { nome: 'COE', valores: [2294766.95, 2309181.58, 2316146.19, 2329945.93, 2338182.96, 2355056.36] },
        { nome: 'Em conta', valores: [0, 5434.73, 1.53, 1554.70, 0, 1554.70] },
      ] },
      { banco: 'Banco do Brasil', investimentos: [
        { nome: 'Saldo', valores: [226830.10, 29799.06, 264845.82, 585507.75, 98405.25, 198375.20] },
      ] },
      { banco: 'Bradesco', investimentos: [
        { nome: 'Saldo', valores: [399.53, 231.29, 4083.42, 3780.14, 23381.70, 49860.72] },
      ] },
      { banco: 'Sicoob', investimentos: [
        { nome: 'Saldo', valores: [11425.14, 0, 0, 446.00, 397.13, 299.33] },
      ] },
      { banco: 'Itaú', investimentos: [
        { nome: 'Saldo', valores: [523413.09, 1515205.58, 190041.64, 621564.47, 1173647.88, 2196282.83] },
      ] },
      // Câmbio em aberto: a IMG é EXPORTADORA, então o câmbio (US$/€ a converter) é
      // patrimônio dela e mora aqui dentro (antes era a carteira separada 'cambio-aberto').
      { banco: 'Câmbio', investimentos: [
        { nome: 'Dólar', moeda: 'US$',
          valores: [3535454.53, 2350414.73, 3580268.72, 4014214.26, 4978794.34, 3859374.36],
          valoresMoeda: [678590.12, 448552.43, 695197.81, 819227.40, 985899.87, 756740.07] },
        { nome: 'Euro', moeda: '€',
          valores: [241162.15, 168598.56, 166082.16, 161049.37, 163565.77, 327619.63],
          valoresMoeda: [38959.96, 27959.96, 27959.96, 27959.96, 27959.96, 55528.75] },
      ] },
    ],
  },
  {
    slug: 'pan', nome: 'Pan', tipo: 'brasil', contas: [
      { banco: 'Itaú', investimentos: [
        { nome: 'Saldo', valores: [152.33, 152.51, 152.54, 152.62, 153.12, 153.29] },
      ] },
    ],
  },
  {
    slug: 'oyster', nome: 'Oyster', tipo: 'brasil', contas: [
      { banco: 'Itaú', investimentos: [
        { nome: 'Saldo', valores: [169066.30, 147184.16, 395605.93, 433086.13, 484295.45, 987310.24] },
      ] },
    ],
  },
  {
    slug: 'seastar', nome: 'Seastar', tipo: 'brasil', contas: [
      { banco: 'Itaú', investimentos: [
        { nome: 'Saldo', valores: [0, 0, 1538.43, 7030.01, 3601.35, 5343.53] },
      ] },
    ],
  },
  {
    slug: 'black-fortune', nome: 'Black Fortune', tipo: 'brasil', contas: [
      { banco: 'Itaú', investimentos: [
        { nome: 'Saldo', valores: [529.14, 8889.15, 5234.32, 11708.60, 11331.54, 7131.97] },
      ] },
    ],
  },
  {
    slug: 'fidic-golden-sky', nome: 'Fidic Golden Sky', tipo: 'brasil', contas: [
      // Mesma conta (Banco Finaxis), duas linhas: CAIXA = saldo líquido em conta
      // corrente (histórico); RECEBÍVEIS FUTUROS = FIM Golden Sky CP (extrato Finaxis,
      // CNPJ 49.411.383/0001-80). São coisas distintas dentro do mesmo fundo/família.
      { banco: 'Banco Finaxis', investimentos: [
        { nome: 'Caixa', valores: [2003200.98, 507335.27, 1481074.90, 646469.13, 1055220.26, 632974.85] },
        { nome: 'Recebíveis Futuros', valores: [] },
      ] },
    ],
  },
  {
    // RNX não vem de extrato: rende 145% do CDI ao mês. Cada mês = mês anterior
    // × (1 + taxa). Junho: +1,63% (informado pelo usuário) → Maio × 1,0163.
    slug: 'rnx', nome: 'RNX', tipo: 'brasil', contas: [
      { banco: 'Fundo RNX', investimentos: [
        { nome: 'Eduardo', valores: [854076.71, 866786.58, 881955.34, 895978.42, 909866.08, 924696.90] },
        { nome: 'Sergio Filho', valores: [854076.71, 866786.58, 881955.34, 895978.42, 909866.08, 924696.90] },
      ] },
    ],
  },
  // Itaú Eduardo / Itaú Serginho: até JUNHO, posição AGREGADA (um número "Investido").
  // De NOVEMBRO/2026 em diante a carteira é DETALHADA ativo por ativo pelas CLASSES abaixo,
  // importando o PDF "Posição a mercado" do Itaú — o importador cria cada ativo como linha
  // no banco e marca tributável/isento pela coluna "IR + IOF" do extrato. O agregado vira
  // `historico` (só conta nos meses em que tem dado; não é cobrado nos meses detalhados).
  // Mesmo padrão da La Jolla (classes vazias aqui, ativos vêm do banco).
  {
    slug: 'itau-eduardo', nome: 'Itaú Eduardo', tipo: 'brasil', contas: [
      { banco: 'Itaú', historico: true, investimentos: [
        { nome: 'Investido', valores: [7582517.75, 7761608.55, 8008361.95, 8321989.27, 8329546.46, 8344142.13] },
        { nome: 'Em conta', valores: [2.12, 6229.25, 30737.14, 3162.91, 10378.78, 26516.85] },
      ] },
      { banco: 'Pós-fixado', investimentos: [] },
      { banco: 'Prefixado', investimentos: [] },
      { banco: 'Inflação', investimentos: [] },
      { banco: 'Renda Fixa Ativo', investimentos: [] },
      { banco: 'Multimercado', investimentos: [] },
      { banco: 'Renda Variável', investimentos: [] },
      { banco: 'Internacional', investimentos: [] },
      { banco: 'Alternativos Líquidos', investimentos: [] },
      { banco: 'Alternativos Ilíquidos', investimentos: [] },
      { banco: 'Caixa', investimentos: [] },
    ],
  },
  {
    slug: 'itau-serginho', nome: 'Itaú Serginho', tipo: 'brasil', contas: [
      { banco: 'Itaú', historico: true, investimentos: [
        { nome: 'Investido', valores: [7577661.61, 7727593.93, 7942308.52, 8319071.98, 8332182.43, 8354659.08] },
        { nome: 'Em conta', valores: [1.17, 25702.49, 7839.71, 5065.81, 10378.78, 32977.26] },
      ] },
      { banco: 'Pós-fixado', investimentos: [] },
      { banco: 'Prefixado', investimentos: [] },
      { banco: 'Inflação', investimentos: [] },
      { banco: 'Renda Fixa Ativo', investimentos: [] },
      { banco: 'Multimercado', investimentos: [] },
      { banco: 'Renda Variável', investimentos: [] },
      { banco: 'Internacional', investimentos: [] },
      { banco: 'Alternativos Líquidos', investimentos: [] },
      { banco: 'Alternativos Ilíquidos', investimentos: [] },
      { banco: 'Caixa', investimentos: [] },
    ],
  },
  {
    // Sérgio Coelho (PAI) — posição Itaú (out/2026). Individual (a Roseli terá carteira própria).
    // Estrutura por CLASSE de ativo; valores mensais vêm do banco (financeiro_valores).
    // Detalhada ativo por ativo pelas CLASSES (importador "Posição a mercado" do Itaú):
    // classes vazias aqui, os ativos vêm do banco (financeiro_valores). Mesmo padrão de
    // Itaú Eduardo/Serginho. (Banco do Brasil é conta à parte, só no banco.)
    slug: 'sergio-pai', nome: 'Sérgio Coelho (pai)', tipo: 'brasil', contas: [
      { banco: 'Pós-fixado', investimentos: [] },
      { banco: 'Prefixado', investimentos: [] },
      { banco: 'Inflação', investimentos: [] },
      { banco: 'Renda Fixa Ativo', investimentos: [] },
      { banco: 'Multimercado', investimentos: [] },
      { banco: 'Renda Variável', investimentos: [] },
      { banco: 'Internacional', investimentos: [] },
      { banco: 'Alternativos Líquidos', investimentos: [] },
      { banco: 'Alternativos Ilíquidos', investimentos: [] },
      { banco: 'Caixa', investimentos: [] },
    ],
  },
  {
    // Roseli Maria Morelli Coelho (MÃE) — Banco do Brasil (ag. 401-4, c/ 170553-9).
    // Individual, mesmos critérios do Sérgio (pai). Valores mensais vêm do banco
    // (financeiro_valores). Hoje só tem BB (Rende Fácil + CDB DI, pós-fixado/DI).
    slug: 'roseli', nome: 'Roseli Coelho (mãe)', tipo: 'brasil', contas: [
      { banco: 'Banco do Brasil', investimentos: [] },
    ],
  },
  // ── Internacional ──────────────────────────────────────────────────────
  // valores = valor em R$ (convertido pelo câmbio do mês); valoresMoeda = na moeda original.
  {
    slug: 'la-jolla', nome: 'La Jolla', tipo: 'internacional', contas: [
      // Itaú Private Banking (Itaú Miami). Até JUNHO: 1 linha "Saldo" (Total Net Worth).
      // De JULHO/2026 em diante a carteira é DETALHADA: cada CLASSE de ativo vira uma
      // "conta" e, dentro dela, os ATIVOS individuais (relatório Portfolio Itaú). O
      // "Saldo" guarda só o histórico Jan–Jun; os valores mensais dos ativos vêm do
      // banco (financeiro_valores). Nomes aqui têm de casar exatamente com o banco.
      { banco: 'Itaú Miami (EUA)', historico: true, investimentos: [
        { nome: 'Saldo', moeda: 'US$',
          valores: [7694225.69, 7542882.64, 7343371.82, 7507906.03, 7785361.64, 8408793.31],
          valoresMoeda: [1476818.75, 1439481.42, 1425897.44, 1532225.72, 1541655.77, 1645556.42] },
      ] },
      { banco: 'Renda Fixa', investimentos: [
        { nome: 'XP Incorporation 6,75% 02/07/29', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Vale Overseas 6,875% 21/11/36', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Oracle 2,875% 25/03/31', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Morgan Stanley 5,297% 20/04/37', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Itaú Unibanco 6,0% 27/02/30', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Citigroup 6,27% 17/11/33', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Banco Bradesco 6,5% 22/01/30', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: '3M Co 3,7% 15/04/50', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'T-Note EUA 4,125% 15/02/36', moeda: 'US$', valores: [], valoresMoeda: [] },
      ] },
      { banco: 'Ações e ETFs', investimentos: [
        { nome: 'WisdomTree Floating Rate (USFR)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Vanguard Short-Term Bond (BSV)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'iShares US Treasury 1-3Y (IBTC)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'iShares MSCI EMU CHF (EMUC)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'iShares Russell 2000 (IWM)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'iShares MSCI ACWI (ACWI)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Visa (V)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Walt Disney (DIS)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Microsoft (MSFT)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'JPMorgan Chase (JPM)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Danaher (DHR)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Berkshire Hathaway (BRK.B)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Apple (AAPL)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Alphabet (GOOGL)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Taiwan Semiconductor (TSM)', moeda: 'US$', valores: [], valoresMoeda: [] },
      ] },
      { banco: 'Notas Estruturadas', investimentos: [
        { nome: 'Itaú AMS Equity', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Itaú AMS Credit', moeda: 'US$', valores: [], valoresMoeda: [] },
      ] },
      { banco: 'Caixa', investimentos: [
        { nome: 'Conta USD (MM)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Conta USD (DDA)', moeda: 'US$', valores: [], valoresMoeda: [] },
        { nome: 'Conta CHF', moeda: 'US$', valores: [], valoresMoeda: [] },
      ] },
      { banco: 'Private Equity', investimentos: [
        { nome: 'Kinea US PE SP I-B', moeda: 'US$', valores: [], valoresMoeda: [] },
      ] },
      { banco: 'Hedge Funds', investimentos: [
        { nome: 'KKR Infrastructure Fund N1A', moeda: 'US$', valores: [], valoresMoeda: [] },
      ] },
      { banco: 'Balanceados', investimentos: [
        { nome: 'Itaú AAA Core Cl2 (USD)', moeda: 'US$', valores: [], valoresMoeda: [] },
      ] },
    ],
  },
  {
    // Real State USA: valor CONSTANTE (sem variação) — repetir o valor do mês
    // anterior até o usuário avisar que mudou.
    slug: 'real-state-usa', nome: 'Real State USA', tipo: 'internacional', constante: true, contas: [
      { banco: 'Imóvel (EUA)', investimentos: [
        { nome: 'Saldo', moeda: 'US$',
          valores: [599990.22, 603445.05, 613680.54, 583890.22, 601764.41, 601764.41],
          valoresMoeda: [115161.27, 115161.27, 119161.27, 119161.27, 119161.27, 119161.27] },
      ] },
    ],
  },
  // NOTA: a carteira 'eduardo-hase' (Eduardo — Pessoais/HASE) foi REMOVIDA em 2026-11-30
  // (dados errados/incompletos) — refazer mais pra frente. Valores antigos no banco ficam
  // órfãos (não renderizam) até a gente reconstruir.
]

// Nº de meses com dado na carteira (o maior entre suas contas/investimentos).
export const numMeses = (c: Carteira) =>
  Math.max(0, ...c.contas.flatMap(ct => ct.investimentos.map(inv => inv.valores.length)))

// A conta tem extrato para o mês i?
export const contaTemMes = (ct: Conta, i: number) =>
  ct.investimentos.some(inv => inv.valores[i] !== undefined)

// A conta já "começou" até o mês i (tem dado em i ou em algum mês anterior)?
const contaComecouAte = (ct: Conta, i: number) =>
  ct.investimentos.some(inv => inv.valores.slice(0, i + 1).some(v => v != null))

// A conta é RELEVANTE no mês i (deve aparecer e entrar na conta de parcial/pendente)?
//  - precisa já ter começado (some contas de classe só nascem em julho → some do passado);
//  - conta `historico` que não tem dado no mês foi aposentada → não é cobrada.
export const contaRelevanteNoMes = (ct: Conta, i: number) =>
  contaComecouAte(ct, i) && !(ct.historico && !contaTemMes(ct, i))

// A carteira tem ALGUM extrato para o mês i? (pelo menos uma conta preenchida)
export const carteiraTemMes = (c: Carteira, i: number) =>
  c.contas.some(ct => contaTemMes(ct, i))

export const saldoConta = (c: Conta, i: number) =>
  c.investimentos.reduce((s, inv) => s + (inv.valores[i] ?? 0), 0)

// Soma só as contas que já têm extrato do mês i.
export const saldoCarteira = (c: Carteira, i: number) =>
  c.contas.reduce((s, ct) => s + (contaTemMes(ct, i) ? saldoConta(ct, i) : 0), 0)

// Total em US$ da carteira no mês i (soma valoresMoeda dos ativos em US$ das contas com
// extrato). Para carteiras internacionais mostrar o total em dólar junto do total em R$.
export const saldoCarteiraUsd = (c: Carteira, i: number) =>
  c.contas.reduce((s, ct) => contaTemMes(ct, i)
    ? s + ct.investimentos.reduce((a, inv) => a + (inv.moeda === 'US$' ? (inv.valoresMoeda?.[i] ?? 0) : 0), 0)
    : s, 0)

// Mês i é parcial: entre as contas RELEVANTES do mês, parte tem extrato e parte não.
export const carteiraParcial = (c: Carteira, i: number) => {
  const rel = c.contas.filter(ct => contaRelevanteNoMes(ct, i))
  return rel.some(ct => contaTemMes(ct, i)) && rel.some(ct => !contaTemMes(ct, i))
}

// Bancos relevantes ainda sem extrato para o mês i.
export const bancosPendentes = (c: Carteira, i: number) =>
  c.contas.filter(ct => contaRelevanteNoMes(ct, i) && !contaTemMes(ct, i)).map(ct => ct.banco)

// Câmbio do DÓLAR implícito no fechamento do mês i = soma R$ ÷ soma US$ dos ativos em
// US$ (deriva a cotação usada, sem precisar guardá-la à parte). null se não houver US$.
export const cambioUsdCarteira = (c: Carteira, i: number): number | null => {
  let rs = 0, usd = 0
  for (const ct of c.contas) {
    if (!contaTemMes(ct, i)) continue
    for (const inv of ct.investimentos) {
      if (inv.moeda === 'US$' && inv.valores[i] != null && inv.valoresMoeda?.[i] != null) {
        rs += inv.valores[i]; usd += inv.valoresMoeda[i]
      }
    }
  }
  return usd > 0 ? rs / usd : null
}

export const getCarteira = (slug: string) => CARTEIRAS.find(c => c.slug === slug)

export const brl = (n: number) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2 })

// Valor ABREVIADO para visões compactas (ex.: a faixa "Evolução em 2026", onde cabem 12
// colunas): "R$ 18,46 mi", "R$ 507,3 mil", "R$ 1,20 bi". Mantém o sinal; o valor cheio
// continua no cabeçalho e na lista de contas.
export const brlCompacto = (n: number): string => {
  const s = n < 0 ? '−' : ''
  const a = Math.abs(n)
  const fmt = (x: number, casas: number) => x.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
  if (a >= 1e9) return `${s}R$ ${fmt(a / 1e9, 2)} bi`
  if (a >= 1e6) return `${s}R$ ${fmt(a / 1e6, 2)} mi`
  if (a >= 1e3) return `${s}R$ ${fmt(a / 1e3, 1)} mil`
  return `${s}R$ ${fmt(a, 0)}`
}

export const fmtMoeda = (simbolo: string, n: number) =>
  `${simbolo} ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
