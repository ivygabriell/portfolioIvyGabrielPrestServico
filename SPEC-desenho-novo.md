# Spec: desenho novo do site

Situação: desenho e português **aprovados pela pessoa em 2026-12-28**; as escolhas técnicas são da Lead. Muda a [`SPEC.md`](SPEC.md). Onde as duas divergem, vale esta. O resto da `SPEC.md` continua valendo, inclusive as metas.

Os textos estão em `processo/textos-desenho-novo.md`; cada tarefa passa a sua seção para o `processo/textos.md` junto com o código.

## O que muda

| Assunto           | Antes                                          | Agora                                       | Requisito              |
| ----------------- | ---------------------------------------------- | ------------------------------------------- | ---------------------- |
| Ação principal    | "Pedir orçamento", um aviso até o chat existir | "Vamos começar", que abre o WhatsApp        | R-05                   |
| Trava da produção | faltar chat, foto ou endereço                  | faltar número do WhatsApp, foto ou endereço | R-02                   |
| Seções            | sete                                           | nove, com Trabalhos e IA na sua operação    | R-17, R-20             |
| Abertura          | nenhuma                                        | o nome em tela cheia, por 2 segundos        | R-19                   |
| Tema              | só claro                                       | claro e escuro                              | R-18                   |
| Telas de exemplo  | desenho simples                                | dentro de notebook, celular ou tablet       | R-07, R-08, R-10, R-17 |
| Chat com IA       | a pessoa faria depois                          | fora                                        | R-05                   |

## Como cada parte funciona

- **Número do WhatsApp.** O build lê a variável `WHATSAPP` ou, no computador da pessoa, `privado/whatsapp.txt`, que o Git ignora. O número aparece no HTML publicado, porque é assim que o link funciona, mas não entra no repositório, nos testes nem nas capturas. Os testes usam um número falso que o `check:privado` aceite.
- **Botão.** Com número, é um link comum para o WhatsApp, e por isso funciona sem JavaScript. Sem número, só na prévia, mostra o aviso. O ponto único continua em `src/orcamento.ts`, que muda de nome.
- **Tema.** As cores saem de propriedades CSS, e `prefers-color-scheme` escolhe o tema antes da primeira pintura, sem script em linha. O botão põe um atributo no `<html>`, que vale até a página fechar. Nada é guardado.
- **Abertura (R-19).** Um script externo pequeno, carregado antes da primeira pintura, decide se ela aparece, porque a política de conteúdo não aceita script em linha. O texto da página já está no HTML por baixo. Se ela piorar o LCP além da meta, quem muda é a abertura, não a meta.
- **Telas de exemplo.** Os desenhos são SVG grandes, com texto. Se forem para o JavaScript, o limite de 90 KB corre risco: a junção de teste das quatro seções antigas já dava 76 KB. A primeira tarefa mede as opções e escolhe uma que mantenha o texto na fonte do site, a política de conteúdo sem `unsafe-inline` e a página dentro das metas. A escolha vira um registro em `processo/decisoes/`.

## Riscos

| Risco                                            | Efeito                   | Resposta                                                                                   |
| ------------------------------------------------ | ------------------------ | ------------------------------------------------------------------------------------------ |
| O número entra no histórico público              | não se desfaz            | trilha Profundo na T24, com o `security-auditor`; `check:privado` já recusa telefone       |
| Os desenhos estouram 90 KB ou atrasam a abertura | o PR não passa           | medir na T26, antes das seções                                                             |
| O tema escuro deixa texto sem contraste          | parte das pessoas não lê | axe nos dois temas, em cada seção                                                          |
| Os PRs #46 a #49 seguem o desenho antigo         | retrabalho               | aproveitar a estrutura na mesma branch, com os textos e o desenho novos, antes de integrar |

## Em aberto, com a pessoa

- Trabalhos (R-17): quais trabalhos entram, os textos e onde os sites deles ficam. A forma está escolhida, no protótipo `categorias/`; a T27 pode construir a janela com a lista de exemplo, e publicar espera os sites.
- Inglês dos textos novos.

## Pronto quando

Os critérios `[auto]` de R-01 a R-20 passam no CI, nas duas línguas e nos dois temas, e a pessoa aprova cada seção comparada com as capturas. Publicar continua sendo outra entrega, com aprovação própria.
