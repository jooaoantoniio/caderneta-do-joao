"use client";

import { useEffect } from "react";

// Registra o public/sw.js quando a pagina termina de carregar. Nao desenha nada na tela.
export default function RegistrarServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const registrar = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => console.log("Service worker registrado, escopo:", reg.scope))
        .catch((erro) => console.error("Falha ao registrar o service worker:", erro));
    };

    if (document.readyState === "complete") {
      registrar();
    } else {
      window.addEventListener("load", registrar, { once: true });
      return () => window.removeEventListener("load", registrar);
    }
  }, []);

  return null;
}
