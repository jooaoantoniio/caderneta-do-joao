"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { nomeDoMes, primeiroDia, ultimoDia } from "@/lib/dashboard";
import { formatarData } from "@/lib/formatar";
import { ativaNoMes, buscarRecorrencia, dentroDaVigencia } from "@/lib/recorrencias";
import { createClient } from "@/lib/supabase-server";
import type { EstadoForm, ValoresConfirmacao, ValoresRecorrencia } from "@/lib/tipos";
import { LIMITE_DINHEIRO, dataValida, lerDinheiro } from "@/lib/validacao";

type Supabase = Awaited<ReturnType<typeof createClient>>;
type EstadoRecorrencia = EstadoForm<ValoresRecorrencia>;
type EstadoConfirmacao = EstadoForm<ValoresConfirmacao>;

type DadosRecorrencia = {
  descricao: string;
  valor_previsto: number;
  dia_do_mes: number;
  conta_id: number;
  categoria_id: number;
  data_inicio: string;
  data_fim: string | null;
};

const MENSAGEM_GENERICA = "Não foi possível concluir. Tente novamente.";
const JA_EXISTE = "23505"; // unique_violation
const EM_USO = "23503"; // foreign_key_violation
const ERRO_DO_BANCO = "P0001"; // raise exception dos gatilhos do seguranca.sql (já em português)

async function usuarioLogado(supabase: Supabase) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return user;
}

// O RLS faz estas consultas só enxergarem o que é do próprio usuário.
async function contaExiste(supabase: Supabase, id: number): Promise<boolean> {
  if (!Number.isInteger(id)) return false;
  const { data } = await supabase.from("contas").select("conta_id").eq("conta_id", id).maybeSingle();
  return Boolean(data);
}

async function categoriaExiste(supabase: Supabase, id: number): Promise<boolean> {
  if (!Number.isInteger(id)) return false;
  const { data } = await supabase
    .from("categorias")
    .select("categoria_id")
    .eq("categoria_id", id)
    .maybeSingle();
  return Boolean(data);
}

function atualizarTelas() {
  revalidatePath("/recorrencias", "layout");
  revalidatePath("/lancamentos", "layout");
  revalidatePath("/contas");
  revalidatePath("/categorias", "layout"); // contagem de uso
  revalidatePath("/dashboard");
}

// ---------- cadastro ----------

function lerRecorrencia(formData: FormData): ValoresRecorrencia {
  const campo = (nome: string) => String(formData.get(nome) ?? "");
  return {
    descricao: campo("descricao"),
    valor_previsto: campo("valor_previsto"),
    dia_do_mes: campo("dia_do_mes"),
    conta_id: campo("conta_id"),
    categoria_id: campo("categoria_id"),
    data_inicio: campo("data_inicio"),
    data_fim: campo("data_fim"),
  };
}

async function validarRecorrencia(
  supabase: Supabase,
  v: ValoresRecorrencia,
): Promise<{ erro: string } | { dados: DadosRecorrencia }> {
  const descricao = v.descricao.trim();
  if (!descricao) return { erro: "Informe a descrição." };
  if (descricao.length > 200) return { erro: "A descrição pode ter no máximo 200 caracteres." };

  const valor = lerDinheiro(v.valor_previsto);
  if (valor === undefined || valor <= 0) return { erro: "O valor previsto precisa ser maior que zero." };
  if (valor >= LIMITE_DINHEIRO) return { erro: "O valor previsto é grande demais." };

  // R6: até o dia 28, para o vencimento existir em todos os meses (inclusive fevereiro).
  const dia = Number(v.dia_do_mes);
  if (!Number.isInteger(dia) || dia < 1 || dia > 28) {
    return { erro: "O dia do mês precisa ser de 1 a 28, para caber em qualquer mês." };
  }

  const contaId = Number(v.conta_id);
  const categoriaId = Number(v.categoria_id);
  if (!(await contaExiste(supabase, contaId))) return { erro: "Escolha uma conta." };
  if (!(await categoriaExiste(supabase, categoriaId))) return { erro: "Escolha uma categoria." };

  if (!dataValida(v.data_inicio)) return { erro: "Informe uma data de início válida." };
  const dataFim = v.data_fim.trim() || null;
  if (dataFim !== null) {
    if (!dataValida(dataFim)) return { erro: "Informe uma data de fim válida ou deixe em branco." };
    if (dataFim < v.data_inicio) return { erro: "A data de fim não pode ser antes do início." };
  }

  return {
    dados: {
      descricao,
      valor_previsto: valor,
      dia_do_mes: dia,
      conta_id: contaId,
      categoria_id: categoriaId,
      data_inicio: v.data_inicio,
      data_fim: dataFim,
    },
  };
}

export async function criarRecorrencia(
  _anterior: EstadoRecorrencia,
  formData: FormData,
): Promise<EstadoRecorrencia> {
  const valores = lerRecorrencia(formData);
  const supabase = await createClient();
  const user = await usuarioLogado(supabase);

  const resultado = await validarRecorrencia(supabase, valores);
  if ("erro" in resultado) return { erro: resultado.erro, valores };

  const { error } = await supabase
    .from("recorrencias")
    .insert({ ...resultado.dados, user_id: user.id });
  if (error) return { erro: MENSAGEM_GENERICA, valores };

  atualizarTelas();
  redirect("/recorrencias");
}

export async function editarRecorrencia(
  id: number,
  _anterior: EstadoRecorrencia,
  formData: FormData,
): Promise<EstadoRecorrencia> {
  const valores = lerRecorrencia(formData);
  const supabase = await createClient();
  const user = await usuarioLogado(supabase);

  const resultado = await validarRecorrencia(supabase, valores);
  if ("erro" in resultado) return { erro: resultado.erro, valores };

  const { data, error } = await supabase
    .from("recorrencias")
    .update(resultado.dados)
    .eq("recorrencia_id", id)
    .eq("user_id", user.id)
    .select("recorrencia_id");
  // Ex.: recorrência já lançada indo para uma categoria do outro tipo.
  if (error?.code === ERRO_DO_BANCO) return { erro: error.message, valores };
  if (error) return { erro: MENSAGEM_GENERICA, valores };
  if (!data || data.length === 0) return { erro: "Recorrência não encontrada.", valores };

  atualizarTelas();
  redirect("/recorrencias");
}

export async function excluirRecorrencia(
  id: number,
  _anterior: EstadoForm,
  _formData: FormData,
): Promise<EstadoForm> {
  const supabase = await createClient();
  const user = await usuarioLogado(supabase);

  const { data, error } = await supabase
    .from("recorrencias")
    .delete()
    .eq("recorrencia_id", id)
    .eq("user_id", user.id)
    .select("recorrencia_id");

  // R7/R9: lançamentos guardam de qual recorrência vieram, então o banco recusa apagar.
  if (error?.code === EM_USO) {
    return {
      erro: "Esta recorrência já foi lançada em algum mês. Para parar de aparecer, coloque uma data de fim em vez de excluir.",
    };
  }
  if (error) return { erro: MENSAGEM_GENERICA };
  if (!data || data.length === 0) return { erro: "Recorrência não encontrada." };

  atualizarTelas();
  redirect("/recorrencias");
}

// ---------- confirmação do mês (R6: o sistema não lança sozinho) ----------

function lerConfirmacao(formData: FormData): ValoresConfirmacao {
  const campo = (nome: string) => String(formData.get(nome) ?? "");
  return {
    descricao: campo("descricao"),
    valor: campo("valor"),
    data: campo("data"),
    conta_id: campo("conta_id"),
  };
}

export async function confirmarRecorrencia(
  id: number,
  mes: string,
  _anterior: EstadoConfirmacao,
  formData: FormData,
): Promise<EstadoConfirmacao> {
  const valores = lerConfirmacao(formData);
  const supabase = await createClient();
  const user = await usuarioLogado(supabase);

  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return { erro: "Mês inválido.", valores };

  const recorrencia = await buscarRecorrencia(id);
  if (!recorrencia) return { erro: "Recorrência não encontrada.", valores };
  if (!ativaNoMes(recorrencia, mes)) {
    return { erro: `Esta recorrência não vale em ${nomeDoMes(mes)}.`, valores };
  }

  const descricao = valores.descricao.trim() || recorrencia.descricao;
  if (descricao.length > 200) return { erro: "A descrição pode ter no máximo 200 caracteres.", valores };

  const valor = lerDinheiro(valores.valor);
  if (valor === undefined || valor <= 0) return { erro: "O valor precisa ser maior que zero.", valores };
  if (valor >= LIMITE_DINHEIRO) return { erro: "O valor é grande demais.", valores };

  // A data fica dentro do mês confirmado: é assim que se sabe a qual mês o lançamento pertence.
  if (!dataValida(valores.data) || !valores.data.startsWith(mes)) {
    return { erro: `Escolha uma data dentro de ${nomeDoMes(mes)}.`, valores };
  }
  // E dentro da vigência: nada de lançar antes do início ou depois do fim da recorrência.
  if (!dentroDaVigencia(recorrencia, valores.data)) {
    const inicio = formatarData(recorrencia.dataInicio);
    return {
      erro: recorrencia.dataFim
        ? `Escolha uma data entre ${inicio} e ${formatarData(recorrencia.dataFim)}, período desta recorrência.`
        : `Escolha uma data a partir de ${inicio}, início desta recorrência.`,
      valores,
    };
  }

  const contaId = Number(valores.conta_id);
  if (!(await contaExiste(supabase, contaId))) return { erro: "Escolha uma conta.", valores };

  const jaLancada = `Esta recorrência já foi lançada em ${nomeDoMes(mes)}.`;
  const { data: existente } = await supabase
    .from("lancamentos")
    .select("lancamento_id")
    .eq("recorrencia_id", id)
    .gte("data_lancamento", primeiroDia(mes))
    .lte("data_lancamento", ultimoDia(mes))
    .limit(1);
  if (existente && existente.length > 0) return { erro: jaLancada, valores };

  const { error } = await supabase.from("lancamentos").insert({
    user_id: user.id,
    recorrencia_id: id, // R7: guarda de qual recorrência o lançamento veio
    conta_id: contaId,
    categoria_id: recorrencia.categoriaId,
    tipo: recorrencia.tipo, // o tipo vem da categoria da recorrência
    valor,
    data_lancamento: valores.data,
    descricao,
  });
  // O índice único do banco segura cliques duplos que passem pela checagem acima.
  if (error?.code === JA_EXISTE) return { erro: jaLancada, valores };
  if (error?.code === ERRO_DO_BANCO) return { erro: error.message, valores };
  if (error) return { erro: MENSAGEM_GENERICA, valores };

  atualizarTelas();
  redirect(`/recorrencias?mes=${mes}`);
}
