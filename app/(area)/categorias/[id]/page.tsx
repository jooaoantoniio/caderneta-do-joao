import Link from "next/link";
import { notFound } from "next/navigation";
import BolinhaCor from "@/components/bolinha-cor";
import { buscarCategoria } from "@/lib/categorias";
import { textoUso } from "@/lib/formatar";

export default async function CategoriaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const idNumero = Number(id);
  if (!Number.isInteger(idNumero)) notFound();

  const categoria = await buscarCategoria(idNumero);
  if (!categoria) notFound();

  const usada = categoria.qtdLancamentos + categoria.qtdRecorrencias > 0;

  return (
    <>
      <header className="cabecalho">
        <span className="sobretitulo">Categoria</span>
        <h1>{categoria.nome}</h1>
      </header>

      <div className="folha">
        <dl>
          <div className="linha">
            <dt>Tipo</dt>
            <dd>{categoria.tipo === "entrada" ? "Entrada" : "Saída"}</dd>
          </div>
          <div className="linha">
            <dt>Cor</dt>
            <dd className="cor-valor">
              <BolinhaCor cor={categoria.cor_hex} />
              {categoria.cor_hex ?? "—"}
            </dd>
          </div>
          <div className="linha">
            <dt>Usada em</dt>
            <dd>
              {usada ? textoUso(categoria.qtdLancamentos, categoria.qtdRecorrencias) : "Ainda não usada"}
            </dd>
          </div>
        </dl>
      </div>

      <div className="acoes acoes-esquerda">
        <Link href={`/categorias/${categoria.id}/editar`} className="btn">
          Editar
        </Link>
        <Link href="/categorias" className="btn btn-suave">
          Voltar para as categorias
        </Link>
      </div>
    </>
  );
}
