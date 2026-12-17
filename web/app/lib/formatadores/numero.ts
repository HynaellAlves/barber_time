export function formatarCpf(valor: string): string {
  const digitos = valor.replace(/\D/g, "").slice(0, 11);
  const partes = [digitos.slice(0, 3), digitos.slice(3, 6), digitos.slice(6, 9)].filter(Boolean);
  let resultado = partes.join(".");
  const verificador = digitos.slice(9, 11);
  if (verificador) {
    resultado += `-${verificador}`;
  }
  return resultado;
}

export function formatarTelefone(valor: string): string {
  const digitos = valor.replace(/\D/g, "").slice(0, 11);
  const ddd = digitos.slice(0, 2);
  const restante = digitos.slice(2);

  if (!ddd) return "";
  if (!restante) return `(${ddd}`;

  const tamanhoPrimeiraParte = restante.length > 8 ? 5 : 4;
  const primeiraParte = restante.slice(0, tamanhoPrimeiraParte);
  const segundaParte = restante.slice(tamanhoPrimeiraParte);

  return segundaParte ? `(${ddd}) ${primeiraParte}-${segundaParte}` : `(${ddd}) ${primeiraParte}`;
}

export function formatarMoeda(valor: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

export function formatarNumero(valor: string): string {
  return valor.replace(/\D/g, "");
}
