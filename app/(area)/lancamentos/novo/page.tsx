import FormLancamento from "@/components/form-lancamento";
import { listarCategorias, listarContas } from "@/lib/opcoes";
import { criarLancamento } from "../actions";

export default async function NovoLancamentoPage() {
  const [contas, categorias] = await Promise.all([listarContas(), listarCategorias()]);

  // Data de hoje no fuso de Brasília, no formato AAAA-MM-DD.
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });

  return (
    <>
      <header className="cabecalho">
        <span className="sobretitulo">Caderneta</span>
        <h1>Novo lançamento</h1>
      </header>

      <FormLancamento
        action={criarLancamento}
        inicial={{
          descricao: "",
          valor: "",
          tipo: "saida",
          data: hoje,
          conta_id: "",
          categoria_id: "",
        }}
        contas={contas}
        categorias={categorias}
        textoBotao="Salvar lançamento"
      />
    </>
  );
}
