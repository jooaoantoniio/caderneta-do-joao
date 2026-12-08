-- migracao-auth.sql — liga o banco (usuario_id inteiro) ao login do Supabase (user_id uuid)
-- Rode no SQL Editor do Supabase. Pode rodar mais de uma vez.
--
-- ANTES: troque 'seu@email.com' (passo 3) pelo e-mail que você cadastrou em /login.
-- Por padrão os dados do João (usuario_id = 1) passam a ser os da sua conta.

-- ---------------------------------------------------------------------------
-- 1 e 2. Coluna user_id (uuid) em cada tabela + usuario_id deixa de ser obrigatório
--        (lançamentos criados pelo app só trazem user_id)
-- ---------------------------------------------------------------------------
do $$
declare
  tabela text;
begin
  foreach tabela in array array['contas', 'categorias', 'recorrencias', 'lancamentos'] loop
    if to_regclass('public.' || tabela) is not null then
      execute format(
        'alter table public.%I add column if not exists user_id uuid references auth.users (id) on delete cascade',
        tabela);
      execute format('alter table public.%I alter column usuario_id drop not null', tabela);
      execute format('create index if not exists %I on public.%I (user_id)',
        'idx_' || tabela || '_user_id', tabela);
    end if;
  end loop;
end $$;

-- A tabela usuarios guarda a ligação com o login do Supabase.
alter table public.usuarios
  add column if not exists auth_id uuid unique references auth.users (id) on delete set null;

-- ---------------------------------------------------------------------------
-- 3. Liga o João (usuario_id = 1) ao seu login
-- ---------------------------------------------------------------------------
update public.usuarios
set auth_id = (select id from auth.users where email = 'jooaoantoniio@gmail.com')
where usuario_id = 1;

-- Se este comando não atualizar nenhuma linha, o e-mail não existe em auth.users.
-- Confira com: select id, email from auth.users;

-- ---------------------------------------------------------------------------
-- 4. Copia o dono de cada linha para user_id
-- ---------------------------------------------------------------------------
do $$
declare
  tabela text;
begin
  foreach tabela in array array['contas', 'categorias', 'recorrencias', 'lancamentos'] loop
    if to_regclass('public.' || tabela) is not null then
      execute format(
        'update public.%I t set user_id = u.auth_id
           from public.usuarios u
          where u.usuario_id = t.usuario_id and u.auth_id is not null',
        tabela);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 5. lancamento_id passa a ser gerado sozinho (o app não envia o id ao criar)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'lancamentos'
      and column_name = 'lancamento_id'
      and column_default is null and is_identity = 'NO'
  ) then
    create sequence if not exists public.lancamentos_lancamento_id_seq
      owned by public.lancamentos.lancamento_id;
    perform setval('public.lancamentos_lancamento_id_seq',
      coalesce((select max(lancamento_id) from public.lancamentos), 0) + 1, false);
    alter table public.lancamentos
      alter column lancamento_id set default nextval('public.lancamentos_lancamento_id_seq');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Conferência: deve mostrar linhas com user_id preenchido
-- ---------------------------------------------------------------------------
select 'lancamentos' as tabela, count(*) as total, count(user_id) as com_user_id from public.lancamentos
union all
select 'categorias', count(*), count(user_id) from public.categorias
union all
select 'contas', count(*), count(user_id) from public.contas;

-- Depois disto, rode o rls.sql (policies com auth.uid() = user_id).
