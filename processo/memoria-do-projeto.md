# Memória do site de serviços

Desenho que vale (2026-12-28): o protótipo `site-servicos/viva/`, no computador da pessoa, fora do Git, e o registro em `processo/telas/`, com as escolhas dela de 2026-12-30. A conferência da #23 comparou os dois em quatro larguras e nos dois temas.

Estado (2026-12-30): o site inteiro está na `main`: nove seções, abertura com o nome, duas línguas, dois temas e som de clique. Restam os PRs do fim, da conferência (#23) e da documentação (#24). A busca do navegador nas respostas fechadas (#101) ficou para depois da publicação. Nada publicado.

Decisões da pessoa:
- As decisões de produto estão em `processo/requisitos.md`.
- Hospedagem e domínio `.com` na Cloudflare, plano gratuito (decisão 003). O site se monta no computador dela e vai pronto: as fotos e o número nunca saem de `privado/`.
- As duas fotos do protótipo são as de verdade. Os 23 valores fictícios das telas e o e-mail de exemplo estão aprovados.
- Os endereços dos trabalhos podem vir depois da publicação. Os doze são demonstrativos.
- Todas as sessões usam `claude-opus-5-6`, com o máximo de tarefas ao mesmo tempo, desde que não deem conflito (2026-12-29).
- Proteção simples da `main` desde 2026-12-29: PR e os sete checks do CI verdes, sem aprovação no GitHub. Um "ok" na conversa vale como aprovação, sem frase exata.
- React, por escolha dela, no lugar do Astro que a Lead propôs.
- Repositório público: foto, preços, contatos, chaves e as anotações de decisão do protótipo ficam fora. A lista do que não se cita fica só no computador dela, em `privado/nao-citar.txt`. Sem o arquivo, o `check:privado` avisa: peça a lista a ela.
- Respostas curtas, em português. Escolha de desenho: mostrar variações funcionando no navegador; ela escolhe e corrige com mensagens curtas.
- Construir até o fim sem pedir aprovação (2026-12-29). Só a publicação e o que a seção Este projeto lista esperam o ok dela.
- O título do topo com zoom fica em 1,75 vez, como exceção à WCAG 1.4.4 (2026-12-30).

Pendências, todas da pessoa, antes de publicar:
- Criar a conta na Cloudflare, com verificação em duas etapas, e comprar o domínio `.com`.
- Num celular: ouvir os sons e tocar em "Vamos começar", para ver se abre a conversa certa. O build valida o formato do número, não um dígito trocado.
- O ok para publicar. A lista do que se confere na primeira publicação e com o site no ar está na #23.
- Se puder: VoiceOver, e um Safari e um Firefox de verdade.

Aprendizados:
- Um teste de tela mede no relógio da página, e nunca no da máquina. A regra está no começo de `tests/tela/apoio/tela.ts`. Foi a maior causa de CI vermelho sem defeito.
- Um WebKit recém-aberto não desenha enquanto ninguém pede um quadro. O apoio dos testes o aquece com o próprio site.
- No Firefox e no WebKit, um aviso do IntersectionObserver ainda chega depois do `disconnect`. Todo aviso confere se a peça já foi desligada.
- O CI roda a branch como está, sem juntar a `main`. Quem precisa de um conserto que já entrou traz a `main`. Branches empilhadas podem ganhar duas bases comuns, e o `check:cobertura` para com "multiple merge bases": juntar a `main` resolve.
- Partes que se tocam: feche o contrato antes, e empilhe as branches na ordem da fila, para os CIs correrem juntos. O contrato do movimento (`src/movimento/LEIA.md`) nasceu disso.
- O limite de JavaScript que aperta é o da rede, cerca de 2.600 bytes acima do build. O site está perto de 88.750 de 90.000.
- No Linux, as letras saem até 2,5% mais estreitas que no Mac. Todo texto fica a 5% de perder uma linha e a 2,5% de ganhar outra.
- Um script no `<head>` vem depois do CSS: antes dele, o Firefox rolava até a seção com a página sem estilo.
- A revisão independente achou defeito de verdade em quase toda parte, também em código que passava nos testes. Quebrar de propósito e ver o teste acusar vale mais que contar testes.
- Som de rolagem e de cena foi tentado mais de uma vez, e a pessoa o recusou. Ficou só o de clique. Não proponha de novo.
- Em Sob medida, ela recusou duas rodadas em que quem visita escolhia algo. A seção explica sozinha.
- As instruções de cada tarefa apontam para o harness, sem copiar as regras dele (pedido da pessoa, 2026-12-29).
- O Firefox do Playwright não abre no computador dela; a prova dele é o CI. Com o computador cheio ou na bateria, o CI prova melhor que a fila local.
- O repouso e o reinício do computador param as sessões, e `/private/tmp` é apagado. Peça commit a cada fatia, e guarde roteiros fora dali.
- Teste que gera o site roda numa cópia (`copiarProjeto()`). Revisor que faz mutação também, com `node_modules` próprio.
- Um check só está pronto quando um teste prova que ele bloqueia.
- Trocar uma captura exige manter a linha antiga em `scripts/binarios-conhecidos.txt` até o merge.

Tarefas (issue · trilha · sessão · passagens · retrabalho):
- #5 (T03) · Profundo · Builder · sessão fechada no meio e retomada em outra, na mesma branch · ajuste depois da revisão
- #6 (T04) · Profundo · Builder · idem · um teste acrescentado depois da revisão
- #7 (T05) · Profundo · Builder · nenhuma · dividida em dois PRs (#30 e #31), cada um com um ajuste depois da revisão
- #8 a #10 (T06 a T08) · Padrão · Builder · nenhuma · sem registro
- #11 (T09) · Padrão · Builder · nenhuma · dividida em dois PRs (#38 e #39)
- #12 (T10) · Padrão, com segurança · Builder · o computador reiniciou; retomada na mesma branch · ajuste depois da revisão: um teste antigo tinha ficado mais fraco
- #53 (T23) · Padrão · Builder · nenhuma · ajustes depois do CI e da revisão: menu a 900 px e título a 320 px
- #54 (T24) · Profundo · Builder · parada várias vezes pelo repouso do computador, na mesma sessão · ajuste depois da revisão: DDD na produção e busca do número de verdade no `check:privado`
- #43 (servidor de testes) · Básico · Builder · nenhuma · sem retrabalho
- #55 (T25) · Padrão · Builder · reinício do aplicativo · ajuste depois da revisão, no teste de cliques e na impressão
- #56 (T26) · Padrão · Builder · reinício do aplicativo · duas rodadas de ajuste depois da revisão; PR com perto de 2.000 linhas, exceção registrada
- #64 (T32) · Profundo · Builder · reinício do aplicativo · ajuste depois da revisão: fundo recuperável no recorte e erro nosso que culpava a foto
- As três correram juntas, sem colisão além do `bancada.ts`. O consumo de cada sessão não foi medido.
- #42 (movimento dos bots) · Padrão · Builder · nenhuma · ajuste depois da revisão, no contrato escrito e em testes
- #57, #61, #64 (movimento, som e fotos) · Padrão e Profundo · Builder · pausas e repouso do computador · ajustes depois da revisão
- #13 a #22, #58 a #60 (seções e abertura) · Padrão, com Sobre mim no Profundo · Builder · três reinícios do computador, com sessões novas nas mesmas branches · todas com ajuste depois da revisão; a espera pelo limite de JavaScript atrasou as quatro últimas
- #134 (movimento depois da abertura) · Padrão, com desempenho · Builder · nenhuma · dois ajustes depois da revisão; destravou as últimas seções
- #123, #127, #128, #133, #135, #136 (testes que dependiam da máquina) · Builder · acharam junto três defeitos do site
- #126, #131 (Cloudflare e conferência do envio) · Padrão, com segurança · Builder · um ajuste depois da revisão
- #23, #112, #125, #141, #144 (conferência e defeitos do fim) · Padrão · Builder · bateria e repouso · a pessoa escolheu três pontos de desenho no meio
- O consumo de cada sessão não foi medido.

---

# Memória do projeto

A memória do projeto é o que a próxima sessão precisa saber para não recomeçar do zero. Guarde em `processo/memoria-do-projeto.md`. **Regra:** guarde o que não dá para descobrir lendo o código ou o histórico (decisões, preferências, pendências e aprendizados), e nunca dados sensíveis.

## O que guardar

| Tipo | Exemplos |
|---|---|
| **Quem é a pessoa e como trabalha** | Idioma das respostas, preferências de comunicação e como confirmar a interpretação do pedido |
| **Fluxo combinado** | Uma branch por mudança; enviar a branch antes de integrar; só a Lead integra; proteção simples da `main` (2026-12-29), sem política automática de integração (2026-12-24) |
| **Decisões do projeto** | Público-alvo, estrutura aprovada, paleta, o que não pode mudar, o que ficou de fora e por quê |
| **Estado** | O que está integrado, o que está em andamento, o endereço do repositório, os comandos de teste |
| **Pendências** | Lista curta e viva, com a decisão que cada uma espera |
| **Aprendizados** | O que mudou no aceite ou na verificação do projeto após uma regressão |
| **Tarefas e retrabalho** | Por tarefa: a issue, a sessão (Builder #N, Designer), as passagens por cota, se houve retrabalho e por quê, e o consumo. É a medida do trabalho na Fase 9 |
| **Referências** | Onde estão a spec, o plano, o painel de tarefas e a referência estudada |

## O que NÃO guardar

- E-mail, telefone, tokens, chaves e senhas.
- O que já está no código ou no histórico do Git (estrutura de arquivos, quem mudou o quê).
- Detalhes que só valem para a conversa de hoje.

## Gabarito

```markdown
---
name: nome-curto-do-projeto
description: uma linha que diga para que serve esta memória
type: project
---

Estado (AAAA-MM-DD): o que está integrado e onde (repositório, branch principal, comandos de teste).

Decisões da pessoa: ...

Pendências (em aberto):
- ...

Tarefas (issue · trilha · sessão · passagens · retrabalho · consumo):
- #N · Padrão · Builder (API e dados) · nenhuma · sem retrabalho · consumo da sessão

**Why:** por que esta memória existe.
**How to apply:** como usar nas próximas sessões.
```

Mantenha **uma linha por memória** no índice (`MEMORY.md`), com um gancho que diga quando ela é relevante, e atualize ou apague memórias que ficaram erradas.
