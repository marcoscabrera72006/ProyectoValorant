import type { EstadoTactica, FalloScrim, Partida, Tactica } from '../types'

export const estadoDeTactica = (t: Tactica): EstadoTactica => t.estado ?? 'Activa'

export interface PilarMapa {
  id: 'default' | 'execute' | 'antieco' | 'defensa'
  nombre: string
  ayuda: string
  activas: number
  cubierto: boolean
}

/**
 * Evalúa los 4 pilares mínimos de un mapa (solo cuentan estrategias en estado «Activa»):
 * 1 Default, 1 Execute, 1 Anti-Eco y 1 Setup Defensivo.
 */
export function pilaresMapa(tacticasMapa: Tactica[]): PilarMapa[] {
  const activas = tacticasMapa.filter((t) => estadoDeTactica(t) === 'Activa')
  const cuenta = (fn: (t: Tactica) => boolean) => activas.filter(fn).length

  const nDef = cuenta((t) => t.lado === 'Ataque' && t.tipo === 'Default')
  const nExe = cuenta((t) => t.lado === 'Ataque' && t.tipo === 'Execute')
  const nAnti = cuenta((t) => t.tipo === 'Anti-Eco')
  const nDefensa = cuenta((t) => t.lado === 'Defensa')

  return [
    { id: 'default', nombre: 'Default', ayuda: 'Control de mapa en ataque', activas: nDef, cubierto: nDef >= 1 },
    { id: 'execute', nombre: 'Execute', ayuda: 'Entrada rápida coordinada', activas: nExe, cubierto: nExe >= 1 },
    { id: 'antieco', nombre: 'Anti-Eco', ayuda: 'Ronda contra pistolas/eco', activas: nAnti, cubierto: nAnti >= 1 },
    { id: 'defensa', nombre: 'Defensa', ayuda: 'Setup o retake en defensa', activas: nDefensa, cubierto: nDefensa >= 1 },
  ]
}

/** Extrae las tácticas no archivadas que tienen un código corto de voz para el IGL. */
export function codigosIgl(tacticas: Tactica[]): Tactica[] {
  return tacticas
    .filter((t) => estadoDeTactica(t) !== 'Archivada' && Boolean(t.codigo_igl?.trim()))
    .sort((a, b) => (a.codigo_igl ?? '').localeCompare(b.codigo_igl ?? ''))
}

/**
 * Detecta si una misma causa raíz (`Timing`, `Spacing`, `Comms`, `Utilidad`, `Mecánicas`)
 * se repite en 2 o más scrims/torneos revisados consecutivos.
 */
export function falloRepetidoEnScrims(partidas: Partida[]): { fallo: FalloScrim; seguidos: number } | null {
  const revisados = partidas
    .filter((p) => (p.tipo === 'Scrim' || p.tipo === 'Torneo') && (p.fallos_scrim?.length ?? 0) > 0)
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado))

  if (revisados.length < 2) return null

  const candidatos = revisados[0].fallos_scrim ?? []
  let mejor: { fallo: FalloScrim; seguidos: number } | null = null

  for (const f of candidatos) {
    let seguidos = 1
    for (let i = 1; i < revisados.length; i++) {
      if (revisados[i].fallos_scrim?.includes(f)) seguidos++
      else break
    }
    if (seguidos >= 2 && (!mejor || seguidos > mejor.seguidos)) {
      mejor = { fallo: f, seguidos }
    }
  }
  return mejor
}
