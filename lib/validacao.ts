// Validações usadas pelas Server Actions (lançamentos e contas).

// Data no formato AAAA-MM-DD que exista de verdade (recusa 2025-02-30).
export function dataValida(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const d = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texto;
}

// Converte o texto do formulário em reais com 2 casas; undefined se não for número.
export function lerDinheiro(texto: string): number | undefined {
  const limpo = texto.trim().replace(",", ".");
  if (limpo === "") return undefined;
  const valor = Number(limpo);
  if (!Number.isFinite(valor)) return undefined;
  return Math.round(valor * 100) / 100;
}

// NUMERIC(12,2) guarda até 9.999.999.999,99.
export const LIMITE_DINHEIRO = 1e10;
