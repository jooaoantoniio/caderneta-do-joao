import { redirect } from "next/navigation";
import CardNumero from "@/components/card-numero";
import GraficoSaidas from "@/components/grafico-saidas";
import { Lampada } from "@/components/icones";
import {
  buscarLinhas,
  lerMes,
  maiorGasto,
  nomeDoMes,
  primeiroDia,
  saidasPorMes,
  topCategorias,
  totaisDoMes,
  ultimoDia,
} from "@/lib/dashboard";
import { formatarData, formatarValor } from "@/lib/formatar";
import { createClient } from "@/lib/supabase-server";

export default async function DashboardPage({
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

  // Uma única consulta: do início da janela do gráfico até o fim do mês escolhido.
  const linhas = await buscarLinhas(user.id, mes);
  const doMes = linhas.filter((l) => l.data_lancamento.startsWith(mes));

  const periodo = `De ${formatarData(primeiroDia(mes))} a ${formatarData(ultimoDia(mes))}`;
  const totais = totaisDoMes(doMes);
  const categorias = topCategorias(doMes);
  const maior = maiorGasto(doMes);
  const evolucao = saidasPorMes(linhas, mes);
  const temSaidas = evolucao.some((p) => p.total > 0);

  return (
    <>
      <header className="cabecalho cabecalho-acao">
        <div>
          <h1>Resumo do mês</h1>
          <p className="intro">
            Veja de relance quanto dinheiro entrou, quanto saiu e quanto sobrou.
          </p>
        </div>

        {/* Formulário GET: o período vai para a URL e é lido no servidor */}
        <form method="get" className="seletor-mes">
          <div className="campo-grupo">
            <label htmlFor="mes" className="rotulo">
              Escolha o mês
            </label>
            <input id="mes" className="campo" type="month" name="mes" defaultValue={mes} required />
          </div>
          <button type="submit" className="btn">
            Ver
          </button>
        </form>
      </header>

      {doMes.length === 0 ? (
        <p className="vazio">Nenhum lançamento em {nomeDoMes(mes)}. Escolha outro mês.</p>
      ) : (
        <>
          <section className="secao" aria-labelledby="titulo-resumo">
            <h2 id="titulo-resumo" style={{ textTransform: "capitalize" }}>
              {nomeDoMes(mes)}
            </h2>
            <div className="grade-cards">
              <CardNumero titulo="Quanto entrou" valor={totais.entradas} legenda={periodo} tom="entrada" />
              <CardNumero titulo="Quanto saiu" valor={totais.saidas} legenda={periodo} tom="saida" />
              <CardNumero
                titulo="Quanto sobrou"
                valor={totais.resultado}
                legenda="Entrou menos o que saiu"
                tom={totais.resultado >= 0 ? "destaque" : "saida"}
              />
              {maior && (
                <CardNumero
                  titulo="Maior gasto do mês"
                  valor={maior.valor}
                  legenda={`${maior.descricao}, em ${formatarData(maior.data)}`}
                  tom="neutro"
                />
              )}
            </div>
          </section>

          <div className="paineis">
            <section className="painel" aria-labelledby="titulo-categorias">
              <div>
                <h2 id="titulo-categorias">Onde mais gastou</h2>
                <p className="painel-intro">As categorias que mais pesaram nas saídas deste mês.</p>
              </div>

              {categorias.length === 0 ? (
                <p className="vazio">Nenhuma saída neste mês.</p>
              ) : (
                <ol className="ranking">
                  {categorias.map((c, i) => {
                    const percentual =
                      totais.saidas > 0 ? Math.round((c.total / totais.saidas) * 100) : 0;
                    return (
                      <li key={c.nome}>
                        <div className="ranking-topo">
                          <p className="ranking-nome">
                            <span className="posicao">{i + 1}</span>
                            {c.nome}
                          </p>
                          <p className="ranking-valor">
                            <strong>{formatarValor(c.total)}</strong> <span>({percentual}%)</span>
                          </p>
                        </div>
                        <div className="barra-trilho" aria-hidden="true">
                          <div className="barra-preenchida" style={{ width: `${percentual}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            {temSaidas && (
              <section className="painel" aria-labelledby="titulo-evolucao">
                <div>
                  <h2 id="titulo-evolucao">Saídas mês a mês</h2>
                  <p className="painel-intro">Compare quanto você gastou nos últimos 6 meses.</p>
                </div>
                <GraficoSaidas dados={evolucao} mesAtual={mes} />
              </section>
            )}
          </div>

          <aside className="dica" aria-label="Como ler">
            <Lampada tamanho={24} />
            <p>
              <strong>Como ler:</strong> &quot;Quanto sobrou&quot; é o que entrou menos o que saiu.
              Se o card ficar vermelho, você gastou mais do que recebeu naquele mês.
            </p>
          </aside>
        </>
      )}
    </>
  );
}
