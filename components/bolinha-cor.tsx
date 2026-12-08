type BolinhaCorProps = {
  cor: string | null;
};

// Só aceita #RRGGBB; qualquer outra coisa usa o cinza do tema.
const HEX = /^#[0-9A-Fa-f]{6}$/;

export default function BolinhaCor({ cor }: BolinhaCorProps) {
  const fundo = cor && HEX.test(cor) ? cor : "var(--suave)";
  return <span className="bolinha" style={{ background: fundo }} aria-hidden="true" />;
}
