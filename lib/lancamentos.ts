import { erroDoBanco } from "@/lib/erros";
import type { Lancamento, LinhaLancamento } from "@/lib/tipos";
import { createClient } from "@/lib/supabase-server";

// A lista só precisa saber SE veio de recorrência (recorrencia_id); o nome dela só no detalhe.
// Assim a lista não depende de permissão na tabela recorrencias.
// O "!nome_da_fk" diz ao Supabase qual ligação usar: sem isso ele pode achar mais de um
// caminho entre as tabelas (erro "more than one relationship was found"). As FKs são as
// compostas criadas em migracao-integridade.sql.
const COLUNAS_LISTA =
  "id:lancamento_id, descricao, valor, tipo, data_lancamento, recorrencia_id, categorias!lancamentos_categoria_dono_fkey(nome)";
const COLUNAS_DETALHE = `${COLUNAS_LISTA}, recorrencias!lancamentos_recorrencia_dono_fkey(descricao)`;

function paraLancamento(l: LinhaLancamento): Lancamento {
  return {
    id: l.id,
    descricao: l.descricao?.trim() || "(sem descrição)",
    valor: Number(l.valor),
    tipo: l.tipo,
    data: l.data_lancamento,
    categoria: l.categorias?.nome ?? "Sem categoria",
    recorrencia:
      l.recorrencia_id === null
        ? null
        : { id: l.recorrencia_id, descricao: l.recorrencias?.descricao ?? "Recorrência" },
  };
}

// Lançamentos do usuário logado, do mais recente para o mais antigo.
export async function listarLancamentos(userId: string): Promise<Lancamento[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lancamentos")
    .select(COLUNAS_LISTA)
    .eq("user_id", userId)
    .order("data_lancamento", { ascending: false })
    .order("lancamento_id", { ascending: false });

  if (error) throw erroDoBanco("Erro ao listar lançamentos", error);
  return (data as unknown as LinhaLancamento[]).map(paraLancamento);
}

export async function buscarLancamento(id: number): Promise<Lancamento | undefined> {
  const supabase = await createClient();
  // O RLS garante que só volta lançamento do próprio usuário.
  const { data, error } = await supabase
    .from("lancamentos")
    .select(COLUNAS_DETALHE)
    .eq("lancamento_id", id)
    .maybeSingle();

  if (error) throw erroDoBanco("Erro ao buscar lançamento", error);
  return data ? paraLancamento(data as unknown as LinhaLancamento) : undefined;
}
