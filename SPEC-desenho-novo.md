# Spec: desenho novo do site

Situação: **aprovada pela pessoa em 2026-12-28**, com a página inteira, os textos nas duas línguas e os trabalhos de exemplo. No mesmo dia, ela aprovou a segunda revisão: a copy completa, IA e Automação no topo, as telas vivas e o som só de clique. As escolhas técnicas são da Lead. Muda a [`SPEC.md`](SPEC.md). Onde as duas divergem, vale esta. O resto da `SPEC.md` continua valendo, inclusive as metas.

Os textos estão em `processo/textos-desenho-novo.md`; cada tarefa passa a sua seção para o `processo/textos.md` junto com o código.

## O que muda

| Assunto           | Antes                                          | Agora                                                                              | Requisito              |
| ----------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------- |
| Ação principal    | "Pedir orçamento", um aviso até o chat existir | "Vamos começar", que abre o WhatsApp                                               | R-05                   |
| Trava da produção | faltar chat, foto ou endereço                  | faltar número do WhatsApp, uma das fotos ou endereço                               | R-02                   |
| Seções            | sete                                           | nove, com Trabalhos e IA na sua operação                                           | R-17, R-20             |
| Abertura          | nenhuma                                        | o nome em tela cheia, por 2 segundos                                               | R-19                   |
| Tema              | só claro                                       | claro e escuro                                                                     | R-18                   |
| Sob medida        | uma chave entre pronta e sob medida            | o pronto ao lado de algo que se constrói                                           | R-10                   |
| Movimento         | só os bots                                     | títulos, menu e blocos também                                                      | R-21                   |
| Som               | nenhum                                         | efeitos curtos, só em resposta a um clique, com botão para desligar                | R-22                   |
| Topo              | só a tela de exemplo                           | a foto de perfil, com a tela na frente; IA, automação, sistema, atendimento e site | R-07                   |
| Telas de exemplo  | desenho simples                                | telas vivas, com conteúdo e fotos de exemplo, dentro de notebook ou celular        | R-07, R-08, R-10, R-17 |
| Chat com IA       | a pessoa faria depois                          | fora                                                                               | R-05                   |

## Como cada parte funciona

- **Número do WhatsApp.** O build lê a variável `WHATSAPP` ou, no computador da pessoa, `privado/whatsapp.txt`, que o Git ignora. O número aparece no HTML publicado, porque é assim que o link funciona, mas não entra no repositório, nos testes nem nas capturas. Os testes usam um número falso que o `check:privado` aceite.
- **Botão.** Com número, é um link comum para o WhatsApp, e por isso funciona sem JavaScript. Sem número, só na prévia, mostra o aviso. O ponto único continua em `src/orcamento.ts`, que muda de nome.
- **Tema.** As cores saem de propriedades CSS, e `prefers-color-scheme` escolhe o tema antes da primeira pintura, sem script em linha. O botão põe um atributo no `<html>`, que vale até a página fechar. Nada é guardado.
- **Abertura (R-19).** Um script externo pequeno, carregado antes da primeira pintura, decide se ela aparece, porque a política de conteúdo não aceita script em linha. O texto da página já está no HTML por baixo. Se ela piorar o LCP além da meta, quem muda é a abertura, não a meta.
- **Movimento (R-21).** O HTML já traz os títulos inteiros. O script separa as letras só na hora de animar e devolve o texto normal no fim. O estado escondido só existe depois que o script roda, para nada sumir sem ele. A base comum vem antes das seções; cada seção só a usa.
- **Fotos (R-07, R-11).** São duas: `privado/foto-topo.webp`, de perfil, e `privado/foto.webp`, de frente. Cada uma tem a sua silhueta, usada quando o arquivo falta e em todo teste e captura. A do topo carrega junto com a página, com prioridade e em mais de um tamanho, porque pode ser o maior elemento da abertura; a de Sobre mim carrega só perto da tela.
- **Som (R-22).** Web Audio, sem arquivo e sem biblioteca. Todos os sons são gravados uma vez, em silêncio, numa fita só (`OfflineAudioContext`), e cada clique toca um trecho dela: com o computador ocupado, nada estala nem atrasa. Um ouvinte só, na página, decide qual som cada clique pede; a seção apenas marca o elemento. A gravação não pode atrasar o carregamento.
- **Sob medida (R-10).** A cena é uma lista de animações que termina no estado parado do CSS. Por isso, sem movimento ou sem script, vale o desenho final.
- **Telas de exemplo.** No protótipo, são HTML e CSS de verdade, com texto na fonte do site e fotos de exemplo, e encolhem junto com o aparelho. São mudas para o leitor de tela e não recebem foco. Se forem para o JavaScript, o limite de 90 KB corre risco: a junção de teste das quatro seções antigas já dava 76 KB. A primeira tarefa mede as opções e escolhe uma que mantenha o texto na fonte do site, a política de conteúdo sem `unsafe-inline` e a página dentro das metas. A escolha vira um registro em `processo/decisoes/`.

## Riscos

| Risco                                               | Efeito                   | Resposta                                                                                                 |
| --------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------- |
| O número entra no histórico público                 | não se desfaz            | trilha Profundo na T24, com o `security-auditor`; `check:privado` já recusa telefone                     |
| As telas vivas estouram 90 KB ou atrasam a abertura | o PR não passa           | medir na T26, antes das seções; as fotos de exemplo carregam só perto da tela                            |
| A foto do topo atrasa a abertura                    | o LCP passa de 2,5 s     | tamanhos menores no celular; medir com a foto real no computador da pessoa, porque o CI só vê a silhueta |
| O tema escuro deixa texto sem contraste             | parte das pessoas não lê | axe nos dois temas, em cada seção                                                                        |
| Os PRs #46 a #49 seguem o desenho antigo            | retrabalho               | aproveitar a estrutura na mesma branch, com os textos e o desenho novos, antes de integrar               |

## Limites que mudam

- **Sempre:** o desenho sai das capturas de `processo/telas/`; na dúvida, do protótipo `viva/`.
- **Pergunte antes:** o que mude um texto ou um desenho aprovado.
- **Nunca:** o número do WhatsApp ou uma das fotos no repositório, nos testes ou nas capturas; afrouxar os 90 KB ou o LCP para um desenho caber.

## Fora desta versão

- Os sites de cada trabalho: são outros projetos, com spec própria.
- Lembrar o tema escolhido ou que a abertura já foi vista: exigiria guardar dado no aparelho.

## Em aberto, com a pessoa

- **Só para publicar:** os trabalhos que ficam e o site de cada um, o número do WhatsApp, as duas fotos, o domínio e o plano da hospedagem.

## Pronto quando

Os critérios `[auto]` de R-01 a R-22 passam no CI, nas duas línguas e nos dois temas, e a pessoa aprova cada seção comparada com as capturas. Publicar continua sendo outra entrega, com aprovação própria.
