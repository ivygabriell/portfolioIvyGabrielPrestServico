# Regras de negócio

As regras têm o número do requisito em [requisitos.md](../../../../../processo/requisitos.md), que traz a necessidade e todos os critérios. Aqui fica cada regra, um exemplo e o arquivo de teste que a prova. O que só uma pessoa confere, como a comparação com o desenho aprovado, está marcado lá como `[manual]`.

## O que se publica

### R-01 · Dado privado não entra no repositório

O repositório recusa telefone, e-mail pessoal, chave e imagem fora da lista conhecida, nos arquivos e nos commits. A mensagem diz o arquivo e a linha, sem repetir o dado. Os dados de exemplo das telas passam só se estiverem na lista aprovada, cada um no arquivo dele.

| Situação                           | Resultado                             |
| ---------------------------------- | ------------------------------------- |
| Um telefone num arquivo de texto   | O envio para, com o arquivo e a linha |
| O telefone saiu no commit seguinte | O envio para do mesmo jeito           |
| Uma foto nova em `public/`         | Recusada: não está na lista           |

Provada em [tests/dados-privados/](../../../../../tests/dados-privados/verificacao.test.ts).

### R-02 · O site fica fechado até a publicação

A produção só se gera com o número do WhatsApp, as duas fotos e o endereço do site. Toda outra versão pede aos buscadores para não aparecer.

| Versão   | O que falta   | Resultado          |
| -------- | ------------- | ------------------ |
| Prévia   | Tudo          | Sai, com `noindex` |
| Produção | Uma das fotos | Não sai e diz qual |
| Produção | Nada          | Sai, sem `noindex` |

Provada em [ambiente.test.ts](../../../../../tests/trava/ambiente.test.ts), [build.test.ts](../../../../../tests/trava/build.test.ts) e [conferir-envio.test.ts](../../../../../tests/trava/conferir-envio.test.ts).

## A página inteira

### R-03 · Português e inglês

Português em `/`, inglês em `/en/`, com as mesmas seções na mesma ordem. Ninguém muda de idioma sem pedir. Quem troca em Dúvidas chega em Dúvidas. Um texto que falta numa das línguas derruba o build.

Provada em [idioma.spec.ts](../../../../../tests/tela/idioma.spec.ts) e [textos.test.ts](../../../../../tests/textos/textos.test.ts).

### R-04 · Navegação

O menu e o rodapé levam às mesmas sete seções. No celular, o menu abre por um botão e fecha ao escolher, ao tocar fora ou com Esc. No último caso, o foco volta ao botão. Sem JavaScript, os links continuam à vista.

Provada em [menu.spec.ts](../../../../../tests/tela/menu.spec.ts) e [moldura.spec.ts](../../../../../tests/tela/moldura.spec.ts).

### R-05 · Uma ação principal

"Vamos começar" é a única ação principal, com o mesmo texto em toda a página. Ela abre o WhatsApp com a mensagem pronta, na língua da página. O número e a mensagem mudam num ponto só.

| Página    | Com o número                                                              | Sem o número                                                            |
| --------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Português | WhatsApp com "Olá, Ivy! Quero marcar uma conversa sobre a minha empresa." | O aviso "Aqui abre o WhatsApp com a mensagem pronta.", que some sozinho |
| Inglês    | WhatsApp com a mensagem em inglês                                         | O mesmo aviso, em inglês                                                |

Provada em [whatsapp.spec.ts](../../../../../tests/tela/whatsapp.spec.ts), [conversa.spec.ts](../../../../../tests/tela/conversa.spec.ts) e [conversa.test.ts](../../../../../src/conversa.test.ts).

### R-06 · Os bots acompanham sem atrapalhar

Parado, um bot nunca cobre texto ou botão. Os olhos seguem o ponteiro, e um toque o faz pular. Sem interação, ele para de piscar em até 5 segundos. O leitor de tela não o anuncia.

Provada em [bot.spec.ts](../../../../../tests/tela/bot.spec.ts) e [bots.test.tsx](../../../../../src/movimento/bots.test.tsx).

### R-14 · Teclado, leitor de tela e movimento reduzido

A página segue a WCAG 2.2, nível AA. Tudo o que se faz com o mouse se faz com o teclado, com o foco à vista. Com movimento reduzido ou sem JavaScript, todo o texto aparece. No papel também: a letra sai escura e sem fundo, porque o navegador só imprime os fundos a pedido, e os botões de menu, som e tema ficam de fora.

Há uma exceção aceita. Com o zoom do navegador em 200%, o título do topo cresce até 1,75 vez, e não as 2 que o critério 1.4.4 pede. O motivo está em [processo/telas](../../../../../processo/telas/README.md).

| Situação                            | Serviços                     | Dúvidas                      |
| ----------------------------------- | ---------------------------- | ---------------------------- |
| Com JavaScript, até 899 px          | Cada uma abre e fecha só ela | Cada uma abre e fecha só ela |
| Com JavaScript, a partir de 900 px  | Uma frase aberta por vez     | Uma resposta aberta por vez  |
| Sem JavaScript, em qualquer tamanho | As onze abertas              | As dez abertas               |

Provada em [paginas.spec.ts](../../../../../tests/tela/paginas.spec.ts), [movimento-reduzido.spec.ts](../../../../../tests/tela/movimento-reduzido.spec.ts), [sem-javascript.spec.ts](../../../../../tests/tela/sem-javascript.spec.ts), [impressao.spec.ts](../../../../../tests/tela/impressao.spec.ts) e [espacamento.spec.ts](../../../../../tests/tela/espacamento.spec.ts).

### R-15 · Qualquer tela, sem espera

A página vale de 320 a 1920 px de largura, no Chrome, no Firefox e no Safari, sem sobra lateral nem texto cortado. A chegada da letra não a empurra. No perfil de celular, o conteúdo principal aparece em até 2,5 segundos.

Provada nos testes de tela de cada seção e em [lighthouserc.mjs](../../../../../lighthouserc.mjs).

### R-16 · Endereço errado

Um endereço que não existe responde 404, com "Esta página não existe." e o botão para o começo. O zero do 404 é um bot. A página não repete o endereço digitado.

| Endereço         | Língua da página |
| ---------------- | ---------------- |
| `/nao-existe`    | Português        |
| `/en/nao-existe` | Inglês           |

Provada em [nao-encontrada.spec.ts](../../../../../tests/tela/nao-encontrada.spec.ts).

### R-18 · Tema claro e escuro

A página abre sempre no claro, também com o aparelho no escuro ou com o escurecimento automático do navegador ligado, e um botão troca. A escolha vale até a página fechar, porque nada é guardado. As telas de exemplo ficam claras nos dois temas.

Provada em [tema.spec.ts](../../../../../tests/tela/tema.spec.ts).

### R-19 · Abertura com o nome

"IVY GABRIEL" cobre a página por cerca de 2 segundos e sai em até 2,5. No fim, a cor se fecha na forma em volta da foto do topo: o cartão ou o círculo. Um toque, uma tecla ou a rolagem encerra na hora. O leitor de tela não a anuncia.

| Quem chega                               | Vê a abertura |
| ---------------------------------------- | ------------- |
| Pelo endereço do site                    | Sim           |
| Por um link direto, como `/#duvidas`     | Não           |
| Recarregando, em qualquer ponto          | Sim           |
| Voltando ou avançando no histórico       | Não           |
| Trocando de idioma                       | Não           |
| Com movimento reduzido ou sem JavaScript | Não           |

Quem recarrega recomeça do topo, e a seção sai do endereço, também com a rede lenta. Se a fonte do site demorar mais de meio segundo, o nome aparece na fonte de reserva. Com movimento reduzido, quem recarrega fica onde estava. Quem volta ou avança no histórico fica no lugar em que estava.

Provada em [abertura.spec.ts](../../../../../tests/tela/abertura.spec.ts).

### R-21 · Movimento de títulos, menu e blocos

Cada entrada acontece uma vez e não desloca a página. Uma cena que anda sozinha só começa à vista e com a rolagem calma; passar direto não a gasta. O leitor de tela lê o título inteiro também durante o movimento.

Provada em [movimento.spec.ts](../../../../../tests/tela/movimento.spec.ts) e [depois.spec.ts](../../../../../tests/tela/depois.spec.ts).

### R-22 · Som só em resposta a um toque

Um clique, um toque ou uma tecla faz um som, um por vez e de até 0,6 segundo. Rolar, passar o mouse e as cenas são mudos. Um botão desliga tudo, até a página fechar. Nenhuma informação existe só no som. No iPhone, o som toca também no silencioso, no volume de mídia, e a música de outro aplicativo pode parar no primeiro toque. Desligar o som ou sair da aba devolve o áudio do aparelho.

| Ação                                | Som                     |
| ----------------------------------- | ----------------------- |
| Escolher "Automação" no topo        | A nota da segunda opção |
| Escolher de novo a opção já marcada | O toque curto           |
| Rolar a página inteira              | Nenhum                  |
| Tocar com o áudio interrompido      | Nenhum; o seguinte sai  |

Provada em [som.spec.ts](../../../../../tests/tela/som.spec.ts), [ouvinte.test.ts](../../../../../src/som/ouvinte.test.ts) e [iphone.test.ts](../../../../../src/som/iphone.test.ts).

## As seções

### R-07 · Topo

A frase começa em "A tecnologia certa para a sua empresa começa aqui." O início troca entre IA, automação, sistema, atendimento e site, junto com a cor, a tela e o bot. A troca passa uma vez pelos cinco e volta ao começo. Nada cobre o rosto da foto.

Até 559 px de largura, a tela e a foto ficam lado a lado num cartão, antes de "Vamos começar". A 390 × 780 px, do título a esse botão cabe tudo na primeira tela. De 560 px em diante, a foto fica num círculo.

| Durante a troca                 | Resultado                      |
| ------------------------------- | ------------------------------ |
| Escolher "Sistema"              | Para em "O sistema certo"      |
| Tocar em outro ponto do topo    | Para na frase que está na tela |
| Chegar aos botões com o teclado | Para                           |
| Rolar com o dedo                | Continua                       |

Provada em [topo.spec.ts](../../../../../tests/tela/topo.spec.ts).

### R-08 · Serviços

Onze frases que se ouvem numa empresa. Até 899 px, cada uma abre para baixo, no lugar: a página não anda, as outras continuam abertas, e tocar na aberta a fecha. A partir de 900 px, fica uma aberta por vez, e abrir outra não muda a altura da seção nem tira a frase escolhida da tela. Quando o tablet gira e passa dessa largura, fica aberta a última tocada, e a página leva até ela quem estava na seção. Na volta, continua aberta só ela. A cena da automação anda sem parar enquanto está à vista, e por isso tem um botão de pausa.

![Serviços com a primeira frase aberta: "Todo dia o mesmo copia e cola.", o serviço Automação de processos e um notebook com quatro fluxos](../../../tela-servicos.png)

| Frase                                      | Serviço                            |
| ------------------------------------------ | ---------------------------------- |
| "Todo dia o mesmo copia e cola."           | Automação de processos             |
| "O cliente espera horas por uma resposta." | Atendimento automático no WhatsApp |
| "Cada um tem uma planilha."                | Sistema web sob medida             |

Provada em [servicos.spec.ts](../../../../../tests/tela/servicos.spec.ts).

### R-20 · IA na sua operação

Oito blocos da operação cercam um lugar vago. O bot procura e se encaixa nele. O texto não cita ferramenta ou fornecedor de IA e não promete resultado.

Provada em [ia.spec.ts](../../../../../tests/tela/ia.spec.ts).

### R-09 · As quatro etapas

Conversa, proposta, construção e entrega, desenhadas por uma linha que segue a rolagem. Rolar de volta desfaz o desenho. Para o leitor de tela, é sempre uma lista ordenada de quatro itens.

Numa janela baixa e larga, como a de muitos notebooks, a letra dos textos das etapas diminui com o desenho, até 15 px, para um texto não entrar no outro. Se mesmo assim não couberem, a seção não acompanha a rolagem: as quatro aparecem prontas, lado a lado ou em coluna.

Embaixo delas, uma linha fala com quem já tem algo pronto ou pela metade: o trabalho começa pela análise do que dá para aproveitar e segue até melhorar ou finalizar. Ela fica à vista durante toda a rolagem, também numa janela baixa.

Provada em [como-funciona.spec.ts](../../../../../tests/tela/como-funciona.spec.ts) e [linha.test.ts](../../../../../src/secoes/como-funciona/linha.test.ts).

### R-10 · Sob medida

Dois cartões lado a lado: um modelo pronto, parado, e um projeto que se monta até virar o site e o atendimento de uma cafeteria. A cena toca uma vez, em até 5 segundos, e "Ver de novo" a repete. Quem visita não escolhe nada.

Provada em [sob-medida.spec.ts](../../../../../tests/tela/sob-medida.spec.ts).

### R-17 · Trabalhos

Uma janela de navegador com cinco categorias. Cada trabalho leva ao site dele e todo exemplo tem o selo "Projeto demonstrativo". Acrescentar um trabalho não mexe no desenho.

![Trabalhos na categoria Sistemas: três cartões, todos com o selo Projeto demonstrativo](../../../tela-trabalhos.png)

Os doze trabalhos aparecem sempre, na prévia e na produção.

| Trabalho     | O que o clique faz |
| ------------ | ------------------ |
| Com endereço | Abre o site        |
| Sem endereço | Mostra um aviso    |

Provada em [trabalhos.spec.ts](../../../../../tests/tela/trabalhos.spec.ts) e [gerar.test.ts](../../../../../src/gerar.test.ts).

### R-11 · Sobre mim

Quatro verbos, um ativo por vez: converso, desenho, construo e entrego. A passagem vai uma vez pelos quatro e para no primeiro. Embaixo ficam quatro promessas, sempre à vista. A seção não traz currículo, lista de tecnologias ou prêmio.

Provada em [sobre-mim.spec.ts](../../../../../tests/tela/sobre-mim.spec.ts) e [fotos.spec.ts](../../../../../tests/tela/fotos.spec.ts).

### R-12 · Dúvidas

Dez perguntas, a começar por "Quanto custa?". Elas abrem e fecham como as frases de Serviços: cada uma por si até 899 px, e uma por vez a partir de 900 px. Nas duas seções, a busca do navegador acha também o texto fechado e o abre, nos navegadores que têm esse recurso. Prazo e garantia são só os que Ivy escreveu, e nenhuma resposta traz valor em dinheiro.

| Pergunta                 | Resposta                                                  |
| ------------------------ | --------------------------------------------------------- |
| "De quem fica o código?" | "Seu, após o pagamento final."                            |
| "E depois da entrega?"   | "Faço correções por 15 dias e ofereço planos de suporte." |

Provada em [duvidas.spec.ts](../../../../../tests/tela/duvidas.spec.ts).

### R-13 · Chamada final

Cinco bots trazem uma placa com "Traga o problema.", a frase da reunião e o botão, uma vez, em até 3 segundos. A frase diz que a reunião é diretamente com Ivy Gabriel e que a consultoria é gratuita. O teclado alcança o botão antes de a placa chegar. A entrada não cria rolagem lateral.

Provada em [chamada-final.spec.ts](../../../../../tests/tela/chamada-final.spec.ts).
