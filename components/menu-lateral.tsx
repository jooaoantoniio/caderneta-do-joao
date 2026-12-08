"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Carteira, Etiqueta, Grafico, Lista, Repetir } from "@/components/icones";

const itens = [
  { href: "/lancamentos", titulo: "Lançamentos", dica: "O que entrou e saiu", Icone: Lista },
  { href: "/dashboard", titulo: "Resumo do mês", dica: "Quanto sobrou", Icone: Grafico },
  { href: "/contas", titulo: "Contas", dica: "Quanto tem em cada uma", Icone: Carteira },
  { href: "/recorrencias", titulo: "Recorrências", dica: "O que se repete todo mês", Icone: Repetir },
  { href: "/categorias", titulo: "Categorias", dica: "Seus grupos de gastos", Icone: Etiqueta },
];

export default function MenuLateral() {
  const caminho = usePathname();

  return (
    <nav aria-label="Menu principal">
      <ul className="menu-lateral">
        {itens.map(({ href, titulo, dica, Icone }) => (
          <li key={href}>
            <Link
              href={href}
              className="menu-item"
              aria-current={caminho.startsWith(href) ? "page" : undefined}
            >
              <Icone />
              <span className="menu-item-texto">
                <strong>{titulo}</strong>
                <small>{dica}</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
