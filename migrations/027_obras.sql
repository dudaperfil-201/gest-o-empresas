-- OBRAS: projetos de construção/reforma gerenciados na seção IMÓVEIS.
-- Primeira obra: lofts/kitnets com containers (18 unidades). Independente de `imoveis`.
-- `obras` = a obra em si; `obra_custos` = os gastos lançados. Rodar no SQL Editor do
-- Supabase do app. Idempotente.

create table if not exists public.obras (
  id            uuid primary key default gen_random_uuid(),
  nome          text not null,
  proprietario  text,                                   -- responsável/dono (texto livre)
  endereco      text,
  tipo_unidade  text,                                   -- loft / kitnet / ...
  num_unidades  int,                                    -- ex.: 18
  status        text not null default 'planejamento',   -- planejamento|em_andamento|pausada|concluida
  orcamento     numeric,                                -- orçamento previsto (R$)
  data_inicio   date,
  data_prev_fim date,
  observacoes   text,
  oculto        boolean not null default false,         -- arquivar sem apagar (padrão dos imóveis)
  criado_em     timestamptz not null default now()
);

create table if not exists public.obra_custos (
  id          uuid primary key default gen_random_uuid(),
  obra_id     uuid not null references public.obras(id) on delete cascade,
  descricao   text not null,
  categoria   text,                                     -- containers, fundacao, eletrica, ...
  valor       numeric not null default 0,
  data        date,
  fornecedor  text,
  pago        boolean not null default false,
  criado_em   timestamptz not null default now()
);

create index if not exists obra_custos_obra_idx on public.obra_custos (obra_id);

-- RLS: mesmo padrão do resto do projeto (só usuário autenticado; service_role ignora o RLS).
alter table public.obras enable row level security;
drop policy if exists "obras_auth_all" on public.obras;
create policy "obras_auth_all" on public.obras
  for all to authenticated using (true) with check (true);

alter table public.obra_custos enable row level security;
drop policy if exists "obra_custos_auth_all" on public.obra_custos;
create policy "obra_custos_auth_all" on public.obra_custos
  for all to authenticated using (true) with check (true);
