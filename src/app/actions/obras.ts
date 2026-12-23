'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { getSessao } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import type { Obra, ObraComGasto, ObraCusto, StatusObra } from '@/lib/obras'

// OBRAS (seção Imóveis): projetos de construção. CRUD da obra + dos custos.
// Usa o client ADMIN (a RLS bloqueia o logado em escrita, mesmo padrão de imoveis-docs).
// Leitura também passa por aqui para a página (server component) montar tudo.

type Resultado = { ok: true; id?: string } | { ok: false; erro: string }

const num = (v: FormDataEntryValue | null): number | null => {
  const s = String(v ?? '').trim()
  if (!s) return null
  const n = Number(s.replace(/\./g, '').replace(',', '.'))
  return isFinite(n) ? n : null
}
const txt = (v: FormDataEntryValue | null): string | null => {
  const s = String(v ?? '').trim()
  return s || null
}

// ───────────────────────── OBRAS ─────────────────────────

export async function listarObras(incluirOcultas = false): Promise<Obra[]> {
  const admin = createAdminClient()
  let q = admin.from('obras').select('*').order('criado_em', { ascending: false })
  if (!incluirOcultas) q = q.eq('oculto', false)
  const { data } = await q
  return (data ?? []) as Obra[]
}

// Obras + total já gasto em cada uma (uma consulta de custos, agrupa em memória).
export async function listarObrasComTotais(incluirOcultas = false): Promise<ObraComGasto[]> {
  const admin = createAdminClient()
  const obras = await listarObras(incluirOcultas)
  if (obras.length === 0) return []
  const { data: custos } = await admin.from('obra_custos')
    .select('obra_id,valor')
    .in('obra_id', obras.map(o => o.id))
  const porObra = new Map<string, { gasto: number; n: number }>()
  for (const c of custos ?? []) {
    const e = porObra.get(c.obra_id) ?? { gasto: 0, n: 0 }
    e.gasto += Number(c.valor) || 0; e.n += 1
    porObra.set(c.obra_id, e)
  }
  return obras.map(o => ({ ...o, gasto: porObra.get(o.id)?.gasto ?? 0, nCustos: porObra.get(o.id)?.n ?? 0 }))
}

export async function getObra(id: string): Promise<{ obra: Obra; custos: ObraCusto[] } | null> {
  if (!id) return null
  const admin = createAdminClient()
  const { data: obra } = await admin.from('obras').select('*').eq('id', id).maybeSingle()
  if (!obra) return null
  const { data: custos } = await admin.from('obra_custos').select('*')
    .eq('obra_id', id).order('data', { ascending: false }).order('criado_em', { ascending: false })
  return { obra: obra as Obra, custos: (custos ?? []) as ObraCusto[] }
}

export async function criarObra(formData: FormData): Promise<Resultado> {
  const sessao = await getSessao()
  if (!sessao?.podeImoveis) return { ok: false, erro: 'Sem permissão.' }
  const nome = txt(formData.get('nome'))
  if (!nome) return { ok: false, erro: 'Dê um nome para a obra.' }

  const admin = createAdminClient()
  const { data, error } = await admin.from('obras').insert({
    nome,
    proprietario: txt(formData.get('proprietario')),
    endereco: txt(formData.get('endereco')),
    tipo_unidade: txt(formData.get('tipo_unidade')),
    num_unidades: num(formData.get('num_unidades')),
    status: (txt(formData.get('status')) as StatusObra) || 'planejamento',
    orcamento: num(formData.get('orcamento')),
    data_inicio: txt(formData.get('data_inicio')),
    data_prev_fim: txt(formData.get('data_prev_fim')),
    observacoes: txt(formData.get('observacoes')),
    retorno_esperado: txt(formData.get('retorno_esperado')),
  }).select('id').single()
  if (error) return { ok: false, erro: error.message }
  revalidatePath('/imoveis/obras')
  return { ok: true, id: data.id as string }
}

export async function salvarObra(formData: FormData): Promise<Resultado> {
  const sessao = await getSessao()
  if (!sessao?.podeImoveis) return { ok: false, erro: 'Sem permissão.' }
  const id = txt(formData.get('id'))
  if (!id) return { ok: false, erro: 'Obra inválida.' }
  const nome = txt(formData.get('nome'))
  if (!nome) return { ok: false, erro: 'Dê um nome para a obra.' }

  const admin = createAdminClient()
  const { error } = await admin.from('obras').update({
    nome,
    proprietario: txt(formData.get('proprietario')),
    endereco: txt(formData.get('endereco')),
    tipo_unidade: txt(formData.get('tipo_unidade')),
    num_unidades: num(formData.get('num_unidades')),
    status: (txt(formData.get('status')) as StatusObra) || 'planejamento',
    orcamento: num(formData.get('orcamento')),
    data_inicio: txt(formData.get('data_inicio')),
    data_prev_fim: txt(formData.get('data_prev_fim')),
    observacoes: txt(formData.get('observacoes')),
    retorno_esperado: txt(formData.get('retorno_esperado')),
  }).eq('id', id)
  if (error) return { ok: false, erro: error.message }
  revalidatePath('/imoveis/obras')
  revalidatePath(`/imoveis/obras/${id}`)
  return { ok: true }
}

// Grava só o custo-base do cálculo de retorno (baseInvestFixo) dentro do JSON
// de retorno_esperado — editável direto no card, muda os % junto com a obra.
export async function salvarBaseRetorno(obraId: string, base: number | null): Promise<Resultado> {
  const sessao = await getSessao()
  if (!sessao?.podeImoveis) return { ok: false, erro: 'Sem permissão.' }
  if (!obraId) return { ok: false, erro: 'Obra inválida.' }
  const admin = createAdminClient()
  const { data: obra } = await admin.from('obras').select('retorno_esperado').eq('id', obraId).maybeSingle()
  if (!obra) return { ok: false, erro: 'Obra não encontrada.' }
  let dados: Record<string, unknown> = {}
  try { dados = JSON.parse(obra.retorno_esperado || '{}') } catch { dados = {} }
  if (!dados.tipo) dados.tipo = 'retorno-containers-v1'
  if (base == null || !isFinite(base) || base <= 0) delete dados.baseInvestFixo
  else dados.baseInvestFixo = base
  const { error } = await admin.from('obras').update({ retorno_esperado: JSON.stringify(dados) }).eq('id', obraId)
  if (error) return { ok: false, erro: error.message }
  revalidatePath(`/imoveis/obras/${obraId}`)
  return { ok: true }
}

export async function setObraOculto(id: string, oculto: boolean): Promise<Resultado> {
  const sessao = await getSessao()
  if (!sessao?.podeImoveis) return { ok: false, erro: 'Sem permissão.' }
  const admin = createAdminClient()
  const { error } = await admin.from('obras').update({ oculto }).eq('id', id)
  if (error) return { ok: false, erro: error.message }
  revalidatePath('/imoveis/obras')
  return { ok: true }
}

export async function excluirObra(id: string): Promise<Resultado> {
  const sessao = await getSessao()
  if (!sessao?.podeImoveis) return { ok: false, erro: 'Sem permissão.' }
  const admin = createAdminClient()
  const { error } = await admin.from('obras').delete().eq('id', id) // custos caem em cascata
  if (error) return { ok: false, erro: error.message }
  revalidatePath('/imoveis/obras')
  return { ok: true }
}

// ───────────────────────── CUSTOS ─────────────────────────

export async function salvarCusto(formData: FormData): Promise<Resultado> {
  const sessao = await getSessao()
  if (!sessao?.podeImoveis) return { ok: false, erro: 'Sem permissão.' }
  const obraId = txt(formData.get('obra_id'))
  if (!obraId) return { ok: false, erro: 'Obra inválida.' }
  const descricao = txt(formData.get('descricao'))
  if (!descricao) return { ok: false, erro: 'Descreva o gasto.' }
  const valor = num(formData.get('valor'))
  if (valor == null) return { ok: false, erro: 'Informe o valor.' }

  const admin = createAdminClient()
  const payload = {
    obra_id: obraId,
    descricao,
    categoria: txt(formData.get('categoria')),
    valor,
    data: txt(formData.get('data')),
    fornecedor: txt(formData.get('fornecedor')),
    pago: formData.get('pago') === 'on' || formData.get('pago') === 'true',
  }
  const id = txt(formData.get('id'))
  const { error } = id
    ? await admin.from('obra_custos').update(payload).eq('id', id)
    : await admin.from('obra_custos').insert(payload)
  if (error) return { ok: false, erro: error.message }
  revalidatePath(`/imoveis/obras/${obraId}`)
  return { ok: true }
}

export async function removerCusto(id: string, obraId: string): Promise<Resultado> {
  const sessao = await getSessao()
  if (!sessao?.podeImoveis) return { ok: false, erro: 'Sem permissão.' }
  const admin = createAdminClient()
  const { error } = await admin.from('obra_custos').delete().eq('id', id)
  if (error) return { ok: false, erro: error.message }
  revalidatePath(`/imoveis/obras/${obraId}`)
  return { ok: true }
}
