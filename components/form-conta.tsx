"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Lampada } from "@/components/icones";
import { TIPOS_CONTA } from "@/lib/formatar";
import type { EstadoForm, ValoresConta } from "@/lib/tipos";

type Estado = EstadoForm<ValoresConta>;

type FormContaProps = {
  action: (anterior: Estado, formData: FormData) => Promise<Estado>;
  inicial: ValoresConta;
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

export default function FormConta({ action, inicial, textoBotao }: FormContaProps) {
  const [estado, formAction] = useActionState(action, { erro: null } as Estado);
  // Depois de um erro, mantém o que a pessoa já tinha digitado.
  const v = estado.valores ?? inicial;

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
              Qual conta?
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
                maxLength={120}
                placeholder="Ex.: Conta corrente Nubank"
                required
              />
              <small className="ajuda-campo">Cada conta sua precisa ter um nome diferente.</small>
            </div>
            <div className="campo-grupo" style={{ maxWidth: 320 }}>
              <label htmlFor="tipo" className="rotulo">
                Tipo
              </label>
              <select id="tipo" name="tipo" className="campo" defaultValue={v.tipo} required>
                <option value="" disabled>
                  Escolha...
                </option>
                {TIPOS_CONTA.map((t) => (
                  <option key={t.valor} value={t.valor}>
                    {t.nome}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>

          <fieldset className="passo">
            <legend>
              <span className="passo-numero" aria-hidden="true">
                2
              </span>
              Com quanto começou?
            </legend>
            <div className="grade-form">
              <div className="campo-grupo">
                <label htmlFor="saldo_inicial" className="rotulo">
                  Saldo inicial (R$)
                </label>
                <input
                  id="saldo_inicial"
                  name="saldo_inicial"
                  className="campo"
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  defaultValue={v.saldo_inicial}
                  placeholder="0,00"
                  required
                />
                <small className="ajuda-campo">Se a conta começou vazia, escreva 0.</small>
              </div>
              <div className="campo-grupo">
                <label htmlFor="data_abertura" className="rotulo">
                  Desde quando
                </label>
                <input
                  id="data_abertura"
                  name="data_abertura"
                  className="campo"
                  type="date"
                  defaultValue={v.data_abertura}
                  required
                />
                <small className="ajuda-campo">O dia em que esse saldo valia.</small>
              </div>
            </div>
          </fieldset>
        </div>

        <div className="acoes-form">
          <BotaoEnviar texto={textoBotao} />
          <Link href="/contas" className="btn btn-suave">
            Cancelar
          </Link>
        </div>
      </form>

      <aside className="dica ajuda" aria-label="Ajuda">
        <p>
          <strong style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "1.1rem" }}>
            <Lampada tamanho={24} />
            Como funciona o saldo
          </strong>
        </p>
        <ul>
          <li>Você só informa quanto a conta tinha no começo.</li>
          <li>Depois o saldo se atualiza sozinho: soma o que entrou e tira o que saiu.</li>
          <li>Errou um lançamento? Corrija o lançamento e o saldo acompanha.</li>
        </ul>
      </aside>
    </div>
  );
}
