"use client";

import { useEffect, useState } from "react";
import { Lua, Sol } from "@/components/icones";

type Tema = "claro" | "escuro";

// Botão que troca entre modo claro e escuro e lembra a escolha neste navegador.
export default function AlternarTema() {
  const [tema, setTema] = useState<Tema | null>(null);

  // O script do layout já aplicou o tema antes da tela aparecer; aqui só lemos.
  useEffect(() => {
    setTema(document.documentElement.dataset.tema === "escuro" ? "escuro" : "claro");
  }, []);

  function alternar() {
    const novo: Tema = tema === "escuro" ? "claro" : "escuro";
    document.documentElement.dataset.tema = novo;
    try {
      localStorage.setItem("tema", novo);
    } catch {
      // Sem armazenamento (janela anônima): o tema vale só até recarregar.
    }
    setTema(novo);
  }

  const escuro = tema === "escuro";

  return (
    <button
      type="button"
      className="btn btn-suave btn-pequeno"
      onClick={alternar}
      aria-pressed={escuro}
      disabled={tema === null}
    >
      {escuro ? <Sol tamanho={18} /> : <Lua tamanho={18} />}
      {escuro ? "Modo claro" : "Modo escuro"}
    </button>
  );
}
