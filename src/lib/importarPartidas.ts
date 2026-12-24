import type {
  DB,
  JugadorImportable,
  ModoImportacion,
  Objetivo,
  Partida,
  PartidaImportable,
  Perfil,
} from '../types'
import { hoy, normaliza, sumaDias } from './util'

/** Normaliza un Riot ID ("Nombre #TAG" -> "nombre#tag") para emparejar perfiles sin fallos de mayúsculas o espacios. */
export function normalizarRiotId(riotId: string): string {
  const idx = riotId.lastIndexOf('#')
  if (idx <= 0) return normaliza(riotId)
  return `${normaliza(riotId.slice(0, idx))}#${normaliza(riotId.slice(idx + 1))}`
}

/** Construye un índice rápido `riot_id normalizado -> Perfil` para cruzar listas de jugadores. */
export function mapaPerfilesPorRiot(perfiles: Perfil[]): Map<string, Perfil> {
  const porRiot = new Map<string, Perfil>()
  for (const p of perfiles) {
    if (!p.riot_id.trim()) continue
    porRiot.set(normalizarRiotId(p.riot_id), p)
  }
  return porRiot
}

export type AmbitoPartida = 'equipo' | 'solo'

/**
 * Decide si una partida pertenece al apartado compartido del equipo (Scrim, Premier/Torneo o 4/5-stack)
 * o al apartado de Solo / Dúo / Trío (Ranked o Amistoso con 1 a 3 miembros del equipo).
 */
export function clasificarPartida(partida: Pick<Partida, 'tipo'>, numEquipo: number): AmbitoPartida {
  if (partida.tipo === 'Scrim' || partida.tipo === 'Torneo') return 'equipo'
  if (numEquipo >= 1 && numEquipo <= 3) return 'solo'
  return 'equipo'
}

/** Etiqueta corta del tamaño de grupo para partidas Ranked/Amistoso. */
export function etiquetaGrupo(partida: Pick<Partida, 'tipo'>, numEquipo: number): string | null {
  if (partida.tipo === 'Scrim' || partida.tipo === 'Torneo') return null
  if (numEquipo >= 5) return '5-stack'
  if (numEquipo === 4) return '4-stack'
  if (numEquipo === 3) return 'Trío'
  if (numEquipo === 2) return 'Dúo'
  if (numEquipo === 1) return 'SoloQ'
  return null
}

export interface EmparejamientoJugador {
  perfil: Perfil
  datos: JugadorImportable
}

/** Cruza los jugadores de una partida importada con los perfiles del equipo según su `riot_id`. */
export function emparejarEquipoEnPartida(
  partida: PartidaImportable,
  perfiles: Perfil[],
): EmparejamientoJugador[] {
  const porRiot = mapaPerfilesPorRiot(perfiles)

  const encontrados: EmparejamientoJugador[] = []
  const vistos = new Set<string>()
  for (const j of partida.jugadores) {
    if (!j.mismo_equipo) continue
    const perfil = porRiot.get(normalizarRiotId(j.riot_id))
    if (!perfil || vistos.has(perfil.id)) continue
    vistos.add(perfil.id)
    encontrados.push({ perfil, datos: j })
  }
  return encontrados
}

/** Comprueba si una partida importable ya está guardada en la base de datos (por `riot_match_id`). */
export function yaEstaImportada(db: DB, riotMatchId: string): boolean {
  return db.partidas.some((p) => p.riot_match_id === riotMatchId)
}

/** Busca el ID del mapa en `db.mapas` a partir del nombre devuelto por Valorant. */
export function buscarMapaId(db: DB, nombreMapa: string): string | null {
  const objetivo = normaliza(nombreMapa)
  return db.mapas.find((m) => normaliza(m.nombre) === objetivo)?.id ?? null
}

/** Extrae el valor numérico de un objetivo activo a partir de los stats de una partida importada. */
export function valorObjetivoDesdePartida(objetivo: Objetivo, j: JugadorImportable): number | null {
  switch (objetivo.metrica) {
    case 'hs':
      return j.hs_pct
    case 'adr':
      return j.adr
    case 'acs':
      return j.acs
    case 'apr':
      return j.apr
    case 'kd':
      return j.d > 0 ? Math.round((j.k / j.d) * 100) / 100 : j.k
    case 'fk':
      return j.fk
    case 'dpr':
      return j.dpr
    default:
      return null
  }
}

/** Calcula qué objetivos activos de los jugadores del equipo se pueden rellenar automáticamente desde esta partida. */
export function objetivosRellenablesDePartida(
  db: DB,
  partida: PartidaImportable,
  emparejados: EmparejamientoJugador[],
): { objetivo: Objetivo; perfil: Perfil; valor: number; ambito: 'Ranked' | 'Scrim' }[] {
  const ambitoPartida: 'Ranked' | 'Scrim' | null =
    partida.tipo === 'Ranked' ? 'Ranked' : partida.tipo === 'Scrim' || partida.tipo === 'Torneo' ? 'Scrim' : null
  if (!ambitoPartida) return []

  const salidas: { objetivo: Objetivo; perfil: Perfil; valor: number; ambito: 'Ranked' | 'Scrim' }[] = []
  for (const { perfil, datos } of emparejados) {
    const activos = db.objetivos.filter(
      (o) =>
        o.perfil_id === perfil.id &&
        o.estado === 'Activo' &&
        (o.ambito === 'Ambos' || o.ambito === ambitoPartida),
    )
    for (const objetivo of activos) {
      const valor = valorObjetivoDesdePartida(objetivo, datos)
      if (valor !== null) salidas.push({ objetivo, perfil, valor, ambito: ambitoPartida })
    }
  }
  return salidas
}

/**
 * Partidas simuladas completas (10 jugadores: 5 aliados + 5 rivales) para probar en modo local
 * tanto el apartado de Equipo (5-stack / Scrim) como el de Solo / Dúo / Trío.
 */
export function partidasDemoImportables(
  perfiles: Perfil[],
  modo: ModoImportacion = 'all',
  riotIdConsultado?: string,
): PartidaImportable[] {
  const conRiot = perfiles.filter((p) => p.riot_id.trim())
  if (!conRiot.length) return []
  const consultadoNorm = riotIdConsultado ? normalizarRiotId(riotIdConsultado) : ''
  const ordenados = consultadoNorm
    ? [
        ...conRiot.filter((p) => normalizarRiotId(p.riot_id) === consultadoNorm),
        ...conRiot.filter((p) => normalizarRiotId(p.riot_id) !== consultadoNorm),
      ]
    : conRiot
  const eq = ordenados.slice(0, 5)

  const crearJugador = (
    riot_id: string,
    agente: string,
    mismo_equipo: boolean,
    k: number,
    d: number,
    a: number,
    hs_pct: number,
    adr: number,
    acs: number,
    fk: number,
    rondas: number,
  ): JugadorImportable => ({
    riot_id,
    agente,
    mismo_equipo,
    k,
    d,
    a,
    hs_pct,
    adr,
    acs,
    fk,
    dpr: Math.round((d / rondas) * 100) / 100,
    apr: Math.round((a / rondas) * 100) / 100,
  })

  const completarLobby = (
    aliadosEquipo: { p: Perfil; agente: string; k: number; d: number; a: number; hs: number; adr: number; acs: number; fk: number }[],
    rondas: number,
    prefijoRival: string,
  ): JugadorImportable[] => {
    const aliados: JugadorImportable[] = aliadosEquipo.map((x) =>
      crearJugador(x.p.riot_id, x.p.agentes[0] ?? x.agente, true, x.k, x.d, x.a, x.hs, x.adr, x.acs, x.fk, rondas),
    )
    const agentesExtra = ['Jett', 'Omen', 'Sova', 'Killjoy', 'Skye']
    for (let i = aliados.length; i < 5; i++) {
      aliados.push(crearJugador(`RandomEU${i + 1}#EUW`, agentesExtra[i], true, 15 - i, 15, 6, 20.5, 132, 194 - i * 8, i === 0 ? 2 : 1, rondas))
    }
    const agentesRival = ['Raze', 'Clove', 'Fade', 'Cypher', 'Gekko']
    const rivales: JugadorImportable[] = agentesRival.map((ag, i) =>
      crearJugador(`${prefijoRival}${i + 1}#EUW`, ag, false, 18 - i * 2, 16 + (i % 3), 5 + (i % 4), 22.0 - i * 1.4, 146 - i * 11, 218 - i * 18, i === 0 ? 3 : 1, rondas),
    )
    return [...aliados, ...rivales]
  }

  const h = hoy()
  const todas: PartidaImportable[] = [
    {
      riot_match_id: `demo-ranked-5stack-${h}-haven`,
      fecha: h,
      mapa: 'Haven',
      tipo: 'Ranked',
      favor: 13,
      contra: 9,
      ot: false,
      rondas: 22,
      jugadores: completarLobby(
        eq.map((p, i) => ({
          p,
          agente: ['Neon', 'Omen', 'Sova', 'Cypher', 'Breach'][i] ?? 'Jett',
          k: 22 - i * 2,
          d: 13 + (i % 3),
          a: 6 + i,
          hs: 28.4 - i * 1.6,
          adr: 172 - i * 10,
          acs: 258 - i * 16,
          fk: i === 0 ? 4 : 1,
        })),
        22,
        'Boqueron',
      ),
    },
    {
      riot_match_id: `demo-scrim-${h}-lotus`,
      fecha: h,
      mapa: 'Lotus',
      tipo: 'Scrim',
      favor: 14,
      contra: 12,
      ot: true,
      rondas: 26,
      jugadores: completarLobby(
        eq.map((p, i) => ({
          p,
          agente: ['Raze', 'Omen', 'Fade', 'Viper', 'Vyse'][i] ?? 'Raze',
          k: 24 - i * 2,
          d: 17 + (i % 2),
          a: 8 + i,
          hs: 25.1 - i * 1.2,
          adr: 161 - i * 8,
          acs: 242 - i * 14,
          fk: i === 0 ? 3 : 2,
        })),
        26,
        'MalagaFive',
      ),
    },
    {
      riot_match_id: `demo-ranked-duo-${sumaDias(h, -1)}-sunset`,
      fecha: sumaDias(h, -1),
      mapa: 'Sunset',
      tipo: 'Ranked',
      favor: 13,
      contra: 10,
      ot: false,
      rondas: 23,
      jugadores: completarLobby(
        eq.slice(0, Math.min(2, eq.length)).map((p, i) => ({
          p,
          agente: ['Neon', 'Omen'][i] ?? 'Sova',
          k: 21 - i * 3,
          d: 14 + i,
          a: 7 + i * 2,
          hs: 26.8 - i * 2.1,
          adr: 165 - i * 14,
          acs: 248 - i * 22,
          fk: i === 0 ? 4 : 1,
        })),
        23,
        'RivalDuo',
      ),
    },
    {
      riot_match_id: `demo-ranked-solo-${sumaDias(h, -1)}-bind`,
      fecha: sumaDias(h, -1),
      mapa: 'Bind',
      tipo: 'Ranked',
      favor: 10,
      contra: 13,
      ot: false,
      rondas: 23,
      jugadores: completarLobby(
        [{ p: eq[0], agente: 'Raze', k: 19, d: 16, a: 5, hs: 23.2, adr: 152, acs: 229, fk: 3 }],
        23,
        'RivalSolo',
      ),
    },
  ]

  if (modo === 'competitive') return todas.filter((p) => p.tipo === 'Ranked')
  if (modo === 'custom') return todas.filter((p) => p.tipo === 'Scrim')
  if (modo === 'premier') return todas.filter((p) => p.tipo === 'Torneo')
  return todas
}
