import type { DB, Perfil } from '../types'
import { balance } from './calculos'
import { edpi } from './sensibilidad'
import { resumenJugador, type ResumenJugador } from './vitrina'

export interface DatosJugadorComp {
  perfil: Perfil
  resumen: ResumenJugador
  edpi: number | null
}

export interface ComparativaH2H {
  a: DatosJugadorComp
  b: DatosJugadorComp
  /** Partidas en las que ambos jugaron juntos. */
  juntas: {
    jugadas: number
    ganadas: number
    winrate: number
    mejorMapa: { nombre: string; winrate: number; jugadas: number } | null
  }
  agentesComunes: string[]
  soloA: string[]
  soloB: string[]
}

/** Compara cara a cara dos jugadores del equipo: métricas individuales, química juntos y solape de agentes. */
export function compararJugadores(db: DB, idA: string, idB: string): ComparativaH2H | null {
  const perfilA = db.perfiles.find((p) => p.id === idA)
  const perfilB = db.perfiles.find((p) => p.id === idB)
  if (!perfilA || !perfilB) return null

  const resA = resumenJugador(db, perfilA.id)
  const resB = resumenJugador(db, perfilB.id)

  const idsA = new Set(resA.jugadas.map((j) => j.partida.id))
  const partidasJuntas = resB.jugadas
    .filter((j) => idsA.has(j.partida.id))
    .map((j) => j.partida)

  const balJuntas = balance(partidasJuntas)
  const porMapa = db.mapas
    .map((m) => ({
      nombre: m.nombre,
      ...balance(partidasJuntas.filter((p) => p.mapa_id === m.id)),
    }))
    .filter((x) => x.jugadas > 0)
    .sort((x, y) => y.winrate - x.winrate || y.jugadas - x.jugadas)

  const setA = new Set(perfilA.agentes)
  const setB = new Set(perfilB.agentes)
  const agentesComunes = perfilA.agentes.filter((ag) => setB.has(ag))
  const soloA = perfilA.agentes.filter((ag) => !setB.has(ag))
  const soloB = perfilB.agentes.filter((ag) => !setA.has(ag))

  return {
    a: { perfil: perfilA, resumen: resA, edpi: edpi(perfilA) },
    b: { perfil: perfilB, resumen: resB, edpi: edpi(perfilB) },
    juntas: {
      ...balJuntas,
      mejorMapa: porMapa[0] ? { nombre: porMapa[0].nombre, winrate: porMapa[0].winrate, jugadas: porMapa[0].jugadas } : null,
    },
    agentesComunes,
    soloA,
    soloB,
  }
}
