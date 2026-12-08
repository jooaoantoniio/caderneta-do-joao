-- recorrencias.sql — cadastro de recorrências pelo app e confirmação mensal (R6, R7)
-- Rode no SQL Editor do Supabase DEPOIS do migracao-integridade.sql e do rls.sql.
-- Pode rodar mais de uma vez.

-- ---------------------------------------------------------------------------
-- 1. recorrencia_id passa a ser gerado sozinho (o app não envia o id ao criar)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'recorrencias'
      and column_name = 'recorrencia_id'
      and column_default is null and is_identity = 'NO'
  ) then
    create sequence if not exists public.recorrencias_recorrencia_id_seq
      owned by public.recorrencias.recorrencia_id;
    perform setval('public.recorrencias_recorrencia_id_seq',
      coalesce((select max(recorrencia_id) from public.recorrencias), 0) + 1, false);
    alter table public.recorrencias
      alter column recorrencia_id set default nextval('public.recorrencias_recorrencia_id_seq');
  end if;
end $$;

grant usage, select on sequence public.recorrencias_recorrencia_id_seq to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Uma recorrência só pode ser lançada UMA vez em cada mês (R7)
--    Evita lançar o aluguel duas vezes por clique duplo ou duas abas abertas.
--    O cast para timestamp é necessário: date_trunc sobre timestamptz não pode ir em índice.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from public.lancamentos
    where recorrencia_id is not null
    group by recorrencia_id, date_trunc('month', data_lancamento::timestamp)
    having count(*) > 1
  ) then
    raise exception 'Há recorrências lançadas mais de uma vez no mesmo mês. Veja com: select recorrencia_id, date_trunc(''month'', data_lancamento::timestamp), count(*) from lancamentos where recorrencia_id is not null group by 1, 2 having count(*) > 1;';
  end if;
end $$;

create unique index if not exists lancamentos_recorrencia_uma_vez_por_mes
  on public.lancamentos (recorrencia_id, date_trunc('month', data_lancamento::timestamp))
  where recorrencia_id is not null;

-- Conferência
select r.descricao, r.valor_previsto, r.dia_do_mes, r.data_inicio, r.data_fim,
       count(l.lancamento_id) as vezes_lancada
from public.recorrencias r
left join public.lancamentos l using (recorrencia_id)
group by r.recorrencia_id
order by r.descricao;
