import Link from "next/link";
import { redirect } from "next/navigation";
import BotaoLancar from "@/components/botao-lancar";
import CardNumero from "@/components/card-numero";
import { Mais, Repetir } from "@/components/icones";
import { lerMes, nomeDoMes, primeiroDia } from "@/lib/dashboard";
import { formatarData, formatarValor } from "@/lib/formatar";
import { ativaNoMes, listarRecorrencias, recorrenciasDoMes } from "@/lib/recorrencias";
import { createClient } from "@/lib/supabase-server";
import type { Recorrencia, RecorrenciaDoMes } from "@/lib/tipos";
import { confirmarRecorrencia } from "./actions";

const somar = (valores: number[]) =>
  valores.reduce((soma, v) => soma + Math.round(v * 100), 0) / 100;

function ItemDoMes({ item, mes }: { item: RecorrenciaDoMes; mes: string }) {
  const { recorrencia: r, vencimento, lancamento } = item;
  const entrou = r.tipo === "entrada";

  return (
    <li>
      <article className={`lanc ${r.tipo}${lancamento ? " lancada" : ""}`}>
        <span className="lanc-icone" aria-hidden="true">
          <Repetir />
        </span>

        <div className="lanc-corpo">
          <h3 className="lanc-titulo">{r.descricao}</h3>
          <p className="lanc-meta">
            {lancamento ? (
              <span className="chip ok">Lançada em {formatarData(lancamento.data)}</span>
            ) : (
              <span className="chip pendente">Pendente · vence {formatarData(vencimento)}</span>
            )}
            <span className="chip">{r.categoria}</span>
            <span>{r.conta}</span>
          </p>
        </div>

        <p className="lanc-valor">
          <strong>
            {entrou ? "+" : "−"} {formatarValor(lancamento ? lancamento.valor : r.valorPrevisto)}
          </strong>
          <small>{lancamento ? (entrou ? "Entrou" : "Saiu") : "Previsto"}</small>
        </p>

        <div className="lanc-acoes">
          {lancamento ? (
            <Link href={`/lancamentos/${lancamento.id}`} className="btn btn-suave btn-pequeno">
              Ver lançamento
            </Link>
          ) : (
            <>
              <BotaoLancar
                action={confirmarRecorrencia.bind(null, r.id, mes)}
                texto="Lançar"
                valores={{
                  descricao: r.descricao,
                  valor: String(r.valorPrevisto),
                  data: vencimento,
                  conta_id: String(r.contaId),
                }}
              />
              <Link
                href={`/recorrencias/${r.id}/confirmar?mes=${mes}`}
                className="btn btn-suave btn-pequeno"
              >
                Ajustar e lançar
              </Link>
            </>
          )}
        </div>
      </article>
    </li>
  );
}

function situacao(r: Recorrencia, mes: string): { texto: string; classe: string } {
  if (ativaNoMes(r, mes)) return { texto: "Ativa", classe: "ok" };
  if (r.dataFim !== null && r.dataFim < primeiroDia(mes)) {
    return { texto: `Terminou em ${formatarData(r.dataFim)}`, classe: "encerrada" };
  }
  return { texto: `Começa em ${formatarData(r.dataInicio)}`, classe: "pendente" };
}

export default async function RecorrenciasPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string | string[] }>;
}) {
  const { mes: mesBruto } = await searchParams;
  const mes = lerMes(mesBruto);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const todas = await listarRecorrencias(user.id);
  const doMes = await recorrenciasDoMes(user.id, mes, todas);
  const pendentes = doMes.filter((i) => !i.lancamento);
  const saidasPendentes = somar(
    pendentes.filter((i) => i.recorrencia.tipo === "saida").map((i) => i.recorrencia.valorPrevisto),
  );

  return (
    <>
      <header className="cabecalho cabecalho-acao">
        <div>
          <h1>Recorrências</h1>
          <p className="intro">
            O que se repete todo mês. Nada é lançado sozinho: confirme cada um quando acontecer.
          </p>
        </div>
        <div className="lanc-acoes">
          <form method="get" className="seletor-mes">
            <div className="campo-grupo">
              <label htmlFor="mes" className="rotulo">
                Mês
              </label>
              <input id="mes" className="campo" type="month" name="mes" defaultValue={mes} required />
            </div>
            <button type="submit" className="btn btn-suave">
              Ver
            </button>
          </form>
          <Link href="/recorrencias/nova" className="btn">
            <Mais tamanho={20} />
            Nova recorrência
          </Link>
        </div>
      </header>

      {todas.length === 0 ? (
        <p className="vazio">
          Nenhuma recorrência ainda. Cadastre o aluguel, a luz ou o salário para não esquecer.
        </p>
      ) : (
        <>
          <section className="secao" aria-labelledby="titulo-mes">
            <div className="secao-topo">
              <h2 id="titulo-mes">Em {nomeDoMes(mes)}</h2>
              <p>
                {doMes.length - pendentes.length} de {doMes.length} lançadas
              </p>
            </div>

            {doMes.length === 0 ? (
              <p className="vazio">Nenhuma recorrência vale em {nomeDoMes(mes)}.</p>
            ) : (
              <>
                {saidasPendentes > 0 && (
                  <div className="grade-cards">
                    <CardNumero
                      titulo="Saídas a lançar"
                      valor={saidasPendentes}
                      legenda={`${pendentes.length} ${pendentes.length === 1 ? "recorrência pendente" : "recorrências pendentes"} em ${nomeDoMes(mes)}`}
                      tom="saida"
                    />
                  </div>
                )}
                <ul className="lista">
                  {doMes.map((item) => (
                    <ItemDoMes key={item.recorrencia.id} item={item} mes={mes} />
                  ))}
                </ul>
              </>
            )}
          </section>

          <section className="secao" aria-labelledby="titulo-todas">
            <div className="secao-topo">
              <h2 id="titulo-todas">Todas as recorrências</h2>
              <p>{todas.length} cadastradas</p>
            </div>
            <ul className="lista">
              {todas.map((r) => {
                const s = situacao(r, mes);
                return (
                  <li key={r.id}>
                    <article className={`lanc ${r.tipo}`}>
                      <div className="lanc-corpo">
                        <h3 className="lanc-titulo">
                          <Link href={`/recorrencias/${r.id}/editar`}>{r.descricao}</Link>
                        </h3>
                        <p className="lanc-meta">
                          <span className={`chip ${s.classe}`}>{s.texto}</span>
                          <span>Todo dia {r.dia}</span>
                          <span className="chip">{r.categoria}</span>
                          <span>{r.conta}</span>
                        </p>
                      </div>
                      <p className="lanc-valor">
                        <strong>{formatarValor(r.valorPrevisto)}</strong>
                        <small>{r.tipo === "entrada" ? "Entrada prevista" : "Saída prevista"}</small>
                      </p>
                      <Link
                        href={`/recorrencias/${r.id}/editar`}
                        className="btn btn-suave btn-pequeno"
                      >
                        Editar
                      </Link>
                    </article>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
