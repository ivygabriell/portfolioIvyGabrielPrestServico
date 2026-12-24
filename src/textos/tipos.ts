/** Os textos de um idioma. O pt.ts e o en.ts têm este tipo: faltou uma chave, o build falha. */
export interface Textos {
  lang: 'pt-BR' | 'en';
  titulo: string;
  descricao: string;
  frase: string;
}
