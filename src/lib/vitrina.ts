import type { DB, ModoAim, Partida, Perfil, PuntuacionAim, Rol, Stat } from '../types'
import { balance } from './calculos'
import { normalizarRiotId } from './importarPartidas'
import { media } from './util'

/** Lógica pura de la vitrina del perfil: qué agente luce cada jugador y sus números. */

export interface AgentePrincipal {
  nombre: string
  /** `null` si el agente ya no está en la lista de la web. */
  rol: Rol | null
  /** De dónde sale: lo ha fijado el jugador, es el que más juega en Partidas o es el primero de su Main Pool. */
  origen: 'fijado' | 'partidas' | 'pool'
}

interface Jugada { stat: Stat; partida: Partida }

const jugadasDe = (db: DB, perfilId: string): Jugada[] =>
  db.partida_stats
    .filter((s) => s.perfil_id === perfilId)
    .flatMap((stat) => {
      const partida = db.partidas.find((p) => p.id === stat.partida_id)
      return partida ? [{ stat, partida }] : []
    })
    .sort((a, b) => b.partida.fecha.localeCompare(a.partida.fecha) || b.partida.creado.localeCompare(a.partida.creado))

/** Cuántas partidas ha jugado con cada agente, de más a menos. Si empatan, primero el último que usó. */
export function agentesJugados(db: DB, perfilId: string): { agente: string; partidas: number }[] {
  const cuenta = new Map<string, number>()
  for (const { stat } of jugadasDe(db, perfilId)) if (stat.agente) cuenta.set(stat.agente, (cuenta.get(stat.agente) ?? 0) + 1)
  return [...cuenta].map(([agente, partidas]) => ({ agente, partidas })).sort((a, b) => b.partidas - a.partidas)
}

/** El agente que sale solo, sin contar el que haya fijado el jugador. */
export function agenteAutomatico(db: DB, perfil: Pick<Perfil, 'id' | 'agentes'>): AgentePrincipal | null {
  const [masJugado] = agentesJugados(db, perfil.id)
  const nombre = masJugado?.agente ?? perfil.agentes[0]
  if (!nombre) return null
  return { nombre, rol: rolDe(db, nombre), origen: masJugado ? 'partidas' : 'pool' }
}

export function agentePrincipal(db: DB, perfil: Perfil): AgentePrincipal | null {
  return perfil.agente_main
    ? { nombre: perfil.agente_main, rol: rolDe(db, perfil.agente_main), origen: 'fijado' }
    : agenteAutomatico(db, perfil)
}

const rolDe = (db: DB, agente: string) => db.agentes.find((a) => a.nombre === agente)?.rol ?? null

export interface ResumenJugador {
  /** Sus partidas apuntadas, de la más nueva a la más antigua. */
  jugadas: Jugada[]
  /** `null` si no hay ninguna apuntada. */
  kd: number | null
  winrate: number | null
  /** Métricas medias sacadas de partidas importadas con marcador 5v5. */
  acs: number | null
  hs: number | null
  adr: number | null
  /** Su mejor marca en cada modo de aim. */
  aim: Partial<Record<ModoAim, PuntuacionAim>>
}

export function resumenJugador(db: DB, perfilId: string): ResumenJugador {
  const jugadas = jugadasDe(db, perfilId)
  const suma = (c: 'k' | 'd') => jugadas.reduce((n, j) => n + j.stat[c], 0)
  const perfil = db.perfiles.find((p) => p.id === perfilId)
  const riotNorm = perfil?.riot_id.trim() ? normalizarRiotId(perfil.riot_id) : ''

  const acsLista: number[] = []
  const hsLista: number[] = []
  const adrLista: number[] = []
  for (const { partida } of jugadas) {
    const j = partida.resumen?.jugadores.find(
      (x) =>
        x.mismo_equipo &&
        (x.perfil_id === perfilId || (riotNorm && !x.perfil_id && normalizarRiotId(x.riot_id) === riotNorm)),
    )
    if (!j) continue
    if (j.acs != null) acsLista.push(j.acs)
    if (j.hs_pct != null) hsLista.push(j.hs_pct)
    if (j.adr != null) adrLista.push(j.adr)
  }

  const aim: ResumenJugador['aim'] = {}
  for (const m of db.puntuaciones_aim)
    if (m.perfil_id === perfilId && m.puntos > (aim[m.modo]?.puntos ?? -1)) aim[m.modo] = m
  return {
    jugadas,
    kd: jugadas.length ? suma('k') / Math.max(suma('d'), 1) : null,
    winrate: jugadas.length ? balance(jugadas.map((j) => j.partida)).winrate : null,
    acs: media(acsLista),
    hs: media(hsLista),
    adr: media(adrLista),
    aim,
  }
}
