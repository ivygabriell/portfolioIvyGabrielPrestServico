# Metas de qualidade

Os números são os da tabela "Metas de qualidade" do `SPEC.md`, aprovada pela pessoa em 2026-12-24. Todas bloqueiam o PR. Leia antes de escrever código e não enfraqueça uma meta, um comando ou uma prova para uma mudança passar: mudar este arquivo é mudar as regras do projeto e pede a aprovação da pessoa.

## Metas

| Meta                                                 | Número                | Comando que cobra                                                        | Onde roda                                      |
| ---------------------------------------------------- | --------------------- | ------------------------------------------------------------------------ | ---------------------------------------------- |
| Tipos, lint e formato                                | zero erros            | `npm run check`                                                          | fim da tarefa e CI                             |
| Cobertura das linhas novas em `src/**/*.{ts,tsx}`    | 80%                   | `npm run check:cobertura`; no fim da tarefa, `npm run check:rapida`      | fim da tarefa e CI                             |
| Violações do axe (WCAG 2.2 AA)                       | zero                  | `npm run test:tela`                                                      | CI                                             |
| Conteúdo principal na tela (LCP), no celular         | até 2,5 s             | `npm run lhci`                                                           | CI                                             |
| Deslocamento (CLS)                                   | até 0,1               | `npm run lhci`                                                           | CI                                             |
| Bloqueio (TBT)                                       | até 200 ms            | `npm run lhci`                                                           | CI                                             |
| JavaScript na abertura                               | até 90 KB comprimidos | `npm run build` e `npm run lhci`                                         | CI; o build também nos testes do fim da tarefa |
| Cookies, armazenamento e requisições a outro domínio | zero                  | `npm run test:tela`; o endereço no HTML, `tests/metas/enderecos.test.ts` | CI; o endereço também no fim da tarefa         |
| Vulnerabilidade conhecida com nota 7 ou mais         | zero                  | `npm run check:vulnerabilidades`                                         | CI                                             |
| Teste pulado, isolado ou verificação silenciada      | zero                  | `npm run check:silenciados`, dentro do `npm run check`                   | fim da tarefa e CI                             |

## Como ler cada meta

- **Cobertura:** conta a linha nova ou mudada desde a `main`, no CI e no computador, também a de um arquivo que ainda não entrou no Git. O arquivo novo que nenhum teste importa conta como não coberto. Na `main`, a base é o commit anterior ao envio.
- **LCP, CLS, TBT e JavaScript no Lighthouse:** a mediana de cinco medições de `/`, de `/en/` e das duas páginas de 404 (`/404.html` e `/en/404.html`), no perfil de celular. O relatório não sai do computador que mediu.
- **JavaScript na abertura:** 90 KB são 90.000 bytes comprimidos com gzip, a unidade em que a spec mediu os 69 KB do React. O build soma, em cada página, os scripts, os `modulepreload` e tudo o que eles importam. O `import()` dinâmico fica fora dessa soma: o que ele carregar na abertura é cobrado pelo `npm run lhci`, que conta os bytes da rede.
- **Outro domínio:** no HTML conta todo endereço que o navegador busca sozinho, inclusive `preconnect` e `dns-prefetch`. O link de navegação não conta.
- **Vulnerabilidade:** a que vem sem nota também barra, mesmo agrupada com outra que tem, e o pacote malicioso (`MAL-`) barra com qualquer nota. Sem rede, com pacote não lido ou sem acusar o pacote de controle, a verificação falha.
- **Teste pulado, isolado ou silenciado:** `skip`, `skipIf`, `runIf`, `only`, `todo` e `fixme` nos testes; `eslint-disable` e regra do ESLint em comentário, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `prettier-ignore` e o `ignore` da cobertura em qualquer arquivo de código. Um nome montado em pedaços escapa e fica para a revisão. Um teste marcado para falhar (`test.fail`) roda, e por isso é aceito.

## A prova de que cada uma acusa

Um caso ruim, permanente, que falha pelo motivo certo.

| Meta                                   | Prova                                                                                                    |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Tipos, lint e formato                  | `tests/metas/tipos-lint-formato.test.ts`                                                                 |
| Cobertura das linhas novas             | `tests/metas/cobertura.test.ts`                                                                          |
| Axe                                    | `tests/tela/paginas.spec.ts`, "o axe acusa um erro posto de propósito", nas duas línguas                 |
| Cookies, armazenamento e requisições   | `tests/tela/guarda.spec.ts`, um caso para cada, e `tests/metas/enderecos.test.ts`, um para cada elemento |
| LCP, CLS e TBT                         | `tests/metas/lighthouse.test.ts`, com o `lhci assert` de verdade                                         |
| JavaScript na abertura                 | `tests/metas/javascript.test.ts`, com o React de desenvolvimento, e `tests/metas/lighthouse.test.ts`     |
| Vulnerabilidade                        | `tests/metas/vulnerabilidades.test.ts`, e um pacote de controle em cada execução                         |
| Teste pulado ou verificação silenciada | `tests/metas/silenciados.test.ts`                                                                        |

## Fim da tarefa

`npm run check:tarefa`, em até 60 s: `check`, `check:privado` e `check:rapida`, que roda os testes do Vitest e cobra a cobertura das linhas novas. O `check:privado` só vê o arquivo que já passou pelo `git add`: rode o `check:tarefa` depois dele.

Ficam só no CI, porque não cabem no tempo ou dependem da rede:

- `tests/dados-privados/gancho.test.ts` e `tests/metas/tipos-lint-formato.test.ts`. Quem mudar o gancho, o `eslint.config.js`, o `tsconfig.json` ou o Prettier roda também o `npm test`, que inclui os dois;
- o `npm run build`, o `npm run lhci`, o `npm run check:vulnerabilidades` e os testes de tela nos três motores.

## Exceções

Cada linha vale para uma marca num arquivo, com o motivo. A exceção sem motivo ou sem uso falha. Exceção nova pede a aprovação da pessoa.

| Arquivo | Marca | Motivo |
| ------- | ----- | ------ |
