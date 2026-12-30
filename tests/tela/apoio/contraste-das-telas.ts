// O contraste das telas dos aparelhos (R-14). Elas são desenhos, com aria-hidden: mostram como um
// sistema parece, e ninguém precisa ler as letras miúdas delas para entender a página. A WCAG não cobra
// contraste do texto que faz parte de uma imagem com outro conteúdo visual importante ("part of a
// picture that contains significant other visual content"), no critério 1.4.3:
// https://www.w3.org/TR/WCAG22/#contrast-minimum
//
// O desenho é o aprovado e não muda por causa disto. A lista guarda o contraste de hoje de cada texto
// abaixo do mínimo, para uma tela nova ou uma piora falhar com o nome.

/**
 * A tela, o elemento e o texto, com o contraste medido em 2026-12-30. Vale o pior dos três tamanhos da
 * página: sobre a foto da pousada, ele muda com a largura. Nela, a letra do Linux, no CI, também muda a
 * medida: vale o pior entre ele e o Mac. O mínimo é o do tamanho das letras antes de a
 * tela encolher: a frase da pousada conta como texto grande.
 */
export const ABAIXO_DO_MINIMO: Partial<Record<string, number>> = {
  'atendimento: small "9:38"': 3.72,
  'atendimento: small "9:39"': 3.72,
  'atendimento: small "9:40"': 3.72,
  'atendimento: span "Mensagem"': 4.41,
  'atendimento: span "Message"': 4.41,
  'melhora: b.tela-melhora-titulo "Pedidos"': 3.75,
  'melhora: b.tela-melhora-titulo "Orders"': 3.75,
  'pizza: small "19:52"': 3.72,
  'pizza: small "19:53"': 3.72,
  'pizza: span "Mensagem"': 4.41,
  'pizza: span "Message"': 4.41,
  'pousada: b "Um fim de semana na serra."': 2.06,
  'pousada: b "A weekend in the mountains."': 2.09,
  'pousada: span.tela-pagina-apoio "Café da manhã incluso."': 1.76,
  'pousada: span.tela-pagina-apoio "Breakfast included."': 1.79,
  'robo: small "9:39"': 3.53,
  'robo: span "Mensagem"': 4.41,
  'robo: span "Message"': 4.41,
  'segue: span.tela-segue-numero "6"': 3.62,
  'segue: span.tela-segue-numero "7"': 3.62,
  'segue: span.tela-segue-numero "8"': 3.62,
};

/** O arredondamento das cores e das letras de uma máquina para outra. */
const FOLGA = 0.1;

interface Medida {
  nome: string;
  minimo: number;
  /** Nada, se não deu para medir: coberto, andando ou sem texto próprio. */
  contraste: number | undefined;
}

/** O que há de errado com o contraste de um texto, no formato do axe, ou nada. */
export function acusar({ nome, minimo, contraste }: Medida, lista = ABAIXO_DO_MINIMO): string[] {
  if (contraste === undefined) return [`color-contrast: ${nome} não deu para medir`];
  if (contraste >= Math.min(minimo, (lista[nome] ?? Infinity) - FOLGA)) return [];
  return [`color-contrast: ${nome} tem ${contraste.toFixed(2)}:1, e o mínimo é ${minimo}:1`];
}
