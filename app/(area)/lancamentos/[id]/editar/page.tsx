import { notFound } from "next/navigation";
import FormLancamento from "@/components/form-lancamento";
import { buscarParaEdicao, listarCategorias, listarContas } from "@/lib/opcoes";
import { editarLancamento } from "../../actions";

export default async function EditarLancamentoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const idNumero = Number(id);
  if (!Number.isInteger(idNumero)) notFound();

  const [inicial, contas, categorias] = await Promise.all([
    buscarParaEdicao(idNumero),
    listarContas(),
    listarCategorias(),
  ]);

  if (!inicial) notFound();

  return (
    <>
      <header className="cabecalho">
        <span className="sobretitulo">Lançamento</span>
        <h1>Editar lançamento</h1>
      </header>

      <FormLancamento
        action={editarLancamento.bind(null, idNumero)}
        inicial={inicial}
        contas={contas}
        categorias={categorias}
        textoBotao="Salvar alterações"
      />
    </>
  );
}
