"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { TIPOS_CONTA } from "@/lib/formatar";
import { createClient } from "@/lib/supabase-server";
import type { EstadoForm, TipoConta, ValoresConta } from "@/lib/tipos";
import { LIMITE_DINHEIRO, dataValida, lerDinheiro } from "@/lib/validacao";

type Supabase = Awaited<ReturnType<typeof createClient>>;
type Estado = EstadoForm<ValoresConta>;

type DadosValidos = {
  nome: string;
  tipo: TipoConta;
  saldo_inicial: number;
  data_abertura: string;
};

const MENSAGEM_GENERICA = "Não foi possível concluir. Tente novamente.";

// Códigos de erro do Postgres que viram mensagem para a pessoa.
const NOME_REPETIDO = "23505"; // unique_violation
const CONTA_EM_USO = "23503"; // foreign_key_violation

function lerValores(formData: FormData): ValoresConta {
  const campo = (nome: string) => String(formData.get(nome) ?? "");
  return {
    nome: campo("nome"),
    tipo: campo("tipo"),
    saldo_inicial: campo("saldo_inicial"),
    data_abertura: campo("data_abertura"),
  };
}

function validar(v: ValoresConta): { erro: string } | { dados: DadosValidos } {
  const nome = v.nome.trim();
  if (!nome) return { erro: "Informe o nome da conta." };
  if (nome.length > 120) return { erro: "O nome pode ter no máximo 120 caracteres." };

  const tipo = TIPOS_CONTA.find((t) => t.valor === v.tipo)?.valor;
  if (!tipo) return { erro: "Escolha o tipo da conta." };

  // R2: o saldo inicial pode ser zero (ou negativo, como uma fatura em aberto), nunca em branco.
  const saldo = lerDinheiro(v.saldo_inicial);
  if (saldo === undefined) return { erro: "Informe o saldo inicial. Se a conta começou vazia, use 0." };
  if (Math.abs(saldo) >= LIMITE_DINHEIRO) return { erro: "O saldo inicial é grande demais." };

  if (!dataValida(v.data_abertura)) return { erro: "Informe uma data válida." };

  return { dados: { nome, tipo, saldo_inicial: saldo, data_abertura: v.data_abertura } };
}

function mensagemDoBanco(codigo: string | undefined): string {
  return codigo === NOME_REPETIDO ? "Você já tem uma conta com esse nome." : MENSAGEM_GENERICA;
}

async function usuarioLogado(supabase: Supabase) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return user;
}

// O nome da conta aparece nas listas de lançamentos e recorrências; o saldo, no dashboard.
function atualizarTelas() {
  revalidatePath("/contas", "layout");
  revalidatePath("/lancamentos", "layout");
  revalidatePath("/recorrencias", "layout");
  revalidatePath("/dashboard");
}

export async function criarConta(_anterior: Estado, formData: FormData): Promise<Estado> {
  const valores = lerValores(formData);
  const supabase = await createClient();
  const user = await usuarioLogado(supabase);

  const resultado = validar(valores);
  if ("erro" in resultado) return { erro: resultado.erro, valores };

  const { error } = await supabase.from("contas").insert({ ...resultado.dados, user_id: user.id });
  if (error) return { erro: mensagemDoBanco(error.code), valores };

  atualizarTelas();
  redirect("/contas");
}

export async function editarConta(
  id: number,
  _anterior: Estado,
  formData: FormData,
): Promise<Estado> {
  const valores = lerValores(formData);
  const supabase = await createClient();
  const user = await usuarioLogado(supabase);

  const resultado = validar(valores);
  if ("erro" in resultado) return { erro: resultado.erro, valores };

  const { data, error } = await supabase
    .from("contas")
    .update(resultado.dados)
    .eq("conta_id", id)
    .eq("user_id", user.id)
    .select("conta_id");
  if (error) return { erro: mensagemDoBanco(error.code), valores };
  if (!data || data.length === 0) return { erro: "Conta não encontrada.", valores };

  atualizarTelas();
  redirect("/contas");
}

export async function excluirConta(id: number, _anterior: EstadoForm, _formData: FormData): Promise<EstadoForm> {
  const supabase = await createClient();
  const user = await usuarioLogado(supabase);

  const { data, error } = await supabase
    .from("contas")
    .delete()
    .eq("conta_id", id)
    .eq("user_id", user.id)
    .select("conta_id");

  // R9: o banco recusa apagar conta já usada, para não perder o histórico.
  if (error?.code === CONTA_EM_USO) {
    return {
      erro: "Esta conta já tem lançamentos ou recorrências, então não pode ser excluída — o histórico seria perdido.",
    };
  }
  if (error) return { erro: MENSAGEM_GENERICA };
  if (!data || data.length === 0) return { erro: "Conta não encontrada." };

  atualizarTelas();
  redirect("/contas");
}
