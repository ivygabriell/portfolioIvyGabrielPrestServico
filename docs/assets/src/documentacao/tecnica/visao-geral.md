# Visão geral

O site recebe quem visita e o leva a uma conversa no WhatsApp. Ele não guarda nem envia dado nenhum: a mensagem só sai quando a pessoa toca em enviar, já dentro do WhatsApp.

![Quem visita lê o site, que abre a conversa no WhatsApp; Ivy monta a produção no próprio computador e vai enviá-la à Cloudflare, que vai hospedar o site](../../../contexto-light.png)

## Metas de qualidade

As metas estão em [CONSTRAINTS.md](../../../../../CONSTRAINTS.md), que manda em caso de divergência. Todas bloqueiam um PR.

| Meta                                                    | Limite       | Comando                          |
| ------------------------------------------------------- | ------------ | -------------------------------- |
| Tipos, lint e formato                                   | zero erros   | `npm run check`                  |
| Linhas novas cobertas por teste em `src/`               | 80%          | `npm run check:cobertura`        |
| Falhas de acessibilidade achadas pelo axe (WCAG 2.2 AA) | zero         | `npm run test:tela`              |
| Conteúdo principal na tela, no celular (LCP)            | 2,5 s        | `npm run lhci`                   |
| Deslocamento da página ao carregar (CLS)                | 0,1          | `npm run lhci`                   |
| Bloqueio da página ao carregar (TBT)                    | 200 ms       | `npm run lhci`                   |
| JavaScript na abertura, comprimido                      | 90.000 bytes | `npm run build` e `npm run lhci` |
| Cookies, armazenamento e pedidos a outro domínio        | zero         | `npm run test:tela`              |
| Dependência com vulnerabilidade de nota 7 ou mais       | zero         | `npm run check:vulnerabilidades` |
| Teste pulado ou verificação silenciada                  | zero         | `npm run check:silenciados`      |

Cada meta tem um caso ruim permanente, que precisa falhar pelo motivo certo. É ele que mostra que a verificação ainda acusa.

## Restrições

- **O repositório é público.** Fotos, número do WhatsApp, e-mail pessoal, preço de serviço e chave não entram nele. O histórico do Git não se apaga de verdade, então a recusa vem antes do envio.
- **O site é só arquivo.** A hospedagem devolve o que o build gravou. Uma função que precise de servidor pede uma decisão nova.
- **Nada é inventado.** Não há cliente, número, prazo ou depoimento que Ivy não tenha escrito.
- **Desenho e textos têm fonte.** O desenho aprovado está em [processo/telas](../../../../../processo/telas/README.md), e os textos, em [textos.md](../../../../../processo/textos.md).
