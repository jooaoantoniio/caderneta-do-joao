"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Lampada } from "@/components/icones";
import type { Categoria, Conta, EstadoForm, ValoresForm } from "@/lib/tipos";

type FormLancamentoProps = {
  action: (anterior: EstadoForm, formData: FormData) => Promise<EstadoForm>;
  inicial: ValoresForm;
  contas: Conta[];
  categorias: Categoria[];
  textoBotao: string;
};

function BotaoEnviar({ texto }: { texto: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn" disabled={pending}>
      {pending ? "Salvando..." : texto}
    </button>
  );
}

export default function FormLancamento({
  action,
  inicial,
  contas,
  categorias,
  textoBotao,
}: FormLancamentoProps) {
  const [estado, formAction] = useActionState(action, { erro: null } as EstadoForm);
  // Depois de um erro, mantém o que a pessoa já tinha digitado.
  const v = estado.valores ?? inicial;
  const tipoAtual = v.tipo === "entrada" ? "entrada" : "saida";

  return (
    <div className="form-layout">
      <form action={formAction} className="form-lancamento">
        {estado.erro && (
          <p className="aviso erro" role="alert">
            {estado.erro}
          </p>
        )}

        {/* A key refaz os campos com os valores devolvidos pela action */}
        <div
          style={{ display: "flex", flexDirection: "column", gap: 20 }}
          key={estado.valores ? JSON.stringify(estado.valores) : "inicial"}
        >
          <fieldset className="passo">
            <legend>
              <span className="passo-numero" aria-hidden="true">
                1
              </span>
              O que foi?
            </legend>
            <div className="campo-grupo">
              <label htmlFor="descricao" className="rotulo">
                Descrição
              </label>
              <input
                id="descricao"
                name="descricao"
                className="campo"
                defaultValue={v.descricao}
                maxLength={200}
                placeholder="Ex.: mercado do mês"
                required
              />
              <small className="ajuda-campo">Um nome curto para você lembrar depois.</small>
            </div>
            <div className="campo-grupo" style={{ maxWidth: 260 }}>
              <label htmlFor="valor" className="rotulo">
                Valor (R$)
              </label>
              <input
                id="valor"
                name="valor"
                className="campo"
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                defaultValue={v.valor}
                placeholder="0,00"
                required
              />
              <small className="ajuda-campo">Sempre um número maior que zero.</small>
            </div>
          </fieldset>

          <fieldset className="passo">
            <legend>
              <span className="passo-numero" aria-hidden="true">
                2
              </span>
              Entrou ou saiu?
            </legend>
            <div className="opcoes-tipo">
              <label className="opcao-tipo opcao-saida">
                <input type="radio" name="tipo" value="saida" defaultChecked={tipoAtual === "saida"} />
                <span>
                  <strong>Saiu</strong>
                  <small>Uma conta, compra ou gasto</small>
                </span>
              </label>
              <label className="opcao-tipo opcao-entrada">
                <input
                  type="radio"
                  name="tipo"
                  value="entrada"
                  defaultChecked={tipoAtual === "entrada"}
                />
                <span>
                  <strong>Entrou</strong>
                  <small>Salário, freela ou presente</small>
                </span>
              </label>
            </div>
          </fieldset>

          <fieldset className="passo">
            <legend>
              <span className="passo-numero" aria-hidden="true">
                3
              </span>
              Quando e onde?
            </legend>
            <div className="grade-form">
              <div className="campo-grupo">
                <label htmlFor="data" className="rotulo">
                  Data
                </label>
                <input id="data" name="data" className="campo" type="date" defaultValue={v.data} required />
              </div>
              <div className="campo-grupo">
                <label htmlFor="conta_id" className="rotulo">
                  Conta
                </label>
                <select id="conta_id" name="conta_id" className="campo" defaultValue={v.conta_id} required>
                  <option value="" disabled>
                    Escolha...
                  </option>
                  {contas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="campo-grupo">
              <label htmlFor="categoria_id" className="rotulo">
                Categoria
              </label>
              <select
                id="categoria_id"
                name="categoria_id"
                className="campo"
                defaultValue={v.categoria_id}
                required
              >
                <option value="" disabled>
                  Escolha...
                </option>
                <optgroup label="Saídas">
                  {categorias
                    .filter((c) => c.tipo === "saida")
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Entradas">
                  {categorias
                    .filter((c) => c.tipo === "entrada")
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                </optgroup>
              </select>
              <small className="ajuda-campo">
                A categoria precisa combinar com o passo 2: gastos em categorias de saída.
              </small>
            </div>
          </fieldset>
        </div>

        <div className="acoes-form">
          <BotaoEnviar texto={textoBotao} />
          <Link href="/lancamentos" className="btn btn-suave">
            Cancelar
          </Link>
        </div>
      </form>

      <aside className="dica ajuda" aria-label="Ajuda">
        <p>
          <strong style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "1.1rem" }}>
            <Lampada tamanho={24} />
            Como preencher
          </strong>
        </p>
        <ul>
          <li>Use um nome que você reconheça daqui a alguns meses.</li>
          <li>Escreva o valor só com números. Ex.: 341,43.</li>
          <li>Se esqueceu de anotar na hora, escolha a data certa.</li>
          <li>Errou? Depois é só clicar em Editar na lista.</li>
        </ul>
      </aside>
    </div>
  );
}
