-- SEGURANÇA: ativa o RLS (Row Level Security) nas tabelas que ficaram sem a trava.
-- O Supabase Security Advisor sinalizou "rls_desativado_em_público": sem RLS, qualquer
-- um com a URL do projeto + a chave anon (que vai no navegador) poderia ler/editar/apagar.
-- As tabelas do IR (ir_*) guardam dados das famílias — por isso vieram marcadas como CRÍTICAS.
--
-- Padrão idêntico ao que as demais tabelas do projeto já usam: acesso só a usuário
-- AUTENTICADO (o app lê logado; as rotinas automáticas usam service_role, que ignora o RLS).
-- Idempotente: pode rodar mais de uma vez. Rodar no SQL Editor do Supabase do app.

-- IR (CRÍTICAS) --------------------------------------------------------------
alter table public.ir_pessoas       enable row level security;
drop policy if exists "ir_pessoas_auth_all" on public.ir_pessoas;
create policy "ir_pessoas_auth_all" on public.ir_pessoas
  for all to authenticated using (true) with check (true);

alter table public.ir_fontes        enable row level security;
drop policy if exists "ir_fontes_auth_all" on public.ir_fontes;
create policy "ir_fontes_auth_all" on public.ir_fontes
  for all to authenticated using (true) with check (true);

alter table public.ir_distribuicoes enable row level security;
drop policy if exists "ir_distribuicoes_auth_all" on public.ir_distribuicoes;
create policy "ir_distribuicoes_auth_all" on public.ir_distribuicoes
  for all to authenticated using (true) with check (true);

alter table public.ir_pessoa_ano    enable row level security;
drop policy if exists "ir_pessoa_ano_auth_all" on public.ir_pessoa_ano;
create policy "ir_pessoa_ano_auth_all" on public.ir_pessoa_ano
  for all to authenticated using (true) with check (true);

-- Aluguel / lembretes --------------------------------------------------------
alter table public.extras_itens        enable row level security;
drop policy if exists "extras_itens_auth_all" on public.extras_itens;
create policy "extras_itens_auth_all" on public.extras_itens
  for all to authenticated using (true) with check (true);

alter table public.lembretes_vencimento enable row level security;
drop policy if exists "lembretes_vencimento_auth_all" on public.lembretes_vencimento;
create policy "lembretes_vencimento_auth_all" on public.lembretes_vencimento
  for all to authenticated using (true) with check (true);

alter table public.lembretes_whatsapp   enable row level security;
drop policy if exists "lembretes_whatsapp_auth_all" on public.lembretes_whatsapp;
create policy "lembretes_whatsapp_auth_all" on public.lembretes_whatsapp
  for all to authenticated using (true) with check (true);
