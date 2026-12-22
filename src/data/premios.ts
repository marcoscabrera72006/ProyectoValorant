import { Crown, Flame, Medal, type LucideIcon } from 'lucide-react'

export type TipoPremio = 'marco' | 'titulo' | 'insignia'
export interface Premio {
  tipo: TipoPremio
  nombre: string
  /** Qué hay que hacer para ganarlo. */
  como: string
  icono: LucideIcon
  /** Su color, como texto: lo que lo rodea lo toma con `current`. */
  tono: string
}

/** Días distintos con alguna partida de 60 s que hacen falta para el premio de constancia. */
export const DIAS_CONSTANCIA = 3
/** Con menos jugadores no hay podio: quedar primero sin rivales no tiene mérito. */
export const MINIMO_PODIO = 2

const PRIMERO = 'Quedar 1.º en la semana'
const PODIO = 'Quedar 2.º o 3.º en la semana'

/**
 * Premios de la semana de aim. Las claves se guardan en Supabase (`premios_aim.premio` y `perfiles.marco`,
 * `titulo` e `insignia`) y las reparte `cerrar_semanas_aim()`: el nombre y el aspecto se pueden cambiar
 * aquí, pero no la clave. El dibujo de los marcos está en index.css, en la clase con su misma clave.
 */
export const PREMIOS = {
  'marco-campeon': { tipo: 'marco', nombre: 'Marco de Campeón', como: PRIMERO, icono: Crown, tono: 'text-ambar' },
  'titulo-campeon': { tipo: 'titulo', nombre: 'Aim Demon Semanal', como: PRIMERO, icono: Crown, tono: 'text-ambar' },
  'marco-podio': { tipo: 'marco', nombre: 'Marco de Podio', como: PODIO, icono: Medal, tono: 'text-hueso' },
  'titulo-podio': { tipo: 'titulo', nombre: 'Podio Semanal', como: PODIO, icono: Medal, tono: 'text-hueso' },
  'insignia-constancia': {
    tipo: 'insignia', nombre: 'Fijo en el Calentamiento', como: `Jugar ${DIAS_CONSTANCIA} días distintos en la semana`, icono: Flame, tono: 'text-rojo',
  },
} as const satisfies Record<string, Premio>

export type ClavePremio = keyof typeof PREMIOS
export const TIPOS_PREMIO: readonly { tipo: TipoPremio; nombre: string }[] = [
  { tipo: 'marco', nombre: 'Marco' }, { tipo: 'titulo', nombre: 'Título' }, { tipo: 'insignia', nombre: 'Insignia' },
]
