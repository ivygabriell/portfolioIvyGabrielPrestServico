# Arquitetura

O projeto tem três ambientes de execução. O build roda no Node, uma vez, e desenha as páginas. O navegador recebe o HTML pronto e o completa. O servidor devolve arquivos, e no computador de quem desenvolve é um programa do próprio projeto.

![O código de src e os dados de privado entram no build, que grava o site pronto em dist; o servidor o entrega ao navegador](../../../pecas-light.png)

## Peças

| Peça              | Onde                                                        | Papel                                                               |
| ----------------- | ----------------------------------------------------------- | ------------------------------------------------------------------- |
| Build             | [scripts/build.mjs](../../../../../scripts/build.mjs)       | Ordena os passos, soma o JavaScript e apaga a saída se algo falha   |
| Trava da produção | [scripts/ambiente.mjs](../../../../../scripts/ambiente.mjs) | Decide se a versão é prévia ou produção e o que falta para ela sair |
| Fotos             | [scripts/fotos.mjs](../../../../../scripts/fotos.mjs)       | Confere, reduz e grava as fotos no lugar das silhuetas              |
| Gerador           | [src/gerar.tsx](../../../../../src/gerar.tsx)               | Desenha o HTML das quatro páginas                                   |
| Navegador         | [src/navegador.tsx](../../../../../src/navegador.tsx)       | Liga o React, o movimento e o som                                   |
| Páginas           | [src/paginas/](../../../../../src/paginas/Inicio.tsx)       | O documento, a página inicial e a de endereço errado                |
| Seções            | [src/secoes/](../../../../../src/secoes/Secao.tsx)          | Uma pasta para cada uma; uma seção não importa a outra              |
| Telas de exemplo  | [src/aparelhos/](../../../../../src/aparelhos/LEIA.md)      | Notebooks e celulares com telas feitas em HTML e CSS                |
| Conversa          | [src/conversa.ts](../../../../../src/conversa.ts)           | O ponto único que decide o que "Vamos começar" faz                  |
| Servidor local    | [scripts/servir.mjs](../../../../../scripts/servir.mjs)     | Responde como a Cloudflare                                          |

## O build

1. **Decide a versão.** Procura as fotos em `privado/` e lê as variáveis de ambiente. Qualquer valor desconhecido é erro, para um nome digitado errado não virar prévia em silêncio.
2. **Empacota.** O Vite gera o estilo e três scripts de entrada: um para cada idioma e o da abertura. O nome de cada um termina num código que muda com o conteúdo. O que os idiomas dividem fica num arquivo comum.
3. **Põe as imagens.** Copia `public/`, com as silhuetas, e grava por cima as fotos que existirem.
4. **Desenha o HTML.** O React gera cada página com `prerenderToNodeStream`. Um erro dentro de um componente derruba o build, em vez de deixar um vazio na página.
5. **Pesa e grava.** Soma os scripts do HTML e tudo o que eles importam. Se passar de 90.000 bytes, falha.

O build recusa gravar numa pasta que já existe, a não ser `dist/`, e numa que o Git veria.

## A chegada

1. **O nome abre.** Um script pequeno, no começo do documento e depois do estilo, roda antes da primeira pintura e cobre a página. Se a letra não chega em meio segundo, ele desiste. Se ele próprio falha no meio, o estilo descobre a página em 2,5 segundos.
2. **O React assume.** O HTML do build e o primeiro desenho do navegador precisam ser iguais. Por isso o número, que só a produção tem, é lido do próprio HTML. A lista de trabalhos também, para não pesar no script.
3. **O som se grava.** Todos os efeitos ficam numa gravação só, feita fora da linha principal da página. Sem suporte a áudio, a página segue muda e sem erro.
4. **A pessoa rola.** A primeira interação pede o arquivo de movimento, uma vez só. Quem abre um link direto para uma seção já o recebe na chegada.
5. **A página responde.** Cada seção liga o seu movimento quando o arquivo chega. O que já está à vista não se esconde nem salta.

## Telas prontas no HTML

As telas de exemplo somam milhares de elementos. Cada uma é um componente que só o build desenha; no navegador, o React encontra o lugar dela e o deixa como está. O projeto chama isso de **ilha**. O ganho é de script: a tela não pesa na abertura. O preço é que ela não muda depois de pronta, e para trocar de tela a seção monta todas e esconde as outras. As regras estão no [contrato das telas](../../../../../src/aparelhos/LEIA.md), e as medidas, na [decisão 001](../../../../../processo/decisoes/001-telas-vivas.md).

## Movimento

O React cuida do que a pessoa escolhe. O que muda a cada quadro é escrito direto no elemento, fora do React, para a página não ser redesenhada 60 vezes por segundo. Um laço só anima os bots, e ele para quando a cena sai da tela, quando a aba se esconde ou depois de 5 segundos sem interação.

O estado parado do CSS é sempre o desenho final. Sem script, com o arquivo atrasado, no papel ou com movimento reduzido, é ele que aparece. O [contrato do movimento](../../../../../src/movimento/LEIA.md) diz como uma seção nova entra nisso.

## Som

Um ouvinte só, no documento, decide o som de cada clique pela marca `data-som` do elemento. A nota muda com a posição do elemento entre os iguais. O som novo apaga o anterior, e o que não sai em 0,3 segundo é descartado. O toque com o dedo tem até 1 segundo enquanto o aparelho liga o áudio.

No celular, o navegador só libera o áudio quando o dedo solta, e é aí que ele abre. O iPhone pode interromper o áudio e não o devolver, às vezes sem mudar o estado que informa. Por isso o tocador confere o relógio do áudio: se ele parou, o toque seguinte abre outro.

No Safari do iPhone e do iPad, o toque que abre o áudio também pede à **sessão de áudio**, a parte do navegador que diz ao aparelho como tratar o som da página, o tipo de mídia (`playback`). Com ele, o site toca mesmo no silencioso, por decisão de 2026-12-31, e a música de outro aplicativo pode parar. Desligar o som ou esconder a aba devolve o tipo automático e pausa o áudio. A tabela das marcas está no [contrato do som](../../../../../src/som/LEIA.md).

## Fotos

O repositório guarda uma silhueta para cada arquivo de foto servido, com o mesmo nome e o mesmo tamanho. O build troca uma pela outra. A página não sabe qual das duas mostra, e um teste de posição vale para as duas. A foto só passa se for um WebP inteiro, na medida exata; a do topo precisa de fundo transparente. O [contrato das fotos](../../../../../src/fotos/LEIA.md) traz os enquadramentos.

## Letra

A Figtree vem do próprio site. A troca de letra pode mudar onde a linha quebra e empurrar a página. Três medidas evitam isso: a da Figtree, a da reserva, que é a letra do aparelho ajustada em [fonte.css](../../../../../src/estilos/fonte.css), e a da Arial, que o Firefox usa na espera. A largura máxima de cada texto é escolhida para dar as mesmas linhas nas três, com folga para a letra variar de um sistema a outro. Mudar um texto pode pedir uma largura nova, e o teste da seção diz qual.

## Segurança

O site não tem login, banco, formulário ou envio de dados. O que há para proteger é o que se publica e o que o navegador aceita rodar.

| Risco                               | Controle                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------ |
| Dado privado no repositório público | `check:privado`, no gancho do Git e no CI                                                  |
| Script estranho na página           | Política de conteúdo só com o próprio site, sem nada em linha                              |
| A página dentro de outra            | `frame-ancestors 'none'`                                                                   |
| Dependência com falha conhecida     | `check:vulnerabilidades` no CI                                                             |
| Prévia enviada no lugar da produção | `check:envio`                                                                              |
| Publicação sem querer               | Nenhum comando de envio e nenhum endereço no [wrangler.json](../../../../../wrangler.json) |

## Testes

| Nível                        | Ferramenta                                                | O que cobre                                                                       |
| ---------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Contas, regras e componentes | Vitest                                                    | Movimento, textos, trava da produção, dados privados e o estado de cada seção     |
| Tela                         | Playwright, nos motores do Chrome, do Firefox e do Safari | Escolhas, teclado, idiomas, temas, papel, sem JavaScript e com movimento reduzido |
| Acessibilidade               | axe, dentro dos testes de tela                            | Cada seção, nas duas línguas e nos dois temas                                     |
| Carregamento                 | Lighthouse                                                | As metas de tempo e de peso, na mediana de cinco medições                         |

Todo teste de tela passa por uma guarda, em [tela.ts](../../../../../tests/tela/apoio/tela.ts). Ela reprova o teste se aparecer erro no console, violação da política de conteúdo, cookie, pedido a outro domínio ou um aparelho sem a tela dentro. Os testes que esperam o som sair rodam no Chromium e no WebKit; a imagem do CI não tem saída de áudio para o Firefox.
