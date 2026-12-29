import type { FullConfig, TestCase, TestResult } from '@playwright/test/reporter';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';
import { escolherMotores, foraDoMotor, SAIDA_DE_AUDIO } from './motores';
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

it('só o Firefox deixa de fora o que espera um som sair', () => {
  expect(foraDoMotor('chromium')).toEqual([]);
  expect(foraDoMotor('webkit')).toEqual([]);
  expect(foraDoMotor('firefox').map((marca) => marca.test(SAIDA_DE_AUDIO))).toEqual([true]);
});

// Fora do som, a marca só serviria para esconder do Firefox um teste que falha nele.
it('só o teste do som usa a marca da saída de áudio', () => {
  const marcados = readdirSync('tests/tela', { encoding: 'utf8', recursive: true })
    .filter((arquivo) => arquivo.endsWith('.spec.ts'))
    .filter((arquivo) =>
      /saida-de-audio|SAIDA_DE_AUDIO/.test(readFileSync(`tests/tela/${arquivo}`, 'utf8')),
    );
  expect(marcados).toEqual(['som.spec.ts']);
});
