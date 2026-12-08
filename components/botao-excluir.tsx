"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { EstadoForm } from "@/lib/tipos";

type BotaoExcluirProps = {
  action: (anterior: EstadoForm, formData: FormData) => Promise<EstadoForm>;
  confirmacao?: string;
};

function Botao() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-perigo" disabled={pending}>
      {pending ? "Excluindo..." : "Excluir"}
    </button>
  );
}

export default function BotaoExcluir({
  action,
  confirmacao = "Excluir este lançamento? Esta ação não pode ser desfeita.",
}: BotaoExcluirProps) {
  const [estado, formAction] = useActionState(action, { erro: null } as EstadoForm);

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        // Pede confirmação antes de enviar; cancelar não exclui nada.
        if (!window.confirm(confirmacao)) {
          e.preventDefault();
        }
      }}
    >
      {estado.erro && (
        <p className="aviso erro" role="alert">
          {estado.erro}
        </p>
      )}
      <Botao />
    </form>
  );
}
