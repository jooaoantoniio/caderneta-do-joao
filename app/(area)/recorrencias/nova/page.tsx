import FormRecorrencia from "@/components/form-recorrencia";
import { listarCategorias, listarContas } from "@/lib/opcoes";
import { criarRecorrencia } from "../actions";

export default async function NovaRecorrenciaPage() {
  const [contas, categorias] = await Promise.all([listarContas(), listarCategorias()]);

  // Data de hoje no fuso de Brasília, no formato AAAA-MM-DD.
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });

  return (
    <>
      <header className="cabecalho">
        <span className="sobretitulo">Recorrências</span>
        <h1>Nova recorrência</h1>
      </header>

      <FormRecorrencia
        action={criarRecorrencia}
        inicial={{
          descricao: "",
          valor_previsto: "",
          dia_do_mes: "",
          conta_id: "",
          categoria_id: "",
          data_inicio: hoje,
          data_fim: "",
        }}
        contas={contas}
        categorias={categorias}
        textoBotao="Salvar recorrência"
      />
    </>
  );
}
