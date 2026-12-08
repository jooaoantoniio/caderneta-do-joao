import { erroDoBanco } from "@/lib/erros";
import { createClient } from "@/lib/supabase-server";
import type { ContaComSaldo, TipoConta, ValoresConta } from "@/lib/tipos";

type LinhaSaldo = {
  conta_id: number;
  nome: string;
  tipo: TipoConta;
  saldo_inicial: number;
  data_abertura: string;
  entradas: number;
  saidas: number;
  saldo_atual: number;
  qtd_lancamentos: number;
};

// Contas do usuário com o saldo calculado na hora pela view saldos_contas (R5).
export async function listarContasComSaldo(userId: string): Promise<ContaComSaldo[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saldos_contas")
    .select("*")
    .eq("user_id", userId)
    .order("nome");

  if (error) throw erroDoBanco("Erro ao listar contas", error, "contas-saldo.sql");

  return (data as LinhaSaldo[]).map((l) => ({
    id: l.conta_id,
    nome: l.nome,
    tipo: l.tipo,
    saldoInicial: Number(l.saldo_inicial),
    dataAbertura: l.data_abertura,
    entradas: Number(l.entradas),
    saidas: Number(l.saidas),
    saldo: Number(l.saldo_atual),
    qtdLancamentos: Number(l.qtd_lancamentos),
  }));
}

// Conta crua para preencher o formulário de edição (o RLS só devolve conta do próprio usuário).
export async function buscarContaParaEdicao(id: number): Promise<ValoresConta | undefined> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contas")
    .select("nome, tipo, saldo_inicial, data_abertura")
    .eq("conta_id", id)
    .maybeSingle();

  if (error) throw erroDoBanco("Erro ao buscar conta", error);
  if (!data) return undefined;

  return {
    nome: data.nome,
    tipo: data.tipo,
    saldo_inicial: String(data.saldo_inicial),
    data_abertura: data.data_abertura,
  };
}
