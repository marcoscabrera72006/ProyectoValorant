import { ROLES } from '../data/juego'
import type { Agente, Hueco, Perfil } from '../types'
import { tierDeAgente } from './agentPool'

/** Ordena los 5 agentes de una composición por rol táctico (Duelista -> Iniciador -> Controlador -> Centinela). */
export function ordenarAgentesPorRol(nombres: string[], catalogo: Agente[]): string[] {
  const rolDe = (nombre: string) => catalogo.find((a) => a.nombre === nombre)?.rol
  return [...nombres].sort((a, b) => {
    const ra = rolDe(a)
    const rb = rolDe(b)
    const ia = ra ? ROLES.indexOf(ra) : 99
    const ib = rb ? ROLES.indexOf(rb) : 99
    return ia - ib || a.localeCompare(b)
  })
}

function afinidadJugadorAgente(perfil: Perfil, nombreAgente: string, catalogo: Agente[]): number {
  let puntos = 0
  const tier = tierDeAgente(perfil, nombreAgente)
  if (tier === 'dominado') puntos += 120
  else if (tier === 'solido') puntos += 85
  else if (tier === 'aprendiendo') puntos += 45
  const rol = catalogo.find((a) => a.nombre === nombreAgente)?.rol
  if (rol && perfil.rol_principal === rol) puntos += 35
  else if (rol && perfil.rol_secundario === rol) puntos += 18
  else if (perfil.rol_principal === 'Flex' || perfil.rol_secundario === 'Flex') puntos += 14
  return puntos
}

/**
 * Propone la mejor asignación 1 a 1 de jugadores del equipo a los 5 agentes de una composición,
 * priorizando el Main Pool y después el rol principal/secundario (sin repetir jugador).
 */
export function sugerirJugadoresParaCompo(
  agentesComp: string[],
  catalogo: Agente[],
  perfiles: Perfil[],
): Hueco[] {
  const ordenados = ordenarAgentesPorRol(agentesComp, catalogo).slice(0, 5)
  const n = ordenados.length
  if (!n || !perfiles.length) {
    return Array.from({ length: 5 }, (_, i) => ({ agente: ordenados[i] ?? null, perfil_id: null }))
  }

  // Búsqueda exacta del emparejamiento de máxima afinidad (5 huecos, plantilla pequeña).
  let mejorPuntos = -1
  let mejorAsignacion: (string | null)[] = Array(n).fill(null)
  const usados = new Set<string>()
  const actual: (string | null)[] = Array(n).fill(null)

  const buscar = (idx: number, suma: number) => {
    if (idx === n) {
      if (suma > mejorPuntos) {
        mejorPuntos = suma
        mejorAsignacion = [...actual]
      }
      return
    }
    // Opción de dejar hueco sin asignar (por si hay menos de 5 perfiles).
    let proboAlguno = false
    for (const p of perfiles) {
      if (usados.has(p.id)) continue
      const af = afinidadJugadorAgente(p, ordenados[idx], catalogo)
      if (af === 0 && perfiles.length > n) continue
      proboAlguno = true
      usados.add(p.id)
      actual[idx] = p.id
      buscar(idx + 1, suma + af)
      actual[idx] = null
      usados.delete(p.id)
    }
    if (!proboAlguno) {
      actual[idx] = null
      buscar(idx + 1, suma)
    }
  }

  buscar(0, 0)

  return Array.from({ length: 5 }, (_, i) => ({
    agente: ordenados[i] ?? null,
    perfil_id: mejorAsignacion[i] ?? null,
  }))
}

/** Cuántos de los 5 agentes están en el Main Pool de alguien del equipo (asignación sin repetir). */
export function encajeMainPool(agentesComp: string[], catalogo: Agente[], perfiles: Perfil[]): number {
  const huecos = sugerirJugadoresParaCompo(agentesComp, catalogo, perfiles)
  let cubiertos = 0
  for (const h of huecos) {
    if (!h.agente || !h.perfil_id) continue
    const p = perfiles.find((x) => x.id === h.perfil_id)
    if (p?.agentes.includes(h.agente)) cubiertos++
  }
  return cubiertos
}
