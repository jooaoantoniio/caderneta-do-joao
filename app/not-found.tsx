import Link from "next/link";

export default function NotFound() {
  return (
    <main className="capa">
      <div className="capa-folha">
        <span className="sobretitulo">Erro 404</span>
        <h1>Página não encontrada</h1>
        <p>Esta página não existe ou foi arrancada da caderneta.</p>
        <Link href="/" className="btn">
          Voltar ao início
        </Link>
      </div>
    </main>
  );
}
