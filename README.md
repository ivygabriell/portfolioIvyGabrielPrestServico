<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.png">
  <img src="docs/assets/banner-light.png" alt="Site de serviços de Ivy Gabriel, Engenheiro de Software: a tecnologia certa para a sua empresa começa aqui. Cinco bots redondos olham para a frase.">
</picture>

# Site de serviços de Ivy Gabriel

É o site em que Ivy Gabriel, Engenheiro de Software, vende serviços de tecnologia para empresas: IA, automação, sistemas, atendimento e sites. Cada parte da página leva ao mesmo passo, "Vamos começar", que abre o WhatsApp com uma mensagem pronta. A página existe em português e em inglês, nos temas claro e escuro.

O site está no ar, em endereço provisório. Os trabalhos que ele mostra são **projetos demonstrativos**, criados como exemplo: as empresas, as pessoas e os valores dentro das telas são inventados.

[Comece aqui](#comece-aqui) para rodar no seu computador.

## A página em movimento

O início da frase passa uma vez pelos cinco serviços, junto com a cor e com a tela de exemplo. Escolher um serviço, ou tocar em qualquer ponto do topo, para a troca. Em Serviços, quem visita procura a frase que ouve na própria empresa, e o cartão abre com o serviço que a resolve.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/demonstracao-poster.png">
  <img src="docs/assets/demonstracao.gif" alt="O nome IVY GABRIEL abre a página; a frase do topo passa de tecnologia para automação e depois para site; em Serviços, a frase &quot;O cliente espera horas por uma resposta&quot; abre o atendimento automático no WhatsApp">
</picture>

O perfil claro no círculo é uma silhueta. Ela ocupa o lugar da foto de Ivy em tudo o que é público.

A página abre no tema claro, e o botão da lua troca para o escuro. No escuro, a página muda de cor e as telas de exemplo continuam claras. Esta é a seção Sob medida, que põe um modelo pronto ao lado de um projeto feito para uma cafeteria:

<img src="docs/assets/tela-escuro.png" alt="Sob medida no tema escuro: à esquerda, um site de modelo em cinza; à direita, o site e o atendimento de uma cafeteria, feitos para ela">

## As peças

O site é entregue pronto. Um programa de build roda uma vez, desenha as páginas e grava arquivos; a hospedagem só os devolve, sem código no servidor, banco de dados ou formulário.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/pecas-dark.png">
  <img src="docs/assets/pecas-light.png" alt="O código de src e os dados de privado entram no build, que grava o site pronto em dist; o servidor o entrega ao navegador, onde o React assume o HTML">
</picture>

- **Código**, em [`src/`](src/). Cada uma das nove seções tem a própria pasta em [`src/secoes/`](src/secoes/), com o componente, o estilo, os textos nas duas línguas e os testes.
- **Dados privados**, em `privado/`. O repositório é público e as fotos e o número do WhatsApp não podem entrar nele. Eles ficam numa pasta que o Git ignora, só no computador de Ivy.
- **Build**, em [`scripts/build.mjs`](scripts/build.mjs). Junta os dois, pesa o JavaScript de cada página e para se faltar algo.
- **Site pronto**, em `dist/`: a página inicial e a de endereço errado, cada uma em duas línguas.
- **Navegador**, que mostra esse HTML e depois liga o React, a partir de [`src/navegador.tsx`](src/navegador.tsx).

O servidor do diagrama é o [`scripts/servir.mjs`](scripts/servir.mjs), que responde como a Cloudflare responderia com o [`wrangler.json`](wrangler.json) e o [`_headers`](public/_headers). Um recurso da Cloudflare que ele não imita vira erro, para um teste não passar por engano.

## Do código às quatro páginas

`npm run build` transforma o código em quatro arquivos HTML. Num clone novo, sai a prévia, com a silhueta e sem número.

1. **Decide a versão.** O [`ambiente.mjs`](scripts/ambiente.mjs) escolhe entre prévia e produção. A produção exige as duas fotos, um número de WhatsApp válido e o endereço do site. Essa é a **trava da produção**: sem um deles, o build termina com a lista do que falta. A prévia sai com `noindex`, a marca que pede aos buscadores para não a mostrar.
2. **Empacota.** O [Vite](vite.config.ts), que junta e reduz os arquivos do código, gera um estilo só, um script para cada idioma e o da abertura. Quem lê em português não baixa os textos em inglês.
3. **Põe as imagens.** O [`fotos.mjs`](scripts/fotos.mjs) troca a **silhueta** pela foto de mesmo nome, se ela existir. O HTML e o JavaScript são iguais nos dois casos, e por isso os testes valem para os dois. A imagem gravada sai sem os metadados da câmera, que podem trazer lugar e data.
4. **Desenha o HTML.** O [`gerar.tsx`](src/gerar.tsx) roda os componentes de React uma vez e guarda o resultado. O texto chega antes de qualquer script, e a página se lê sem JavaScript.
5. **Pesa e grava.** O build soma os scripts que cada página carrega ao abrir, comprimidos. Acima de **90.000 bytes**, ele falha e apaga o que gravou. Só o React ocupa cerca de 68.000, e o limite acusa logo uma biblioteca pesada.

Se um texto existe numa língua e falta na outra, nada disso começa: o tipo de [`textos/tipos.ts`](src/textos/tipos.ts) obriga as duas a ter as mesmas chaves, e a conferência de tipos vem antes.

## Da chegada à primeira interação

Alguém abre o site no celular. O conteúdo já está no HTML, e cada passo acrescenta alguma coisa a ele.

1. **O nome abre.** "IVY GABRIEL" sobe em tela cheia, e a cor se fecha até virar o cartão do topo, ou o círculo, em telas de 560 px de largura em diante. Dura cerca de 2 segundos; um toque, uma tecla ou a rolagem encerra antes. Quem recarrega a página a vê de novo e recomeça do topo, em qualquer ponto. Se a fonte do site atrasar, o nome sobe na letra reserva. Quem volta pelo histórico, troca de idioma ou abre o link de uma seção não a vê. O script de [`src/abertura/`](src/abertura/) é separado e não espera o React.
2. **O React assume.** O [`navegador.tsx`](src/navegador.tsx) faz a **hidratação**: o React percorre o HTML que já está na tela e liga nele os botões, as abas e as perguntas, sem desenhar tudo de novo. As telas dentro dos notebooks e celulares ficam de fora, porque não respondem a clique; elas continuam como HTML e não pesam no script.
3. **O som se grava.** Os efeitos são criados pelo próprio navegador, com a **Web Audio**, sem arquivo de áudio. Quando a página fica ociosa, a [`fita.ts`](src/som/fita.ts) grava todos em silêncio, em sequência. Tocar vira ler um trecho pronto, e o clique soa na hora mesmo com o aparelho ocupado. O áudio só abre no primeiro toque, quando o dedo solta, porque antes disso o navegador não deixa sair som. Se o celular o interrompe e não o devolve, o [`tocador.ts`](src/som/tocador.ts) abre outro no toque seguinte. No iPhone, o som sai também no silencioso, no volume de mídia, e a música de outro aplicativo pode parar.
4. **A pessoa rola.** Rolar, tocar, mover o ponteiro ou usar uma tecla faz o [`depois.ts`](src/movimento/depois.ts) pedir o arquivo de movimento das seções. Ele fica fora da abertura para caber no limite de 90.000 bytes.
5. **A página responde.** Com o [`movimentos.ts`](src/secoes/movimentos.ts), as cenas andam quando estão à vista. Cada clique faz um som, um por vez, e um botão no cabeçalho desliga todos.

Se o arquivo de movimento não chega, a página continua inteira e parada, e os botões respondem. Quem pede menos movimento no aparelho vê as cenas prontas, sem a abertura.

## Tecnologias e conceitos

**Nada em linha.** As respostas levam uma **política de conteúdo** (CSP), a regra que diz ao navegador de onde aceitar código. Aqui só vale o que vem do próprio site em arquivo: um script ou estilo escrito dentro do HTML é barrado, e um script de outro domínio também. Por isso o código não usa `style=`, e o [`_headers`](public/_headers) não abre exceção. O ESLint recusa o que quebraria a regra.

**A mesma quebra de linha em três letras.** A página usa a Figtree, servida pelo próprio site. Enquanto ela não chega, o navegador mostra outra letra: a **reserva** de [`fonte.css`](src/estilos/fonte.css), que é a letra do aparelho ajustada às medidas da Figtree, ou a Arial pura, no caso do Firefox. Se uma palavra mudasse de linha na troca, a página pularia. Os textos do topo, de Serviços, de Trabalhos e de Dúvidas têm uma largura máxima medida para quebrar igual nas três letras, com folga, e um teste acusa a largura que deixou de servir.

**Um ponto só para a conversa.** Todo "Vamos começar" passa por [`conversa.ts`](src/conversa.ts). Com o número, é um link comum para o WhatsApp e funciona sem JavaScript. Sem número, na prévia, o clique mostra um aviso.

**Nada guardado.** O tema e o som voltam ao começo quando a página fecha. O site não usa cookie nem armazenamento, e não pede nada a outro domínio; os testes de tela falham se isso mudar.

## Comece aqui

É preciso ter o [Node](https://nodejs.org/) 24.15 ou mais novo, com o npm, e o Git.

```bash
git clone https://github.com/ivygabriell/portfolioIvyGabrielPrestServico.git
cd portfolioIvyGabrielPrestServico
npm ci
npm run dev
```

O último comando gera o site e mostra o endereço local, `http://localhost:4173/`. A página abre em português; em `/en/`, em inglês. As fotos aparecem como silhuetas, e "Vamos começar" mostra o aviso "Aqui abre o WhatsApp com a mensagem pronta." Nenhuma configuração é necessária.

O `npm ci` também liga um gancho do Git, que confere os commits antes de cada `git push` e recusa telefone, e-mail, chave ou imagem desconhecida.

## Uso

Depois de mudar o código, rode `npm run dev` de novo: ele serve o site gerado, igual ao que vai ao ar, e não atualiza sozinho.

| Para                                                    | Comando                                      |
| ------------------------------------------------------- | -------------------------------------------- |
| Gerar o site em `dist/`                                 | `npm run build`                              |
| Servir o `dist/` com os cabeçalhos e as páginas de erro | `npm run servir`, em `http://127.0.0.1:4321` |
| Conferir tipos, lint e formato                          | `npm run check`                              |
| Rodar os testes rápidos                                 | `npm test`                                   |
| Conferir tudo antes de entregar, depois do `git add`    | `npm run check:tarefa`                       |
| Medir o carregamento no perfil de celular               | `npm run build` e `npm run lhci`             |

Para mudar um texto, edite o `pt.ts` e o `en.ts` da seção e a linha dela em [`processo/textos.md`](processo/textos.md): um teste compara os dois. Um trabalho novo é uma entrada na lista de [`lista.textos.ts`](src/secoes/trabalhos/lista.textos.ts); o desenho da seção se ajeita à quantidade.

A versão de produção sai só no computador de Ivy, com as fotos e o número em `privado/`:

```bash
AMBIENTE=producao SITE_URL=https://example.com npm run build
npm run check:envio
```

Num clone comum, o primeiro comando para e lista o que falta. O segundo confere o `dist/` e recusa a prévia, a silhueta e qualquer arquivo que não seja do site. Nenhum comando do projeto publica.

## Documentação

- [Documentação técnica](docs/technical/documentacao-tecnica.pdf), em PDF: as regras de negócio com exemplos, a arquitetura, a operação e a referência dos comandos.
- [Decisões](processo/decisoes/): as [telas prontas no HTML](processo/decisoes/001-telas-vivas.md), as [fotos fora do repositório](processo/decisoes/002-fotos-locais.md), a [hospedagem](processo/decisoes/003-hospedagem-na-cloudflare.md) e o [movimento depois da abertura](processo/decisoes/004-movimento-depois-da-abertura.md).
- [Especificação](SPEC.md), com a [revisão do desenho](SPEC-desenho-novo.md), e as [metas de qualidade](CONSTRAINTS.md).
- Contratos para quem mexe no código: [telas e aparelhos](src/aparelhos/LEIA.md), [movimento](src/movimento/LEIA.md), [som](src/som/LEIA.md) e [fotos](src/fotos/LEIA.md).

## Por dentro

```
src/
  gerar.tsx       desenha o HTML no build
  navegador.tsx   liga o React no navegador
  abertura/       o nome em tela cheia
  secoes/         uma pasta para cada seção
  aparelhos/      as telas de exemplo, em notebooks e celulares
  movimento/      os bots e as entradas
  som/            os efeitos de clique
  fotos/          as duas fotos e as medidas delas
  textos/         o que várias seções usam, em português e inglês
  estilos/        cores, letra e base
public/           o que vai ao ar como está, com as silhuetas
scripts/          build, servidor e verificações
tests/            testes de tela, das metas e das travas
processo/         requisitos, textos, telas aprovadas e decisões
docs/             esta documentação e a origem das imagens
```

As imagens daqui saem de `node docs/assets/src/gerar.mjs`, que gera o site com a silhueta, confere que não há foto nem número e o fotografa; o GIF precisa do `ffmpeg`. O PDF sai de `node docs/assets/src/pdf.mjs`.

## Testes

Os testes rápidos usam o Vitest e ficam ao lado do código ou em [`tests/`](tests/). Os **testes de tela** abrem o site num navegador de verdade, com o Playwright, em três larguras. Eles rodam nos motores do Chrome, do Firefox e do Safari, porque a animação presa à rolagem e a chegada da letra se comportam de um jeito em cada um. Neles também roda o axe, que procura falhas de acessibilidade.

```bash
npx playwright install
FOTOS=silhueta WHATSAPP= npm run build
npm run test:tela
```

O primeiro comando baixa os três navegadores. A suíte inteira é longa; `npm run test:tela -- idioma.spec.ts --project=chromium-desktop` roda um arquivo só. O [CI](.github/workflows/ci.yml) roda tudo a cada envio, e uma mudança só entra na `main` com os sete checks verdes.

## Limites

- O site está em endereço provisório: falta o domínio próprio. Os trabalhos ainda não têm site, e o clique em cada um mostra um aviso.
- O CI mede o carregamento com a silhueta. Com as fotos, a medição é feita no computador de Ivy.
- Com o zoom do navegador em 200%, o título do topo cresce até 1,75 vez, e não 2. É a exceção aceita ao critério 1.4.4 da WCAG.
- As telas de exemplo encolhem com regras de CSS que pedem Chrome 111, Firefox 110 ou Safari 16, ou mais novos.

## Ajuda

Dúvidas e defeitos vão para as [issues do repositório](https://github.com/ivygabriell/portfolioIvyGabrielPrestServico/issues). O projeto é mantido por Ivy Gabriel. A letra Figtree é distribuída pela [SIL Open Font License](public/figtree-OFL.txt); o restante do código não tem licença de uso declarada.
