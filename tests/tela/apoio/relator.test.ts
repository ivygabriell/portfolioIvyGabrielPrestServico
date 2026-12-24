import type { FullConfig, TestCase, TestResult } from '@playwright/test/reporter';
import { beforeEach, expect, it, vi } from 'vitest';
import { escolherMotores } from './motores';
import Relator from './relator';

const CONFIG = { projects: [{ name: 'um' }, { name: 'dois' }] } as FullConfig;
const testeDe = (name: string) => ({ parent: { project: () => ({ name }) } }) as TestCase;
const resultado = (status: TestResult['status']) => ({ status }) as TestResult;

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

it('o relator não muda o resultado quando todo projeto rodou', async () => {
  const relator = new Relator();
  relator.onBegin(CONFIG);
  relator.onTestEnd(testeDe('um'), resultado('passed'));
  relator.onTestEnd(testeDe('dois'), resultado('passed'));
  expect(await relator.onEnd()).toBeUndefined();
});

it('o relator falha quando um projeto roda zero testes', async () => {
  const relator = new Relator();
  relator.onBegin(CONFIG);
  relator.onTestEnd(testeDe('um'), resultado('passed'));
  expect(await relator.onEnd()).toEqual({ status: 'failed' });
});

it('o relator não conta um teste pulado', async () => {
  const relator = new Relator();
  relator.onBegin(CONFIG);
  relator.onTestEnd(testeDe('um'), resultado('passed'));
  relator.onTestEnd(testeDe('dois'), resultado('skipped'));
  expect(await relator.onEnd()).toEqual({ status: 'failed' });
});

it('sem TELA_MOTOR, rodam os três motores', () => {
  expect(escolherMotores(undefined)).toEqual(['chromium', 'firefox', 'webkit']);
});

it('com TELA_MOTOR, roda só o motor pedido', () => {
  expect(escolherMotores('firefox')).toEqual(['firefox']);
});

it('um TELA_MOTOR que não existe é erro', () => {
  expect(() => escolherMotores('opera')).toThrow('opera');
});
