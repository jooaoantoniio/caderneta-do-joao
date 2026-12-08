import Link from "next/link";
import { redirect } from "next/navigation";
import CardNumero from "@/components/card-numero";
import { Carteira, Mais } from "@/components/icones";
import { listarContasComSaldo } from "@/lib/contas";
import { formatarData, formatarValor, nomeTipoConta } from "@/lib/formatar";
import { createClient } from "@/lib/supabase-server";
import type { ContaComSaldo } from "@/lib/tipos";

function LinhaConta({ conta }: { conta: ContaComSaldo }) {
  const negativo = conta.saldo < 0;

  return (
    <li>
      <article className={`lanc ${negativo ? "saida" : "entrada"}`}>
        <span className="lanc-icone" aria-hidden="true">
          <Carteira />
        </span>

        <div className="lanc-corpo">
          <h3 className="lanc-titulo">
            <Link href={`/contas/${conta.id}/editar`}>{conta.nome}</Link>
          </h3>
          <p className="lanc-meta">
            <span className="chip">{nomeTipoConta(conta.tipo)}</span>
            <span>
              Começou com {formatarValor(conta.saldoInicial)} em{" "}
              <time dateTime={conta.dataAbertura}>{formatarData(conta.dataAbertura)}</time>
            </span>
          </p>
          <p className="lanc-meta">
            <span>+ {formatarValor(conta.entradas)} entrou</span>
            <span aria-hidden="true">·</span>
            <span>− {formatarValor(conta.saidas)} saiu</span>
            <span aria-hidden="true">·</span>
            <span>
              {conta.qtdLancamentos} {conta.qtdLancamentos === 1 ? "lançamento" : "lançamentos"}
            </span>
          </p>
        </div>

        <p className="lanc-valor">
          <strong>{formatarValor(conta.saldo)}</strong>
          <small>{negativo ? "No negativo" : "Saldo atual"}</small>
        </p>

        <Link href={`/contas/${conta.id}/editar`} className="btn btn-suave btn-pequeno">
          Editar
        </Link>
      </article>
    </li>
  );
}

export default async function ContasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const contas = await listarContasComSaldo(user.id);
  // Soma em centavos para não acumular erro de ponto flutuante.
  const total = contas.reduce((soma, c) => soma + Math.round(c.saldo * 100), 0) / 100;
  const noNegativo = contas.filter((c) => c.saldo < 0).length;

  return (
    <>
      <header className="cabecalho cabecalho-acao">
        <div>
          <h1>Suas contas</h1>
          <p className="intro">
            O saldo de cada conta é calculado sozinho: saldo inicial + o que entrou − o que saiu.
          </p>
        </div>
        <Link href="/contas/nova" className="btn">
          <Mais tamanho={20} />
          Nova conta
        </Link>
      </header>

      {contas.length === 0 ? (
        <p className="vazio">Nenhuma conta ainda. Cadastre a primeira para começar a anotar.</p>
      ) : (
        <>
          <section className="secao" aria-label="Resumo das contas">
            <div className="grade-cards">
              <CardNumero
                titulo="Saldo total"
                valor={total}
                legenda={`Somando ${contas.length} ${contas.length === 1 ? "conta" : "contas"}`}
                tom="destaque"
              />
              {noNegativo > 0 && (
                <CardNumero
                  titulo="No negativo"
                  valor={contas
                    .filter((c) => c.saldo < 0)
                    .reduce((soma, c) => soma + Math.round(c.saldo * 100), 0) / 100}
                  legenda={`${noNegativo} ${noNegativo === 1 ? "conta" : "contas"} abaixo de zero`}
                  tom="saida"
                />
              )}
            </div>
          </section>

          <ul className="lista">
            {contas.map((conta) => (
              <LinhaConta key={conta.id} conta={conta} />
            ))}
          </ul>
        </>
      )}
    </>
  );
}
