import type { DB, Perfil } from '../types'
import { agentesPorTier } from './agentPool'
import { normalizarRiotId } from './importarPartidas'
import { sugerirObjetivosParaPerfil, type SugerenciaObjetivo } from './objetivos'

export interface MisionSemanal {
  id: string
  etiqueta: string
  diagnostico: string
  sugerencia: SugerenciaObjetivo
  modoAimRecomendado: 'Trigger' | 'Flicks' | 'Microshot' | 'Gridshot'
  motivoAim: string
}

/**
 * Analiza las últimas partidas reales (5v5 y manuales) más el Agent Pool en 3 tiers de un jugador
 * para proponer una «Misión Semanal» personalizada + el modo de Aim Trainer más adecuado.
 */
export function generarMisionSemanal(db: DB, perfil: Perfil): MisionSemanal {
  const claveRiot = normalizarRiotId(perfil.riot_id)
  const recientes = [...db.partidas]
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado))
    .slice(0, 12)

  const hsValores: number[] = []
  const adrValores: number[] = []
  let kTotal = 0
  let dTotal = 0
  let nKd = 0

  for (const p of recientes) {
    const enResumen = p.resumen?.jugadores?.find(
      (j) => j.perfil_id === perfil.id || (claveRiot && normalizarRiotId(j.riot_id) === claveRiot),
    )
    if (enResumen) {
      if (typeof enResumen.hs_pct === 'number' && enResumen.hs_pct > 0) hsValores.push(enResumen.hs_pct)
      if (typeof enResumen.adr === 'number' && enResumen.adr > 0) adrValores.push(enResumen.adr)
      kTotal += enResumen.k
      dTotal += enResumen.d
      nKd++
      continue
    }
    const stat = db.partida_stats.find((s) => s.partida_id === p.id && s.perfil_id === perfil.id)
    if (stat) {
      kTotal += stat.k
      dTotal += stat.d
      nKd++
    }
  }

  const hsMedio = hsValores.length >= 2 ? hsValores.slice(0, 5).reduce((a, b) => a + b, 0) / Math.min(5, hsValores.length) : null
  const adrMedio = adrValores.length >= 2 ? adrValores.slice(0, 5).reduce((a, b) => a + b, 0) / Math.min(5, adrValores.length) : null
  const kdMedio = nKd >= 2 ? kTotal / Math.max(dTotal, 1) : null
  const aprendiendo = agentesPorTier(perfil).aprendiendo

  // 1. Caída de % HS en las últimas partidas -> foco de colocación de mira + Trigger/Microshot.
  if (hsMedio !== null && hsMedio < 22) {
    const meta = Math.min(30, Math.max(22, Math.round(hsMedio + 4)))
    return {
      id: 'mision-hs',
      etiqueta: 'Foco de precisión',
      diagnostico: `Tu % HS reciente está en ${Math.round(hsMedio)}% (últimas ${Math.min(5, hsValores.length)} partidas). Subirlo ${meta - Math.round(hsMedio)} pts te hará ganar los primeros duelos.`,
      sugerencia: {
        metrica: 'hs',
        titulo: 'Consistencia de Headshot',
        ambito: 'Ambos',
        modo: 'partidas',
        unidad: '%',
        direccion: 'mayor',
        valor_meta: meta,
        partidas_meta: 5,
        motivo: `Misión semanal generada desde tu media reciente (${Math.round(hsMedio)}% HS).`,
      },
      modoAimRecomendado: 'Microshot',
      motivoAim: '2 rondas de Microshot + 1 de Trigger antes de entrar a cola',
    }
  }

  // 2. ADR bajo reciente -> impacto por ronda + Flicks.
  if (adrMedio !== null && adrMedio < 138) {
    const meta = Math.min(165, Math.max(140, Math.round(adrMedio + 12)))
    return {
      id: 'mision-adr',
      etiqueta: 'Impacto por ronda',
      diagnostico: `Tu daño medio reciente es de ${Math.round(adrMedio)} ADR. Buscar intercambios más tempranos y daño con utilidad subirá tu peso en la ronda.`,
      sugerencia: {
        metrica: 'adr',
        titulo: 'Daño constante por ronda',
        ambito: 'Ambos',
        modo: 'media',
        unidad: 'ADR',
        direccion: 'mayor',
        valor_meta: meta,
        partidas_meta: 5,
        motivo: `Misión semanal basada en tus ${Math.round(adrMedio)} ADR recientes.`,
      },
      modoAimRecomendado: 'Flicks',
      motivoAim: '2 rondas de Flicks (bots) para agilizar trades y cambios de objetivo',
    }
  }

  // 3. Agentes en tier Aprendiendo -> misión para consolidarlo a Sólido.
  if (aprendiendo.length > 0) {
    const ag = aprendiendo[0]
    return {
      id: `mision-pool-${ag}`,
      etiqueta: 'Ampliación de Agent Pool',
      diagnostico: `Tienes a ${ag} en tier «Aprendiendo». Jugar 5 partidas conscientes con él esta semana lo consolidará para Premier.`,
      sugerencia: {
        metrica: 'personalizada',
        titulo: `Consolidar a ${ag} a nivel Sólido`,
        ambito: 'Ambos',
        modo: 'partidas',
        unidad: 'part.',
        direccion: 'mayor',
        valor_meta: 1,
        partidas_meta: 5,
        motivo: `Práctica enfocada de utilidades y timings con ${ag}.`,
      },
      modoAimRecomendado: 'Trigger',
      motivoAim: '1 ronda de Trigger para calentar reflejos antes de practicar el agente',
    }
  }

  // 4. K/D por debajo de 0.95 -> disciplina en duelos.
  if (kdMedio !== null && kdMedio < 0.95) {
    return {
      id: 'mision-kd',
      etiqueta: 'Disciplina de duelos',
      diagnostico: `Tu K/D reciente es ${kdMedio.toFixed(2)}. Prioriza duelos con ventaja o con trade inmediato de un compañero.`,
      sugerencia: {
        metrica: 'kd',
        titulo: 'Balance positivo en duelos',
        ambito: 'Ambos',
        modo: 'media',
        unidad: 'K/D',
        direccion: 'mayor',
        valor_meta: 1.05,
        partidas_meta: 5,
        motivo: `Misión semanal para revertir el ${kdMedio.toFixed(2)} K/D reciente.`,
      },
      modoAimRecomendado: 'Trigger',
      motivoAim: '2 rondas de Trigger para clavar los ángulos defendidos',
    }
  }

  // 5. Fallback inteligente por rol principal.
  const base = sugerirObjetivosParaPerfil(perfil)[0]
  return {
    id: `mision-rol-${base.metrica}`,
    etiqueta: `Foco de ${perfil.rol_principal}`,
    diagnostico: `Sin baches recientes detectados. Esta semana toca afianzar tu métrica clave de ${perfil.rol_principal.toLowerCase()}.`,
    sugerencia: base,
    modoAimRecomendado: perfil.rol_principal === 'Duelista' ? 'Flicks' : 'Trigger',
    motivoAim: perfil.rol_principal === 'Duelista'
      ? 'Calienta 3 min en Flicks antes de abrir site'
      : 'Calienta 3 min en Trigger para afinar el primer disparo',
  }
}
