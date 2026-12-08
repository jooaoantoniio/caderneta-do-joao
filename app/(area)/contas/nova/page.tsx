import FormConta from "@/components/form-conta";
import { criarConta } from "../actions";

export default function NovaContaPage() {
  // Data de hoje no fuso de Brasília, no formato AAAA-MM-DD.
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });

  return (
    <>
      <header className="cabecalho">
        <span className="sobretitulo">Contas</span>
        <h1>Nova conta</h1>
      </header>

      <FormConta
        action={criarConta}
        inicial={{ nome: "", tipo: "", saldo_inicial: "0", data_abertura: hoje }}
        textoBotao="Salvar conta"
      />
    </>
  );
}
