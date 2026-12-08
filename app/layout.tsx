import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import RegistrarServiceWorker from "@/components/registrar-service-worker";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito" });

export const metadata: Metadata = {
  title: "Caderneta do João",
  description: "Controle financeiro pessoal",
  // App instalavel: o manifest fica em public/manifest.webmanifest.
  manifest: "/manifest.webmanifest",
};

// Cor da barra do sistema no app instalado (no Next 15 fica em viewport, nao em metadata).
export const viewport: Viewport = {
  themeColor: "#6D4C41",
};

// Roda antes da tela aparecer: aplica o tema salvo (ou o do sistema) e evita o "pisca".
const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem("tema");if(t!=="claro"&&t!=="escuro"){t=matchMedia("(prefers-color-scheme: dark)").matches?"escuro":"claro"}document.documentElement.dataset.tema=t}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={nunito.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body>
        {children}
        <RegistrarServiceWorker />
      </body>
    </html>
  );
}
