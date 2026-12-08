"use client";

import { useState } from "react";
import LancamentoCard from "@/components/LancamentoCard";
import type { Lancamento } from "@/lib/tipos";

type FiltroProps = {
  lancamentos: Lancamento[];
};

type FiltroTipo = "todos" | "entrada" | "saida";

const opcoes: { valor: FiltroTipo; rotulo: string }[] = [
  { valor: "todos", rotulo: "Tudo" },
  { valor: "entrada", rotulo: "Entradas" },
  { valor: "saida", rotulo: "Saídas" },
];

export default function Filtro({ lancamentos }: FiltroProps) {
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState<FiltroTipo>("todos");

  const termo = busca.trim().toLowerCase();
  const visiveis = lancamentos.filter(
    (l) =>
      (tipo === "todos" || l.tipo === tipo) &&
      l.descricao.toLowerCase().includes(termo),
  );

  return (
    <>
      <section className="filtros" aria-label="Filtros">
        <div className="campo-grupo filtros-busca">
          <label htmlFor="busca" className="rotulo">
            Buscar pelo nome
          </label>
          <input
            id="busca"
            type="search"
            className="campo"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Ex.: mercado, aluguel, salário"
          />
        </div>

        <div className="campo-grupo" role="group" aria-labelledby="rotulo-mostrar">
          <span id="rotulo-mostrar" className="rotulo">
            Mostrar
          </span>
          <div className="segmentado">
            {opcoes.map((o) => (
              <button
                key={o.valor}
                type="button"
                aria-pressed={tipo === o.valor}
                onClick={() => setTipo(o.valor)}
              >
                {o.rotulo}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="secao" aria-labelledby="titulo-lista">
        <div className="secao-topo">
          <h2 id="titulo-lista">Seus lançamentos</h2>
          <p aria-live="polite">
            {visiveis.length} {visiveis.length === 1 ? "lançamento" : "lançamentos"}
          </p>
        </div>

        {visiveis.length === 0 ? (
          <p className="vazio">
            Nenhum lançamento encontrado. Tente outro nome ou clique em &quot;Tudo&quot;.
          </p>
        ) : (
          <ul className="lista">
            {visiveis.map((lancamento) => (
              <LancamentoCard key={lancamento.id} lancamento={lancamento} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
