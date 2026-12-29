import type { ComponentType } from 'react';
import type { TextosDasTelas } from '../../textos/telas';
import { Atendimento } from './Atendimento';
import { Ia } from './Ia';

/** As telas prontas. Cada seção acrescenta as suas. */
export const TELAS = {
  ia: Ia,
  atendimento: Atendimento,
} satisfies Record<string, ComponentType<{ textos: TextosDasTelas }>>;

export type NomeDaTela = keyof typeof TELAS;
