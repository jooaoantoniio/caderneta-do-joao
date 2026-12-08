-- contas-saldo.sql — saldo das contas (R5) e criação de contas pelo app (R2)
-- Rode no SQL Editor do Supabase DEPOIS do migracao-integridade.sql e do rls.sql.
-- Pode rodar mais de uma vez.
--
-- R5 — por que o saldo é CALCULADO na hora e não guardado:
--   * Uma única fonte da verdade: o saldo é sempre saldo_inicial + entradas − saídas dos
--     lançamentos que existem agora. Editar, excluir ou corrigir um lançamento antigo já
--     muda o saldo, sem gatilho (trigger) nem rotina de recálculo que possa falhar e deixar
--     o número errado — que era justamente o problema das fórmulas da planilha.
--   * O volume é pequeno (centenas de lançamentos por pessoa por ano) e a soma usa o índice
--     de conta_id; calcular na hora custa milissegundos.
--   * Se um dia o volume crescer muito, dá para trocar a view por uma tabela de saldos
--     mantida por trigger sem mudar o app, que continua lendo saldos_contas.

-- ---------------------------------------------------------------------------
-- 1. conta_id passa a ser gerado sozinho (o app não envia o id ao criar)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'contas'
      and column_name = 'conta_id'
      and column_default is null and is_identity = 'NO'
  ) then
    create sequence if not exists public.contas_conta_id_seq
      owned by public.contas.conta_id;
    perform setval('public.contas_conta_id_seq',
      coalesce((select max(conta_id) from public.contas), 0) + 1, false);
    alter table public.contas
      alter column conta_id set default nextval('public.contas_conta_id_seq');
  end if;
end $$;

grant usage, select on sequence public.contas_conta_id_seq to authenticated;

-- ---------------------------------------------------------------------------
-- 2. View com o saldo de cada conta
--    security_invoker: a view roda com as permissões de quem consulta, então o RLS de
--    contas e lancamentos continua valendo — cada pessoa só vê as próprias contas.
-- ---------------------------------------------------------------------------
drop view if exists public.saldos_contas;

create view public.saldos_contas
with (security_invoker = true)
as
select
  c.conta_id,
  c.user_id,
  c.nome,
  c.tipo,
  c.saldo_inicial,
  c.data_abertura,
  coalesce(sum(l.valor) filter (where l.tipo = 'entrada'), 0)::numeric(12,2) as entradas,
  coalesce(sum(l.valor) filter (where l.tipo = 'saida'),   0)::numeric(12,2) as saidas,
  (c.saldo_inicial
    + coalesce(sum(l.valor) filter (where l.tipo = 'entrada'), 0)
    - coalesce(sum(l.valor) filter (where l.tipo = 'saida'),   0))::numeric(12,2) as saldo_atual,
  count(l.lancamento_id) as qtd_lancamentos
from public.contas c
left join public.lancamentos l
  on l.conta_id = c.conta_id and l.user_id = c.user_id
group by c.conta_id;

revoke all on public.saldos_contas from anon;
grant select on public.saldos_contas to authenticated;

-- Conferência
select nome, tipo, saldo_inicial, entradas, saidas, saldo_atual, qtd_lancamentos
from public.saldos_contas
order by nome;
