import Link from "next/link";
import { redirect } from "next/navigation";
import Filtro from "@/components/filtro";
import { Lampada, Mais } from "@/components/icones";
import { listarLancamentos } from "@/lib/lancamentos";
import { createClient } from "@/lib/supabase-server";

export default async function LancamentosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const lancamentos = await listarLancamentos(user.id);

  return (
    <>
      <header className="cabecalho cabecalho-acao">
        <div>
          <h1>Seus lançamentos</h1>
          <p className="intro">
            Aqui está tudo o que entrou e saiu. Use a busca e os botões para encontrar o que
            precisa.
          </p>
        </div>
        <Link href="/lancamentos/novo" className="btn">
          <Mais tamanho={20} />
          Novo lançamento
        </Link>
      </header>

      <Filtro lancamentos={lancamentos} />

      <aside className="dica" aria-label="Dica">
        <Lampada tamanho={24} />
        <p>
          <strong>Dica:</strong> o ícone verde com seta para cima é dinheiro que{" "}
          <strong>entrou</strong>. O vermelho com seta para baixo é dinheiro que{" "}
          <strong>saiu</strong>. Clique em Editar para corrigir qualquer valor.
        </p>
      </aside>
    </>
  );
}
