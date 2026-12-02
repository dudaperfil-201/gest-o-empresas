'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

// Edição dos imóveis do registro-mestre do grupo (tabela imoveis_grupo), exibidos no
// card "Imóveis Família" agrupados por proprietário. Só usuário autenticado (RLS cobre).

type Resultado = { ok: true } | { ok: false; erro: string }

// Mesmo parse conservador do importador: só interpreta formato claro "R$ 1,234,567.89";
// senão deixa valor_num = null (valor_texto preserva o que foi digitado).
function parseValor(txt: string | null): number | null {
  const t = (txt ?? '').replace(/^R?\$?/i, '').trim()
  if (/^\d{1,3}(,\d{3})*(\.\d+)?$/.test(t)) return parseFloat(t.replace(/,/g, ''))
  return null
}

export async function atualizarImovelGrupo(id: string, fd: FormData): Promise<Resultado> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Sua sessão expirou. Saia e entre novamente.' }
  if (!id) return { ok: false, erro: 'Imóvel inválido.' }

  const str = (k: string): string | null => {
    const v = fd.get(k)
    const s = (typeof v === 'string' ? v : '').trim()
    return s || null
  }

  const valorTexto = str('valor_texto')
  const dados = {
    numero: str('numero'),
    descricao: str('descricao'),
    proprietario: str('proprietario'),
    status: str('status'),
    cidade: str('cidade'),
    cad_imob: str('cad_imob'),
    insc_imob: str('insc_imob'),
    matricula: str('matricula'),
    valor_texto: valorTexto,
    valor_num: parseValor(valorTexto),
    endereco: str('endereco'),
  }

  const { error } = await supabase.from('imoveis_grupo').update(dados).eq('id', id)
  if (error) return { ok: false, erro: error.message }

  revalidatePath('/imoveis/familia')
  return { ok: true }
}

// Exclui um imóvel do registro-mestre. Permanente (a confirmação é feita na tela).
// Obs.: a planilha continua sendo a fonte — uma reimportação futura traria o imóvel de volta.
export async function excluirImovelGrupo(id: string): Promise<Resultado> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, erro: 'Sua sessão expirou. Saia e entre novamente.' }
  if (!id) return { ok: false, erro: 'Imóvel inválido.' }

  const { error } = await supabase.from('imoveis_grupo').delete().eq('id', id)
  if (error) return { ok: false, erro: error.message }

  revalidatePath('/imoveis/familia')
  return { ok: true }
}
