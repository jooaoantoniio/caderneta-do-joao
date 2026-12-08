import { notFound } from "next/navigation";
import BotaoExcluir from "@/components/botao-excluir";
import FormRecorrencia from "@/components/form-recorrencia";
import { listarCategorias, listarContas } from "@/lib/opcoes";
import { buscarRecorrencia, paraValoresForm } from "@/lib/recorrencias";
import { editarRecorrencia, excluirRecorrencia } from "../../actions";

export default async function EditarRecorrenciaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const idNumero = Number(id);
  if (!Number.isInteger(idNumero)) notFound();

  const [recorrencia, contas, categorias] = await Promise.all([
    buscarRecorrencia(idNumero),
    listarContas(),
    listarCategorias(),
  ]);
  if (!recorrencia) notFound();

  return (
    <>
      <header className="cabecalho">
        <span className="sobretitulo">Recorrências</span>
        <h1>Editar recorrência</h1>
      </header>

      <FormRecorrencia
        action={editarRecorrencia.bind(null, idNumero)}
        inicial={paraValoresForm(recorrencia)}
        contas={contas}
        categorias={categorias}
        textoBotao="Salvar alterações"
      />

      <section className="secao" aria-labelledby="titulo-excluir">
        <div className="secao-topo">
          <h2 id="titulo-excluir">Excluir recorrência</h2>
          <p>
            Só dá para excluir se nunca foi lançada. Se já foi, coloque uma data de fim acima.
          </p>
        </div>
        <BotaoExcluir
          action={excluirRecorrencia.bind(null, idNumero)}
          confirmacao="Excluir esta recorrência? Esta ação não pode ser desfeita."
        />
      </section>
    </>
  );
}
