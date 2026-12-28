# Telas aprovadas

O registro das telas aprovadas pela pessoa (decisões 015 e 023 do método). É a fonte do desenho: o código segue só o que está aqui. A cada aprovação, o Designer acrescenta, num PR: uma captura por tela e estado (`R-NN-nome-estado.png`), a data e onde está o original, e atualiza `tokens.json` e o catálogo `design-system.md`. Toda mudança de tela começa no desenho e neste registro, antes do código. Projeto sem interface: escreva "sem interface" nesta linha e deixe a pasta assim.

| Tela | Requisitos | Estados | Aprovada em | Onde está o original |
|---|---|---|---|---|
| Página inteira, sete seções (`capturas/pagina-360.png`, `capturas/pagina-1280.png`) | R-04 a R-13 | movimento reduzido | 2026-12-24 | protótipo em HTML, no computador da pessoa |
| Como funciona (`capturas/R-09-como-funciona-rolando-*.png`) | R-09 | no meio da rolagem | 2026-12-24 | idem |
| Página não encontrada (`capturas/R-16-nao-encontrada-*.png`) | R-16, R-03 | parada, pt e en | 2026-12-24 | `nao-encontrada/index.html` e `nao-encontrada/en.html` |

- **O protótipo da página fica fora do repositório**, que é público, porque traz a foto da pessoa. As capturas mostram o lugar da foto vazio.
- **Seletor de idioma:** as capturas da página são anteriores a ele. O lugar aprovado está no cabeçalho da página não encontrada.
- **"Quanto tempo leva?":** a resposta aprovada está em `processo/textos.md`.
- **Logo do rodapé:** no site, a cor é `#EF471B`, e não `#F24A1D` como na captura. No fundo areia, o contraste passa de 2,94:1 para 3,04:1; o mínimo é 3:1. Ajuste aprovado pela Lead em 2026-12-25.
- **Topo em inglês:** a letra do título é menor que na captura, só nessa língua: 5,7vw no computador e 9,7vw no celular, no lugar de 6,75vw e 13vw. "your company needs." é mais comprida e cobria o disco. O português segue a captura. Ajuste aprovado pela Lead em 2026-12-27.
- **Botão "Sistema" escolhido, no topo:** ganha um contorno de 2 px na cor da letra. O fundo mostarda tem 1,76:1 contra o papel, e o mínimo da WCAG para mostrar o estado é 3:1. As outras quatro cores passam e não mudam. Ajuste aprovado pela Lead em 2026-12-27.
- **"Como funciona" sem movimento:** a seção fica sem bot, como nas capturas da página, e não segue o caso geral do R-06. Decisão da Lead em 2026-12-27.
- A fonte Figtree usada em `nao-encontrada/` tem licença aberta (SIL OFL 1.1).
