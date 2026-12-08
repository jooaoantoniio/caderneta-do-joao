import { notFound, redirect } from "next/navigation";
import BotaoExcluir from "@/components/botao-excluir";
import FormCategoria from "@/components/form-categoria";
import FormMoverCategoria from "@/components/form-mover-categoria";
import { listarCategoriasDoUsuario } from "@/lib/categorias";
import { textoUso } from "@/lib/formatar";
import { createClient } from "@/lib/supabase-server";
import { editarCategoria, excluirCategoria, moverEExcluirCategoria } from "../../actions";

export default async function EditarCategoriaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const idNumero = Number(id);
  if (!Number.isInteger(idNumero)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Uma consulta só: a categoria e as outras do mesmo tipo (destinos para mover).
  const todas = await listarCategoriasDoUsuario(user.id);
  const categoria = todas.find((c) => c.id === idNumero);
  if (!categoria) notFound();

  const usada = categoria.qtdLancamentos + categoria.qtdRecorrencias > 0;
  const destinos = todas
    .filter((c) => c.tipo === categoria.tipo && c.id !== categoria.id)
    .map((c) => ({ id: c.id, nome: c.nome }));

  return (
    <>
      <header className="cabecalho">
        <span className="sobretitulo">Categorias</span>
        <h1>Editar categoria</h1>
      </header>

      <FormCategoria
        action={editarCategoria.bind(null, idNumero)}
        inicial={{
          nome: categoria.nome,
          tipo: categoria.tipo,
          cor_hex: categoria.cor_hex ?? "#9E9E9E",
        }}
        textoBotao="Salvar alterações"
        voltarPara={`/categorias/${idNumero}`}
        tipoTravado={usada}
      />

      <section className="secao" aria-labelledby="titulo-excluir">
        <div className="secao-topo">
          <h2 id="titulo-excluir">Excluir categoria</h2>
          <p>
            {usada
              ? "Para não perder o histórico, o que usa esta categoria vai para outra antes."
              : "Esta categoria ainda não foi usada."}
          </p>
        </div>
        {usada ? (
          <FormMoverCategoria
            action={moverEExcluirCategoria.bind(null, idNumero)}
            destinos={destinos}
            uso={textoUso(categoria.qtdLancamentos, categoria.qtdRecorrencias)}
          />
        ) : (
          <BotaoExcluir
            action={excluirCategoria.bind(null, idNumero)}
            confirmacao="Excluir esta categoria? Esta ação não pode ser desfeita."
          />
        )}
      </section>
    </>
  );
}
