"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { EstadoForm } from "@/lib/tipos";

type FormMoverCategoriaProps = {
  action: (anterior: EstadoForm, formData: FormData) => Promise<EstadoForm>;
  destinos: { id: number; nome: string }[]; // categorias do mesmo tipo
  uso: string; // ex.: "12 lançamentos e 1 recorrência"
};

function Botao() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-perigo" disabled={pending}>
      {pending ? "Movendo..." : "Mover e excluir"}
    </button>
  );
}

// Exclui uma categoria já usada sem perder histórico: antes, move o que usa ela para outra.
export default function FormMoverCategoria({ action, destinos, uso }: FormMoverCategoriaProps) {
  const [estado, formAction] = useActionState(action, { erro: null } as EstadoForm);

  if (destinos.length === 0) {
    return (
      <p className="aviso erro">
        Esta categoria tem {uso}. Para excluir, crie antes outra categoria do mesmo tipo para
        receber esses lançamentos.
      </p>
    );
  }

  return (
    <form
      action={formAction}
      className="form-inline"
      onSubmit={(e) => {
        if (!window.confirm(`Mover ${uso} e excluir esta categoria? Não dá para desfazer.`)) {
          e.preventDefault();
        }
      }}
    >
      {estado.erro && (
        <p className="aviso erro" role="alert">
          {estado.erro}
        </p>
      )}
      <div className="campo-grupo" style={{ maxWidth: 360 }}>
        <label htmlFor="destino" className="rotulo">
          Mover {uso} para
        </label>
        <select id="destino" name="destino" className="campo" defaultValue="" required>
          <option value="" disabled>
            Escolha...
          </option>
          {destinos.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nome}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Botao />
      </div>
    </form>
  );
}
