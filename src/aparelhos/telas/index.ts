import type { ComponentType } from 'react';
import type { Idioma } from '../../textos/tipos';
import { Atendimento } from './Atendimento';
import { Auto } from './Auto';
import { Cliente } from './Cliente';
import { Ia } from './Ia';
import { Pronto } from './Pronto';
import { Robo } from './Robo';
import { Segue } from './Segue';
import { Suporte } from './Suporte';

/** As telas prontas, em ordem alfabética. O nome é o do arquivo .textos.ts da tela. */
export const TELAS = {
  atendimento: Atendimento,
  auto: Auto,
  cliente: Cliente,
  ia: Ia,
  pronto: Pronto,
  robo: Robo,
  segue: Segue,
  suporte: Suporte,
} satisfies Record<string, ComponentType<{ idioma: Idioma }>>;

export type NomeDaTela = keyof typeof TELAS;
