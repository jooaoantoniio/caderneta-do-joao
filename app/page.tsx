import Link from "next/link";
import AlternarTema from "@/components/alternar-tema";
import { Livro } from "@/components/icones";

export default function Home() {
  return (
    <main className="capa">
      <div className="tema-canto">
        <AlternarTema />
      </div>

      <div className="capa-folha">
        <div className="marca">
          <span className="marca-icone">
            <Livro />
          </span>
        </div>
        <span className="sobretitulo">Controle financeiro</span>
        <h1>Caderneta do João</h1>
        <p>Anote o que entra e o que sai, e veja de relance quanto sobrou no mês.</p>
        <div className="acoes">
          <Link href="/lancamentos" className="btn">
            Abrir caderneta
          </Link>
          <Link href="/login" className="btn btn-suave">
            Entrar
          </Link>
        </div>
      </div>
    </main>
  );
}
