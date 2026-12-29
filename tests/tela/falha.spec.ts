import { expect, test } from '@playwright/test';

test('falha de propósito, só no tablet do chromium', ({ browserName, viewport }) => {
  expect(`${browserName} ${viewport?.width}`).not.toBe('chromium 768');
});
