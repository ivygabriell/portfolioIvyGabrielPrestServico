import type { ComponentType } from 'react';
import type { Idioma } from '../../textos/tipos';
import { Atendimento } from './Atendimento';
import { Ia } from './Ia';

/** As telas prontas, em ordem alfabética. O nome é o do arquivo .textos.ts da tela. */
export const TELAS = {
  atendimento: Atendimento,
  ia: Ia,
} satisfies Record<string, ComponentType<{ idioma: Idioma }>>;

export type NomeDaTela = keyof typeof TELAS;
