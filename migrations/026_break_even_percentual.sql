-- Break Even: percentual de distribuição POR MÊS. Até aqui era fixo em 10%; agora cada
-- mês guarda o seu percentual, para a regra mudar "de agora em diante" sem reescrever o
-- histórico. Os meses JÁ salvos ficam com 0.10 (o default da coluna); os meses NOVOS
-- nascem com 0.50 (gravado pelo app ao salvar).
alter table public.break_even add column if not exists percentual numeric not null default 0.10;
