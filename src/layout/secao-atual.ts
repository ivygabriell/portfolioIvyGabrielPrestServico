interface Titulo {
  /** O id da seção. O topo não tem. */
  id: string;
  /** A distância do título ao alto da tela, em pixels. */
  y: number;
}

/**
 * A seção que o link de idioma leva, ou '' para nenhuma: a que está na tela; no topo, a do
 * endereço. A do endereço vale também enquanto o título dela aparece: no fim da página, a seção
 * escolhida no menu não chega ao alto da tela.
 */
export function secaoAtual(titulos: Titulo[], endereco: string, altura: number): string {
  const naTela =
    titulos.find(({ y }) => y >= 0 && y < altura / 2) ?? titulos.findLast(({ y }) => y < 0);
  const escolhida = titulos.find(({ id }) => id !== '' && `#${id}` === endereco);
  const noTopo = !naTela?.id;
  if (escolhida && (noTopo || (escolhida.y >= 0 && escolhida.y < altura))) return escolhida.id;
  return naTela?.id ?? '';
}
