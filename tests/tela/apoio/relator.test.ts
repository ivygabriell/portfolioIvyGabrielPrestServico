import type { FullConfig, TestCase, TestResult } from '@playwright/test/reporter';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';
import { ESCURECE_SOZINHO, escolherMotores, foraDoMotor, SAIDA_DE_AUDIO } from './motores';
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

const deixaDeFora = (motor: 'chromium' | 'firefox' | 'webkit', marca: string) =>
  foraDoMotor(motor).some((cada) => cada.test(marca));

it('só o Firefox deixa de fora o que espera um som sair', () => {
  expect(deixaDeFora('chromium', SAIDA_DE_AUDIO)).toBe(false);
  expect(deixaDeFora('webkit', SAIDA_DE_AUDIO)).toBe(false);
  expect(deixaDeFora('firefox', SAIDA_DE_AUDIO)).toBe(true);
});

it('só o Chromium roda o que liga o escurecimento automático dos sites', () => {
  expect(deixaDeFora('chromium', ESCURECE_SOZINHO)).toBe(false);
  expect(deixaDeFora('webkit', ESCURECE_SOZINHO)).toBe(true);
  expect(deixaDeFora('firefox', ESCURECE_SOZINHO)).toBe(true);
});

const marcadosCom = (marca: RegExp) =>
  readdirSync('tests/tela', { encoding: 'utf8', recursive: true })
    .filter((arquivo) => arquivo.endsWith('.spec.ts'))
    .filter((arquivo) => marca.test(readFileSync(`tests/tela/${arquivo}`, 'utf8')));

// Fora do som, a marca só serviria para esconder do Firefox um teste que falha nele.
it('só o teste do som usa a marca da saída de áudio', () => {
  expect(marcadosCom(/saida-de-audio|SAIDA_DE_AUDIO/)).toEqual(['som.spec.ts']);
});

// Pelo mesmo motivo, só o do tema usa a outra.
it('só o teste do tema usa a marca do escurecimento automático', () => {
  expect(marcadosCom(/escurece-sozinho|ESCURECE_SOZINHO/)).toEqual(['tema.spec.ts']);
});
