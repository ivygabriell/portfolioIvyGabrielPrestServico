# Aparelhos e telas vivas: contrato de uso

As telas saem prontas no HTML, e o React não as assume no navegador. O porquê e os números estão em `processo/decisoes/001-telas-vivas.md`.

## Usar uma tela pronta

```tsx
<Aparelho tela="ia" idioma={textos.lang} />
```

- A largura é a do lugar, e a altura vem sozinha. O elemento em volta precisa de largura definida, como `width: 100%` com um `max-width`. Num botão ou num item de flex com a largura do conteúdo, o aparelho quase some.
- Ele entra na primeira montagem da seção e fica. Uma tela montada depois sai vazia, e a guarda dos testes de tela acusa: `aparelho sem tela`.
- Não ponha acima dele um contexto do React que muda de valor: o React jogaria fora o HTML da tela.
- Um erro de hidratação em qualquer lugar da página apaga todas as telas. O HTML do build e a primeira montagem precisam ser iguais.
- O estado da seção pode mudar à vontade. O clique passa pelo desenho e chega ao que está atrás: ponha o `onClick` no elemento em volta.
- O leitor de tela não lê o desenho. O que ele diz de importante precisa estar também no texto da seção.
- Para animar, mude uma classe no elemento em volta e escreva o movimento em CSS, com `prefers-reduced-motion`. Não role até uma parte da tela: longe da janela ela não está montada.

## Trocar de tela

`<Aparelho tela={atual} />` não troca: fica na primeira tela para sempre, sem erro. Monte todas desde o começo, na mesma célula de um grid, e esconda as outras.

```tsx
<div className="troca">
  {OPCOES.map(({ tela }) => (
    <div key={tela} className={`troca-${tela}`} data-escolhida={tela === atual}>
      <Aparelho tela={tela} idioma={idioma} />
    </div>
  ))}
</div>
```

```css
.troca {
  display: grid;
}
.troca > * {
  grid-area: 1 / 1;
}
.troca > [data-escolhida='false'] {
  visibility: hidden;
}
```

- O lugar tem a altura da maior tela, e a página não pula entre o notebook e o celular. Com `display: none`, ela pularia.
- As fotos de todas as telas da troca são buscadas juntas, quando a seção chega perto da janela, também as das escondidas. A troca não espera a rede, mas cada foto a mais pesa: conte todas.
- O exemplo completo, com os botões, é `tests/tela/apoio/exemplo-de-troca.tsx`.

## Fazer uma tela nova

1. Os textos, nas duas línguas, em `telas/<nome>.textos.ts`, e as linhas deles, na mesma ordem, em "Dentro das telas de exemplo", em `processo/textos.md`. As linhas da tabela seguem a ordem alfabética dos arquivos. Se a lista aprovada e o protótipo divergem, vale o protótipo.
2. O desenho em `telas/<Nome>.tsx` e `telas/<nome>.css`. Copie a forma de `telas/Ia.tsx`.
3. Uma linha em `telas/index.ts`, em ordem alfabética, com o nome do arquivo de textos.

A tela entra sozinha na bancada, nas duas línguas, e nos testes de texto, corte, fonte, cor e foco.

Regras do desenho:

- Só `<span>`, `<b>`, `<small>`, `<svg>` e `<Foto>`. Nada de título, link, botão ou tabela de verdade: a tela pode ficar dentro de um botão.
- Todo texto com letra vem do arquivo de textos. Só o que não muda com a língua, como `9:41`, pode ficar no desenho.
- Toda classe da tela começa com `tela-<nome>`; a do quadro, com `quadro-`; a do lugar no quadro, com `notebook-` ou `celular-`. As peças comuns (`Cabeca`, `Botao`, `Etiqueta`, `Selo`, `Icone`, `Foto`, `BarraDoCelular`) estão em `pecas.tsx`, com os ícones e as cores que o protótipo usa. Um ajuste de uma peça para uma tela só fica no CSS da tela.
- As cores são as `--tela-*` ou um valor fixo, nunca as do site, que mudam no tema escuro.
- Nada de `style=` nem de `dangerouslySetInnerHTML`: a CSP barra o primeiro, e o projeto não usa o segundo.

## O que pode sair ou ser cortado

O protótipo esconde partes na tela pequena e deixa a borda de baixo cortar uma lista. Marque essas partes, e só elas, com `tela-detalhe`:

```tsx
<span className="tela-detalhe tela-exemplo-menu">Menu lateral</span>
```

```css
@container tela (max-width: 680px) {
  .tela-exemplo-menu {
    display: none;
  }
}
```

- A classe não tem estilo: ela só declara. Fora dela, o teste cobra todo texto inteiro, de 320 a 1920 px, e ao menos um texto à vista em cada tela.
- O que a tela precisa para ser entendida não é detalhe.
- A medida do `@container tela` é a da tela do aparelho, e não a da janela.
- O teste vê o corte na borda da tela. O `text-overflow` de uma parte de dentro, ele não vê: confira na captura.

## Medidas

| Peça       | Medida no quadro | Tela por dentro                                                               |
| ---------- | ---------------- | ----------------------------------------------------------------------------- |
| `Notebook` | 640 × 400        | 560 px de largura com o quadro até 470 px, 900 no meio e 1091 a partir de 820 |
| `Celular`  | 236 × 490        | sempre 390 × 845                                                              |

- `quadro-notebook` e `quadro-celular` servem para um aparelho só. Para dois juntos, crie uma classe com `--quadro-largura` e `--quadro-altura` e dê o lugar de cada um com `--x`, `--y` e `--s`.
- Para uma tela que não muda com a largura, como a da IA, fixe `--largura-da-tela`.

## Fotos

- Só as `foto-*.webp` do protótipo, em `public/telas/`, com a linha em `scripts/binarios-conhecidos.txt`. Nenhuma foto da pessoa.
- `<Foto nome="foto-….webp" />` já carrega só perto da janela. O tamanho vem do CSS da tela.

## Fora da lista de telas

Um desenho de uma seção só usa a ilha direto. Os textos seguem a mesma regra: um arquivo `.textos.ts` ao lado do desenho, que exporta `TEXTOS`, e as linhas em `processo/textos.md`. O teste da página recusa o que não estiver lá.

```tsx
<Ilha>{import.meta.env.SSR && <ExemploDeTela />}</Ilha>
```

Sem a condição, a tela aparece do mesmo jeito, mas o desenho e os textos vão também para o JavaScript.

Num teste com jsdom que gera o HTML, chame `vi.stubEnv('SSR', true)` antes, como em `src/gerar.test.ts`. Sem isso, a ilha espera para sempre, e o teste trava.

O exemplo completo, com foto, dois aparelhos e um detalhe que some na tela pequena, compila e é testado: `tests/tela/apoio/exemplo-de-tela.tsx`. Só ele tem os textos no desenho, porque nunca sai no site.
