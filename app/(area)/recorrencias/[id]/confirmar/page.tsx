import Link from "next/link";
import { notFound } from "next/navigation";
import FormConfirmar from "@/components/form-confirmar";
import { lerMes, nomeDoMes, primeiroDia, ultimoDia } from "@/lib/dashboard";
import { formatarValor } from "@/lib/formatar";
import { listarContas } from "@/lib/opcoes";
import { ativaNoMes, buscarRecorrencia, vencimentoNoMes } from "@/lib/recorrencias";
import { confirmarRecorrencia } from "../../actions";

export default async function ConfirmarRecorrenciaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mes?: string | string[] }>;
}) {
  const [{ id }, { mes: mesBruto }] = await Promise.all([params, searchParams]);
  const idNumero = Number(id);
  if (!Number.isInteger(idNumero)) notFound();
  const mes = lerMes(mesBruto);

  const [recorrencia, contas] = await Promise.all([buscarRecorrencia(idNumero), listarContas()]);
  if (!recorrencia) notFound();

  const voltar = `/recorrencias?mes=${mes}`;

  return (
    <>
      <header className="cabecalho">
        <span className="sobretitulo">Lançar recorrência · {nomeDoMes(mes)}</span>
        <h1>{recorrencia.descricao}</h1>
        <p className="intro">
          {recorrencia.categoria} · {recorrencia.tipo === "entrada" ? "entrada" : "saída"} prevista
          de {formatarValor(recorrencia.valorPrevisto)} todo dia {recorrencia.dia}.
        </p>
      </header>

      {ativaNoMes(recorrencia, mes) ? (
        <FormConfirmar
          action={confirmarRecorrencia.bind(null, idNumero, mes)}
          inicial={{
            descricao: recorrencia.descricao,
            valor: String(recorrencia.valorPrevisto),
            data: vencimentoNoMes(recorrencia, mes),
            conta_id: String(recorrencia.contaId),
          }}
          contas={contas}
          min={primeiroDia(mes)}
          max={ultimoDia(mes)}
          voltarPara={voltar}
        />
      ) : (
        <>
          <p className="vazio">Esta recorrência não vale em {nomeDoMes(mes)}.</p>
          <Link href={voltar} className="btn btn-suave">
            Voltar
          </Link>
        </>
      )}
    </>
  );
}
