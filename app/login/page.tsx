import Link from "next/link";
import AlternarTema from "@/components/alternar-tema";
import { createClient } from "@/lib/supabase-server";
import { cadastrar, entrar, sair } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; mensagem?: string }>;
}) {
  const { erro, mensagem } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="capa">
      <div className="tema-canto">
        <AlternarTema />
      </div>

      <div className="capa-folha">
        <span className="sobretitulo">Caderneta do João</span>
        <h1>{user ? "Você está dentro" : "Entrar na caderneta"}</h1>
        <p>
          {user
            ? `Logado como ${user.email}.`
            : "Use seu e-mail e senha, ou crie uma conta nova clicando em Cadastrar."}
        </p>

        {erro && (
          <p className="aviso erro" role="alert">
            {erro}
          </p>
        )}
        {mensagem && <p className="aviso ok">{mensagem}</p>}

        {user ? (
          <div className="acoes">
            <Link href="/lancamentos" className="btn">
              Ir para os lançamentos
            </Link>
            <form action={sair}>
              <button type="submit" className="btn btn-suave">
                Sair
              </button>
            </form>
          </div>
        ) : (
          <form className="formulario">
            <div className="campo-grupo">
              <label htmlFor="email" className="rotulo">
                E-mail
              </label>
              <input id="email" className="campo" name="email" type="email" required />
            </div>
            <div className="campo-grupo">
              <label htmlFor="senha" className="rotulo">
                Senha
              </label>
              <input id="senha" className="campo" name="senha" type="password" minLength={8} maxLength={72} required />
              <small className="ajuda-campo">Pelo menos 8 caracteres.</small>
            </div>
            <div className="acoes">
              <button type="submit" className="btn" formAction={entrar}>
                Entrar
              </button>
              <button type="submit" className="btn btn-suave" formAction={cadastrar}>
                Cadastrar
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
