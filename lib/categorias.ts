import { erroDoBanco } from "@/lib/erros";
import { createClient } from "@/lib/supabase-server";
import type { CategoriaDetalhe, TipoLancamento } from "@/lib/tipos";

type LinhaUso = {
  categoria_id: number;
  nome: string;
  tipo: TipoLancamento;
  cor_hex: string | null;
  qtd_lancamentos: number;
  qtd_recorrencias: number;
};

const COLUNAS = "categoria_id, nome, tipo, cor_hex, qtd_lancamentos, qtd_recorrencias";

function paraDetalhe(l: LinhaUso): CategoriaDetalhe {
  return {
    id: l.categoria_id,
    nome: l.nome,
    tipo: l.tipo,
    cor_hex: l.cor_hex,
    qtdLancamentos: Number(l.qtd_lancamentos),
    qtdRecorrencias: Number(l.qtd_recorrencias),
  };
}

// Categorias do usuário com quantas vezes foram usadas (view categorias_uso), em ordem alfabética.
export async function listarCategoriasDoUsuario(userId: string): Promise<CategoriaDetalhe[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categorias_uso")
    .select(COLUNAS)
    .eq("user_id", userId)
    .order("nome");

  if (error) throw erroDoBanco("Erro ao listar categorias", error, "categorias.sql");
  return (data as LinhaUso[]).map(paraDetalhe);
}

export async function buscarCategoria(id: number): Promise<CategoriaDetalhe | undefined> {
  const supabase = await createClient();
  // O RLS garante que só volta categoria do próprio usuário.
  const { data, error } = await supabase
    .from("categorias_uso")
    .select(COLUNAS)
    .eq("categoria_id", id)
    .maybeSingle();

  if (error) throw erroDoBanco("Erro ao buscar categoria", error, "categorias.sql");
  return data ? paraDetalhe(data as LinhaUso) : undefined;
}
