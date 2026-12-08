"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { buscarCategoria } from "@/lib/categorias";
import { createClient } from "@/lib/supabase-server";
import type { EstadoForm, TipoLancamento, ValoresCategoria } from "@/lib/tipos";

type Supabase = Awaited<ReturnType<typeof createClient>>;
type Estado = EstadoForm<ValoresCategoria>;

type DadosValidos = { nome: string; tipo: TipoLancamento; cor_hex: string };

const MENSAGEM_GENERICA = "Não foi possível concluir. Tente novamente.";
const NOME_REPETIDO = "23505"; // unique_violation
const EM_USO = "23503"; // foreign_key_violation
const ERRO_DA_FUNCAO = "P0001"; // raise exception em mesclar_categoria (mensagem já em português)
const HEX = /^#[0-9A-Fa-f]{6}$/;

async function usuarioLogado(supabase: Supabase) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return user;
}

function atualizarTelas() {
  revalidatePath("/categorias", "layout");
  revalidatePath("/lancamentos");
  revalidatePath("/recorrencias");
  revalidatePath("/dashboard");
}

function lerValores(formData: FormData): ValoresCategoria {
  const campo = (nome: string) => String(formData.get(nome) ?? "");
  return { nome: campo("nome"), tipo: campo("tipo"), cor_hex: campo("cor_hex") };
}

function validar(v: ValoresCategoria): { erro: string } | { dados: DadosValidos } {
  const nome = v.nome.trim();
  if (!nome) return { erro: "Informe o nome da categoria." };
  if (nome.length > 80) return { erro: "O nome pode ter no máximo 80 caracteres." };
  if (v.tipo !== "entrada" && v.tipo !== "saida") return { erro: "Escolha entrada ou saída." };
  if (!HEX.test(v.cor_hex)) return { erro: "Escolha uma cor." };
  return { dados: { nome, tipo: v.tipo, cor_hex: v.cor_hex.toUpperCase() } };
}

function mensagemDoBanco(error: { code?: string; message: string }): string {
  if (error.code === NOME_REPETIDO) {
    return "Você já tem uma categoria com esse nome (maiúsculas e espaços não contam).";
  }
  // Gatilho do seguranca.sql (ex.: trocar o tipo de categoria usada) — já vem em português.
  if (error.code === ERRO_DA_FUNCAO) return error.message;
  return MENSAGEM_GENERICA;
}

export async function criarCategoria(_anterior: Estado, formData: FormData): Promise<Estado> {
  const valores = lerValores(formData);
  const supabase = await createClient();
  const user = await usuarioLogado(supabase);

  const resultado = validar(valores);
  if ("erro" in resultado) return { erro: resultado.erro, valores };

  const { error } = await supabase
    .from("categorias")
    .insert({ ...resultado.dados, user_id: user.id });
  if (error) return { erro: mensagemDoBanco(error), valores };

  atualizarTelas();
  redirect("/categorias");
}

export async function editarCategoria(
  id: number,
  _anterior: Estado,
  formData: FormData,
): Promise<Estado> {
  const valores = lerValores(formData);
  const supabase = await createClient();
  const user = await usuarioLogado(supabase);

  const resultado = validar(valores);
  if ("erro" in resultado) return { erro: resultado.erro, valores };

  const atual = await buscarCategoria(id);
  if (!atual) return { erro: "Categoria não encontrada.", valores };

  // Trocar o tipo de uma categoria usada deixaria lançamentos de saída numa categoria de
  // entrada (ou o contrário). Para isso, crie outra categoria e mova os lançamentos.
  const emUso = atual.qtdLancamentos + atual.qtdRecorrencias > 0;
  if (emUso && resultado.dados.tipo !== atual.tipo) {
    return {
      erro: "Esta categoria já foi usada, então o tipo (entrada ou saída) não pode mudar.",
      valores,
    };
  }

  const { data, error } = await supabase
    .from("categorias")
    .update(resultado.dados)
    .eq("categoria_id", id)
    .eq("user_id", user.id)
    .select("categoria_id");
  if (error) return { erro: mensagemDoBanco(error), valores };
  if (!data || data.length === 0) return { erro: "Categoria não encontrada.", valores };

  atualizarTelas();
  redirect(`/categorias/${id}`);
}

export async function excluirCategoria(
  id: number,
  _anterior: EstadoForm,
  _formData: FormData,
): Promise<EstadoForm> {
  const supabase = await createClient();
  const user = await usuarioLogado(supabase);

  const { data, error } = await supabase
    .from("categorias")
    .delete()
    .eq("categoria_id", id)
    .eq("user_id", user.id)
    .select("categoria_id");

  // R9: o banco recusa apagar categoria usada — o histórico de lançamentos não some.
  if (error?.code === EM_USO) {
    return {
      erro: "Esta categoria já foi usada. Escolha para qual categoria mover os lançamentos antes de excluir.",
    };
  }
  if (error) return { erro: MENSAGEM_GENERICA };
  if (!data || data.length === 0) return { erro: "Categoria não encontrada." };

  atualizarTelas();
  redirect("/categorias");
}

// Move lançamentos e recorrências para outra categoria e exclui esta (função do banco,
// numa transação só).
export async function moverEExcluirCategoria(
  id: number,
  _anterior: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const supabase = await createClient();
  await usuarioLogado(supabase);

  const destino = Number(formData.get("destino"));
  if (!Number.isInteger(destino) || destino <= 0) {
    return { erro: "Escolha para qual categoria mover os lançamentos." };
  }

  const { error } = await supabase.rpc("mesclar_categoria", { origem: id, destino });
  if (error?.code === ERRO_DA_FUNCAO) return { erro: error.message };
  if (error) return { erro: MENSAGEM_GENERICA };

  atualizarTelas();
  redirect(`/categorias/${destino}`);
}
