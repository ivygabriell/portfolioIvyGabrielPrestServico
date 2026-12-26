import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/** As regras que o axe quebrou, nas da WCAG 2.2 AA. */
export async function violacoesDoAxe(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
}
