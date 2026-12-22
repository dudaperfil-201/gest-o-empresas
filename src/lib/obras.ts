// Tipos e constantes das OBRAS (seção Imóveis). Módulo puro (sem 'use server'),
// importável tanto pelas server actions quanto pelos componentes client.

export type StatusObra = 'planejamento' | 'em_andamento' | 'pausada' | 'concluida'

export type Obra = {
  id: string
  nome: string
  proprietario: string | null
  endereco: string | null
  tipo_unidade: string | null
  num_unidades: number | null
  status: StatusObra
  orcamento: number | null
  data_inicio: string | null
  data_prev_fim: string | null
  observacoes: string | null
  retorno_esperado: string | null
  oculto: boolean
  criado_em: string
}

export type ObraComGasto = Obra & { gasto: number; nCustos: number }

export type ObraCusto = {
  id: string
  obra_id: string
  descricao: string
  categoria: string | null
  valor: number
  data: string | null
  fornecedor: string | null
  pago: boolean
  criado_em: string
}

export const STATUS_OBRA: Record<StatusObra, { label: string; cor: string }> = {
  planejamento: { label: 'Planejamento', cor: 'gray' },
  em_andamento: { label: 'Em andamento', cor: 'blue' },
  pausada: { label: 'Pausada', cor: 'amber' },
  concluida: { label: 'Concluída', cor: 'emerald' },
}

export const CATEGORIAS_CUSTO = [
  'Containers', 'Terreno', 'Fundação', 'Estrutura', 'Elétrica', 'Hidráulica',
  'Acabamento', 'Projeto / ARTs', 'Mão de obra', 'Licenças / Taxas', 'Mobiliário', 'Outros',
]

// R$ para componentes client (evita puxar o módulo grande do financeiro no bundle).
export const brlObra = (n: number) =>
  (n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
