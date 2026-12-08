import Link from "next/link";
import { notFound } from "next/navigation";
import BotaoExcluir from "@/components/botao-excluir";
import { formatarData, formatarValor } from "@/lib/formatar";
import { buscarLancamento } from "@/lib/lancamentos";
import { excluirLancamento } from "../actions";

export default async function LancamentoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const idNumero = Number(id);
  if (!Number.isInteger(idNumero) || idNumero <= 0) notFound();
  const lancamento = await buscarLancamento(idNumero);

  if (!lancamento) {
    notFound();
  }

  return (
    <>
      <header className="cabecalho">
        <span className="sobretitulo">Lançamento</span>
        <h1>{lancamento.descricao}</h1>
      </header>

      <div className="folha">
        <dl>
          <div className="linha">
            <dt>Valor</dt>
            <dd>{formatarValor(lancamento.valor)}</dd>
          </div>
          <div className="linha">
            <dt>Categoria</dt>
            <dd>{lancamento.categoria}</dd>
          </div>
          <div className="linha">
            <dt>Tipo</dt>
            <dd>{lancamento.tipo === "entrada" ? "Entrada" : "Saída"}</dd>
          </div>
          <div className="linha">
            <dt>Data</dt>
            <dd>{formatarData(lancamento.data)}</dd>
          </div>
          <div className="linha">
            <dt>Origem</dt>
            <dd>
              {lancamento.recorrencia ? (
                <Link href={`/recorrencias/${lancamento.recorrencia.id}/editar`}>
                  Recorrência: {lancamento.recorrencia.descricao}
                </Link>
              ) : (
                "Lançamento avulso"
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="acoes acoes-esquerda">
        <Link href={`/lancamentos/${lancamento.id}/editar`} className="btn">
          Editar
        </Link>
        <BotaoExcluir action={excluirLancamento.bind(null, lancamento.id)} />
        <Link href="/lancamentos" className="btn btn-suave">
          Voltar para a lista
        </Link>
      </div>
    </>
  );
}
