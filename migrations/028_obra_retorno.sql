-- 028: campo "Retorno esperado" da obra (vira aba própria no detalhe da obra,
-- separado das observações). Texto livre, igual observacoes.
alter table obras add column if not exists retorno_esperado text;
