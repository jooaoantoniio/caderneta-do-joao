export function formatarValor(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Tipos de conta na ordem em que aparecem no formulário, com o nome mostrado na tela.
export const TIPOS_CONTA = [
  { valor: "corrente", nome: "Conta corrente" },
  { valor: "cartao", nome: "Cartão de crédito" },
  { valor: "especie", nome: "Dinheiro em espécie" },
  { valor: "poupanca", nome: "Poupança" },
] as const;

export function nomeTipoConta(tipo: string): string {
  return TIPOS_CONTA.find((t) => t.valor === tipo)?.nome ?? tipo;
}

// Ex.: "12 lançamentos e 1 recorrência". Partes zeradas ficam de fora.
export function textoUso(lancamentos: number, recorrencias: number): string {
  const partes: string[] = [];
  if (lancamentos > 0) partes.push(`${lancamentos} ${lancamentos === 1 ? "lançamento" : "lançamentos"}`);
  if (recorrencias > 0) partes.push(`${recorrencias} ${recorrencias === 1 ? "recorrência" : "recorrências"}`);
  return partes.join(" e ");
}

export function formatarData(data: string): string {
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}
