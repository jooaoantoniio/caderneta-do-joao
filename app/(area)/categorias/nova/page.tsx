import FormCategoria from "@/components/form-categoria";
import { criarCategoria } from "../actions";

export default function NovaCategoriaPage() {
  return (
    <>
      <header className="cabecalho">
        <span className="sobretitulo">Categorias</span>
        <h1>Nova categoria</h1>
      </header>

      <FormCategoria
        action={criarCategoria}
        inicial={{ nome: "", tipo: "saida", cor_hex: "#2457D6" }}
        textoBotao="Salvar categoria"
        voltarPara="/categorias"
      />
    </>
  );
}
