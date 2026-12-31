# Instruções para as sessões deste projeto

Este arquivo é lido automaticamente por qualquer sessão do Claude Code aberta nesta pasta. Ele foi gerado pelo método de desenvolvimento; ajuste-o à medida que o projeto decidir.

Versão do método: 33.5.0

@processo/memoria-do-projeto.md

O conhecimento do projeto (memória, requisitos, telas, textos e decisões) fica em `processo/`: a raiz é do código. O que é do método (harnesses, referências, hooks e scripts) vem da cópia instalada pelo plugin e não fica no repositório; a skill `metodo:consultar` dá o caminho, que este arquivo chama de `<cópia do método>`. As exceções são os artefatos que os comandos do Agent Skills procuram em caminho fixo: `SPEC.md`, `SPEC-<mudança>.md`, `CONSTRAINTS.md` e `tasks/`. A documentação do produto usa a própria pasta (`docs/`), que não é do método.

## Este projeto

O que vale só aqui. A Lead preenche e mantém esta seção; as regras do método ficam no núcleo e nos harnesses, sem cópia neste arquivo.

- **Publicação:** o site está no ar na Cloudflare, em endereço provisório, até o `.com`. O merge na `main` não o atualiza: nenhum comando do repositório o envia, e o `wrangler.json` daqui continua sem endereço público. A configuração que publica fica fora do repositório, no computador da pessoa (decisão 003). Não ligue o repositório à Cloudflare. Publicar é outra entrega e sempre espera um ok próprio da pessoa, mesmo que esteja no plano.
- **Jira:** não usa.
- **Stack:** React 19 com TypeScript, Vite e Node 24; sem banco; hospedagem na Cloudflare, no plano gratuito (decisão 003).
- **Telas:** protótipo em HTML aprovado pela pessoa, sem Penpot nem FigCraft; o registro em `processo/telas/` é a fonte. Onde o harness do Designer pedir o FigCraft, vale o protótipo em HTML.
- **Comandos:**
  - Testes: `npm test`; telas nos três navegadores, `npm run test:tela` (o Firefox roda no CI)
  - Fim da tarefa: `npm run check:tarefa`, depois do `git add`
  - Tipos / lint: `npm run check`
  - Build: `npm run build`; metas de carregamento, `npm run lhci` depois dele
  - Servidor local: `npm run dev`, que gera o site e o abre como ele será servido
  - Worktree sem o Orca: `<cópia do método>/modelos/nova-tarefa.sh <tipo> <slug>` e `<cópia do método>/modelos/remover-tarefa.sh <tipo> <slug>`
- **Sessões:** todas usam `claude-opus-5-6`, inclusive as personas e os subagentes; da tabela de modelos do harness da Lead, vale só o esforço. Uma sessão para cada tarefa pronta que não colide com outra aberta, sem número fixo, até o primeiro aviso de cota (pedido da pessoa, 2026-12-29). Os comandos pesados entram numa fila (`lockf`), um por vez, para não pesar o computador dela.
- **Ajustes de aprovação** combinados com a pessoa em 2026-12-24, no lugar da lista do aprovo do núcleo 01:
  - **O que espera o ok dela:** publicar, gastar dinheiro ou mexer em contas; dados pessoais, chaves e segurança; o desenho, os textos ou as metas de qualidade; o que não se desfaz com `git revert` e as regras do projeto. A aprovação do plano ou da issue cobre as tarefas dele, menos a publicação. O resto a Lead integra sozinha, com o CI verde e a revisão da trilha, e lista no resumo por marco.
  - **O que vale como aprovação:** um ok claro na conversa com a Lead, sem frase exata, ou o portão do Orca resolvido com a resposta dela. A Lead registra na issue ou no PR, com a data e o que cobre. Comentário, rótulo ou review no GitHub não valem sozinhos.
  - **Proteção simples da `main`, sem política automática de integração:** desde 2026-12-29, por pedido da pessoa, o GitHub exige PR e os sete checks do CI verdes, também para quem administra, sem exigir aprovação no GitHub, e recusa `push --force` e a exclusão da `main`. Se um check mudar de nome no CI, mude também na proteção, ou os PRs ficam presos. O projeto não tem o check "Política de integração", `processo/aprovacoes.json` nem `.github/scripts/`, e por isso os hooks de aprovação, de skills e de guarda do plugin não agem aqui. Onde um harness, o núcleo ou a `/metodo:lead` citar essas peças, `aprovo #N`, `aprovo o plano` ou o `skills-carregadas.mjs`, desconsidere o passo. O projeto já está preparado: não rode `/metodo:novo-projeto` nem recrie essas peças sem pedido da pessoa, nem ao atualizar o método.
- **Antes do primeiro push para um repositório público:** rode a higiene de dados do método. Nada de e-mail pessoal, telefone, token ou outro dado pessoal em documentos, testes e commits.

## Como as sessões trabalham aqui

- **Responda em português.** Nomes de comandos e código ficam como são. Pronomes não declarados: use o neutro.
- **Uma mudança, uma branch e um PR com o CI verde.** Nunca faça commit direto na `main`.
- **Consulte o método pelo plugin `metodo`.** A skill `metodo:consultar` dá o caminho da cópia do método instalada pelo plugin: o núcleo em `nucleo/` e os exemplos em `modelos/`. A Lead abre com `/metodo:lead`.
- **Siga a trilha de impacto da tarefa.** A Lead classifica pelo núcleo 01. Defina o alvo, escreva o teste antes do código quando mudar comportamento ou corrigir bug e registre a evidência prevista.
- **Use o Agent Skills.** Aplique as skills do ciclo do núcleo 01 nos caminhos e portões deste projeto. Os comandos levam o prefixo `/agent-skills:` (por exemplo, `/agent-skills:build`). Use as personas quando a Lead pedir parecer especializado. Carregue cada skill pela ferramenta Skill, com o nome completo (`agent-skills:<nome>`), antes do passo que a usa, nunca de memória. O PR lista em "Skills usadas" as skills e personas carregadas.
- **Metas e artefatos do Agent Skills.** A spec fica em `SPEC.md` (ou `SPEC-<mudança>.md`), o plano em `tasks/plan.md`, e cada tarefa é uma issue do GitHub: as issues são a lista de tarefas. Se houver `CONSTRAINTS.md`, leia-o antes de escrever código; não o enfraqueça para uma mudança passar.
- **Comece lendo a memória** (`processo/memoria-do-projeto.md`) e atualize-a ao fim de cada fase, numa branch, junto com o trabalho da fase.
- **Só o Claude Code.** Todas as sessões rodam no Claude Code. O modelo está na seção Este projeto; no Orca, use `--agent claude --model claude-opus-5-6`. No Padrão e no Profundo, a revisão independente vem de uma persona do Agent Skills ou de outra sessão. Em passagem por cota, registre commit, branch e ponto de retomada na issue.
- **Orquestração com o Orca**: se este projeto roda no Orca, a Lead coordena e abre as sessões; os agentes nunca integram e perguntam à Lead com `orca orchestration ask`, nunca à pessoa; o que aciona um gatilho de aprovação (deploy, o irreversível, o merge com gatilho) passa por um portão que só a pessoa resolve; o resto a Lead decide e registra (núcleo 01 e os ajustes da seção Este projeto). Quando back e front são construídos em tarefas paralelas, o contrato da API é fechado e aprovado antes de qualquer tarefa de construção.
- **Cada sessão tem um harness**, na cópia do método, em `modelos/agentes/`: a Lead (`lead.md`), o Designer (`designer.md`) e a Builder (`builder.md`). A referência de cada papel fica em `modelos/referencias/`. O Product e o Architect são guias que a Lead aplica. Leia o seu antes de começar e atue dentro dele. A Lead abre todas as sessões, e nenhuma sessão abre outra (um nível de orquestração).
- **Método mais novo:** depois de atualizar o plugin, `/metodo:atualizar-projeto` compara a versão deste projeto com a do método e propõe a atualização numa branch.
- **Requisitos e telas.** Cite os R-xx de `processo/requisitos.md` quando aplicáveis. Implemente as telas aprovadas e registradas em `processo/telas/`, que é a fonte do desenho. A Lead aprova ajustes básicos dentro da identidade e do fluxo aprovados. Se o desenho mudar, atualize o desenho e o registro em `processo/telas/` antes do código. Requisito ou tela nova passa pela pessoa.
- **README e documentação do produto** (o README, a documentação técnica e, quando faz sentido, a de quem usa) nascem com a skill `metodo:project-showcase`, numa issue do plano, e evoluem com o código: o `docs/showcase.json` liga cada seção aos arquivos que ela explica, e os hooks do plugin `metodo` recusam o push quando uma seção fica para trás. Atualize a seção no mesmo PR, com a skill no modo `sync`.
- **Bugs** seguem o "Ciclo de um bug" do método: issue com o formulário de bug, triagem da Lead, teste que falha por causa do bug antes da correção. Bug achado **fora do escopo** da tarefa vira issue nova; não cresça a tarefa.
- **Etiqueta do PR.** Cada PR começa com a linha `**Sua aprovação:** precisa | não precisa`, com o motivo, e leva a etiqueta `precisa-da-sua-aprovacao` ou `lead-integra`. A Lead integra com `gh pr merge N --merge --match-head-commit <SHA-verificado>`.
- **Integração direta.** Use os critérios e os gatilhos do núcleo 01, com os ajustes da seção Este projeto. A Lead integra e registra quando aceite, CI, revisão e autorizações estão completos. Se houver gatilho pendente para merge ou deploy, obtenha a autorização antes. Nunca use `push --force`.

## Quando duas instruções divergem

Vale, nesta ordem: a pessoa; este `CLAUDE.md`; o núcleo do método; o harness do seu papel; a skill do Agent Skills. O harness manda, e a skill diz como fazer dentro do que o harness permite. Se a divergência não estiver resolvida aqui, pare e pergunte à Lead.

## Quando uma skill do Addy diz outra coisa

| A skill diz | Neste projeto vale |
|---|---|
| `git-workflow-and-versioning`: apagar a branch depois do merge | A branch integrada fica no GitHub. Nunca use `--delete-branch`. |
| `planning-and-task-breakdown` e `/agent-skills:build`: escrever a lista em `tasks/todo.md` e marcar a tarefa feita nela | As issues do GitHub são a lista de tarefas, em vez do `tasks/todo.md`, como a própria skill manda quando o projeto usa um rastreador. O PR fecha a tarefa com `Closes #N`. |
| `documentation-and-adrs`: o ADR em `docs/decisions/` quando o projeto não declara outro lugar | Os ADRs deste projeto ficam em `processo/decisoes/NNN-slug.md`, no modelo da skill (status, data, contexto, decisão, alternativas consideradas e consequências). |
| `definition-of-done`: aprovação humana antes do merge | Valem os ajustes de aprovação da seção Este projeto, sempre com o CI verde e a revisão da trilha. |
| `/agent-skills:build auto`: rodar o plano inteiro numa sessão | Não se usa. Cada Builder roda `/agent-skills:build` para uma issue, numa sessão, com uma branch e um PR. A Lead abre a sessão da próxima issue. |
| `constraint-driven-development`: acrescentar a linha do `CONSTRAINTS.md` no `AGENTS.md` e no `CLAUDE.md` | Só neste `CLAUDE.md`. Não crie `AGENTS.md`: o projeto usa só o Claude Code. |
| `doubt-driven-development` e `code-review-and-quality`: pedir a segunda opinião de outro modelo | Pule a escalada para outro modelo e registre que pulou. A revisão independente vem das personas e de subagentes com contexto limpo. |
| `spec-driven-development` e `planning-and-task-breakdown`: confirmar com a pessoa | Quem fala com a pessoa é a Lead. As outras sessões perguntam à Lead. |
| Qualquer skill: abrir outra sessão para delegar | Só a Lead abre sessões. Um subagente para revisão adversária, pesquisa ou o teste que reproduz um bug pode, porque não é uma sessão. |
| Qualquer skill: um passo que o harness do seu papel não permite | Vale o harness. A skill diz como fazer dentro do que o harness permite. |
| Qualquer skill: aprovação da pessoa para uma ação | Vale "O que vale como aprovação" da seção Este projeto. |

