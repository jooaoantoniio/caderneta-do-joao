import Link from "next/link";
import AlternarTema from "@/components/alternar-tema";
import { Livro } from "@/components/icones";
import MenuLateral from "@/components/menu-lateral";
import { sair } from "@/app/login/actions";
import { createClient } from "@/lib/supabase-server";

export default async function AreaLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="app">
      <aside className="lateral">
        <Link href="/" className="marca">
          <span className="marca-icone">
            <Livro />
          </span>
          <span className="marca-texto">
            <strong>Caderneta</strong>
            <small>do João</small>
          </span>
        </Link>

        <MenuLateral />

        <div className="lateral-rodape">
          <p className="email-usuario">{user?.email}</p>
          <AlternarTema />
          <form action={sair}>
            <button type="submit" className="btn btn-suave btn-pequeno">
              Sair
            </button>
          </form>
        </div>
      </aside>

      <main className="conteudo">{children}</main>
    </div>
  );
}
