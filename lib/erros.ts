// Transforma erros do Supabase em mensagens que dizem o que fazer.
// Os mais comuns aparecem quando um script SQL ainda não foi rodado no Supabase.

type ErroSupabase = { code?: string; message: string };

const NAO_EXISTE = new Set([
  "PGRST205", // tabela ou view não encontrada no schema cache
  "PGRST202", // função não encontrada
  "42P01", // undefined_table
  "42883", // undefined_function
]);
const SEM_PERMISSAO = "42501"; // insufficient_privilege

export function erroDoBanco(contexto: string, error: ErroSupabase, script?: string): Error {
  if (error.code && NAO_EXISTE.has(error.code) && script) {
    return new Error(
      `${contexto}: o banco ainda não tem o que esta tela precisa. ` +
        `Rode o script ${script} no SQL Editor do Supabase e recarregue a página.`,
    );
  }
  if (error.code === SEM_PERMISSAO) {
    return new Error(
      `${contexto}: sem permissão no banco. Rode o script rls.sql no SQL Editor do Supabase ` +
        `e recarregue a página.`,
    );
  }
  return new Error(`${contexto}: ${error.message}`);
}
