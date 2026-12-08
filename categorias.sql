-- categorias.sql — cadastro de categorias pelo app (R3) e exclusão sem perder histórico (R9)
-- Rode no SQL Editor do Supabase DEPOIS do migracao-integridade.sql e do rls.sql.
-- Pode rodar mais de uma vez.

-- ---------------------------------------------------------------------------
-- 1. categoria_id passa a ser gerado sozinho (o app não envia o id ao criar)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'categorias'
      and column_name = 'categoria_id'
      and column_default is null and is_identity = 'NO'
  ) then
    create sequence if not exists public.categorias_categoria_id_seq
      owned by public.categorias.categoria_id;
    perform setval('public.categorias_categoria_id_seq',
      coalesce((select max(categoria_id) from public.categorias), 0) + 1, false);
    alter table public.categorias
      alter column categoria_id set default nextval('public.categorias_categoria_id_seq');
  end if;
end $$;

grant usage, select on sequence public.categorias_categoria_id_seq to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Quantas vezes cada categoria foi usada
--    security_invoker: roda com as permissões de quem consulta (o RLS continua valendo).
-- ---------------------------------------------------------------------------
drop view if exists public.categorias_uso;

create view public.categorias_uso
with (security_invoker = true)
as
select
  c.categoria_id,
  c.user_id,
  c.nome,
  c.tipo,
  c.cor_hex,
  (select count(*) from public.lancamentos l where l.categoria_id = c.categoria_id)  as qtd_lancamentos,
  (select count(*) from public.recorrencias r where r.categoria_id = c.categoria_id) as qtd_recorrencias
from public.categorias c;

revoke all on public.categorias_uso from anon;
grant select on public.categorias_uso to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Excluir categoria já usada SEM perder histórico (R9)
--    Move lançamentos e recorrências para outra categoria do mesmo dono e do mesmo tipo
--    e só então apaga a original — tudo numa transação: ou faz tudo, ou nada.
--    Serve também para limpar categorias quase iguais ("Mercado" e "mercado do mes").
--    security invoker: o RLS vale aqui dentro, então ninguém mexe em categoria de outra pessoa.
-- ---------------------------------------------------------------------------
create or replace function public.mesclar_categoria(origem integer, destino integer)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  o public.categorias;
  d public.categorias;
begin
  if origem = destino then
    raise exception 'Escolha uma categoria diferente da que vai ser excluída.';
  end if;

  select * into o from public.categorias where categoria_id = origem;
  if not found then
    raise exception 'Categoria não encontrada.';
  end if;

  select * into d from public.categorias where categoria_id = destino;
  if not found or d.user_id is distinct from o.user_id then
    raise exception 'Categoria de destino não encontrada.';
  end if;

  if d.tipo <> o.tipo then
    raise exception 'As duas categorias precisam ser do mesmo tipo (entrada ou saída).';
  end if;

  update public.lancamentos  set categoria_id = destino where categoria_id = origem;
  update public.recorrencias set categoria_id = destino where categoria_id = origem;
  delete from public.categorias where categoria_id = origem;
end;
$$;

revoke all on function public.mesclar_categoria(integer, integer) from public, anon;
grant execute on function public.mesclar_categoria(integer, integer) to authenticated;

-- Conferência
select nome, tipo, cor_hex, qtd_lancamentos, qtd_recorrencias
from public.categorias_uso
order by tipo, nome;
