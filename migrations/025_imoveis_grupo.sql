-- IMÓVEIS FAMÍLIA / GRUPO GERENCIAL: registro-mestre de TODOS os imóveis do grupo
-- (locados e não locados), importado da planilha "IMOVEIS GRUPO GERENCIAL.xlsx".
-- Serve de referência/consulta, exibido no card "Imóveis Família" agrupado por PROPRIETÁRIO.
-- É independente da tabela operacional `imoveis` (aluguéis/inquilinos/pagamentos).
--
-- valor_texto guarda o valor EXATAMENTE como veio da planilha (pode ter "VERIFICAR", "X"…);
-- valor_num é o número quando dá pra interpretar (para somatórios futuros), senão fica NULL.
-- Rodar no SQL Editor do Supabase do app. Idempotente.

create table if not exists public.imoveis_grupo (
  id           uuid primary key default gen_random_uuid(),
  ordem        int,                 -- ordem original na planilha
  numero       text,                -- coluna NUMERO (pode repetir/ficar vazia em continuações)
  descricao    text,                -- DESCRIÇÃO
  proprietario text,                -- PROPRIETARIO (chave de agrupamento)
  status       text,                -- STATUS (LOCADO / PESSOAL)
  cidade       text,                -- CIDADE
  cad_imob     text,                -- CAD. IMOB.
  insc_imob    text,                -- INSC. IMOB.
  matricula    text,                -- MATRICULA
  valor_texto  text,                -- VALOR IMÓVEL (verbatim da planilha)
  valor_num    numeric,             -- valor interpretado (NULL quando não dá)
  endereco     text,                -- ENDEREÇO
  criado_em    timestamptz not null default now()
);

create index if not exists imoveis_grupo_proprietario_idx on public.imoveis_grupo (proprietario);

-- RLS: mesmo padrão do resto do projeto (só usuário autenticado; service_role ignora o RLS).
alter table public.imoveis_grupo enable row level security;
drop policy if exists "imoveis_grupo_auth_all" on public.imoveis_grupo;
create policy "imoveis_grupo_auth_all" on public.imoveis_grupo
  for all to authenticated using (true) with check (true);
