"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { EstadoForm, ValoresConfirmacao } from "@/lib/tipos";

type Estado = EstadoForm<ValoresConfirmacao>;

type BotaoLancarProps = {
  action: (anterior: Estado, formData: FormData) => Promise<Estado>;
  valores: ValoresConfirmacao; // valores previstos, enviados como estão
  texto: string;
};

function Botao({ texto }: { texto: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-pequeno" disabled={pending}>
      {pending ? "Lançando..." : texto}
    </button>
  );
}

// Confirma a recorrência do mês com um clique, usando o valor e a data previstos.
export default function BotaoLancar({ action, valores, texto }: BotaoLancarProps) {
  const [estado, formAction] = useActionState(action, { erro: null } as Estado);

  return (
    <form action={formAction} className="form-inline">
      <input type="hidden" name="descricao" value={valores.descricao} />
      <input type="hidden" name="valor" value={valores.valor} />
      <input type="hidden" name="data" value={valores.data} />
      <input type="hidden" name="conta_id" value={valores.conta_id} />
      <Botao texto={texto} />
      {estado.erro && (
        <p className="aviso erro" role="alert">
          {estado.erro}
        </p>
      )}
    </form>
  );
}
