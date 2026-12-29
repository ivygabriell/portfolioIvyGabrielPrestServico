import type { ComponentType } from 'react';
import type { Idioma } from '../../textos/tipos';
import { Atendimento } from './Atendimento';
import { Ia } from './Ia';
import { Oficina } from './Oficina';
import { Producao } from './Producao';
import { Pronto } from './Pronto';
import { Robo } from './Robo';

/** As telas prontas, em ordem alfabética. O nome é o do arquivo .textos.ts da tela. */
export const TELAS = {
  atendimento: Atendimento,
  ia: Ia,
  oficina: Oficina,
  producao: Producao,
  pronto: Pronto,
  robo: Robo,
} satisfies Record<string, ComponentType<{ idioma: Idioma }>>;

export type NomeDaTela = keyof typeof TELAS;
