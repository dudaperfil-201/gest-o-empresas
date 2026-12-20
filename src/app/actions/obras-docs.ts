'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { getSessao } from '@/lib/auth'

// Anexos de uma OBRA (plantas, projeto, ARTs, orçamentos, fotos…). Bucket PRIVADO,
// criado na hora; a lista vem do próprio Storage (sem tabela), com URL assinada.
// Mesmo padrão de imoveis-docs. Estrutura de pastas: {obraId}/{timestamp}_{i}_{nome}.
const BUCKET = 'obras-docs'

const sanitizar = (nome: string) =>
  (nome || 'arquivo').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.\-]+/g, '_').slice(-90)
const nomeAmigavel = (nomeArquivo: string) => nomeArquivo.replace(/^\d+_\d+_/, '').replace(/_/g, ' ')

type Resultado = { ok: true } | { ok: false; erro: string }
export type DocObra = { nome: string; path: string; url: string; urlDownload: string; tamanho: number; criadoEm: string }

export async function listarDocsObra(obraId: string): Promise<DocObra[]> {
  if (!obraId) return []
  const admin = createAdminClient()
  let arquivos
  try {
    const r = await admin.storage.from(BUCKET).list(obraId, {
      limit: 1000, sortBy: { column: 'created_at', order: 'desc' },
    })
    arquivos = r.data
  } catch {
    return []
  }
  const docs: DocObra[] = []
  for (const a of arquivos ?? []) {
    if (a.id === null) continue
    const path = `${obraId}/${a.name}`
    const nome = nomeAmigavel(a.name)
    const { data: s } = await admin.storage.from(BUCKET).createSignedUrl(path, 3600)
    const { data: sd } = await admin.storage.from(BUCKET).createSignedUrl(path, 3600, { download: nome })
    docs.push({
      nome,
      path,
      url: s?.signedUrl ?? '',
      urlDownload: sd?.signedUrl ?? s?.signedUrl ?? '',
      tamanho: (a.metadata?.size as number) ?? 0,
      criadoEm: a.created_at ?? '',
    })
  }
  return docs
}

export async function uploadDocObra(formData: FormData): Promise<Resultado> {
  const sessao = await getSessao()
  if (!sessao?.podeImoveis) return { ok: false, erro: 'Sem permissão.' }

  const obraId = (formData.get('obraId') as string) || ''
  if (!obraId) return { ok: false, erro: 'Obra inválida.' }
  const arquivos = (formData.getAll('arquivos') as File[]).filter(f => f && f.size > 0)
  if (arquivos.length === 0) return { ok: false, erro: 'Selecione ao menos um arquivo.' }
  for (const f of arquivos) if (f.size > 25 * 1024 * 1024) return { ok: false, erro: `"${f.name}" passa de 25 MB.` }

  const admin = createAdminClient()
  await admin.storage.createBucket(BUCKET, { public: false }).catch(() => {})
  let i = 0
  for (const file of arquivos) {
    const bytes = new Uint8Array(await file.arrayBuffer())
    const path = `${obraId}/${Date.now()}_${i++}_${sanitizar(file.name)}`
    const { error } = await admin.storage.from(BUCKET).upload(path, bytes, {
      contentType: file.type || 'application/octet-stream', upsert: false,
    })
    if (error) return { ok: false, erro: error.message }
  }
  return { ok: true }
}

export async function removerDocObra(path: string): Promise<Resultado> {
  const sessao = await getSessao()
  if (!sessao?.podeImoveis) return { ok: false, erro: 'Sem permissão.' }
  if (!path || !path.includes('/')) return { ok: false, erro: 'Arquivo inválido.' }
  const admin = createAdminClient()
  const { error } = await admin.storage.from(BUCKET).remove([path])
  if (error) return { ok: false, erro: error.message }
  return { ok: true }
}
