# As duas fotos: contrato de uso

A foto de verdade só existe em `privado/`, no computador da pessoa, e só entra no `dist/` dela. Em todo o resto aparece uma silhueta do mesmo tamanho e com o mesmo endereço. O porquê está em `processo/decisoes/002-fotos-locais.md`.

## No topo (T11)

```tsx
<FotoDoTopo alt={textos.foto} />
```

- `textos` é o do topo. A descrição é em português nas duas línguas, e o componente já põe o `lang`.
- Ela é virada para a esquerda, não tem fundo e encosta embaixo. O queixo fica a 690 dos 964 px.
- De 560 px em diante, a imagem inteira tem 96% da largura do círculo, com o centro a 69% dela. O que passa da direita é cortado: aparecem só os primeiros 690 dos 839 px. Até 559 px, ela tem 68% da largura do cartão e passa 8,6% dele à direita, onde é cortada. O enquadramento completo está em `processo/telas/README.md`.
- Ela é pedida logo, com prioridade. Não a esconda até o JavaScript rodar nem a monte depois: o LCP pode ser ela.
- A largura da imagem inteira, com a parte cortada, está em `LARGURA_NO_TOPO`, em `fotos.tsx`: 68% do cartão, que tem `100vw - 40px`, até 559 px; depois, 96% do círculo, que tem `min(74vw, 440px)` até 899 px e `min(37vw, 560px, 100svh - 230px)` acima. Se o cartão ou o círculo mudar, mude lá também, ou o navegador baixa o arquivo errado.

## Em Sobre mim (T18)

```tsx
<FotoDeFrente alt={textos.foto} />
```

- `textos` é o de Sobre mim, na língua da página.
- O queixo fica a 543 dos 652 px. A etiqueta com o nome fica abaixo dele. O enquadramento completo está em `processo/telas/README.md`.
- Ela só é pedida perto da tela.

## Nas duas

- A seção dá a **largura** à `.foto`, em CSS. A altura vem sozinha, já antes de a imagem chegar: não a mude, nem o `aspect-ratio`.
- A silhueta é clara, com contorno escuro: aparece nas cores da marca e nos dois temas. Não ponha filtro nela, porque ele valeria também para a foto.
- Nada na página diz se é a foto ou a silhueta. Não escreva código que dependa disso.
- Um teste de posição vale para as duas, porque o tamanho é o mesmo. Se ele depende do rosto, use as medidas do queixo daqui.

## No computador da pessoa

| Para                                  | Comando                                                              |
| ------------------------------------- | -------------------------------------------------------------------- |
| Ver o site com as fotos               | `npm run dev`                                                        |
| Medir o LCP com as fotos              | `npm run build` e `npm run lhci`                                     |
| Rodar os testes de tela e as capturas | `FOTOS=silhueta WHATSAPP= npm run build`, depois `npm run test:tela` |

O build escreve o nome e o peso de cada foto que gravou. Os testes de tela param se acharem uma foto no `dist/`. Uma captura feita fora deles não tem essa proteção: gere o site com `FOTOS=silhueta` antes.
