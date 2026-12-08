import { Check, Losango, SetaBaixo, SetaCima } from "@/components/icones";
import { formatarValor } from "@/lib/formatar";

type CardNumeroProps = {
  titulo: string;
  valor: number; // em reais
  legenda: string; // ex.: período em dd/mm/aaaa
  tom?: "entrada" | "saida" | "destaque" | "neutro";
};

const icones = {
  entrada: SetaCima,
  saida: SetaBaixo,
  destaque: Check,
  neutro: Losango,
};

export default function CardNumero({ titulo, valor, legenda, tom = "neutro" }: CardNumeroProps) {
  const Icone = icones[tom];

  return (
    <article className={`card-resumo ${tom}`}>
      <p className="card-resumo-titulo">
        <span className="card-icone" aria-hidden="true">
          <Icone tamanho={18} />
        </span>
        {titulo}
      </p>
      <p className="card-valor">{formatarValor(valor)}</p>
      <p className="card-legenda">{legenda}</p>
    </article>
  );
}
