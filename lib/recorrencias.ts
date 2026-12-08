import { erroDoBanco } from "@/lib/erros";
import { primeiroDia, ultimoDia } from "@/lib/dashboard";
import { createClient } from "@/lib/supabase-server";
import type {
  Recorrencia,
  RecorrenciaDoMes,
  TipoLancamento,
  ValoresRecorrencia,
} from "@/lib/tipos";

type LinhaRecorrencia = {
  recorrencia_id: number;
  descricao: string;
  valor_previsto: number;
  dia_do_mes: number;
  conta_id: number;
  categoria_id: number;
  data_inicio: string;
  data_fim: string | null;
  contas: { nome: string } | null;
  categorias: { nome: string; tipo: TipoLancamento; cor_hex: string | null } | null;
};

const COLUNAS =
  "recorrencia_id, descricao, valor_previsto, dia_do_mes, conta_id, categoria_id, data_inicio, data_fim, contas!recorrencias_conta_dono_fkey(nome), categorias!recorrencias_categoria_dono_fkey(nome, tipo, cor_hex)";

function paraRecorrencia(l: LinhaRecorrencia): Recorrencia {
  return {
    id: l.recorrencia_id,
    descricao: l.descricao,
    valorPrevisto: Number(l.valor_previsto),
    dia: l.dia_do_mes,
    contaId: l.conta_id,
    conta: l.contas?.nome ?? "—",
    categoriaId: l.categoria_id,
    categoria: l.categorias?.nome ?? "Sem categoria",
    cor: l.categorias?.cor_hex ?? null,
    tipo: l.categorias?.tipo ?? "saida",
    dataInicio: l.data_inicio,
    dataFim: l.data_fim,
  };
}

// Vale no mês se começou até o último dia dele e não terminou antes do primeiro.
export function ativaNoMes(r: Pick<Recorrencia, "dataInicio" | "dataFim">, mes: string): boolean {
  return r.dataInicio <= ultimoDia(mes) && (r.dataFim === null || r.dataFim >= primeiroDia(mes));
}

// A data cai entre o início e o fim (se houver) da recorrência.
export function dentroDaVigencia(
  r: Pick<Recorrencia, "dataInicio" | "dataFim">,
  data: string,
): boolean {
  return data >= r.dataInicio && (r.dataFim === null || data <= r.dataFim);
}

// Dia de vencimento dentro do mês (dia_do_mes vai de 1 a 28, então sempre existe).
// No mês em que a recorrência começa ou termina, o vencimento é puxado para dentro da
// vigência: começando em 20/11 com dia 5, a sugestão em novembro é 20/11, não 05/11.
export function vencimentoNoMes(
  r: Pick<Recorrencia, "dia" | "dataInicio" | "dataFim">,
  mes: string,
): string {
  const vencimento = `${mes}-${String(r.dia).padStart(2, "0")}`;
  if (vencimento < r.dataInicio) return r.dataInicio;
  if (r.dataFim !== null && vencimento > r.dataFim) return r.dataFim;
  return vencimento;
}

// Todas as recorrências do usuário (o RLS já filtra pelo dono).
export async function listarRecorrencias(userId: string): Promise<Recorrencia[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recorrencias")
    .select(COLUNAS)
    .eq("user_id", userId)
    .order("dia_do_mes")
    .order("descricao");

  if (error) throw erroDoBanco("Erro ao listar recorrências", error);
  return (data as unknown as LinhaRecorrencia[]).map(paraRecorrencia);
}

export async function buscarRecorrencia(id: number): Promise<Recorrencia | undefined> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recorrencias")
    .select(COLUNAS)
    .eq("recorrencia_id", id)
    .maybeSingle();

  if (error) throw erroDoBanco("Erro ao buscar recorrência", error);
  return data ? paraRecorrencia(data as unknown as LinhaRecorrencia) : undefined;
}

// Recorrências que valem no mês, cada uma com o lançamento que veio dela (se já foi lançada).
export async function recorrenciasDoMes(
  userId: string,
  mes: string,
  recorrencias: Recorrencia[],
): Promise<RecorrenciaDoMes[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lancamentos")
    .select("lancamento_id, recorrencia_id, valor, data_lancamento")
    .eq("user_id", userId)
    .not("recorrencia_id", "is", null)
    .gte("data_lancamento", primeiroDia(mes))
    .lte("data_lancamento", ultimoDia(mes));

  if (error) throw erroDoBanco("Erro ao buscar lançamentos do mês", error);

  const porRecorrencia = new Map(
    (data ?? []).map((l) => [
      l.recorrencia_id as number,
      { id: l.lancamento_id as number, valor: Number(l.valor), data: l.data_lancamento as string },
    ]),
  );

  return recorrencias
    .filter((r) => ativaNoMes(r, mes))
    .map((r) => ({
      recorrencia: r,
      vencimento: vencimentoNoMes(r, mes),
      lancamento: porRecorrencia.get(r.id),
    }));
}

// Recorrência crua para preencher o formulário de edição.
export function paraValoresForm(r: Recorrencia): ValoresRecorrencia {
  return {
    descricao: r.descricao,
    valor_previsto: String(r.valorPrevisto),
    dia_do_mes: String(r.dia),
    conta_id: String(r.contaId),
    categoria_id: String(r.categoriaId),
    data_inicio: r.dataInicio,
    data_fim: r.dataFim ?? "",
  };
}
