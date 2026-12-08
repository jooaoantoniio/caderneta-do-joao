"use client";

import Link from "next/link";

// Tela de erro das páginas internas (aparece dentro do layout, com o menu lateral).
// Em produção o Next esconde a mensagem original; em desenvolvimento ela aparece e,
// quando falta um script SQL, diz qual rodar (ver lib/erros.ts).
export default function ErroArea({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const orientacao = error.message.includes("Rode o script") ? error.message : null;

  return (
    <>
      <header className="cabecalho">
        <span className="sobretitulo">Algo deu errado</span>
        <h1>Não foi possível carregar esta página</h1>
      </header>

      <p className="aviso erro" role="alert">
        {orientacao ?? "Tente de novo em instantes. Se continuar, volte para os lançamentos."}
      </p>

      <div className="acoes acoes-esquerda">
        <button type="button" className="btn" onClick={reset}>
          Tentar de novo
        </button>
        <Link href="/lancamentos" className="btn btn-suave">
          Ir para os lançamentos
        </Link>
      </div>
    </>
  );
}
