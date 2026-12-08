// Todos os tipos do domínio de lançamentos ficam neste arquivo.

export type TipoLancamento = "entrada" | "saida";

// Lançamento como a interface usa (já com a categoria em texto).
export type Lancamento = {
  id: number;
  descricao: string;
  valor: number;
  tipo: TipoLancamento;
  data: string; // formato AAAA-MM-DD
  categoria: string;
  // R7: recorrência que originou o lançamento; nulo = lançamento avulso.
  recorrencia: { id: number; descricao: string } | null;
};

// Linha crua de `lancamentos` com categoria e recorrência embutidas (join do Supabase).
export type LinhaLancamento = {
  id: number;
  descricao: string | null;
  valor: number;
  tipo: TipoLancamento;
  data_lancamento: string;
  recorrencia_id: number | null;
  categorias: { nome: string } | null;
  recorrencias?: { descricao: string } | null; // só vem na consulta de detalhe
};

// Linha enxuta usada pelo dashboard.
export type LinhaDashboard = {
  descricao: string | null;
  valor: number;
  tipo: TipoLancamento;
  data_lancamento: string; // formato AAAA-MM-DD
  categorias: { nome: string } | null;
};

// Contas e categorias usadas nos formulários.
export type Conta = { id: number; nome: string };
export type Categoria = { id: number; nome: string; tipo: TipoLancamento };

// Categoria completa, como aparece nas telas de /categorias.
export type CategoriaDetalhe = {
  id: number;
  nome: string;
  tipo: TipoLancamento;
  cor_hex: string | null; // formato #RRGGBB
  qtdLancamentos: number;
  qtdRecorrencias: number;
};

// Valores do formulário de categoria (tudo texto, como vem do HTML).
export type ValoresCategoria = {
  nome: string;
  tipo: string;
  cor_hex: string;
};

// Valores do formulário de lançamento (tudo texto, como vem do HTML).
export type ValoresForm = {
  descricao: string;
  valor: string;
  tipo: string;
  data: string;
  conta_id: string;
  categoria_id: string;
};

// Estado devolvido pelas Server Actions para o formulário.
export type EstadoForm<V = ValoresForm> = {
  erro: string | null;
  valores?: V;
};

// ---------- contas ----------

export type TipoConta = "corrente" | "cartao" | "especie" | "poupanca";

// Conta com o saldo calculado pela view saldos_contas (valores em reais).
export type ContaComSaldo = {
  id: number;
  nome: string;
  tipo: TipoConta;
  saldoInicial: number;
  dataAbertura: string; // formato AAAA-MM-DD
  entradas: number;
  saidas: number;
  saldo: number;
  qtdLancamentos: number;
};

// ---------- recorrências ----------

// Recorrência com conta e categoria já em texto. O tipo (entrada/saída) vem da categoria.
export type Recorrencia = {
  id: number;
  descricao: string;
  valorPrevisto: number;
  dia: number; // 1 a 28
  contaId: number;
  conta: string;
  categoriaId: number;
  categoria: string;
  cor: string | null;
  tipo: TipoLancamento;
  dataInicio: string; // AAAA-MM-DD
  dataFim: string | null; // AAAA-MM-DD; nulo = sem fim
};

// Uma recorrência no mês escolhido: já lançada (com o lançamento) ou pendente.
export type RecorrenciaDoMes = {
  recorrencia: Recorrencia;
  vencimento: string; // AAAA-MM-DD dentro do mês
  lancamento?: { id: number; valor: number; data: string };
};

// Valores do formulário de recorrência (tudo texto, como vem do HTML).
export type ValoresRecorrencia = {
  descricao: string;
  valor_previsto: string;
  dia_do_mes: string;
  conta_id: string;
  categoria_id: string;
  data_inicio: string;
  data_fim: string;
};

// Valores do formulário de confirmação do mês.
export type ValoresConfirmacao = {
  descricao: string;
  valor: string;
  data: string;
  conta_id: string;
};

// Valores do formulário de conta (tudo texto, como vem do HTML).
export type ValoresConta = {
  nome: string;
  tipo: string;
  saldo_inicial: string;
  data_abertura: string;
};

// Números do dashboard (valores em reais).
export type TotaisMes = {
  entradas: number;
  saidas: number;
  resultado: number;
};

export type MaiorGasto = {
  descricao: string;
  valor: number;
  data: string; // formato AAAA-MM-DD
};

export type CategoriaTotal = {
  nome: string;
  total: number;
};

export type PontoMensal = {
  mes: string; // AAAA-MM
  rotulo: string; // ex.: jun/2025
  total: number;
};
