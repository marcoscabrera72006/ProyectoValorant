import { COMPOS_META } from '../data/composMeta'
import type { Agente, Composicion, Hueco, Mapa, Perfil, Rol, TierAgente } from '../types'
import { tierDeAgente, tiersDePerfil } from './agentPool'
import { ordenarAgentesPorRol, sugerirJugadoresParaCompo } from './composMeta'

export const ROLES_TACTICOS = ['Duelista', 'Iniciador', 'Controlador', 'Centinela'] as const
export type RolTactico = (typeof ROLES_TACTICOS)[number]

export interface JugadorEnAgente {
  perfilId: string
  nombre: string
  tier: TierAgente
}

export interface CoberturaAgente {
  agente: string
  rol: RolTactico
  jugadores: JugadorEnAgente[]
  fuertes: number
}

export interface CoberturaRol {
  rol: RolTactico
  jugadoresFuertes: { id: string; nombre: string }[]
  agentesCubiertos: CoberturaAgente[]
  agentesSinCubrir: string[]
}

export interface AlertaCobertura {
  id: string
  nivel: 'critico' | 'aviso'
  titulo: string
  detalle: string
}

export interface QuintetoRecomendado {
  clave: string
  nombre: string
  origen: 'Equipo' | 'Meta VCT'
  usoMeta: number | null
  winrateMeta: number | null
  agentes: string[]
  huecos: {
    agente: string
    rol: Rol | undefined
    perfilId: string | null
    jugadorNombre: string | null
    tier: TierAgente | null
  }[]
  confort: number
  enPool: number
  dominados: number
  totalActivos: number
}

const PESO_ORDEN_TIER: Record<TierAgente, number> = {
  dominado: 0,
  solido: 1,
  aprendiendo: 2,
}

/** Analiza la profundidad del Agent Pool del equipo en los 4 roles tácticos de Valorant. */
export function calcularCoberturaRoles(perfiles: Perfil[], catalogo: Agente[]): CoberturaRol[] {
  return ROLES_TACTICOS.map((rol) => {
    const agentesRol = catalogo
      .filter((a) => a.rol === rol)
      .map((a) => a.nombre)
      .sort((a, b) => a.localeCompare(b))

    const jugadoresFuertes: { id: string; nombre: string }[] = []
    for (const p of perfiles) {
      const tiers = tiersDePerfil(p)
      const tieneFuerte = agentesRol.some((ag) => tiers[ag] === 'dominado' || tiers[ag] === 'solido')
      if (tieneFuerte) jugadoresFuertes.push({ id: p.id, nombre: p.nombre })
    }

    const agentesCubiertos: CoberturaAgente[] = []
    const agentesSinCubrir: string[] = []

    for (const ag of agentesRol) {
      const jugadores: JugadorEnAgente[] = []
      for (const p of perfiles) {
        const t = tierDeAgente(p, ag)
        if (t) jugadores.push({ perfilId: p.id, nombre: p.nombre, tier: t })
      }
      jugadores.sort((a, b) => PESO_ORDEN_TIER[a.tier] - PESO_ORDEN_TIER[b.tier] || a.nombre.localeCompare(b.nombre))
      if (jugadores.length > 0) {
        const fuertes = jugadores.filter((j) => j.tier === 'dominado' || j.tier === 'solido').length
        agentesCubiertos.push({ agente: ag, rol, jugadores, fuertes })
      } else {
        agentesSinCubrir.push(ag)
      }
    }

    agentesCubiertos.sort((a, b) => b.fuertes - a.fuertes || b.jugadores.length - a.jugadores.length || a.agente.localeCompare(b.agente))

    return {
      rol,
      jugadoresFuertes,
      agentesCubiertos,
      agentesSinCubrir,
    }
  })
}

/** Detecta cuellos de botella ("Bus Factor") en roles y en agentes usados en composiciones activas. */
export function detectarAlertasCobertura(db: {
  perfiles: Perfil[]
  agentes: Agente[]
  mapas: Mapa[]
  composiciones: Composicion[]
}): AlertaCobertura[] {
  const alertas: AlertaCobertura[] = []
  if (!db.perfiles.length) return alertas

  const cobertura = calcularCoberturaRoles(db.perfiles, db.agentes)
  for (const c of cobertura) {
    if (c.jugadoresFuertes.length === 0) {
      alertas.push({
        id: `rol-vacio-${c.rol}`,
        nivel: 'critico',
        titulo: `Sin especialistas en ${c.rol}`,
        detalle: `Nadie tiene ningún ${c.rol.toLowerCase()} en nivel Dominado o Sólido.`,
      })
    } else if (c.jugadoresFuertes.length === 1 && db.perfiles.length >= 4) {
      alertas.push({
        id: `rol-unico-${c.rol}`,
        nivel: 'aviso',
        titulo: `Dependencia única en ${c.rol}`,
        detalle: `Solo ${c.jugadoresFuertes[0].nombre} tiene agentes de ${c.rol.toLowerCase()} en Dominado/Sólido. Si falta, no hay relevo natural.`,
      })
    }
  }

  const mapasActivos = new Set(
    (db.mapas.some((m) => m.en_rotacion) ? db.mapas.filter((m) => m.en_rotacion) : db.mapas).map((m) => m.id),
  )
  const usoEnCompos = new Map<string, Set<string>>()
  for (const comp of db.composiciones) {
    if (!mapasActivos.has(comp.mapa_id)) continue
    const nombreMapa = db.mapas.find((m) => m.id === comp.mapa_id)?.nombre ?? 'Mapa'
    for (const h of comp.huecos) {
      if (!h.agente) continue
      const set = usoEnCompos.get(h.agente) ?? new Set<string>()
      set.add(nombreMapa)
      usoEnCompos.set(h.agente, set)
    }
  }

  for (const [agente, mapas] of usoEnCompos.entries()) {
    const fuertes = db.perfiles.filter((p) => {
      const t = tierDeAgente(p, agente)
      return t === 'dominado' || t === 'solido'
    })
    const listaMapas = [...mapas].sort().join(', ')
    if (fuertes.length === 0) {
      alertas.push({
        id: `ag-nadie-${agente}`,
        nivel: 'critico',
        titulo: `${agente} en compos sin dominio`,
        detalle: `Se juega en ${listaMapas}, pero nadie lo tiene en Dominado ni Sólido.`,
      })
    } else if (fuertes.length === 1 && mapas.size >= 2) {
      alertas.push({
        id: `ag-unico-${agente}`,
        nivel: 'aviso',
        titulo: `Cuello de botella: ${agente}`,
        detalle: `Clave en ${mapas.size} mapas (${listaMapas}) y solo lo lleva sólido ${fuertes[0].nombre}.`,
      })
    }
  }

  return alertas.sort((a, b) => (a.nivel === b.nivel ? 0 : a.nivel === 'critico' ? -1 : 1)).slice(0, 6)
}

function puntuarHueco(perfil: Perfil | undefined, agente: string, rol: Rol | undefined): number {
  if (!perfil) return 0
  const tier = tierDeAgente(perfil, agente)
  if (tier === 'dominado') return 100
  if (tier === 'solido') return 78
  if (tier === 'aprendiendo') return 48
  if (rol && (perfil.rol_principal === rol || perfil.rol_principal === 'Flex')) return 26
  if (rol && (perfil.rol_secundario === rol || perfil.rol_secundario === 'Flex')) return 16
  return 0
}

/**
 * Recomienda las mejores composiciones de 5 agentes para un mapa concreto y los jugadores disponibles hoy,
 * evaluando tanto las composiciones propias del equipo como los presets competitivos de VLR.gg.
 */
export function recomendarQuintetosMapa(params: {
  mapa: Mapa
  quinteto: Perfil[]
  catalogo: Agente[]
  composEquipo: Composicion[]
  limite?: number
}): QuintetoRecomendado[] {
  const { mapa, quinteto, catalogo, composEquipo, limite = 4 } = params
  const activos = quinteto.slice(0, 5)
  if (!activos.length) return []

  interface Candidata {
    clave: string
    nombre: string
    origen: 'Equipo' | 'Meta VCT'
    agentes: string[]
    usoMeta: number | null
    winrateMeta: number | null
  }

  const porClave = new Map<string, Candidata>()

  for (const c of composEquipo.filter((x) => x.mapa_id === mapa.id)) {
    const ags = c.huecos.map((h) => h.agente).filter((a): a is string => Boolean(a))
    if (ags.length < 5) continue
    const ordenados = ordenarAgentesPorRol(ags.slice(0, 5), catalogo)
    const clave = [...ordenados].sort().join('|')
    if (!porClave.has(clave)) {
      porClave.set(clave, {
        clave,
        nombre: c.nombre,
        origen: 'Equipo',
        agentes: ordenados,
        usoMeta: null,
        winrateMeta: null,
      })
    }
  }

  for (const preset of COMPOS_META[mapa.nombre] ?? []) {
    if (preset.agentes.length < 5) continue
    const ordenados = ordenarAgentesPorRol(preset.agentes.slice(0, 5), catalogo)
    const clave = [...ordenados].sort().join('|')
    const existente = porClave.get(clave)
    if (existente) {
      if (existente.usoMeta === null) {
        existente.usoMeta = preset.uso
        existente.winrateMeta = preset.winrate
      }
      continue
    }
    porClave.set(clave, {
      clave,
      nombre: preset.nombre,
      origen: 'Meta VCT',
      agentes: ordenados,
      usoMeta: preset.uso,
      winrateMeta: preset.winrate,
    })
  }

  const evaluadas: QuintetoRecomendado[] = []

  for (const cand of porClave.values()) {
    const sugeridos: Hueco[] = sugerirJugadoresParaCompo(cand.agentes, catalogo, activos)
    let sumaConfort = 0
    let enPool = 0
    let dominados = 0

    const huecos = sugeridos.map((h, i) => {
      const agente = h.agente ?? cand.agentes[i]
      const rol = catalogo.find((a) => a.nombre === agente)?.rol
      const jug = h.perfil_id ? activos.find((p) => p.id === h.perfil_id) : undefined
      const tier = jug ? tierDeAgente(jug, agente) : null
      if (tier) enPool++
      if (tier === 'dominado') dominados++
      sumaConfort += puntuarHueco(jug, agente, rol)
      return {
        agente,
        rol,
        perfilId: jug?.id ?? null,
        jugadorNombre: jug?.nombre ?? null,
        tier,
      }
    })

    const confort = Math.round(sumaConfort / activos.length)
    evaluadas.push({
      clave: cand.clave,
      nombre: cand.nombre,
      origen: cand.origen,
      usoMeta: cand.usoMeta,
      winrateMeta: cand.winrateMeta,
      agentes: cand.agentes,
      huecos,
      confort,
      enPool,
      dominados,
      totalActivos: activos.length,
    })
  }

  return evaluadas
    .sort((a, b) =>
      b.confort - a.confort
      || b.enPool - a.enPool
      || (a.origen === b.origen ? 0 : a.origen === 'Equipo' ? -1 : 1)
      || (b.usoMeta ?? 0) - (a.usoMeta ?? 0),
    )
    .slice(0, limite)
}
