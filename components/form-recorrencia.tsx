"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Lampada } from "@/components/icones";
import type { Categoria, Conta, EstadoForm, ValoresRecorrencia } from "@/lib/tipos";

type Estado = EstadoForm<ValoresRecorrencia>;

type FormRecorrenciaProps = {
  action: (anterior: Estado, formData: FormData) => Promise<Estado>;
  inicial: ValoresRecorrencia;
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

export default function FormRecorrencia({
  action,
  inicial,
  contas,
  categorias,
  textoBotao,
}: FormRecorrenciaProps) {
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
              O que se repete?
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
                placeholder="Ex.: aluguel do apartamento"
                required
              />
            </div>
            <div className="grade-form">
              <div className="campo-grupo">
                <label htmlFor="valor_previsto" className="rotulo">
                  Valor previsto (R$)
                </label>
                <input
                  id="valor_previsto"
                  name="valor_previsto"
                  className="campo"
                  type="number"
                  step="0.01"
                  min="0.01"
                  inputMode="decimal"
                  defaultValue={v.valor_previsto}
                  placeholder="0,00"
                  required
                />
                <small className="ajuda-campo">Dá para ajustar na hora de lançar o mês.</small>
              </div>
              <div className="campo-grupo">
                <label htmlFor="dia_do_mes" className="rotulo">
                  Dia do mês
                </label>
                <input
                  id="dia_do_mes"
                  name="dia_do_mes"
                  className="campo"
                  type="number"
                  min="1"
                  max="28"
                  step="1"
                  inputMode="numeric"
                  defaultValue={v.dia_do_mes}
                  required
                />
                <small className="ajuda-campo">De 1 a 28, para caber em qualquer mês.</small>
              </div>
            </div>
          </fieldset>

          <fieldset className="passo">
            <legend>
              <span className="passo-numero" aria-hidden="true">
                2
              </span>
              De onde sai ou para onde vai?
            </legend>
            <div className="grade-form">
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
                <small className="ajuda-campo">A categoria diz se é entrada ou saída.</small>
              </div>
            </div>
          </fieldset>

          <fieldset className="passo">
            <legend>
              <span className="passo-numero" aria-hidden="true">
                3
              </span>
              Por quanto tempo?
            </legend>
            <div className="grade-form">
              <div className="campo-grupo">
                <label htmlFor="data_inicio" className="rotulo">
                  Começa em
                </label>
                <input
                  id="data_inicio"
                  name="data_inicio"
                  className="campo"
                  type="date"
                  defaultValue={v.data_inicio}
                  required
                />
              </div>
              <div className="campo-grupo">
                <label htmlFor="data_fim" className="rotulo">
                  Termina em (opcional)
                </label>
                <input
                  id="data_fim"
                  name="data_fim"
                  className="campo"
                  type="date"
                  defaultValue={v.data_fim}
                />
                <small className="ajuda-campo">Deixe em branco se não tem data para acabar.</small>
              </div>
            </div>
          </fieldset>
        </div>

        <div className="acoes-form">
          <BotaoEnviar texto={textoBotao} />
          <Link href="/recorrencias" className="btn btn-suave">
            Cancelar
          </Link>
        </div>
      </form>

      <aside className="dica ajuda" aria-label="Ajuda">
        <p>
          <strong style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "1.1rem" }}>
            <Lampada tamanho={24} />
            Como funciona
          </strong>
        </p>
        <ul>
          <li>Cadastre uma vez o que se repete todo mês: aluguel, luz, escola, salário.</li>
          <li>Nada é lançado sozinho: a cada mês você confirma, e pode ajustar o valor.</li>
          <li>Parou de pagar? Coloque a data de fim.</li>
        </ul>
      </aside>
    </div>
  );
}
