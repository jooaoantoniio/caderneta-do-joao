"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { EstadoForm, ValoresForm } from "@/lib/tipos";
import { createClient } from "@/lib/supabase-server";
import { LIMITE_DINHEIRO, dataValida, lerDinheiro } from "@/lib/validacao";

type Supabase = Awaited<ReturnType<typeof createClient>>;

type DadosValidos = {
  descricao: string;
  valor: number;
  tipo: "entrada" | "saida";
  data_lancamento: string;
  conta_id: number;
  categoria_id: number;
};

const MENSAGEM_GENERICA = "Não foi possível concluir. Tente novamente.";
const JA_EXISTE = "23505"; // unique_violation (recorrência já lançada no mês)
const ERRO_DO_BANCO = "P0001"; // raise exception dos gatilhos do seguranca.sql (já em português)

// Tudo que mostra lançamentos ou números calculados a partir deles.
function atualizarTelas() {
  revalidatePath("/lancamentos", "layout"); // lista, detalhe e edição
  revalidatePath("/contas"); // saldos
  revalidatePath("/dashboard");
  revalidatePath("/recorrencias"); // "Lançada" / "Pendente"
  revalidatePath("/categorias", "layout"); // contagem de uso
}

function mensagemDoBanco(error: { code?: string; message: string }): string {
  if (error.code === JA_EXISTE) {
    return "A recorrência deste lançamento já foi lançada nesse mês. Escolha uma data em outro mês.";
  }
  if (error.code === ERRO_DO_BANCO) return error.message;
  return MENSAGEM_GENERICA;
}

function lerValores(formData: FormData): ValoresForm {
  const campo = (nome: string) => String(formData.get(nome) ?? "");
  return {
    descricao: campo("descricao"),
    valor: campo("valor"),
    tipo: campo("tipo"),
    data: campo("data"),
    conta_id: campo("conta_id"),
    categoria_id: campo("categoria_id"),
  };
}

// Confere os campos e também se conta e categoria pertencem ao usuário.
async function validar(
  supabase: Supabase,
  v: ValoresForm,
): Promise<{ erro: string } | { dados: DadosValidos }> {
  const descricao = v.descricao.trim();
  if (!descricao) return { erro: "Informe a descrição." };
  if (descricao.length > 200) return { erro: "A descrição pode ter no máximo 200 caracteres." };

  // lerDinheiro já arredonda para centavos, então o limite é conferido no valor que será gravado.
  const valor = lerDinheiro(v.valor);
  if (valor === undefined || valor <= 0) return { erro: "O valor precisa ser maior que zero." };
  if (valor >= LIMITE_DINHEIRO) return { erro: "O valor é grande demais." };

  if (v.tipo !== "entrada" && v.tipo !== "saida") return { erro: "Escolha entrada ou saída." };
  if (!dataValida(v.data)) return { erro: "Informe uma data válida." };

  const contaId = Number(v.conta_id);
  const categoriaId = Number(v.categoria_id);
  if (!Number.isInteger(contaId) || !Number.isInteger(categoriaId)) {
    return { erro: "Escolha a conta e a categoria." };
  }

  // O RLS faz estas consultas só enxergarem o que é do próprio usuário.
  const { data: conta } = await supabase
    .from("contas")
    .select("conta_id")
    .eq("conta_id", contaId)
    .maybeSingle();
  if (!conta) return { erro: "Conta não encontrada." };

  const { data: categoria } = await supabase
    .from("categorias")
    .select("categoria_id, tipo")
    .eq("categoria_id", categoriaId)
    .maybeSingle();
  if (!categoria) return { erro: "Categoria não encontrada." };
  if (categoria.tipo !== v.tipo) {
    return { erro: `Esta categoria é de ${categoria.tipo === "entrada" ? "entrada" : "saída"}.` };
  }

  return {
    dados: {
      descricao,
      valor,
      tipo: v.tipo,
      data_lancamento: v.data,
      conta_id: contaId,
      categoria_id: categoriaId,
    },
  };
}

async function usuarioLogado(supabase: Supabase) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return user;
}

export async function criarLancamento(
  _anterior: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const valores = lerValores(formData);
  const supabase = await createClient();
  const user = await usuarioLogado(supabase);

  const resultado = await validar(supabase, valores);
  if ("erro" in resultado) return { erro: resultado.erro, valores };

  const { error } = await supabase
    .from("lancamentos")
    .insert({ ...resultado.dados, user_id: user.id });
  if (error) return { erro: mensagemDoBanco(error), valores };

  atualizarTelas();
  redirect("/lancamentos");
}

export async function editarLancamento(
  id: number,
  _anterior: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const valores = lerValores(formData);
  const supabase = await createClient();
  const user = await usuarioLogado(supabase);

  const resultado = await validar(supabase, valores);
  if ("erro" in resultado) return { erro: resultado.erro, valores };

  const { data, error } = await supabase
    .from("lancamentos")
    .update(resultado.dados)
    .eq("lancamento_id", id)
    .eq("user_id", user.id)
    .select("lancamento_id");
  if (error) return { erro: mensagemDoBanco(error), valores };
  if (!data || data.length === 0) return { erro: "Lançamento não encontrado.", valores };

  atualizarTelas();
  redirect("/lancamentos");
}

export async function excluirLancamento(
  id: number,
  _anterior: EstadoForm,
  _formData: FormData,
): Promise<EstadoForm> {
  const supabase = await createClient();
  const user = await usuarioLogado(supabase);

  const { data, error } = await supabase
    .from("lancamentos")
    .delete()
    .eq("lancamento_id", id)
    .eq("user_id", user.id)
    .select("lancamento_id");
  if (error) return { erro: MENSAGEM_GENERICA };
  if (!data || data.length === 0) return { erro: "Lançamento não encontrado." };

  atualizarTelas();
  redirect("/lancamentos");
}
