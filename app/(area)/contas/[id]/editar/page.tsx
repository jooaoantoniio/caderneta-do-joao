import { notFound } from "next/navigation";
import BotaoExcluir from "@/components/botao-excluir";
import FormConta from "@/components/form-conta";
import { buscarContaParaEdicao } from "@/lib/contas";
import { editarConta, excluirConta } from "../../actions";

export default async function EditarContaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const idNumero = Number(id);
  if (!Number.isInteger(idNumero)) notFound();

  const inicial = await buscarContaParaEdicao(idNumero);
  if (!inicial) notFound();

  return (
    <>
      <header className="cabecalho">
        <span className="sobretitulo">Contas</span>
        <h1>Editar conta</h1>
      </header>

      <FormConta
        action={editarConta.bind(null, idNumero)}
        inicial={inicial}
        textoBotao="Salvar alterações"
      />

      <section className="secao" aria-labelledby="titulo-excluir">
        <div className="secao-topo">
          <h2 id="titulo-excluir">Excluir conta</h2>
          <p>Só dá para excluir uma conta que ainda não tem lançamentos.</p>
        </div>
        <BotaoExcluir
          action={excluirConta.bind(null, idNumero)}
          confirmacao="Excluir esta conta? Esta ação não pode ser desfeita."
        />
      </section>
    </>
  );
}
