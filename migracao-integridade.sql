-- migracao-integridade.sql — regras que faltavam no banco (R2, R3, R6, R8, R9, R11)
-- Rode no SQL Editor do Supabase DEPOIS do migracao-auth.sql. Depois rode o rls.sql de novo.
-- Pode rodar mais de uma vez. Está tudo dentro de uma transação: se qualquer conferência
-- falhar, nada é alterado e a mensagem de erro diz o que corrigir.
--
-- ATENÇÃO — o passo 2 altera dados:
--   * categorias do mesmo dono com o mesmo nome (ignorando maiúsculas e espaços nas pontas,
--     ex.: 'Lazer' e 'lazer ') são unidas: lançamentos e recorrências passam para a de
--     menor id e a duplicada é apagada. Nenhum lançamento é perdido.
--   * categorias sem cor recebem cinza (#9E9E9E).

begin;

-- ---------------------------------------------------------------------------
-- 1. Todo registro tem dono (user_id NOT NULL)
--    Só aplica se não houver linhas sem dono. Linhas sem user_id são restos de usuários
--    de exemplo que nunca foram ligados a um login (rode o limpar-dados.sql para tirá-las).
-- ---------------------------------------------------------------------------
do $$
declare
  tabela text;
  sem_dono bigint;
begin
  foreach tabela in array array['contas', 'categorias', 'recorrencias', 'lancamentos'] loop
    execute format('select count(*) from public.%I where user_id is null', tabela) into sem_dono;
    if sem_dono = 0 then
      execute format('alter table public.%I alter column user_id set not null', tabela);
    else
      raise notice '%: % linha(s) sem user_id — NOT NULL não aplicado. Rode limpar-dados.sql e depois esta migração de novo.',
        tabela, sem_dono;
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Categorias (R3): cor obrigatória e nome único por dono
-- ---------------------------------------------------------------------------
update public.categorias set cor_hex = '#9E9E9E' where cor_hex is null;
alter table public.categorias alter column cor_hex set not null;

-- Une categorias duplicadas (mesmo dono, mesmo nome normalizado) na de menor id.
do $$
declare
  r record;
begin
  for r in
    select c.categoria_id as duplicada, m.categoria_id as manter, c.nome as nome_dup, m.nome as nome_manter
    from public.categorias c
    join lateral (
      select categoria_id, nome, tipo
      from public.categorias x
      where x.user_id = c.user_id
        and lower(btrim(x.nome)) = lower(btrim(c.nome))
      order by categoria_id
      limit 1
    ) m on m.categoria_id <> c.categoria_id
    where c.user_id is not null
  loop
    if (select tipo from public.categorias where categoria_id = r.duplicada)
       <> (select tipo from public.categorias where categoria_id = r.manter) then
      raise exception 'Categorias % (%) e % (%) têm o mesmo nome mas tipos diferentes. Renomeie uma delas e rode de novo.',
        r.manter, r.nome_manter, r.duplicada, r.nome_dup;
    end if;

    update public.lancamentos  set categoria_id = r.manter where categoria_id = r.duplicada;
    update public.recorrencias set categoria_id = r.manter where categoria_id = r.duplicada;
    delete from public.categorias where categoria_id = r.duplicada;
    raise notice 'Categoria % (%) unida à % (%).', r.duplicada, r.nome_dup, r.manter, r.nome_manter;
  end loop;
end $$;

-- Ignora maiúsculas e espaços nas pontas: 'Lazer' e 'lazer ' contam como o mesmo nome.
create unique index if not exists categorias_nome_unico_por_dono
  on public.categorias (user_id, lower(btrim(nome)));

-- ---------------------------------------------------------------------------
-- 3. Contas (R2): nome único por dono e saldo inicial sempre informado
--    Contas duplicadas NÃO são unidas automaticamente (mexeria em saldo): a migração para.
-- ---------------------------------------------------------------------------
do $$
declare
  repetidas text;
begin
  select string_agg(format('"%s" (ids %s)', nome, ids), '; ')
  into repetidas
  from (
    select min(nome) as nome, string_agg(conta_id::text, ', ' order by conta_id) as ids
    from public.contas
    where user_id is not null
    group by user_id, lower(btrim(nome))
    having count(*) > 1
  ) d;

  if repetidas is not null then
    raise exception 'Há contas com nome repetido para o mesmo dono: %. Renomeie e rode de novo.', repetidas;
  end if;
end $$;

create unique index if not exists contas_nome_unico_por_dono
  on public.contas (user_id, lower(btrim(nome)));

-- Sem valor padrão: quem cria a conta tem de informar o saldo inicial (pode ser 0).
alter table public.contas alter column saldo_inicial drop default;
alter table public.contas alter column saldo_inicial set not null;

-- ---------------------------------------------------------------------------
-- 4. Recorrências (R6): dia do mês de 1 a 28, para caber em qualquer mês (inclusive fevereiro)
-- ---------------------------------------------------------------------------
do $$
declare
  nome_check text;
begin
  if exists (select 1 from public.recorrencias where dia_do_mes > 28) then
    raise exception 'Há recorrências com dia_do_mes acima de 28. Ajuste-as antes: select * from recorrencias where dia_do_mes > 28;';
  end if;

  -- Remove o CHECK antigo (1..31), seja qual for o nome que o Postgres deu a ele.
  for nome_check in
    select conname from pg_constraint
    where conrelid = 'public.recorrencias'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%dia_do_mes%'
  loop
    execute format('alter table public.recorrencias drop constraint %I', nome_check);
  end loop;
end $$;

alter table public.recorrencias
  add constraint recorrencias_dia_do_mes_check check (dia_do_mes between 1 and 28);

-- ---------------------------------------------------------------------------
-- 5. Isolamento no banco (R8) e histórico preservado (R9)
--    FKs compostas (id, user_id): o banco recusa lançamento/recorrência que use conta,
--    categoria ou recorrência de outro dono — não depende só do código do app.
--    ON DELETE NO ACTION: apagar categoria, conta ou recorrência já usada é bloqueado,
--    então o histórico de lançamentos nunca some junto. (NO ACTION, e não RESTRICT, para
--    que excluir um login inteiro em auth.users ainda funcione pela cascata de user_id.)
-- ---------------------------------------------------------------------------

-- Conferência: nenhuma linha pode estar ligada a algo de outro dono.
do $$
declare
  problemas text;
begin
  select string_agg(problema, '; ') into problemas from (
    select format('lançamento %s usa conta de outro dono', l.lancamento_id) as problema
      from public.lancamentos l join public.contas c using (conta_id)
     where l.user_id is distinct from c.user_id and l.user_id is not null
    union all
    select format('lançamento %s usa categoria de outro dono', l.lancamento_id)
      from public.lancamentos l join public.categorias c using (categoria_id)
     where l.user_id is distinct from c.user_id and l.user_id is not null
    union all
    select format('lançamento %s usa recorrência de outro dono', l.lancamento_id)
      from public.lancamentos l join public.recorrencias r using (recorrencia_id)
     where l.user_id is distinct from r.user_id and l.user_id is not null
    union all
    select format('recorrência %s usa conta de outro dono', r.recorrencia_id)
      from public.recorrencias r join public.contas c using (conta_id)
     where r.user_id is distinct from c.user_id and r.user_id is not null
    union all
    select format('recorrência %s usa categoria de outro dono', r.recorrencia_id)
      from public.recorrencias r join public.categorias c using (categoria_id)
     where r.user_id is distinct from c.user_id and r.user_id is not null
  ) p;

  if problemas is not null then
    raise exception 'Dados cruzando donos: %', problemas;
  end if;
end $$;

-- Para poder rodar de novo: tira as FKs compostas e depois os alvos delas.
alter table public.lancamentos  drop constraint if exists lancamentos_conta_dono_fkey;
alter table public.lancamentos  drop constraint if exists lancamentos_categoria_dono_fkey;
alter table public.lancamentos  drop constraint if exists lancamentos_recorrencia_dono_fkey;
alter table public.recorrencias drop constraint if exists recorrencias_conta_dono_fkey;
alter table public.recorrencias drop constraint if exists recorrencias_categoria_dono_fkey;

alter table public.contas       drop constraint if exists contas_id_dono_key;
alter table public.categorias   drop constraint if exists categorias_id_dono_key;
alter table public.recorrencias drop constraint if exists recorrencias_id_dono_key;

-- Remove TODAS as FKs antigas de lancamentos/recorrencias para contas, categorias e
-- recorrencias — simples (conta_id → contas) ou compostas com o usuario_id inteiro antigo
-- (ex.: fk_lancamentos_categoria em (categoria_id, usuario_id)). Elas são substituídas
-- pelas compostas com user_id logo abaixo. Se ficassem:
--   * o Supabase acharia dois caminhos entre as tabelas ("more than one relationship");
--   * lançamentos antigos (usuario_id = 1) não poderiam ir para contas/categorias criadas
--     pelo app (usuario_id vazio).
-- As compostas novas já foram removidas acima, então tudo que sobrar aqui é antigo.
do $$
declare
  r record;
begin
  for r in
    select c.conname, c.conrelid::regclass as tabela
    from pg_constraint c
    where c.contype = 'f'
      and c.conrelid in ('public.lancamentos'::regclass, 'public.recorrencias'::regclass)
      and c.confrelid in ('public.contas'::regclass, 'public.categorias'::regclass,
                          'public.recorrencias'::regclass)
  loop
    raise notice 'Removendo FK antiga %.%', r.tabela, r.conname;
    execute format('alter table %s drop constraint %I', r.tabela, r.conname);
  end loop;
end $$;

alter table public.contas       add constraint contas_id_dono_key       unique (conta_id, user_id);
alter table public.categorias   add constraint categorias_id_dono_key   unique (categoria_id, user_id);
alter table public.recorrencias add constraint recorrencias_id_dono_key unique (recorrencia_id, user_id);

alter table public.lancamentos
  add constraint lancamentos_conta_dono_fkey
    foreign key (conta_id, user_id) references public.contas (conta_id, user_id)
    on delete no action,
  add constraint lancamentos_categoria_dono_fkey
    foreign key (categoria_id, user_id) references public.categorias (categoria_id, user_id)
    on delete no action,
  -- recorrencia_id nulo = lançamento avulso (a FK só é checada quando há recorrência).
  add constraint lancamentos_recorrencia_dono_fkey
    foreign key (recorrencia_id, user_id) references public.recorrencias (recorrencia_id, user_id)
    on delete no action;

alter table public.recorrencias
  add constraint recorrencias_conta_dono_fkey
    foreign key (conta_id, user_id) references public.contas (conta_id, user_id)
    on delete no action,
  add constraint recorrencias_categoria_dono_fkey
    foreign key (categoria_id, user_id) references public.categorias (categoria_id, user_id)
    on delete no action;

-- ---------------------------------------------------------------------------
-- 6. Índices para as consultas mais frequentes (R11)
-- ---------------------------------------------------------------------------
-- "Lançamentos de uma pessoa num mês": filtra por dono e faixa de datas.
create index if not exists idx_lancamentos_dono_data
  on public.lancamentos (user_id, data_lancamento);

-- "Total por categoria no período": dono + categoria + faixa de datas; o INCLUDE deixa
-- tipo e valor no próprio índice, então a soma não precisa ler a tabela.
create index if not exists idx_lancamentos_dono_categoria_data
  on public.lancamentos (user_id, categoria_id, data_lancamento) include (tipo, valor);

-- Lançamentos de uma recorrência (R7: "qual lançamento veio de qual recorrência").
create index if not exists idx_lancamentos_recorrencia
  on public.lancamentos (recorrencia_id) where recorrencia_id is not null;

-- O índice só de user_id fica coberto pelo (user_id, data_lancamento).
drop index if exists public.idx_lancamentos_user_id;

commit;

-- ---------------------------------------------------------------------------
-- Conferência: lista as regras novas
-- ---------------------------------------------------------------------------
select conrelid::regclass as tabela, conname as regra, pg_get_constraintdef(oid) as definicao
from pg_constraint
where conrelid in ('public.contas'::regclass, 'public.categorias'::regclass,
                   'public.recorrencias'::regclass, 'public.lancamentos'::regclass)
  and contype in ('f', 'u', 'c')
order by 1, 2;

-- Linhas sem dono (devem ser 0; se não forem, o NOT NULL do passo 1 não foi aplicado).
select 'contas' as tabela, count(*) filter (where user_id is null) as sem_dono from public.contas
union all select 'categorias',   count(*) filter (where user_id is null) from public.categorias
union all select 'recorrencias', count(*) filter (where user_id is null) from public.recorrencias
union all select 'lancamentos',  count(*) filter (where user_id is null) from public.lancamentos;
