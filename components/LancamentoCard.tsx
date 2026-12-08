import Link from "next/link";
import { SetaBaixo, SetaCima } from "@/components/icones";
import { formatarData, formatarValor } from "@/lib/formatar";
import type { Lancamento } from "@/lib/tipos";

type LancamentoCardProps = {
  lancamento: Lancamento;
};

export default function LancamentoCard({ lancamento }: LancamentoCardProps) {
  const entrou = lancamento.tipo === "entrada";

  return (
    <li>
      <article className={`lanc ${lancamento.tipo}`}>
        <span className="lanc-icone" aria-hidden="true">
          {entrou ? <SetaCima /> : <SetaBaixo />}
        </span>

        <div className="lanc-corpo">
          <h3 className="lanc-titulo">
            <Link href={`/lancamentos/${lancamento.id}`}>{lancamento.descricao}</Link>
          </h3>
          <p className="lanc-meta">
            <span className="chip">{lancamento.categoria}</span>
            {lancamento.recorrencia && <span className="chip ok">Todo mês</span>}
            <time dateTime={lancamento.data}>{formatarData(lancamento.data)}</time>
          </p>
        </div>

        <p className="lanc-valor">
          <strong>
            {entrou ? "+" : "−"} {formatarValor(lancamento.valor)}
          </strong>
          <small>{entrou ? "Entrou" : "Saiu"}</small>
        </p>

        <Link href={`/lancamentos/${lancamento.id}/editar`} className="btn btn-suave btn-pequeno">
          Editar
        </Link>
      </article>
    </li>
  );
}
