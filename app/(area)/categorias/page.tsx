import Link from "next/link";
import { redirect } from "next/navigation";
import BolinhaCor from "@/components/bolinha-cor";
import { Mais } from "@/components/icones";
import { listarCategoriasDoUsuario } from "@/lib/categorias";
import { textoUso } from "@/lib/formatar";
import { createClient } from "@/lib/supabase-server";
import type { CategoriaDetalhe } from "@/lib/tipos";

function Grupo({ titulo, categorias }: { titulo: string; categorias: CategoriaDetalhe[] }) {
  const id = `grupo-${titulo.toLowerCase()}`;
  return (
    <section className="secao" aria-labelledby={id}>
      <div className="secao-topo">
        <h2 id={id}>{titulo}</h2>
        <p>
          {categorias.length} {categorias.length === 1 ? "categoria" : "categorias"}
        </p>
      </div>
      {categorias.length === 0 ? (
        <p className="vazio">Nenhuma categoria de {titulo.toLowerCase()} ainda.</p>
      ) : (
        <ul className="lista">
          {categorias.map((categoria) => (
            <li key={categoria.id} className="linha-categoria">
              <BolinhaCor cor={categoria.cor_hex} />
              <Link href={`/categorias/${categoria.id}`} className="linha-categoria-nome">
                {categoria.nome}
              </Link>
              <span className="cartao-meta">
                {categoria.qtdLancamentos + categoria.qtdRecorrencias === 0
                  ? "Ainda não usada"
                  : textoUso(categoria.qtdLancamentos, categoria.qtdRecorrencias)}
              </span>
              <Link
                href={`/categorias/${categoria.id}/editar`}
                className="btn btn-suave btn-pequeno"
              >
                Editar
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function CategoriasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const categorias = await listarCategoriasDoUsuario(user.id);

  return (
    <>
      <header className="cabecalho cabecalho-acao">
        <div>
          <h1>Categorias</h1>
          <p className="intro">Os grupos que organizam o que entra e o que sai.</p>
        </div>
        <Link href="/categorias/nova" className="btn">
          <Mais tamanho={20} />
          Nova categoria
        </Link>
      </header>

      {categorias.length === 0 ? (
        <p className="vazio">
          Nenhuma categoria ainda. Crie as primeiras, como Mercado, Aluguel e Salário.
        </p>
      ) : (
        <>
          <Grupo titulo="Saídas" categorias={categorias.filter((c) => c.tipo === "saida")} />
          <Grupo titulo="Entradas" categorias={categorias.filter((c) => c.tipo === "entrada")} />
        </>
      )}
    </>
  );
}
