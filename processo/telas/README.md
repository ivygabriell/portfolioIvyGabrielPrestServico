# Telas aprovadas

O registro das telas aprovadas pela pessoa (decisões 015 e 023 do método). É a fonte do desenho: o código segue só o que está aqui. A cada aprovação, o Designer acrescenta, num PR: uma captura por tela e estado (`R-NN-nome-estado.png`), a data e onde está o original, e atualiza `tokens.json` e o catálogo `design-system.md`. Toda mudança de tela começa no desenho e neste registro, antes do código. Projeto sem interface: escreva "sem interface" nesta linha e deixe a pasta assim.

| Tela | Requisitos | Estados | Aprovada em | Onde está o original |
|---|---|---|---|---|
| Página inteira, nove seções, claro e escuro (`capturas/pagina-{claro,escuro}-{360,1280}.png`) | R-04 a R-13, R-17, R-18, R-20 | movimento reduzido | 2026-12-28 | protótipo em HTML, no computador da pessoa: `site-servicos/viva/` |
| Abertura (`capturas/R-19-abertura-*.png`) | R-19 | quatro momentos, na ordem | 2026-12-28 | idem |
| Topo com cada serviço (`capturas/R-07-topo-*.png`) | R-07 | automação, sistema, atendimento e site; o da IA está na página inteira | 2026-12-28 | idem |
| Serviços (`capturas/R-08-servicos-abertas-*.png`) | R-08 | cada uma das onze frases aberta | 2026-12-28 | idem |
| Fluxos da automação (`capturas/R-08-automacao-fluxos-*.png`) | R-08 | quatro momentos dos fluxos, com o botão de pausa acionado | 2026-12-28 | idem |
| Como funciona (`capturas/R-09-como-funciona-rolando-*.png`) | R-09 | no meio da rolagem | 2026-12-28 | idem |
| Sob medida (`capturas/R-10-sob-medida-construindo-*.png`) | R-10 | quatro momentos do cartão que se constrói; o final está na página inteira | 2026-12-28 | idem |
| Menu abrindo no celular (`capturas/R-21-menu-abrindo-360.png`) | R-21, R-04 | fechado, abrindo e aberto | 2026-12-28 | idem |
| Trabalhos (`capturas/R-17-trabalhos-categorias-*.png`) | R-17 | cada uma das cinco categorias | 2026-12-28 | idem |
| Página não encontrada (`capturas/R-16-nao-encontrada-*.png`) | R-16, R-03 | parada, pt e en | 2026-12-24 | `nao-encontrada/index.html` e `nao-encontrada/en.html` |

- **O protótipo da página fica fora do repositório**, que é público, porque traz a foto da pessoa. As capturas mostram o lugar das fotos vazio, no topo e em Sobre mim.
- **Pastas vizinhas do protótipo** (`sobre/`, `clean/`, `abertura/`, `ia/`, `vitrine/`, `projetos/`, `categorias/`, `movimento/`, `medida/`, `individual/`, `contexto/`, `aprovada/`, `som/`, `rosto/`, `quem/`, `perfil/`, `copy/`, `realismo/`): etapas anteriores, não valem como desenho.
- **Trabalhos:** a quantidade por categoria varia. O arranjo com 1, 4, 5 ou 6 trabalhos está no R-17 e funciona no protótipo.
- **Foto no topo (R-07):** o arquivo tem 839 × 964 px, sem fundo, e o queixo fica a cerca de 690 px do alto. A largura é 96% do círculo, com o centro a 69% da largura dele. Ela encosta embaixo, segue a curva do círculo e passa da borda só no alto. A tela de exemplo fica na metade do tamanho, com o centro a 4% da esquerda e 89% do alto; as de celular, a 44% do tamanho. Até 1199 px, a etiqueta desce para baixo da tela. As medidas de cada faixa estão em `viva/rosto.css`, `viva/perfil.css` e, onde houver diferença, `viva/viva-base.css`; dos dois primeiros, valem só as regras de `.r1`.
- **Foto em Sobre mim:** o arquivo tem 756 × 652 px, e o queixo fica a 543 px do alto. A foto encosta embaixo e nunca passa das bordas laterais; a etiqueta fica nos 16% de baixo. Em telas de até 599 px, o cartão tem de 400 a 480 px de altura. Corrigido em 2026-12-28, a pedido da pessoa.
- **Etapa "Entrego", em Sobre mim:** as três marcas verdes, ao lado de "No ar", "Equipe treinada" e "Código seu", aparecem no site. No protótipo, uma regra antiga do estilo engrossa o traço branco e as cobre. A marca grande fica grossa, como lá. Ajuste aprovado pela Lead em 2026-12-29.
- **Telas vivas:** o conteúdo de cada tela está em `viva/telas.py`; a moldura e a escala, em `viva/vivas.py` e `viva/viva-base.css`. Parecem produto de verdade: menus, listas, estados e fotos. Os ícones da página e "Como funciona" ficam como estavam.
- **Fotos de exemplo** (`viva/img/foto-*.webp`): imagens geradas no computador, sem pessoa e sem marca. Só elas podem entrar no repositório. As outras imagens daquela pasta são da pessoa e nunca entram.
- **Aparelhos:** as telas de exemplo ficam dentro de notebook ou celular, com moldura fina e sombra suave. Sem logotipo nem marca de fabricante. As telas ficam claras nos dois temas.
- **Movimento (R-21):** as durações e as curvas estão em `viva/mov.js` e `viva/cx.js`; os fluxos da automação, em `viva/viva.js`. Vale só a versão 1 das letras e do menu; o código das outras duas ficou no arquivo e não entra no site.
- **Som (R-22):** os sons estão em `viva/som.js`; onde cada um toca, em `viva/som-pontos.js`. Os de `perfil/` não valem mais. O botão fica no cabeçalho, antes do botão do tema e com o mesmo formato: 46 px no computador e 44 px no celular. Ele já aparece ligado quando a página abre. A regra que faz uma cena esperar a rolagem acalmar para começar está em `viva/calma.js`.
- **Abertura:** as capturas são de antes da copy nova. O movimento é o mesmo; o texto do topo que aparece no último momento é o antigo.
- **Seletor de idioma:** as capturas da página não o mostram. O lugar aprovado está no cabeçalho da página não encontrada.
- **Logo do rodapé:** no site, a cor é `#EF471B`, e não `#F24A1D` como na captura. No fundo areia, o contraste passa de 2,94:1 para 3,04:1; o mínimo é 3:1. Ajuste aprovado pela Lead em 2026-12-25.
- **Topo em inglês:** a letra do título pode ser menor que na captura, só nessa língua, se a frase não couber. A construção mede e registra aqui.
- **Título das seções em telas de até 340 px:** a letra desce de 34 px para até 32 px, a 320 px, para "AI in your operation" caber numa linha com a fonte do site. Ajuste aprovado pela Lead em 2026-12-29.
- **Botão Menu em telas de menos de 360 px:** a margem interna, dos lados, é de 12 px, e não de 20 px, para o cabeçalho caber com o botão do som, inclusive com o espaçamento de texto da WCAG. Ajuste aprovado pela Lead em 2026-12-29.
- **Botão "Sistema" escolhido, no topo:** ganha um contorno de 2 px na cor da letra. O fundo mostarda tem 1,76:1 contra o papel, e o mínimo da WCAG para mostrar o estado é 3:1. Ajuste aprovado pela Lead em 2026-12-27.
- **Escala do gráfico do painel:** os números são 2700, 1800 e 900, e não 2250, 1500 e 750 como no protótipo, em que a coluna de 2.980 parecia valer 2.500. O alto do gráfico vale 3600. Ajuste aprovado pela Lead em 2026-12-29.
- **Pizzaria, em Trabalhos (R-17):** a foto da pizza tem 112 px de altura, e não 150 px como no protótipo. Lá, em português, o campo de escrever ficava cortado embaixo e atrás da barra do celular. Ajuste aprovado pela Lead em 2026-12-29.
- **Textos de Serviços (R-08):** cada frase, nome e explicação tem uma largura própria, com 2,5% de folga até a quebra, para ter as mesmas linhas antes e depois de a fonte do site chegar, em qualquer sistema. As medidas estão no fim de `servicos.css`. Contra o protótipo, medido em português em 34 larguras de 320 a 1920 px, muda isto:
  - **Letra da frase, até 420 px:** 18,6 px a 320 (eram 20,5), 21,9 a 360 (eram 23), 24,4 a 390 (eram 25) e 26,2 a 412 (eram 26,4). De 430 px em diante, é a do protótipo.
  - **Uma linha a mais em telas de até 899 px:** frases curtas, como "O cliente não acha a gente.", ocupam duas linhas, e não uma, até 719 px; perto de 899 px, as mais longas também. Alguns nomes e explicações ganham uma linha em parte das larguras.
  - **Uma linha a mais no computador:** de 900 a 1200 px, alguns nomes e explicações. De 1200 px em diante, "O que entra em um sistema aparece no outro." ocupa duas linhas, e não uma; de 1260 px em diante, é a única diferença.
  - Ajuste aprovado pela Lead em 2026-12-29 para telas de até 899 px. A parte do computador espera a confirmação dela.
- **"Como funciona" sem movimento:** a seção fica sem bot, como nas capturas da página, e não segue o caso geral do R-06. Decisão da Lead em 2026-12-27.
- **"Ver de novo", em Sob medida:** no protótipo, o botão só repete a cena, e no celular ela podia tocar fora da tela. No site, se o desenho não está inteiro à vista, a página rola só o necessário até ele antes de a cena começar. Ajuste aprovado pela Lead em 2026-12-29.
- **Começo da cena de Sob medida:** com 45% do cartão à vista, como no protótipo. No site, se a rolagem parar antes disso com parte do desenho na tela, a cena começa depois de 1 segundo, para a planta não ficar vazia. Ajuste aprovado pela Lead em 2026-12-29.
- **Apoio de Sob medida em telas de menos de 360 px:** a letra desce de 18 px para até 16 px, a 320 px, para o texto ter as mesmas linhas antes e depois de a fonte do site chegar. Correção pedida pela Lead em 2026-12-29.
- A fonte Figtree usada em `nao-encontrada/` tem licença aberta (SIL OFL 1.1).
