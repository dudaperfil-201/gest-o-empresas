'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { getSessao } from '@/lib/auth'

// Documentos (escrituras, contratos, matrículas…) de cada imóvel do registro-mestre
// (card "Imóveis Família"). Bucket PRIVADO, criado na hora; a lista vem do próprio Storage
// (sem tabela), com URL assinada. Operações usam o client ADMIN (a RLS bloqueia o logado).
// Estrutura de pastas: {imovelId}/{timestamp}_{i}_{nome}. Só quem tem acesso a Imóveis.
const BUCKET = 'imoveis-docs'

const sanitizar = (nome: string) =>
  (nome || 'documento').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.\-]+/g, '_').slice(-90)
const nomeAmigavel = (nomeArquivo: string) => nomeArquivo.replace(/^\d+_\d+_/, '').replace(/_/g, ' ')

type Resultado = { ok: true } | { ok: false; erro: string }
// `url` = abre/visualiza no navegador; `urlDownload` = força BAIXAR (salvar no aparelho) com o nome real.
export type DocImovel = { nome: string; path: string; url: string; urlDownload: string; tamanho: number; criadoEm: string }

// Lista os documentos de um imóvel (mais recentes primeiro), com URL assinada (1h).
export async function listarDocsImovel(imovelId: string): Promise<DocImovel[]> {
  if (!imovelId) return []
  const admin = createAdminClient()
  let arquivos
  try {
    const r = await admin.storage.from(BUCKET).list(imovelId, {
      limit: 1000, sortBy: { column: 'created_at', order: 'desc' },
    })
    arquivos = r.data
  } catch {
    return []
  }
  const docs: DocImovel[] = []
  for (const a of arquivos ?? []) {
    if (a.id === null) continue // subpasta, ignora
    const path = `${imovelId}/${a.name}`
    const nome = nomeAmigavel(a.name)
    const { data: s } = await admin.storage.from(BUCKET).createSignedUrl(path, 3600)
    // URL com Content-Disposition: attachment → o navegador BAIXA em vez de abrir (celular/PC).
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

// Sobe um ou mais documentos para um imóvel. Só quem tem acesso a Imóveis.
export async function uploadDocImovel(formData: FormData): Promise<Resultado> {
  const sessao = await getSessao()
  if (!sessao?.podeImoveis) return { ok: false, erro: 'Sem permissão.' }

  const imovelId = (formData.get('imovelId') as string) || ''
  if (!imovelId) return { ok: false, erro: 'Imóvel inválido.' }
  const arquivos = (formData.getAll('arquivos') as File[]).filter(f => f && f.size > 0)
  if (arquivos.length === 0) return { ok: false, erro: 'Selecione ao menos um arquivo.' }
  // Limite defensivo de 25 MB por arquivo.
  for (const f of arquivos) if (f.size > 25 * 1024 * 1024) return { ok: false, erro: `"${f.name}" passa de 25 MB.` }

  const admin = createAdminClient()
  await admin.storage.createBucket(BUCKET, { public: false }).catch(() => {})
  let i = 0
  for (const file of arquivos) {
    const bytes = new Uint8Array(await file.arrayBuffer())
    const path = `${imovelId}/${Date.now()}_${i++}_${sanitizar(file.name)}`
    const { error } = await admin.storage.from(BUCKET).upload(path, bytes, {
      contentType: file.type || 'application/octet-stream', upsert: false,
    })
    if (error) return { ok: false, erro: error.message }
  }
  return { ok: true }
}

// Remove um documento pelo path completo ({imovelId}/{arquivo}). Só quem tem acesso a Imóveis.
export async function removerDocImovel(path: string): Promise<Resultado> {
  const sessao = await getSessao()
  if (!sessao?.podeImoveis) return { ok: false, erro: 'Sem permissão.' }
  if (!path || !path.includes('/')) return { ok: false, erro: 'Documento inválido.' }
  const admin = createAdminClient()
  const { error } = await admin.storage.from(BUCKET).remove([path])
  if (error) return { ok: false, erro: error.message }
  return { ok: true }
}
