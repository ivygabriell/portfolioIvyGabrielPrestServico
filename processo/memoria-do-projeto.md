# Memória do site de serviços

Desenho que vale (2026-12-28): o protótipo `site-servicos/viva/`, no computador da pessoa, fora do Git, e o registro em `processo/telas/`, com as escolhas dela de 2026-12-30. A conferência da #23 comparou os dois em quatro larguras e nos dois temas.

Estado (2026-12-31): o site está no ar na Cloudflare desde 2026-12-30, em endereço provisório até o `.com`, e foi publicado de novo em 2026-12-31, com os pedidos que a pessoa fez depois de o ver (#151 a #157). O endereço e o que se conferiu estão na #23; a forma, na decisão 003. Abertas: #101, #165, #168 e #169.

Decisões da pessoa:
- As decisões de produto estão em `processo/requisitos.md`.
- Hospedagem e domínio `.com` na Cloudflare, plano gratuito (decisão 003). Cada publicação pede outro ok. O site se monta no computador dela e vai pronto: as fotos e o número nunca saem de `privado/`.
- As duas fotos do protótipo são as de verdade. Os 23 valores fictícios das telas e o e-mail de exemplo estão aprovados.
- Os doze trabalhos são demonstrativos e aparecem inteiros na produção, mesmo sem endereço: o clique mostra um aviso (2026-12-30).
- A página abre sempre no tema claro, qualquer que seja o do aparelho; o escuro só entra pelo botão (2026-12-30).
- No celular, o topo é um cartão com a pessoa e a tela de exemplo lado a lado, escolhido entre oito versões (2026-12-31).
- No iPhone, o som toca também no silencioso, mesmo que a música de outro aplicativo pare (2026-12-31).
- React, por escolha dela, no lugar do Astro que a Lead propôs.
- Repositório público: foto, preços, contatos, chaves e as anotações de decisão do protótipo ficam fora. A lista do que não se cita fica só no computador dela, em `privado/nao-citar.txt`. Sem o arquivo, o `check:privado` avisa: peça a lista a ela.
- Respostas curtas, em português. Escolha de desenho: mostrar variações funcionando no navegador; ela escolhe e corrige com mensagens curtas.
- O título do topo com zoom fica em 1,75 vez, como exceção à WCAG 1.4.4 (2026-12-30).

Pendências, todas da pessoa:
- Comprar o domínio `.com` e conferir a verificação em duas etapas da conta. Depois, publicar no endereço novo e desligar o provisório.
- Desligar os três projetos da Vercel ligados ao repositório: publicam cópias a cada envio, com a silhueta e sem o número.
- Num celular, tocar em "Vamos começar", para ver se abre a conversa certa. O build valida o formato do número, não um dígito trocado.
- Os endereços dos doze trabalhos.
- Se puder: VoiceOver, e um Safari e um Firefox de verdade.

Aprendizados:
- Um teste de tela mede no relógio da página, e nunca no da máquina. A regra está no começo de `tests/tela/apoio/tela.ts`. Foi a maior causa de CI vermelho sem defeito.
- Um WebKit recém-aberto não desenha enquanto ninguém pede um quadro. O apoio dos testes o aquece com o próprio site.
- No Firefox e no WebKit, um aviso do IntersectionObserver ainda chega depois do `disconnect`. Todo aviso confere se a peça já foi desligada.
- O CI roda a branch como está, sem juntar a `main`. Quem precisa de um conserto que já entrou traz a `main`. Branches empilhadas podem ganhar duas bases comuns, e o `check:cobertura` para com "multiple merge bases": juntar a `main` resolve.
- Partes que se tocam: feche o contrato antes, e empilhe as branches na ordem da fila, para os CIs correrem juntos. O contrato do movimento (`src/movimento/LEIA.md`) nasceu disso.
- O limite de JavaScript que aperta é o da rede, cerca de 2.600 bytes acima do build. O site publicado em 2026-12-31 tem 88.051 de 90.000.
- No Linux, as letras saem até 2,5% mais estreitas que no Mac. Todo texto fica a 5% de perder uma linha e a 2,5% de ganhar outra.
- Um script no `<head>` vem depois do CSS: antes dele, o Firefox rolava até a seção com a página sem estilo.
- A revisão independente achou defeito de verdade em quase toda parte, também em código que passava nos testes. Quebrar de propósito e ver o teste acusar vale mais que contar testes.
- Som de rolagem e de cena foi tentado mais de uma vez, e a pessoa o recusou. Ficou só o de clique. Não proponha de novo.
- Em Sob medida, ela recusou duas rodadas em que quem visita escolhia algo. A seção explica sozinha.
- As instruções de cada tarefa apontam para o harness, sem copiar as regras dele (pedido da pessoa, 2026-12-29).
- O Firefox do Playwright não abre no computador dela; a prova dele é o CI. Com o computador cheio ou na bateria, o CI prova melhor que a fila local.
- O som que falha só no iPhone passa em todos os testes, também no WebKit do Playwright: quem prova é o aparelho dela, numa prévia, antes do merge.
- O CI roda os testes de tela em 44 partes, porque o `--shard` divide pelo número de testes, e não pelo tempo. Uma parte que para no limite sem nenhum teste falhar pede mais partes, não mais prazo.
- O repouso e o reinício do computador param as sessões, e `/private/tmp` é apagado. Peça commit a cada fatia, e guarde roteiros fora dali.
- Teste que gera o site roda numa cópia (`copiarProjeto()`). Revisor que faz mutação também, com `node_modules` próprio.
- Um check só está pronto quando um teste prova que ele bloqueia.
- Trocar uma captura exige manter a linha antiga em `scripts/binarios-conhecidos.txt` até o merge.

Tarefas (issue · trilha · sessão · passagens · retrabalho):
- #5 a #12 (base) · Padrão e Profundo · Builder · #5 e #6 fechadas no meio, e #12 no reinício do computador, todas retomadas na mesma branch · ajuste depois da revisão em #5, #6, #7 e #12; #7 e #11 divididas em dois PRs
- #42, #43, #53 a #56 (moldura, WhatsApp, tema e telas vivas) · Básico, Padrão e Profundo · Builder · repouso do computador e reinício do aplicativo · ajuste depois da revisão em todas, menos na #43; a #56 teve duas rodadas e perto de 2.000 linhas, exceção registrada
- #57, #61, #64 (movimento, som e fotos) · Padrão e Profundo · Builder · pausas e repouso do computador · ajustes depois da revisão
- #13 a #22, #58 a #60 (seções e abertura) · Padrão, com Sobre mim no Profundo · Builder · três reinícios do computador, com sessões novas nas mesmas branches · todas com ajuste depois da revisão; a espera pelo limite de JavaScript atrasou as quatro últimas
- #134 (movimento depois da abertura) · Padrão, com desempenho · Builder · nenhuma · dois ajustes depois da revisão; destravou as últimas seções
- #123, #127, #128, #133, #135, #136 (testes que dependiam da máquina) · Builder · acharam junto três defeitos do site
- #126, #131 (Cloudflare e conferência do envio) · Padrão, com segurança · Builder · um ajuste depois da revisão
- #23, #112, #125, #141, #144 (conferência e defeitos do fim) · Padrão · Builder · bateria e repouso · a pessoa escolheu três pontos de desenho no meio
- #151 a #156 (pedidos depois do ar) · Padrão · Builder · pausa pedida pela pessoa em 2026-12-31, reinício do computador, com sessões novas nas mesmas pastas, e repouso na bateria · ajustes depois da revisão em quase todas; #155 e #156 com o texto aprovado por ela no desenho construído
- #157 (som no celular) · Padrão · Builder · nenhuma · duas rodadas: a prova dela no iPhone mudou a regra do silencioso
- #166 (44 partes no CI) · Básico · Builder · nenhuma · sem retrabalho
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
