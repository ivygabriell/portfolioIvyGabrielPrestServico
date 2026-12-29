# Aparelhos e telas vivas: contrato de uso

As telas saem prontas no HTML, e o React não as assume no navegador. O porquê e os números estão em `processo/decisoes/001-telas-vivas.md`.

## Usar uma tela pronta

```tsx
<Aparelho tela="ia" idioma={textos.lang} />
```

- A largura é a do lugar, e a altura vem sozinha. O elemento em volta precisa de largura definida, como `width: 100%` com um `max-width`. Num botão ou num item de flex com a largura do conteúdo, o aparelho quase some.
- Ele entra na primeira montagem da seção e fica. Para trocar de tela, monte todas e esconda com CSS. Uma tela montada depois sai vazia.
- Não ponha acima dele um contexto do React que muda de valor: o React jogaria fora o HTML da tela.
- Um erro de hidratação em qualquer lugar da página apaga todas as telas. O HTML do build e a primeira montagem precisam ser iguais.
- O estado da seção pode mudar à vontade. O clique passa pelo desenho e chega ao que está atrás: ponha o `onClick` no elemento em volta.
- O leitor de tela não lê o desenho. O que ele diz de importante precisa estar também no texto da seção.
- Para animar, mude uma classe no elemento em volta e escreva o movimento em CSS, com `prefers-reduced-motion`. Não role até uma parte da tela: longe da janela ela não está montada.

## Fazer uma tela nova

1. Os textos, nas duas línguas, em `src/textos/telas.ts`, e a linha deles na mesma ordem em "Dentro das telas de exemplo", em `processo/textos.md`. Se a lista aprovada e o protótipo divergem, vale o protótipo.
2. O desenho em `telas/<Nome>.tsx` e `telas/<nome>.css`, e uma linha em `telas/index.ts`. Copie a forma de `telas/Ia.tsx`.
3. A tela na bancada (`tests/tela/apoio/pagina-dos-aparelhos.tsx`), nas duas línguas. Os testes de corte, de fonte e de foco passam a valer para ela. `aparelhos.test.tsx` já confere toda tela da lista: os textos, as tags e as classes.

Regras do desenho:

- Só `<span>`, `<b>`, `<small>`, `<svg>` e `<Foto>`. Nada de título, link, botão ou tabela de verdade: a tela pode ficar dentro de um botão.
- Toda classe da tela começa com `tela-<nome>`; a do quadro, com `quadro-`; a do lugar no quadro, com `notebook-` ou `celular-`. As peças comuns (`Cabeca`, `Botao`, `Etiqueta`, `Selo`, `Icone`, `Foto`, `BarraDoCelular`) estão em `pecas.tsx`. Um ícone novo é uma linha em `ICONES`, em ordem alfabética.
- As cores são as `--tela-*` ou um valor fixo, nunca as do site, que mudam no tema escuro.
- Nada de `style=` nem de `dangerouslySetInnerHTML`: a CSP barra o primeiro, e o projeto não usa o segundo.

## Medidas

| Peça       | Medida no quadro | Tela por dentro                                                               |
| ---------- | ---------------- | ----------------------------------------------------------------------------- |
| `Notebook` | 640 × 400        | 560 px de largura com o quadro até 470 px, 900 no meio e 1091 a partir de 820 |
| `Celular`  | 236 × 490        | sempre 390 × 845                                                              |

- `quadro-notebook` e `quadro-celular` servem para um aparelho só. Para dois juntos, crie uma classe com `--quadro-largura` e `--quadro-altura` e dê o lugar de cada um com `--x`, `--y` e `--s`.
- Para uma tela que não muda com a largura, como a da IA, fixe `--largura-da-tela`.
- Para esconder o que não cabe, use `@container tela (max-width: 680px)`, e não a largura da janela.

## Fotos

- Só as `foto-*.webp` do protótipo, em `public/telas/`, com a linha em `scripts/binarios-conhecidos.txt`. Nenhuma foto da pessoa.
- `<Foto nome="foto-….webp" />` já carrega só perto da janela. O tamanho vem do CSS da tela.

## Fora da lista de telas

Um desenho de uma seção só usa a ilha direto. A condição é obrigatória. Sem ela, o desenho vai também para o JavaScript, e a tela some na primeira vez que a seção muda de estado.

```tsx
<Ilha>{import.meta.env.SSR && <ExemploDeTela />}</Ilha>
```

Num teste com jsdom que gera o HTML, chame `vi.stubEnv('SSR', true)` antes, como em `src/gerar.test.ts`. Sem isso, a ilha espera para sempre, e o teste trava.

O exemplo completo, com foto, dois aparelhos e um detalhe que some na tela pequena, compila e é testado: `tests/tela/apoio/exemplo-de-tela.tsx`.
