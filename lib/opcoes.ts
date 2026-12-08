import { erroDoBanco } from "@/lib/erros";
import { createClient } from "@/lib/supabase-server";
import type { Categoria, Conta, ValoresForm } from "@/lib/tipos";


// Contas do usuário logado (o RLS já filtra pelo dono).
export async function listarContas(): Promise<Conta[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("contas").select("id:conta_id, nome").order("nome");
  if (error) throw erroDoBanco("Erro ao listar contas", error);
  return data as Conta[];
}

// Categorias do usuário logado.
export async function listarCategorias(): Promise<Categoria[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categorias")
    .select("id:categoria_id, nome, tipo")
    .order("nome");
  if (error) throw erroDoBanco("Erro ao listar categorias", error);
  return data as Categoria[];
}

// Lançamento cru (com ids de conta e categoria) para preencher o formulário de edição.
export async function buscarParaEdicao(id: number): Promise<ValoresForm | undefined> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lancamentos")
    .select("descricao, valor, tipo, data_lancamento, conta_id, categoria_id")
    .eq("lancamento_id", id)
    .maybeSingle();

  if (error) throw erroDoBanco("Erro ao buscar lançamento", error);
  if (!data) return undefined;

  return {
    descricao: data.descricao ?? "",
    valor: String(data.valor),
    tipo: data.tipo,
    data: data.data_lancamento,
    conta_id: String(data.conta_id),
    categoria_id: String(data.categoria_id),
  };
}
