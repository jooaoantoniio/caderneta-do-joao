-- Limpa os dados fictícios e deixa a caderneta só com o João.
-- Rode no SQL Editor do Supabase. Não tem como desfazer.

-- 1. Apaga todos os lançamentos e recorrências (eram fictícios)
delete from public.lancamentos;
delete from public.recorrencias;

-- 2. Apaga contas, categorias e usuários de exemplo que não são seus (ids 2 e 3)
delete from public.categorias where usuario_id in (2, 3);
delete from public.contas     where usuario_id in (2, 3);
delete from public.usuarios   where usuario_id in (2, 3);

-- 3. O usuário 1 passa a ser o João (nome, e-mail e a senha fictícia antiga)
update public.usuarios
   set nome = 'João',
       email = 'jooaoantoniio@gmail.com',
       senha_hash = 'gerenciada-pelo-supabase-auth'
 where usuario_id = 1;

-- 4. Tira o nome "Claudia" das contas e categorias que ficaram
--    "Conta Corrente Claudia" vira "Conta Corrente João", e assim por diante
update public.contas
   set nome = regexp_replace(nome, 'Claudia(\s+Marques)?', 'João', 'gi')
 where nome ilike '%claudia%';

update public.categorias
   set nome = regexp_replace(nome, 'Claudia(\s+Marques)?', 'João', 'gi')
 where nome ilike '%claudia%';

-- 5. Zera os saldos fictícios das contas
update public.contas set saldo_inicial = 0;

-- 6. Conferência: não pode aparecer "Claudia" em nenhuma lista
select usuario_id, nome, email from public.usuarios;
select conta_id, nome, tipo from public.contas order by conta_id;
select categoria_id, nome, tipo from public.categorias order by tipo, nome;
