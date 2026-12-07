import { NextRequest, NextResponse } from 'next/server'
import AdmZip from 'adm-zip'
import { createAdminClient } from '@/lib/supabase/admin'
import { getSessao } from '@/lib/auth'

// Baixa TODOS os documentos de um imóvel (card "Imóveis Família") num único .zip.
// Mesmo bucket privado do imoveis-docs.ts ({imovelId}/{timestamp}_{i}_{nome}); só quem tem
// acesso a Imóveis. O nome amigável (sem o prefixo timestamp) vai como nome do arquivo no zip.
const BUCKET = 'imoveis-docs'
const nomeAmigavel = (n: string) => n.replace(/^\d+_\d+_/, '').replace(/_/g, ' ')

export async function GET(request: NextRequest) {
  const sessao = await getSessao()
  if (!sessao?.podeImoveis) return NextResponse.json({ error: 'Sem permissão' }, { status: 401 })

  const imovelId = new URL(request.url).searchParams.get('imovelId') || ''
  if (!imovelId || imovelId.includes('/')) return NextResponse.json({ error: 'Imóvel inválido' }, { status: 400 })

  const admin = createAdminClient()
  const { data: arquivos, error } = await admin.storage.from(BUCKET).list(imovelId, {
    limit: 1000, sortBy: { column: 'created_at', order: 'desc' },
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const docs = (arquivos ?? []).filter(a => a.id !== null)
  if (docs.length === 0) return NextResponse.json({ error: 'Nenhum documento para baixar' }, { status: 404 })

  const zip = new AdmZip()
  const usados = new Set<string>()
  for (const a of docs) {
    const { data: blob } = await admin.storage.from(BUCKET).download(`${imovelId}/${a.name}`)
    if (!blob) continue
    // Evita nomes repetidos dentro do zip (ex.: dois "contrato.pdf").
    let nome = nomeAmigavel(a.name)
    if (usados.has(nome)) { const p = nome.lastIndexOf('.'); const base = p > 0 ? nome.slice(0, p) : nome; const ext = p > 0 ? nome.slice(p) : ''; let k = 2; while (usados.has(`${base} (${k})${ext}`)) k++; nome = `${base} (${k})${ext}` }
    usados.add(nome)
    zip.addFile(nome, Buffer.from(await blob.arrayBuffer()))
  }

  const buffer = zip.toBuffer()
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="documentos.zip"`,
    },
  })
}
