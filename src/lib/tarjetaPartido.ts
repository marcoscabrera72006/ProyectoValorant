import type { DB, Partida, Stat } from '../types'
import { mapaPerfilesPorRiot, normalizarRiotId } from './importarPartidas'
import { fechaCorta } from './util'

export interface JugadorTarjeta {
  nombre: string
  agente: string
  k: number
  d: number
  a: number
  acs: number | null
  hs: number | null
  esMvp: boolean
}

export interface DatosTarjetaPartido {
  mapa: string
  rival: string
  tipo: string
  fecha: string
  favor: number
  contra: number
  ot: boolean
  resultado: 'VICTORIA' | 'DERROTA' | 'EMPATE'
  jugadores: JugadorTarjeta[]
}

/** Extrae y ordena los datos de una partida (5v5 o manual) para generar la tarjeta PNG post-partido. */
export function prepararDatosTarjeta(db: DB, p: Partida, stats: Stat[]): DatosTarjetaPartido {
  const mapa = db.mapas.find((m) => m.id === p.mapa_id)?.nombre ?? 'Valorant'
  const resultado = p.favor > p.contra ? 'VICTORIA' : p.favor < p.contra ? 'DERROTA' : 'EMPATE'
  const porRiot = mapaPerfilesPorRiot(db.perfiles)
  const porId = new Map(db.perfiles.map((x) => [x.id, x]))

  const base: Omit<JugadorTarjeta, 'esMvp'>[] = p.resumen?.jugadores?.length
    ? p.resumen.jugadores
        .filter((j) => j.mismo_equipo)
        .map((j) => {
          const perf = (j.perfil_id ? porId.get(j.perfil_id) : undefined) ?? porRiot.get(normalizarRiotId(j.riot_id))
          return {
            nombre: perf?.nombre ?? j.riot_id.split('#')[0] ?? 'Jugador',
            agente: j.agente || 'Agente',
            k: j.k,
            d: j.d,
            a: j.a,
            acs: typeof j.acs === 'number' ? Math.round(j.acs) : null,
            hs: typeof j.hs_pct === 'number' ? Math.round(j.hs_pct) : null,
          }
        })
    : stats.map((s) => ({
        nombre: porId.get(s.perfil_id)?.nombre ?? 'Jugador',
        agente: s.agente ?? 'Agente',
        k: s.k,
        d: s.d,
        a: s.a,
        acs: null,
        hs: null,
      }))

  const ordenados = [...base]
    .sort((a, b) => (b.acs ?? -1) - (a.acs ?? -1) || b.k - a.k || a.d - b.d)
    .slice(0, 5)

  const jugadores: JugadorTarjeta[] = ordenados.map((j, idx) => ({
    ...j,
    esMvp: idx === 0 && ordenados.length > 0,
  }))

  return {
    mapa,
    rival: p.rival || 'Rival',
    tipo: p.tipo,
    fecha: fechaCorta(p.fecha),
    favor: p.favor,
    contra: p.contra,
    ot: p.ot,
    resultado,
    jugadores,
  }
}

function cargarImagenCors(url: string | undefined): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
  })
}

/**
 * Renderiza una tarjeta gráfica 1200×675 en formato PNG con la identidad visual de EL MELO,
 * lista para compartir en Discord, WhatsApp o redes tras una victoria o scrim.
 */
export async function generarTarjetaPartidoPng(
  datos: DatosTarjetaPartido,
  media: { splashMapa?: string; iconosAgentes: Record<string, string | undefined> },
): Promise<string> {
  const W = 1200
  const H = 675
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('El navegador no soporta renderizado de tarjetas.')

  // Paleta oficial ER MELO: Negro obsidiana + Dorado brillante metálico
  const C = {
    fondo: '#09090B',
    carta: '#121216',
    alza: '#1B1B21',
    linea: '#2B2930',
    oroOscuro: '#B87D1B',
    oro: '#E5B442',
    oroBrillo: '#F6D16A',
    derrota: '#E55353',
    verde: '#4FD1A5',
    ambar: '#F2B84B',
    hueso: '#F4EFE6',
    gris: '#9E988E',
  }
  const acento = datos.resultado === 'VICTORIA' ? C.verde : datos.resultado === 'DERROTA' ? C.derrota : C.ambar

  // 1. Fondo base + splash de mapa difuminado
  ctx.fillStyle = C.fondo
  ctx.fillRect(0, 0, W, H)

  const [imgMapa, ...iconosCargados] = await Promise.all([
    cargarImagenCors(media.splashMapa),
    ...datos.jugadores.map((j) => cargarImagenCors(media.iconosAgentes[j.agente])),
  ])

  if (imgMapa) {
    ctx.save()
    ctx.globalAlpha = 0.24
    const ratio = Math.max(W / imgMapa.width, H / imgMapa.height)
    const dw = imgMapa.width * ratio
    const dh = imgMapa.height * ratio
    ctx.drawImage(imgMapa, (W - dw) / 2, (H - dh) / 2, dw, dh)
    ctx.restore()
  }

  // Degradado táctico obsidiana para máxima legibilidad
  const grad = ctx.createLinearGradient(0, 0, W, H)
  grad.addColorStop(0, 'rgba(9, 9, 11, 0.93)')
  grad.addColorStop(0.55, 'rgba(9, 9, 11, 0.8)')
  grad.addColorStop(1, 'rgba(9, 9, 11, 0.97)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)

  // Barra lateral de resultado + filo superior dorado metálico ER MELO
  const gradOro = ctx.createLinearGradient(0, 0, W, 0)
  gradOro.addColorStop(0, C.oroOscuro)
  gradOro.addColorStop(0.35, C.oroBrillo)
  gradOro.addColorStop(0.7, C.oro)
  gradOro.addColorStop(1, C.oroOscuro)

  ctx.fillStyle = acento
  ctx.fillRect(0, 0, 12, H)
  ctx.fillStyle = gradOro
  ctx.fillRect(12, 0, W - 12, 4)

  // 2. Cabecera: marca ER MELO en dorado metálico + meta de partida
  ctx.fillStyle = gradOro
  ctx.fillRect(52, 44, 42, 4)

  ctx.fillStyle = gradOro
  ctx.font = 'italic 700 34px "Chakra Petch", Inter, system-ui, sans-serif'
  ctx.fillText('ER MELO', 52, 86)

  ctx.fillStyle = C.gris
  ctx.font = '600 15px Inter, system-ui, sans-serif'
  ctx.fillText(`${datos.tipo.toUpperCase()}  ·  ${datos.fecha.toUpperCase()}`, 214, 82)

  // Chapa de resultado a la derecha
  const textoRes = datos.ot ? `${datos.resultado} (OT)` : datos.resultado
  ctx.font = '700 16px Inter, system-ui, sans-serif'
  const wBadge = ctx.measureText(textoRes).width + 32
  ctx.fillStyle = acento
  ctx.fillRect(W - 52 - wBadge, 54, wBadge, 34)
  ctx.fillStyle = C.fondo
  ctx.fillText(textoRes, W - 52 - wBadge + 16, 77)

  // 3. Bloque central: Mapa + Marcador gigante
  ctx.fillStyle = C.gris
  ctx.font = '600 16px Inter, system-ui, sans-serif'
  ctx.fillText('MAPA', 52, 152)

  ctx.fillStyle = C.hueso
  ctx.font = 'italic 700 76px "Chakra Petch", Inter, system-ui, sans-serif'
  ctx.fillText(datos.mapa.toUpperCase(), 52, 224)

  ctx.fillStyle = C.gris
  ctx.font = '500 22px Inter, system-ui, sans-serif'
  ctx.fillText(`vs  ${datos.rival}`, 52, 260)

  // Marcador grande a la derecha
  const marcador = `${datos.favor} – ${datos.contra}`
  ctx.textAlign = 'right'
  ctx.fillStyle = C.hueso
  ctx.font = 'italic 700 104px "Chakra Petch", Inter, system-ui, sans-serif'
  ctx.fillText(marcador, W - 52, 232)

  ctx.fillStyle = acento
  ctx.font = '700 16px Inter, system-ui, sans-serif'
  ctx.fillText('EM  ·  MARCADOR FINAL', W - 52, 260)
  ctx.textAlign = 'left'

  // Separador
  ctx.fillStyle = C.linea
  ctx.fillRect(52, 294, W - 104, 1)

  // 4. Tarjetas de los 5 jugadores
  const jugadores = datos.jugadores
  if (jugadores.length > 0) {
    const gap = 16
    const totalW = W - 104
    const cardW = (totalW - gap * (jugadores.length - 1)) / jugadores.length
    const cardY = 326
    const cardH = 266

    jugadores.forEach((j, idx) => {
      const x = 52 + idx * (cardW + gap)

      ctx.fillStyle = C.carta
      ctx.fillRect(x, cardY, cardW, cardH)
      ctx.strokeStyle = j.esMvp ? C.ambar : C.linea
      ctx.lineWidth = j.esMvp ? 2 : 1
      ctx.strokeRect(x, cardY, cardW, cardH)

      // Barra superior de cada tarjeta
      ctx.fillStyle = j.esMvp ? C.ambar : C.linea
      ctx.fillRect(x, cardY, cardW, 5)

      // Etiqueta MVP
      if (j.esMvp) {
        ctx.fillStyle = C.ambar
        ctx.fillRect(x + cardW - 60, cardY + 14, 48, 22)
        ctx.fillStyle = C.fondo
        ctx.font = '700 12px Inter, system-ui, sans-serif'
        ctx.fillText('MVP', x + cardW - 50, cardY + 29)
      }

      // Retrato del agente
      const ico = iconosCargados[idx]
      const icoSize = 64
      ctx.fillStyle = C.alza
      ctx.fillRect(x + 16, cardY + 20, icoSize, icoSize)
      if (ico) {
        ctx.drawImage(ico, x + 16, cardY + 20, icoSize, icoSize)
      }
      ctx.strokeStyle = C.linea
      ctx.lineWidth = 1
      ctx.strokeRect(x + 16, cardY + 20, icoSize, icoSize)

      // Nombre y agente
      ctx.fillStyle = C.hueso
      ctx.font = '700 20px Inter, system-ui, sans-serif'
      const nombreCorto = j.nombre.length > 13 ? `${j.nombre.slice(0, 12)}…` : j.nombre
      ctx.fillText(nombreCorto, x + 16, cardY + 114)

      ctx.fillStyle = C.gris
      ctx.font = '500 13px Inter, system-ui, sans-serif'
      ctx.fillText(j.agente, x + 16, cardY + 135)

      // Línea divisoria interna
      ctx.fillStyle = C.linea
      ctx.fillRect(x + 16, cardY + 154, cardW - 32, 1)

      // K / D / A
      ctx.fillStyle = C.hueso
      ctx.font = 'italic 700 32px "Chakra Petch", Inter, system-ui, sans-serif'
      ctx.fillText(`${j.k}/${j.d}/${j.a}`, x + 16, cardY + 196)

      // ACS o K/D + % HS
      const kd = (j.k / Math.max(j.d, 1)).toFixed(2)
      ctx.fillStyle = C.gris
      ctx.font = '600 13px Inter, system-ui, sans-serif'
      const lineaExtra = j.acs !== null
        ? `${j.acs} ACS${j.hs !== null ? `  ·  ${j.hs}% HS` : ''}`
        : `${kd} K/D`
      ctx.fillText(lineaExtra, x + 16, cardY + 236)
    })
  } else {
    ctx.fillStyle = C.gris
    ctx.font = '500 20px Inter, system-ui, sans-serif'
    ctx.fillText('Importa o apunta las stats de los jugadores para ver el quinteto y MVP en la tarjeta.', 52, 380)
  }

  // 5. Pie de firma
  ctx.fillStyle = C.gris
  ctx.font = '600 13px Inter, system-ui, sans-serif'
  ctx.fillText('ER MELO DE CÁDIZ  //  VALORANT COMPETITIVE HUB', 52, H - 28)

  return canvas.toDataURL('image/png')
}
