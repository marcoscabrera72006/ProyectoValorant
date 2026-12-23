/**
 * Scrapea partidas recientes completadas de VLR.gg y genera `src/data/composMeta.ts`
 * con las composiciones de 5 agentes más jugadas por mapa.
 *
 * Uso: npm run compos:vlr
 */
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const HEADERS = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
const PAGINAS_RESULTADOS = 2
const MAX_PARTIDAS = 40
const CONCURRENCIA = 2
const PAUSA_MS = 350
const TOP_POR_MAPA = 4

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

/** Mapa de slug/título de VLR -> nombre exacto en src/data/juego.ts */
const AGENTES_OFICIALES = [
  'Hush', 'Iso', 'Jett', 'Neon', 'Phoenix', 'Raze', 'Reyna', 'Waylay', 'Yoru',
  'Breach', 'Fade', 'Gekko', 'KAY/O', 'Skye', 'Sova', 'Tejo',
  'Astra', 'Brimstone', 'Clove', 'Harbor', 'Miks', 'Omen', 'Viper',
  'Chamber', 'Cypher', 'Deadlock', 'Killjoy', 'Sage', 'Veto', 'Vyse',
]
const MAPA_AGENTES = new Map(
  AGENTES_OFICIALES.map((n) => [n.toLowerCase().replace(/[^a-z0-9]/g, ''), n]),
)

const MAPAS_OFICIALES = [
  'Abyss', 'Bind', 'Corrode', 'Haven', 'Lotus', 'Summit', 'Sunset',
  'Ascent', 'Breeze', 'Fracture', 'Icebox', 'Pearl', 'Split',
]
const MAPA_MAPAS = new Map(MAPAS_OFICIALES.map((m) => [m.toLowerCase(), m]))

/** Referencia VCT para mapas sin muestra suficiente en resultados recientes o fuera de rotación. */
const RESPALDO_VCT = {
  Abyss: [
    { nombre: 'Omen + Astra doble humo', agentes: ['Jett', 'Sova', 'Omen', 'Astra', 'Cypher'] },
    { nombre: 'Doble iniciador Breach', agentes: ['Jett', 'Sova', 'Breach', 'Omen', 'Cypher'] },
    { nombre: 'Yoru + Harbor', agentes: ['Yoru', 'Sova', 'Omen', 'Harbor', 'Cypher'] },
  ],
  Bind: [
    { nombre: 'Raze + Viper + Brimstone', agentes: ['Raze', 'Skye', 'Brimstone', 'Viper', 'Gekko'] },
    { nombre: 'Doble controlador + Fade', agentes: ['Raze', 'Fade', 'Brimstone', 'Viper', 'Cypher'] },
    { nombre: 'Tejo + Brimstone', agentes: ['Raze', 'Tejo', 'Skye', 'Brimstone', 'Viper'] },
  ],
  Corrode: [
    { nombre: 'Omen + Sova default', agentes: ['Jett', 'Sova', 'KAY/O', 'Omen', 'Cypher'] },
    { nombre: 'Neon + Breach agresiva', agentes: ['Neon', 'Breach', 'Fade', 'Omen', 'Vyse'] },
    { nombre: 'Doble controlador Viper', agentes: ['Raze', 'Fade', 'Omen', 'Viper', 'Killjoy'] },
  ],
  Haven: [
    { nombre: 'Clásica Breach + Sova', agentes: ['Jett', 'Sova', 'Breach', 'Omen', 'Cypher'] },
    { nombre: 'Neon + Breach', agentes: ['Neon', 'Sova', 'Breach', 'Omen', 'Cypher'] },
    { nombre: 'Iso + Sova', agentes: ['Iso', 'Sova', 'Omen', 'Cypher', 'Yoru'] },
  ],
  Lotus: [
    { nombre: 'Raze + Omen + Viper', agentes: ['Raze', 'Fade', 'Omen', 'Viper', 'Killjoy'] },
    { nombre: 'Doble iniciador', agentes: ['Raze', 'Fade', 'Breach', 'Omen', 'Killjoy'] },
    { nombre: 'Neon + Fade', agentes: ['Neon', 'Fade', 'Omen', 'Viper', 'Vyse'] },
  ],
  Summit: [
    { nombre: 'Doble iniciador muros', agentes: ['Jett', 'Sova', 'Breach', 'Omen', 'Cypher'] },
    { nombre: 'Raze + Fade control', agentes: ['Raze', 'Fade', 'Gekko', 'Omen', 'Killjoy'] },
    { nombre: 'Yoru + Viper', agentes: ['Yoru', 'Sova', 'Omen', 'Viper', 'Vyse'] },
  ],
  Sunset: [
    { nombre: 'Neon + Breach + Cypher', agentes: ['Neon', 'Sova', 'Breach', 'Omen', 'Cypher'] },
    { nombre: 'Raze + Gekko', agentes: ['Raze', 'Gekko', 'Breach', 'Omen', 'Cypher'] },
    { nombre: 'Doble iniciador Fade', agentes: ['Raze', 'Fade', 'KAY/O', 'Omen', 'Cypher'] },
  ],
  Ascent: [
    { nombre: 'Clásica Ascent', agentes: ['Jett', 'Sova', 'KAY/O', 'Omen', 'Killjoy'] },
    { nombre: 'Doble iniciador Deadlock', agentes: ['Jett', 'Sova', 'KAY/O', 'Omen', 'Deadlock'] },
    { nombre: 'Yoru + Cypher', agentes: ['Yoru', 'Sova', 'Omen', 'Cypher', 'Fade'] },
  ],
  Breeze: [
    { nombre: 'Viper + Sova clásica', agentes: ['Jett', 'Sova', 'KAY/O', 'Viper', 'Cypher'] },
    { nombre: 'Yoru + Viper', agentes: ['Yoru', 'Sova', 'Viper', 'Cypher', 'Astra'] },
  ],
  Fracture: [
    { nombre: 'Breach + Brimstone', agentes: ['Raze', 'Breach', 'Tejo', 'Brimstone', 'Cypher'] },
    { nombre: 'Neon rápido', agentes: ['Neon', 'Breach', 'Fade', 'Brimstone', 'Cypher'] },
  ],
  Icebox: [
    { nombre: 'Viper + Killjoy clásica', agentes: ['Jett', 'Sova', 'Gekko', 'Viper', 'Killjoy'] },
    { nombre: 'Doble controlador', agentes: ['Jett', 'Sova', 'Viper', 'Harbor', 'Killjoy'] },
  ],
  Pearl: [
    { nombre: 'Astra + Vyse', agentes: ['Jett', 'Fade', 'Astra', 'Vyse', 'KAY/O'] },
    { nombre: 'Yoru + Astra', agentes: ['Yoru', 'Sova', 'Astra', 'Killjoy', 'Fade'] },
  ],
  Split: [
    { nombre: 'Raze + Omen + Viper', agentes: ['Raze', 'Skye', 'Omen', 'Viper', 'Cypher'] },
    { nombre: 'Doble duelista', agentes: ['Raze', 'Yoru', 'Omen', 'Viper', 'Fade'] },
  ],
}

async function pedirTexto(url) {
  const r = await fetch(url, { headers: HEADERS })
  if (!r.ok) throw new Error(`HTTP ${r.status} en ${url}`)
  return r.text()
}

function normalizarAgente(raw) {
  const clave = raw.toLowerCase().replace(/[^a-z0-9]/g, '')
  return MAPA_AGENTES.get(clave) ?? null
}

function extraerComposDePartida(html) {
  const bloques = html.split(/<div class="vm-stats-game\b/).slice(1)
  const salidas = []

  for (const b of bloques) {
    const gid = b.match(/data-game-id="(\d+)"/)?.[1]
    if (!gid) continue

    const mapM = b.match(/<div class="map-name">[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>/)
    const rawMap = mapM ? mapM[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().split(' ')[0] : ''
    const mapa = MAPA_MAPAS.get(rawMap.toLowerCase())
    if (!mapa) continue

    // Extrae los 10 primeros iconos de agentes del mapa (5 del equipo 1 y 5 del equipo 2)
    const rawAgs = [...b.matchAll(/\/img\/vlr\/game\/agents\/([a-z0-9_-]+)\.png/g)].map((m) => m[1])
    if (rawAgs.length < 10) continue

    const equipos = [rawAgs.slice(0, 5), rawAgs.slice(5, 10)]
    const scores = [...b.matchAll(/<div class="score([^"]*)"/g)].slice(0, 2).map((m) => m[1].includes('mod-win'))

    equipos.forEach((eq, idx) => {
      const agentes = eq.map(normalizarAgente).filter(Boolean)
      const unicos = [...new Set(agentes)]
      if (unicos.length !== 5) return
      salidas.push({ mapa, agentes: unicos.sort(), gano: Boolean(scores[idx]) })
    })
  }
  return salidas
}

async function recolectarUrlsPartidas() {
  const urls = new Set()
  for (let p = 1; p <= PAGINAS_RESULTADOS; p++) {
    const html = await pedirTexto(`https://www.vlr.gg/matches/results/?page=${p}`)
    for (const m of html.matchAll(/href="(\/\d+\/[^"]+)"/g)) {
      urls.add(m[1])
      if (urls.size >= MAX_PARTIDAS) break
    }
    if (urls.size >= MAX_PARTIDAS) break
  }
  return [...urls]
}

async function main() {
  const soloRespaldo = process.argv.includes('--respaldo')
  const porMapa = new Map()
  let partidasOk = 0
  let totalCompos = 0

  if (!soloRespaldo) {
    try {
      console.log('Buscando partidas recientes en VLR.gg…')
      const urls = await recolectarUrlsPartidas()
      console.log(`Encontradas ${urls.length} partidas. Extrayendo composiciones…`)

      for (let i = 0; i < urls.length; i += CONCURRENCIA) {
        const lote = urls.slice(i, i + CONCURRENCIA)
        const resultados = await Promise.allSettled(lote.map((u) => pedirTexto(`https://www.vlr.gg${u}`)))
        if (i + CONCURRENCIA < urls.length) await esperar(PAUSA_MS)
        for (const r of resultados) {
          if (r.status !== 'fulfilled') continue
          partidasOk++
          const compos = extraerComposDePartida(r.value)
          for (const c of compos) {
            totalCompos++
            if (!porMapa.has(c.mapa)) porMapa.set(c.mapa, new Map())
            const mapaCont = porMapa.get(c.mapa)
            const clave = c.agentes.join('|')
            const prev = mapaCont.get(clave) ?? { agentes: c.agentes, veces: 0, victorias: 0 }
            prev.veces++
            if (c.gano) prev.victorias++
            mapaCont.set(clave, prev)
          }
        }
      }
    } catch (e) {
      console.warn(`No se pudo conectar con VLR.gg (${e.message}). Usando presets de referencia VCT.`)
    }
  }

  const hoy = new Date().toISOString().slice(0, 10)
  const resultadoFinal = {}

  for (const mapa of MAPAS_OFICIALES) {
    const mapaCont = porMapa.get(mapa)
    if (mapaCont && mapaCont.size > 0) {
      const lista = [...mapaCont.values()]
      const totalMapa = lista.reduce((acc, x) => acc + x.veces, 0)
      const top = lista
        .sort((a, b) => b.veces - a.veces || b.victorias - a.victorias)
        .slice(0, TOP_POR_MAPA)
        .map((c, idx) => ({
          nombre: `Meta #${idx + 1} (${mapa})`,
          agentes: c.agentes,
          uso: Math.max(1, Math.round((c.veces * 100) / totalMapa)),
          veces: c.veces,
          winrate: Math.round((c.victorias * 100) / c.veces),
          fuente: 'VLR.gg',
        }))
      resultadoFinal[mapa] = top
    } else if (RESPALDO_VCT[mapa]) {
      resultadoFinal[mapa] = RESPALDO_VCT[mapa].map((c) => ({
        ...c,
        uso: null,
        veces: 0,
        winrate: null,
        fuente: 'Referencia VCT',
      }))
    } else {
      resultadoFinal[mapa] = []
    }
  }

  const contenido = `/**
 * Composiciones meta por mapa obtenidas de partidas profesionales en VLR.gg.
 * Generado automáticamente con \`npm run compos:vlr\`.
 */
export interface PresetCompoMeta {
  nombre: string
  agentes: string[]
  /** % de aparición sobre las composiciones analizadas en ese mapa (\`null\` si es referencia fuera de rotación). */
  uso: number | null
  veces: number
  /** % de victorias en la muestra (\`null\` si es referencia). */
  winrate: number | null
  fuente: 'VLR.gg' | 'Referencia VCT'
}

export const META_ACTUALIZADO = '${hoy}'
export const META_PARTIDAS_ANALIZADAS = ${partidasOk}

export const COMPOS_META: Record<string, PresetCompoMeta[]> = ${JSON.stringify(resultadoFinal, null, 2)}
`

  const destino = resolve(process.cwd(), 'src/data/composMeta.ts')
  writeFileSync(destino, contenido, 'utf8')
  console.log(`Listo: ${totalCompos} composiciones extraídas de ${partidasOk} partidas -> src/data/composMeta.ts`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
