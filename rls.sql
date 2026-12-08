-- rls.sql — RLS e policies da Caderneta do João (rode no SQL Editor do Supabase)
-- Rode DEPOIS do migracao-auth.sql (precisa da coluna user_id) e do migracao-integridade.sql.
-- Pode rodar mais de uma vez.

-- ---------- permissões das tabelas para usuários logados ----------
-- Sem isto o Supabase responde "permission denied for table ...", mesmo com RLS correto.
grant usage on schema public to authenticated;
grant select, insert, update, delete
  on public.lancamentos, public.categorias, public.contas, public.recorrencias
  to authenticated;
grant select on public.usuarios to authenticated;

-- O app cria lançamentos sem informar o id: o contador (sequence) precisa de permissão.
do $$
begin
  if to_regclass('public.lancamentos_lancamento_id_seq') is not null then
    grant usage, select on sequence public.lancamentos_lancamento_id_seq to authenticated;
  end if;
end $$;

-- ---------- lancamentos ----------
alter table public.lancamentos enable row level security;

drop policy if exists "lancamentos: leitura do dono" on public.lancamentos;
drop policy if exists "lancamentos: inserir do dono" on public.lancamentos;
drop policy if exists "lancamentos: atualizar do dono" on public.lancamentos;
drop policy if exists "lancamentos: apagar do dono" on public.lancamentos;

create policy "lancamentos: leitura do dono"
  on public.lancamentos for select
  to authenticated
  using (auth.uid() = user_id);

create policy "lancamentos: inserir do dono"
  on public.lancamentos for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "lancamentos: atualizar do dono"
  on public.lancamentos for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "lancamentos: apagar do dono"
  on public.lancamentos for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------- categorias (necessário para trazer o nome da categoria) ----------
alter table public.categorias enable row level security;

drop policy if exists "categorias: leitura do dono" on public.categorias;
drop policy if exists "categorias: escrita do dono" on public.categorias;

create policy "categorias: leitura do dono"
  on public.categorias for select
  to authenticated
  using (auth.uid() = user_id);

create policy "categorias: escrita do dono"
  on public.categorias for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------- contas ----------
alter table public.contas enable row level security;

drop policy if exists "contas: leitura do dono" on public.contas;
drop policy if exists "contas: escrita do dono" on public.contas;

create policy "contas: leitura do dono"
  on public.contas for select
  to authenticated
  using (auth.uid() = user_id);

create policy "contas: escrita do dono"
  on public.contas for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------- recorrencias ----------
-- Sem RLS, a chave pública (anon) do Supabase leria as recorrências de todo mundo.
alter table public.recorrencias enable row level security;

drop policy if exists "recorrencias: leitura do dono" on public.recorrencias;
drop policy if exists "recorrencias: escrita do dono" on public.recorrencias;

create policy "recorrencias: leitura do dono"
  on public.recorrencias for select
  to authenticated
  using (auth.uid() = user_id);

create policy "recorrencias: escrita do dono"
  on public.recorrencias for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------- usuarios ----------
-- Guarda nome, e-mail e senha_hash: sem RLS, qualquer um com a chave pública leria a tabela.
-- Cada pessoa só enxerga a própria linha; criar/alterar fica com o Supabase Auth e o SQL Editor.
alter table public.usuarios enable row level security;

drop policy if exists "usuarios: leitura de si mesmo" on public.usuarios;

create policy "usuarios: leitura de si mesmo"
  on public.usuarios for select
  to authenticated
  using (auth.uid() = auth_id);
