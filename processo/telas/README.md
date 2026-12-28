# Telas aprovadas

O registro das telas aprovadas pela pessoa (decisões 015 e 023 do método). É a fonte do desenho: o código segue só o que está aqui. A cada aprovação, o Designer acrescenta, num PR: uma captura por tela e estado (`R-NN-nome-estado.png`), a data e onde está o original, e atualiza `tokens.json` e o catálogo `design-system.md`. Toda mudança de tela começa no desenho e neste registro, antes do código. Projeto sem interface: escreva "sem interface" nesta linha e deixe a pasta assim.

| Tela | Requisitos | Estados | Aprovada em | Onde está o original |
|---|---|---|---|---|
| Página inteira, oito seções, claro e escuro (`capturas/pagina-{claro,escuro}-{360,1280}.png`) | R-04 a R-13, R-17, R-18 | movimento reduzido | 2026-12-28 | protótipo em HTML, no computador da pessoa: `site-servicos/sobre/`, versão 1 |
| Topo com cada serviço (`capturas/R-07-topo-*.png`) | R-07 | aplicativo, site, painel e atendimento; o do sistema está na página inteira | 2026-12-28 | idem |
| Como funciona (`capturas/R-09-como-funciona-rolando-*.png`) | R-09 | no meio da rolagem | 2026-12-28 | idem |
| Página não encontrada (`capturas/R-16-nao-encontrada-*.png`) | R-16, R-03 | parada, pt e en | 2026-12-24 | `nao-encontrada/index.html` e `nao-encontrada/en.html` |

- **O protótipo da página fica fora do repositório**, que é público, porque traz a foto da pessoa. As capturas mostram o lugar da foto vazio.
- **Trabalhos:** as capturas mostram as pastas, que saíram. Vale o protótipo `site-servicos/categorias/`: uma janela com uma aba por categoria e vários trabalhos em cada uma (R-17).
- **Mudou depois das capturas, em 2026-12-28:** o botão é "Vamos começar", com uma linha embaixo no topo e na chamada final; entram a abertura (R-19, versão 3) e a seção IA na sua operação (R-20). A cena da IA é a 1. As capturas novas entram quando a pessoa aprovar a página inteira. O protótipo é o `site-servicos/categorias/`; o `vitrine/` e o `projetos/` são etapas anteriores.
- **Aparelhos:** as telas de exemplo ficam dentro de notebook, celular ou tablet, com moldura fina, sombra suave e poucas informações por tela. Sem logotipo nem marca de fabricante. As telas ficam claras nos dois temas.
- **Seletor de idioma:** as capturas da página não o mostram. O lugar aprovado está no cabeçalho da página não encontrada.
- **Logo do rodapé:** no site, a cor é `#EF471B`, e não `#F24A1D` como na captura. No fundo areia, o contraste passa de 2,94:1 para 3,04:1; o mínimo é 3:1. Ajuste aprovado pela Lead em 2026-12-25.
- **Topo em inglês:** a letra do título pode ser menor que na captura, só nessa língua, se a frase não couber. A construção mede e registra aqui.
- **Botão "Sistema" escolhido, no topo:** ganha um contorno de 2 px na cor da letra. O fundo mostarda tem 1,76:1 contra o papel, e o mínimo da WCAG para mostrar o estado é 3:1. Ajuste aprovado pela Lead em 2026-12-27.
- **"Como funciona" sem movimento:** a seção fica sem bot, como nas capturas da página, e não segue o caso geral do R-06. Decisão da Lead em 2026-12-27.
- A fonte Figtree usada em `nao-encontrada/` tem licença aberta (SIL OFL 1.1).
