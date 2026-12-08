import { erroDoBanco } from "@/lib/erros";
import { createClient } from "@/lib/supabase-server";
import type {
  CategoriaTotal,
  LinhaDashboard,
  MaiorGasto,
  PontoMensal,
  TotaisMes,
} from "@/lib/tipos";

// Mês atual (AAAA-MM) no fuso de Brasília: é o que aparece quando a URL não traz ?mes=
// Calculado a cada chamada, para não ficar preso ao mês em que o servidor subiu.
export function mesAtual(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }).slice(0, 7);
}
const MESES_NO_GRAFICO = 6;
const TAMANHO_PAGINA = 1000; // limite padrão de linhas por consulta do Supabase

const NOMES_MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

// ---------- período ----------

// Aceita só AAAA-MM válido; qualquer outra coisa volta ao padrão.
export function lerMes(valor: string | string[] | undefined): string {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return texto && /^\d{4}-(0[1-9]|1[0-2])$/.test(texto) ? texto : mesAtual();
}

function partes(mes: string): { ano: number; numero: number } {
  const [ano, numero] = mes.split("-").map(Number);
  return { ano, numero };
}

function formatarMes(ano: number, numero: number): string {
  return `${ano}-${String(numero).padStart(2, "0")}`;
}

export function primeiroDia(mes: string): string {
  return `${mes}-01`;
}

export function ultimoDia(mes: string): string {
  const { ano, numero } = partes(mes);
  const dia = new Date(Date.UTC(ano, numero, 0)).getUTCDate();
  return `${mes}-${String(dia).padStart(2, "0")}`;
}

export function nomeDoMes(mes: string): string {
  const { ano, numero } = partes(mes);
  return `${NOMES_MESES[numero - 1]} de ${ano}`;
}

function rotuloCurto(mes: string): string {
  const { ano, numero } = partes(mes);
  return `${NOMES_MESES[numero - 1].slice(0, 3)}/${ano}`;
}

// Os 6 meses que terminam em `mes`, do mais antigo para o escolhido.
export function mesesDaJanela(mes: string): string[] {
  const { ano, numero } = partes(mes);
  const meses: string[] = [];
  for (let i = MESES_NO_GRAFICO - 1; i >= 0; i--) {
    const indice = ano * 12 + (numero - 1) - i;
    meses.push(formatarMes(Math.floor(indice / 12), (indice % 12) + 1));
  }
  return meses;
}

// ---------- busca ----------

// Traz só as linhas do usuário entre o início da janela e o fim do mês escolhido.
export async function buscarLinhas(userId: string, mes: string): Promise<LinhaDashboard[]> {
  const supabase = await createClient();
  const inicio = primeiroDia(mesesDaJanela(mes)[0]);
  const fim = ultimoDia(mes);
  const linhas: LinhaDashboard[] = [];

  for (let de = 0; ; de += TAMANHO_PAGINA) {
    const { data, error } = await supabase
      .from("lancamentos")
      .select("descricao, valor, tipo, data_lancamento, categorias!lancamentos_categoria_dono_fkey(nome)")
      .eq("user_id", userId)
      .gte("data_lancamento", inicio)
      .lte("data_lancamento", fim)
      .order("data_lancamento")
      // Desempate pelo id: sem ordem única, linhas com a mesma data podem trocar de lugar
      // entre uma página e outra e aparecer duas vezes (ou nenhuma).
      .order("lancamento_id")
      .range(de, de + TAMANHO_PAGINA - 1);

    if (error) throw erroDoBanco("Erro ao carregar o dashboard", error);

    const pagina = data as unknown as LinhaDashboard[];
    linhas.push(...pagina);
    if (pagina.length < TAMANHO_PAGINA) break;
  }

  return linhas;
}

// ---------- cálculos (somas em centavos para não acumular erro de ponto flutuante) ----------

const emCentavos = (valor: number) => Math.round(Number(valor) * 100);

export function totaisDoMes(linhas: LinhaDashboard[]): TotaisMes {
  let entradas = 0;
  let saidas = 0;
  for (const l of linhas) {
    if (l.tipo === "entrada") entradas += emCentavos(l.valor);
    else saidas += emCentavos(l.valor);
  }
  return { entradas: entradas / 100, saidas: saidas / 100, resultado: (entradas - saidas) / 100 };
}

// Maior saída entre as linhas recebidas (em empate, vale a mais antiga).
export function maiorGasto(linhas: LinhaDashboard[]): MaiorGasto | undefined {
  let maior: LinhaDashboard | undefined;
  for (const l of linhas) {
    if (l.tipo !== "saida") continue;
    if (!maior || emCentavos(l.valor) > emCentavos(maior.valor)) maior = l;
  }
  if (!maior) return undefined;

  return {
    descricao: maior.descricao?.trim() || "(sem descrição)",
    valor: Number(maior.valor),
    data: maior.data_lancamento,
  };
}

export function topCategorias(linhas: LinhaDashboard[], limite = 5): CategoriaTotal[] {
  const porCategoria = new Map<string, number>();
  for (const l of linhas) {
    if (l.tipo !== "saida") continue;
    const nome = l.categorias?.nome.trim() || "Sem categoria";
    porCategoria.set(nome, (porCategoria.get(nome) ?? 0) + emCentavos(l.valor));
  }
  return [...porCategoria.entries()]
    .map(([nome, centavos]) => ({ nome, total: centavos / 100 }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limite);
}

export function saidasPorMes(linhas: LinhaDashboard[], mes: string): PontoMensal[] {
  return mesesDaJanela(mes).map((m) => {
    const centavos = linhas
      .filter((l) => l.tipo === "saida" && l.data_lancamento.startsWith(m))
      .reduce((soma, l) => soma + emCentavos(l.valor), 0);
    return { mes: m, rotulo: rotuloCurto(m), total: centavos / 100 };
  });
}
