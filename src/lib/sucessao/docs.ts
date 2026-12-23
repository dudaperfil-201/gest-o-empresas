import { createAdminClient } from '@/lib/supabase/admin'

// Documentos-fonte do dossiê de sucessão (contratos sociais + certidões de casamento).
// Bucket PRIVADO; servidos por signed URL de 1h, gerados no servidor (página é admin-only).
// Paths: empresas/<slug>.pdf · casamentos/<slug>.pdf · fundos/<slug>.pdf · cnpj/<slug>.pdf
const BUCKET = 'sucessao-docs'

// Retorna um mapa { 'empresas/pan': 'https://…signed', 'casamentos/eduardo-janara': '…' }
// com os documentos que EXISTEM no bucket (sem a extensão .pdf na chave).
export async function getDocsSucessao(): Promise<Record<string, string>> {
  const admin = createAdminClient()
  const out: Record<string, string> = {}
  for (const pasta of ['empresas', 'casamentos', 'fundos', 'exterior', 'cnpj'] as const) {
    try {
      const { data: arquivos } = await admin.storage.from(BUCKET).list(pasta, { limit: 1000 })
      for (const f of arquivos ?? []) {
        // aceita PDF e imagens (contratos vêm em PDF; certidões às vezes em JPG/PNG)
        if (!/\.(pdf|jpe?g|png|webp)$/i.test(f.name)) continue
        const { data: s } = await admin.storage.from(BUCKET).createSignedUrl(`${pasta}/${f.name}`, 3600)
        if (s?.signedUrl) out[`${pasta}/${f.name.replace(/\.[^.]+$/, '')}`] = s.signedUrl
      }
    } catch { /* pasta/bucket ainda não existe */ }
  }
  return out
}
