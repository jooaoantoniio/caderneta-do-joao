"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Lampada } from "@/components/icones";
import type { EstadoForm, ValoresCategoria } from "@/lib/tipos";

type Estado = EstadoForm<ValoresCategoria>;

type FormCategoriaProps = {
  action: (anterior: Estado, formData: FormData) => Promise<Estado>;
  inicial: ValoresCategoria;
  textoBotao: string;
  voltarPara: string;
  // Categoria já usada: o tipo não pode mudar (os lançamentos ficariam com o tipo errado).
  tipoTravado?: boolean;
};

function BotaoEnviar({ texto }: { texto: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn" disabled={pending}>
      {pending ? "Salvando..." : texto}
    </button>
  );
}

export default function FormCategoria({
  action,
  inicial,
  textoBotao,
  voltarPara,
  tipoTravado = false,
}: FormCategoriaProps) {
  const [estado, formAction] = useActionState(action, { erro: null } as Estado);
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
              Como se chama?
            </legend>
            <div className="campo-grupo">
              <label htmlFor="nome" className="rotulo">
                Nome
              </label>
              <input
                id="nome"
                name="nome"
                className="campo"
                defaultValue={v.nome}
                maxLength={80}
                placeholder="Ex.: Mercado"
                required
              />
              <small className="ajuda-campo">
                Não pode repetir: &quot;Lazer&quot; e &quot;lazer&quot; contam como o mesmo nome.
              </small>
            </div>
          </fieldset>

          <fieldset className="passo" disabled={tipoTravado}>
            <legend>
              <span className="passo-numero" aria-hidden="true">
                2
              </span>
              É para dinheiro que entra ou que sai?
            </legend>
            <div className="opcoes-tipo">
              <label className="opcao-tipo opcao-saida">
                <input type="radio" name="tipo" value="saida" defaultChecked={tipoAtual === "saida"} />
                <span>
                  <strong>Saída</strong>
                  <small>Mercado, aluguel, escola</small>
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
                  <strong>Entrada</strong>
                  <small>Salário, freelas, reembolsos</small>
                </span>
              </label>
            </div>
            {tipoTravado && (
              <small className="ajuda-campo">
                Esta categoria já foi usada, então o tipo não pode mudar.
              </small>
            )}
          </fieldset>
          {/* Campo desabilitado não é enviado: manda o tipo atual escondido. */}
          {tipoTravado && <input type="hidden" name="tipo" value={tipoAtual} />}

          <fieldset className="passo">
            <legend>
              <span className="passo-numero" aria-hidden="true">
                3
              </span>
              Qual cor?
            </legend>
            <div className="campo-grupo">
              <label htmlFor="cor_hex" className="rotulo">
                Cor
              </label>
              <input
                id="cor_hex"
                name="cor_hex"
                className="campo campo-cor"
                type="color"
                defaultValue={v.cor_hex}
                required
              />
              <small className="ajuda-campo">Ajuda a achar a categoria de relance nas listas.</small>
            </div>
          </fieldset>
        </div>

        <div className="acoes-form">
          <BotaoEnviar texto={textoBotao} />
          <Link href={voltarPara} className="btn btn-suave">
            Cancelar
          </Link>
        </div>
      </form>

      <aside className="dica ajuda" aria-label="Ajuda">
        <p>
          <strong style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "1.1rem" }}>
            <Lampada tamanho={24} />
            Dicas
          </strong>
        </p>
        <ul>
          <li>Use poucas categorias, com nomes que você reconheça: de 12 a 18 costuma bastar.</li>
          <li>Tem duas parecidas? Exclua uma e mova os lançamentos para a outra.</li>
        </ul>
      </aside>
    </div>
  );
}
