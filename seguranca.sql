-- seguranca.sql — regras de tipo (entrada/saída) garantidas no banco + conferência do RLS
-- Rode no SQL Editor do Supabase DEPOIS de rls.sql, categorias.sql e recorrencias.sql.
-- Pode rodar mais de uma vez.
--
-- Até aqui "o tipo do lançamento precisa bater com o tipo da categoria" era checado só no app,
-- e dava para furar: trocando a categoria de uma recorrência já lançada, ou mudando o tipo de
-- uma categoria em uma aba enquanto outra aba criava um lançamento nela.
-- Os gatilhos abaixo impedem que surja uma divergência NOVA. Os dados legados que já não
-- batem continuam como estão (não são recusados ao editar outros campos).
-- As mensagens saem com código P0001, que o app mostra como estão.

-- ---------------------------------------------------------------------------
-- 1. Lançamentos: tipo igual ao da categoria
--    "for share" trava a linha da categoria até o fim da transação: se outra transação
--    estiver trocando o tipo dela, esta espera e confere de novo com o valor já gravado.
-- ---------------------------------------------------------------------------
create or replace function public.conferir_tipo_lancamento()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  tipo_nova   text;
  tipo_antiga text;
begin
  -- Linhas legadas sem dono (dados.sql) ficam de fora.
  if new.user_id is null then
    return new;
  end if;

  if tg_op = 'UPDATE'
     and new.tipo is not distinct from old.tipo
     and new.categoria_id is not distinct from old.categoria_id then
    return new;
  end if;

  select tipo into tipo_nova
  from public.categorias
  where categoria_id = new.categoria_id
  for share;

  -- Categoria inexistente ou de outro dono: a FK composta recusa logo em seguida.
  if not found then
    return new;
  end if;

  if tg_op = 'INSERT' or new.tipo is distinct from old.tipo then
    if tipo_nova <> new.tipo then
      raise exception 'Esta categoria é de %, e o lançamento é de %.',
        case tipo_nova when 'entrada' then 'entrada' else 'saída' end,
        case new.tipo  when 'entrada' then 'entrada' else 'saída' end;
    end if;
  else
    -- Só a categoria mudou (ex.: mesclar_categoria): a nova precisa ter o mesmo tipo da antiga.
    select tipo into tipo_antiga from public.categorias where categoria_id = old.categoria_id;
    if found and tipo_antiga <> tipo_nova then
      raise exception 'A nova categoria precisa ser do mesmo tipo (entrada ou saída) da anterior.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists lancamentos_conferir_tipo on public.lancamentos;
create trigger lancamentos_conferir_tipo
  before insert or update of tipo, categoria_id on public.lancamentos
  for each row execute function public.conferir_tipo_lancamento();

-- ---------------------------------------------------------------------------
-- 2. Recorrências: depois de lançada, só troca para categoria do mesmo tipo
--    (o tipo da recorrência vem da categoria; trocar mudaria o sentido dos lançamentos antigos)
-- ---------------------------------------------------------------------------
create or replace function public.conferir_tipo_recorrencia()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  tipo_nova   text;
  tipo_antiga text;
begin
  if new.categoria_id is not distinct from old.categoria_id then
    return new;
  end if;

  select tipo into tipo_nova
  from public.categorias
  where categoria_id = new.categoria_id
  for share;
  if not found then
    return new;
  end if;

  select tipo into tipo_antiga from public.categorias where categoria_id = old.categoria_id;

  if tipo_antiga is distinct from tipo_nova
     and exists (select 1 from public.lancamentos where recorrencia_id = new.recorrencia_id) then
    raise exception 'Esta recorrência já foi lançada como %, então só pode ir para outra categoria de %.',
      case tipo_antiga when 'entrada' then 'entrada' else 'saída' end,
      case tipo_antiga when 'entrada' then 'entrada' else 'saída' end;
  end if;

  return new;
end;
$$;

drop trigger if exists recorrencias_conferir_tipo on public.recorrencias;
create trigger recorrencias_conferir_tipo
  before update of categoria_id on public.recorrencias
  for each row execute function public.conferir_tipo_recorrencia();

-- ---------------------------------------------------------------------------
-- 3. Categorias: o tipo não muda depois de usada
--    O UPDATE já trava a linha da categoria; quem estiver criando lançamento nela ao mesmo
--    tempo espera (for share acima) e vê o tipo novo — não há mais corrida entre abas.
-- ---------------------------------------------------------------------------
create or replace function public.conferir_tipo_categoria()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.tipo is distinct from old.tipo
     and (exists (select 1 from public.lancamentos  where categoria_id = old.categoria_id)
       or exists (select 1 from public.recorrencias where categoria_id = old.categoria_id)) then
    raise exception 'Esta categoria já foi usada, então o tipo (entrada ou saída) não pode mudar.';
  end if;
  return new;
end;
$$;

drop trigger if exists categorias_conferir_tipo on public.categorias;
create trigger categorias_conferir_tipo
  before update of tipo on public.categorias
  for each row execute function public.conferir_tipo_categoria();

-- Funções de gatilho não precisam ser chamadas direto por ninguém.
revoke all on function public.conferir_tipo_lancamento()  from public, anon, authenticated;
revoke all on function public.conferir_tipo_recorrencia() from public, anon, authenticated;
revoke all on function public.conferir_tipo_categoria()   from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Conferência do RLS — o resultado deve vir VAZIO.
--    Cada linha é uma tabela/view do schema public que a chave pública poderia ler.
-- ---------------------------------------------------------------------------
select c.relname as objeto,
       case
         when c.relkind = 'r' and not c.relrowsecurity then 'tabela SEM RLS — rode rls.sql'
         when c.relkind = 'r' and not exists (select 1 from pg_policies p
                                              where p.schemaname = 'public' and p.tablename = c.relname)
           then 'RLS ligado mas sem policy (ninguém acessa) — confira rls.sql'
         when c.relkind = 'v' and not coalesce('security_invoker=true' = any(c.reloptions), false)
           then 'view SEM security_invoker — ignora o RLS'
         when has_table_privilege('anon', c.oid, 'select')
              and c.relkind = 'v' then 'view legível pelo anon'
       end as problema
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind in ('r', 'v')
  and (
       (c.relkind = 'r' and (not c.relrowsecurity
          or not exists (select 1 from pg_policies p
                         where p.schemaname = 'public' and p.tablename = c.relname)))
    or (c.relkind = 'v' and (not coalesce('security_invoker=true' = any(c.reloptions), false)
          or has_table_privilege('anon', c.oid, 'select')))
  )
order by 1;
