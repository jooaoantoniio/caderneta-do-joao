"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { Conta, EstadoForm, ValoresConfirmacao } from "@/lib/tipos";

type Estado = EstadoForm<ValoresConfirmacao>;

type FormConfirmarProps = {
  action: (anterior: Estado, formData: FormData) => Promise<Estado>;
  inicial: ValoresConfirmacao;
  contas: Conta[];
  // Primeiro e último dia do mês: a data precisa ficar dentro dele.
  min: string;
  max: string;
  voltarPara: string;
};

function BotaoEnviar() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn" disabled={pending}>
      {pending ? "Lançando..." : "Confirmar e lançar"}
    </button>
  );
}

export default function FormConfirmar({
  action,
  inicial,
  contas,
  min,
  max,
  voltarPara,
}: FormConfirmarProps) {
  const [estado, formAction] = useActionState(action, { erro: null } as Estado);
  const v = estado.valores ?? inicial;

  return (
    <form action={formAction} className="form-lancamento">
      {estado.erro && (
        <p className="aviso erro" role="alert">
          {estado.erro}
        </p>
      )}

      <fieldset
        className="passo"
        key={estado.valores ? JSON.stringify(estado.valores) : "inicial"}
      >
        <legend>Confira antes de lançar</legend>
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
            required
          />
        </div>
        <div className="grade-form">
          <div className="campo-grupo">
            <label htmlFor="valor" className="rotulo">
              Valor deste mês (R$)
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
              required
            />
            <small className="ajuda-campo">A conta de luz veio diferente? Corrija aqui.</small>
          </div>
          <div className="campo-grupo">
            <label htmlFor="data" className="rotulo">
              Data
            </label>
            <input
              id="data"
              name="data"
              className="campo"
              type="date"
              min={min}
              max={max}
              defaultValue={v.data}
              required
            />
          </div>
        </div>
        <div className="campo-grupo">
          <label htmlFor="conta_id" className="rotulo">
            Conta
          </label>
          <select id="conta_id" name="conta_id" className="campo" defaultValue={v.conta_id} required>
            {contas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
      </fieldset>

      <div className="acoes-form">
        <BotaoEnviar />
        <Link href={voltarPara} className="btn btn-suave">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
