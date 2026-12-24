// Conta os testes que rodaram em cada projeto e falha a execução se algum ficou em zero.
// Conta todos os projetos da configuração: para rodar só um motor, use TELA_MOTOR, não --project.
// https://playwright.dev/docs/api/class-reporter#reporter-on-end
import type { FullConfig, Reporter, TestCase, TestResult } from '@playwright/test/reporter';

export default class Relator implements Reporter {
  readonly #rodaram = new Map<string, number>();

  onBegin(config: FullConfig) {
    for (const { name } of config.projects) this.#rodaram.set(name, 0);
  }

  onTestEnd(teste: TestCase, { status }: TestResult) {
    const projeto = teste.parent.project()?.name ?? '';
    if (status !== 'skipped') this.#rodaram.set(projeto, (this.#rodaram.get(projeto) ?? 0) + 1);
  }

  async onEnd() {
    console.log('Testes que rodaram em cada projeto:');
    for (const [projeto, total] of this.#rodaram) console.log(`  ${projeto}: ${total}`);
    if (![...this.#rodaram.values()].includes(0)) return;
    console.error('Falhou: há projeto que não rodou nenhum teste.');
    return { status: 'failed' as const };
  }
}
