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
- Os quatro fluxos da tela `auto` já têm o movimento pronto. A classe `fluxos-andando` no elemento em volta os liga, e `fluxos-pausados`, junto com ela, os para onde estão. Sem as classes, ou com menos movimento pedido no sistema, eles ficam completos. O botão de pausa é da seção.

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
.troca > [data-escolhida='false'] .tela {
  content-visibility: hidden;
}
```

- O lugar tem a altura da maior tela, e a página não pula entre o notebook e o celular. Com `display: none`, ela pularia.
- A foto de uma tela escondida só é buscada quando a tela é escolhida. Até ela chegar, o lugar mostra um fundo neutro. Sem a última regra, a seção buscaria as fotos de todas as telas de uma vez.
- O exemplo completo, com os botões, é `tests/tela/apoio/exemplo-de-troca.tsx`.

## Fazer uma tela nova

1. Os textos, nas duas línguas, em `telas/<nome>.textos.ts`, e as linhas deles, na mesma ordem, em "Dentro das telas de exemplo", em `processo/textos.md`. As linhas da tabela seguem a ordem alfabética dos arquivos. Se a lista aprovada e o protótipo divergem, vale o protótipo.
2. O desenho em `telas/<Nome>.tsx` e `telas/<nome>.css`. Copie a forma de `telas/Ia.tsx`.
3. Uma linha em `telas/index.ts`, em ordem alfabética, com o nome do arquivo de textos.

A tela entra sozinha na bancada, nas duas línguas, e nos testes de texto, corte, lugar, foto, fonte, cor e foco. Na impressão, os aparelhos somem.

Regras do desenho:

- Só `<span>`, `<b>`, `<small>`, `<svg>` e `<Foto>`. Nada de título, link, botão ou tabela de verdade: a tela pode ficar dentro de um botão.
- Todo texto com letra vem do arquivo de textos. Só o que não muda com a língua, como `9:41`, pode ficar no desenho.
- Toda classe da tela começa com `tela-<nome>`; a do quadro, com `quadro-`; a do lugar no quadro, com `notebook-` ou `celular-`. As peças comuns (`Cabeca`, `Botao`, `Etiqueta`, `Selo`, `Icone`, `Foto`, `BarraDoCelular`) estão em `pecas.tsx`, com os ícones e as cores que o protótipo usa. Um ajuste de uma peça para uma tela só fica no CSS da tela.
- As peças das telas de sistema, também em `pecas.tsx`:
  - `Menu`: o menu do lado. É um detalhe: some na tela pequena.
  - `Cabeca` com `busca`: o campo de busca no alto, também um detalhe. O `icone` troca o da ação.
  - `Indicadores`: os três cartões de número, cada um com a linha da série. O terceiro é um detalhe.
  - `Pessoa`: o nome, o apoio e o círculo com a inicial. O círculo sozinho é a peça `Inicial`.
  - `Marca`: o nome da empresa com o símbolo dela.
  - `ItemDaLista`: o item de uma lista num cartão, com o selo, o nome, o apoio e a etiqueta. A `className` serve para a tela mudar um item.
  - Só no CSS: `tela-principal`, a coluna ao lado do menu; `tela-duas-colunas`, dois cartões lado a lado, e um só na tela pequena; `tela-subtitulo`, o nome de um cartão ou de uma coluna; e `tela-tabela`, em que cada filho é uma linha e a primeira traz os nomes das colunas.
- As peças de celular e de site, no mesmo arquivo:
  - `Conversa`: a conversa no celular inteiro, com quem se fala, o dia, as falas e o campo de escrever.
  - `FalaDoCliente`: o que o cliente da empresa escreve, à direita, com a marca de lido.
  - `FalaDaEmpresa`: a resposta, à esquerda. Ocupa sempre 79% da largura, como no protótipo.
  - `PaginaDeSite`: o começo de um site, com o menu, o destaque e até três cartões. O terceiro some na tela pequena e precisa da marca `tela-detalhe`.
  - `TituloDoCelular`: o nome da tela e o apoio, no alto de um aplicativo.
  - `ListaDoDia`: o que há para fazer no dia. Cada item é `feito`, `atual` ou `espera`.
  - `AcaoDoCelular`: o botão largo preso embaixo.
- A letra é a Figtree. A única exceção é o trecho de código da `segue`, na classe `tela-segue-codigo`, com a letra de largura fixa que o sistema já tem. O teste recusa outra letra em qualquer outra classe.
- As cores são as `--tela-*` ou um valor fixo, nunca as do site. A ilha leva a classe `sempre-claro`, e a tela fica clara também no tema escuro.
- Nada de `style=` nem de `dangerouslySetInnerHTML`: a CSP barra o primeiro, e o projeto não usa o segundo.

## O que uma seção não pode fazer

- **Tirar ou trocar o `content-visibility` da tela,** fora da regra da troca. Ele evita que o navegador monte a tela longe da janela.
- **Esconder uma tela com `opacity`.** Ela continua montada, e as fotos são buscadas. Use a receita da troca.
- **Usar `<img>` no lugar de `<Foto>`, ou uma foto sem largura e altura no CSS.** O lugar mudaria de tamanho quando ela chegasse.
- **Chamar o desenho fora de `{import.meta.env.SSR && …}`,** também numa constante do módulo. O desenho inteiro iria para o JavaScript.
- **Observar ou medir uma parte de dentro da tela** com JavaScript. Ela pode não estar montada. Observe o elemento em volta.
- **Contar os 16 KB de JavaScript que sobram como seus.** Eles são de todas as seções juntas. Cada PR informa os bytes que o `npm run build` mostra, antes e depois.

## O que pode sair ou ser cortado

O protótipo esconde partes na tela pequena e deixa a borda de baixo cortar uma lista. São duas marcas, sem estilo nenhum, que só declaram:

- `tela-detalhe`: pode sair ou ser cortado na tela pequena. Na maior largura, 1920 px, aparece inteiro. A exceção é o notebook da `melhora`, sempre estreito: nele, os detalhes da `sistema` não aparecem em largura nenhuma.
- `tela-cortada`: a lista que continua para baixo da tela. Só a borda de baixo da tela pode cortá-la, em qualquer largura.

Uma parte pode ter as duas.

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

- Fora das marcas, o teste cobra todo texto inteiro, de 320 a 1920 px, e ao menos um à vista em cada tela. Um `overflow` ou um `text-overflow` de dentro da tela que corte um texto também falha.
- O que a tela precisa para ser entendida não é detalhe.
- A medida do `@container tela` é a da tela do aparelho, e não a da janela.

## Medidas

| Peça       | Medida no quadro | Tela por dentro                                                               |
| ---------- | ---------------- | ----------------------------------------------------------------------------- |
| `Notebook` | 640 × 400        | 560 px de largura com o quadro até 470 px, 900 no meio e 1091 a partir de 820 |
| `Celular`  | 236 × 490        | sempre 390 × 845                                                              |

- `quadro-notebook` e `quadro-celular` servem para um aparelho só. Para dois juntos, crie uma classe com `--quadro-largura` e `--quadro-altura` e dê o lugar de cada um com `--x`, `--y` e `--s`.
- Para uma tela que não muda com a largura, como a da IA, fixe `--largura-da-tela`.
- Em Sob medida, o detalhe do notebook sai da largura do desenho inteiro, com o celular, e não do quadro dele. Por isso os limites de 470 e 820 px moram em dois arquivos: `src/aparelhos/aparelho.css` e `src/secoes/sob-medida/sob-medida.css`. Mude os dois juntos.

## Fotos

- Só as `foto-*.webp` do protótipo, em `public/telas/`, com a linha em `scripts/binarios-conhecidos.txt`. Nenhuma foto da pessoa.
- `<Foto nome="foto-….webp" />` é buscada quando a tela chega perto da janela, antes de aparecer. Para isso, a tela com foto fica sempre montada: o WebKit só busca a foto do que já montou.
- A largura e a altura vêm do CSS da tela, e são obrigatórias.

## Fora da lista de telas

Um desenho de uma seção só usa a ilha direto. Os textos seguem a mesma regra: um arquivo `.textos.ts` ao lado do desenho, que exporta `TEXTOS`, e as linhas em `processo/textos.md`: as de um desenho em `src/secoes/<seção>/` vão no fim da parte da seção, e as de uma tela em `telas/`, na tabela comum, "Dentro das telas de exemplo". O teste da página recusa o que não estiver lá.

```tsx
<Ilha>{import.meta.env.SSR && <ExemploDeTela />}</Ilha>
```

Sem a condição, a tela aparece do mesmo jeito, mas o desenho e os textos vão também para o JavaScript.

Num teste com jsdom que gera o HTML, chame `vi.stubEnv('SSR', true)` antes, como em `src/gerar.test.ts`. Sem isso, a ilha espera para sempre, e o teste trava.

O exemplo completo, com foto, dois aparelhos, um detalhe que some na tela pequena e uma lista cortada, compila e é testado: `tests/tela/apoio/exemplo-de-tela.tsx`. Só ele tem os textos no desenho, porque nunca sai no site.
