import type { Categoria } from '../types'
import { normaliza } from '../lib/util'

export interface Rutina { titulo: string; pasos: string; categoria: Categoria; claves: string[] }

/** Rutinas correctivas. `claves` son trozos de palabra que, si salen en el fallo, la recomiendan. */
export const RUTINAS: Rutina[] = [
  {
    categoria: 'Mecánica/Aim', titulo: 'Crosshair placement', claves: ['cabeza', 'headshot', 'hs', 'crosshair', 'mirilla', 'preaim', 'altura', 'suelo'],
    pasos: '10 min andando por un mapa vacío con la mirilla siempre a la altura de la cabeza, marcando cada ángulo antes de asomarte. Luego 1 deathmatch solo a la cabeza, sin mirar el resultado.',
  },
  {
    categoria: 'Mecánica/Aim', titulo: 'Control de spray', claves: ['spray', 'recoil', 'retroceso', 'rafaga', 'vandal', 'phantom', 'lejos'],
    pasos: '5 min en The Range: ráfagas de 3 o 4 balas a 20 m, suelta y resetea. Después 1 deathmatch solo con ráfagas cortas.',
  },
  {
    categoria: 'Mecánica/Aim', titulo: 'Parar antes de disparar', claves: ['movimiento', 'moviendo', 'corriendo', 'strafe', 'counter', 'parar', 'quieto'],
    pasos: '10 min en The Range: A, para, un tiro. D, para, un tiro. 100 bajas a bots sin fallar por movimiento.',
  },
  {
    categoria: 'Mecánica/Aim', titulo: 'Reacción y flicks', claves: ['flick', 'lento', 'reaccion', 'tarde', 'duelo', 'fallo', 'falle', 'tiros', 'aim', 'punteria', 'op', 'operator'],
    pasos: 'Bots en modo Medium, 3 rondas de 30. Apunta tu puntuación y repite cada día antes de jugar. Cierra con 1 deathmatch.',
  },
  {
    categoria: 'Mental/Concentración', titulo: 'Pausa y micro-meta', claves: ['centrado', 'concentr', 'despist', 'cansad', 'distra', 'empan', 'cabeza en otro'],
    pasos: 'Pausa de 5 min entre partidas, agua y móvil lejos. Elige UNA micro-meta por partida (por ejemplo: "mirar el minimapa cada vez que recargo") y puntúala al acabar.',
  },
  {
    categoria: 'Mental/Concentración', titulo: 'Reset entre rondas', claves: ['tilt', 'enfad', 'cabre', 'rabia', 'frustr', 'flame', 'quej', 'nervios', 'presion', 'clutch'],
    pasos: 'Al morir: suelta el ratón, una respiración larga y un único call útil para el equipo. De la ronda anterior no se habla hasta el descanso. Tras 2 derrotas seguidas, parada de 15 min.',
  },
  {
    categoria: 'Mental/Concentración', titulo: 'Calls cortos', claves: ['comunic', 'call', 'info', 'callad', 'hablar', 'micro', 'gritar'],
    pasos: 'Durante una partida entera, cada call con el mismo formato: cuántos, dónde y qué daño llevan. Pide a un compañero que te diga al final si se entendía.',
  },
  {
    categoria: 'Posicionamiento', titulo: 'Trades a distancia de compi', claves: ['solo', 'trade', 'tradear', 'lejos del equipo', 'primero', 'first', 'entry', 'entrada'],
    pasos: 'Regla de los 2 segundos: si tu compañero cae, tienes que poder llegar al duelo en 2 s. Repasa 5 muertes de tu último VOD y marca cuáles no tenían trade.',
  },
  {
    categoria: 'Posicionamiento', titulo: 'No repetir ángulo', claves: ['repet', 'mismo sitio', 'misma posicion', 'predec', 'angulo', 'repeek', 'asom', 'peek'],
    pasos: 'Después de cada baja, cambia de posición. Prepara 3 posiciones por site y ve rotando entre ellas: ninguna dos rondas seguidas.',
  },
  {
    categoria: 'Posicionamiento', titulo: 'Rotaciones con información', claves: ['rota', 'flanco', 'espalda', 'flank', 'minimapa', 'retake', 'postplant', 'post plant', 'spike'],
    pasos: 'Antes de rotar, di en voz alta la info que te hace rotar. Si no hay info, aguanta. Mira el minimapa cada 5 s y repasa en el VOD las rotaciones precipitadas.',
  },
  {
    categoria: 'Utilidad', titulo: 'Lineups básicos', claves: ['lineup', 'molly', 'molotov', 'flecha', 'dardo', 'postplant', 'recon'],
    pasos: '15 min en partida personalizada: 2 lineups de ataque y 1 de defensa por site del mapa de la semana. Repite cada uno hasta clavarlo 5 veces seguidas.',
  },
  {
    categoria: 'Utilidad', titulo: 'Utilidad para el compi', claves: ['flash', 'cegu', 'ciego', 'equipo', 'coordin', 'tarde', 'humo', 'smoke'],
    pasos: 'Avisa siempre "flash en 3, 2, 1" y no la tires si nadie va a entrar con ella. Practica con un compañero 10 entradas por site.',
  },
  {
    categoria: 'Utilidad', titulo: 'Morir sin habilidades', claves: ['guard', 'sin usar', 'habilidad', 'utilidad', 'ulti', 'definitiva', 'gastar', 'moria con', 'mori con'],
    pasos: 'Micro-meta: morir con 0 habilidades en la mano. Anota al final de la partida cuántas rondas caíste con utilidad y baja ese número cada día.',
  },
]

/** Las rutinas de la categoría, con las que encajan con el texto por delante. */
export function sugerir(categoria: Categoria, texto: string): (Rutina & { encaja: boolean })[] {
  const t = ` ${normaliza(texto)} `
  return RUTINAS.filter((r) => r.categoria === categoria)
    .map((r) => ({ r, n: r.claves.filter((c) => t.includes(c.length <= 3 ? ` ${c} ` : c)).length }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
    .map(({ r, n }) => ({ ...r, encaja: n > 0 }))
}
export const textoRutina = (r: Rutina) => `${r.titulo}: ${r.pasos}`
