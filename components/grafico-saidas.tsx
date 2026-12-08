"use client";

import { useState } from "react";
import { formatarValor } from "@/lib/formatar";
import type { PontoMensal } from "@/lib/tipos";

type GraficoSaidasProps = {
  dados: PontoMensal[];
  mesAtual: string; // AAAA-MM do mês escolhido, destacado no gráfico
};

const curto = (valor: number) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export default function GraficoSaidas({ dados, mesAtual }: GraficoSaidasProps) {
  // Passar o mouse ou focar uma barra a realça (o valor exato vai no aria-label).
  const [realcado, setRealcado] = useState<string | null>(null);
  const maior = Math.max(...dados.map((d) => d.total), 0);

  return (
    <figure className="grafico">
      <div className="grafico-barras" role="group" aria-label="Saídas mês a mês">
        {dados.map((d) => {
          const altura = maior > 0 ? (d.total / maior) * 100 : 0;
          const classes = [
            "grafico-coluna",
            d.mes === mesAtual ? "atual" : "",
            d.mes === realcado ? "ativa" : "",
          ].join(" ");

          return (
            <button
              key={d.mes}
              type="button"
              className={classes}
              onMouseEnter={() => setRealcado(d.mes)}
              onMouseLeave={() => setRealcado(null)}
              onFocus={() => setRealcado(d.mes)}
              onBlur={() => setRealcado(null)}
              aria-label={`${d.rotulo}: ${formatarValor(d.total)}`}
            >
              <span className="grafico-valor">{curto(d.total)}</span>
              <span className="grafico-barra" style={{ height: `${altura * 0.8}%` }} />
            </button>
          );
        })}
      </div>

      <div className="grafico-rotulos" aria-hidden="true">
        {dados.map((d) => (
          <span key={d.mes}>{d.rotulo}</span>
        ))}
      </div>

      <figcaption>A barra azul-escura é o mês que você está vendo.</figcaption>
    </figure>
  );
}
