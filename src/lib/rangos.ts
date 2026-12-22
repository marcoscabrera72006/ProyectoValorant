import { RANGOS } from '../data/juego'
import type { Liga, Rango } from '../types'

const nivel = (r: Rango) => RANGOS.indexOf(r)

export const ligaDe = (r: Rango) => r.split(' ')[0] as Liga
/** 1, 2 o 3. En Radiante, 0. */
export const divisionDe = (r: Rango) => Number(r.split(' ')[1] ?? 0)

/** Hasta Ascendente se sube de rango al llegar a 100 RR. Desde Inmortal se acumulan sin ese tope. */
export const topeRR = (r: Rango) => (nivel(r) < nivel('Inmortal 1') ? 100 : 9999)

export const rangosDesde = (r: Rango | '') => (r ? RANGOS.slice(nivel(r)) : RANGOS)

/** El pico nunca queda por debajo del rango actual: si alguien lo supera, ese es su nuevo pico. */
export const ajustaPico = (pico: Rango | '', actual: Rango | '') =>
  pico && actual && nivel(pico) < nivel(actual) ? actual : pico
