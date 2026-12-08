# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projeto

"Caderneta" — controle financeiro pessoal (Next.js 15 App Router + React 19 + Supabase). Os requisitos da cliente estão em `requisitos.md` (R1–R12) e o modelo de dados de origem em `dicionario.md`. O app está personalizado como "Caderneta do João"; os documentos falam da "Cláudia". Código, nomes e textos da interface são em português.

## Comandos

```bash
npm run dev          # desenvolvimento em http://localhost:3000
npm run build        # build de produção
npm start            # serve o build de produção
npx tsc --noEmit     # checagem de tipos (não há lint nem testes configurados)
```

- `.env.local` precisa de `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Não rode `next build` com o `next dev` ligado**: os dois usam `.next/` e o build sai misturado (erro 500 com `Cannot find module './vendor-chunks/...'`). No Windows, parar o `npm run dev` pode deixar o processo `node ... next` vivo segurando a porta 3000 — confira quem escuta na porta antes de subir outro servidor. Se `.next/` corromper, apague a pasta e rode o build de novo.
- Lighthouse só faz sentido no build de produção (`build` + `start`); no modo dev as notas saem artificialmente baixas.

## Banco de dados (Supabase)

Não há ferramenta de migração. Os `.sql` da raiz são rodados **à mão no SQL Editor do Supabase**, todos idempotentes (podem rodar de novo). Ordem:

1. `schema.sql` + `dados.sql` — modelo e dados originais (Postgres local; `schema.sql` não reflete o modelo final)
2. `migracao-auth.sql` — adiciona `user_id uuid` (→ `auth.users`) em todas as tabelas
3. `limpar-dados.sql` — opcional, remove os usuários de exemplo
4. `migracao-integridade.sql` — constraints, FKs compostas, índices (transação única)
5. `rls.sql` — grants + policies `auth.uid() = user_id`
6. `contas-saldo.sql`, `recorrencias.sql`, `categorias.sql` — sequences, views e funções de cada tela
7. `seguranca.sql` — gatilhos de tipo entrada/saída + consulta que lista tabelas/views sem RLS (deve vir vazia)

Não há Postgres local; para testar SQL, dá para usar `@electric-sql/pglite` no Node com um stub do schema `auth` (`auth.users`, `auth.uid()` lendo um `set_config`, roles `authenticated`/`anon`).

Pontos que exigem ler vários arquivos para entender:

- **Dois mundos de identidade**: `usuario_id` (inteiro, tabela `usuarios`, dados legados) e `user_id` (uuid do Supabase Auth). **O app usa só `user_id`**; `usuario_id` ficou anulável e vem vazio em linhas criadas pelo app.
- **FKs compostas `(id, user_id)`** (`*_dono_fkey`) garantem no banco que lançamento/recorrência só usam conta/categoria/recorrência do mesmo dono (R8). São `ON DELETE NO ACTION`: apagar algo já usado é recusado (R9) sem quebrar a cascata ao excluir um login.
- **Embeds do PostgREST precisam de hint de FK**, ex. `categorias!lancamentos_categoria_dono_fkey(nome)`. O banco real já teve FKs legadas `(…, usuario_id)` e, sem o hint, o Supabase responde `PGRST201 more than one relationship`.
- **Saldo não é armazenado** (R5): view `saldos_contas` calcula `saldo_inicial + entradas − saídas`. Views usam `security_invoker = true` para o RLS continuar valendo (`saldos_contas`, `categorias_uso`).
- **Regras no banco**: nome de categoria/conta único por dono em `lower(btrim(nome))`; `dia_do_mes` 1–28; uma recorrência só pode ser lançada uma vez por mês (índice único em `(recorrencia_id, date_trunc('month', data_lancamento::timestamp))`); `mesclar_categoria(origem, destino)` move lançamentos/recorrências e apaga a origem numa transação.
- O tipo do lançamento precisa bater com o tipo da categoria — o app confere e os gatilhos do `seguranca.sql` garantem no banco (com `for share` na categoria contra corrida entre abas), mas só para divergências **novas**: os dados legados têm lançamentos que não batem e continuam aceitos. Categoria usada não muda de tipo; recorrência já lançada só troca para categoria do mesmo tipo. Os gatilhos levantam `P0001` com mensagem em português, que as actions repassam ao usuário. Recorrências não têm coluna de tipo: ele vem da categoria.
- Consultas do Supabase devolvem no máximo 1000 linhas; `lib/dashboard.ts` pagina com `.range()`, `listarLancamentos` não.

## Arquitetura do app

- `app/(area)/` é a área logada: `layout.tsx` (menu lateral), `loading.tsx` e `error.tsx`. **Rota nova protegida precisa entrar no `matcher` do `middleware.ts`** e, se for de menu, em `components/menu-lateral.tsx`. No servidor, use `supabase.auth.getUser()` (nunca `getSession`).
- Cada domínio (`lancamentos`, `contas`, `recorrencias`, `categorias`) segue o mesmo padrão:
  - `app/(area)/<dominio>/actions.ts` — Server Actions no formato `(id?, anterior: EstadoForm<V>, formData) => Promise<EstadoForm<V>>`. Em erro devolvem `{ erro, valores }` (o formulário reexibe o que foi digitado); em sucesso chamam `revalidatePath` das telas afetadas e `redirect`. Filtram por `user_id` além do RLS e traduzem códigos do Postgres (`23505` nome repetido, `23503` em uso, `P0001` mensagem de função) em texto para o usuário.
  - `lib/<dominio>.ts` — leituras (server-only, via `lib/supabase-server.ts`), convertendo linhas snake_case do banco para os tipos camelCase de `lib/tipos.ts`. Erros passam por `erroDoBanco` (`lib/erros.ts`), que indica qual script SQL rodar quando falta view/função.
  - `components/form-<dominio>.tsx` — client components com `useActionState`.
- Constantes/funções usadas por client components ficam em módulos sem dependência de servidor (`lib/formatar.ts`, `lib/validacao.ts`); nunca as coloque em arquivos que importam `supabase-server`.
- **Dinheiro**: `NUMERIC(12,2)` no banco. No JS, some em centavos (`Math.round(v * 100)`) e envolva valores vindos do PostgREST com `Number()` (numeric/bigint podem chegar como string).
- **Mês**: páginas por período usam `?mes=AAAA-MM`, lido por `lerMes`; o padrão é `mesAtual()` no fuso de São Paulo (`lib/dashboard.ts`).
- Estilo: CSS puro em `app/globals.css` com tokens em `:root` e tema escuro por `data-tema` (aplicado por script inline em `app/layout.tsx`). As listas reaproveitam as classes `.lanc*` (cartão com ícone, corpo, valor e ações).
