/**
 * Scrapea composiciones reales, pickrate por agente y partidos (fecha, parche, marcador y enlace)
 * de torneos Tier 1 y Tier 2 en VLR.gg y genera `src/data/composMeta.ts`.
 *
 * Uso: npm run compos:vlr
 */
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const HEADERS = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
const MAX_TORNEOS = 6
const MAX_PARTIDAS_POR_TORNEO = 24
const CONCURRENCIA = 2
const PAUSA_MS = 450
const TOP_POR_MAPA = 4
const MAX_PARTIDOS_POR_COMPO = 6

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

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

function esTorneoImportante(slug) {
  const s = slug.toLowerCase()
  if (/open-qualifier|pro-qualifier|qualifier-1|qualifier-2/.test(s)) return false
  if (/champions|masters|stage-2|stage-1|sen-city-classic/.test(s)) return true
  if (/last-chance|kickoff/.test(s) && !/qualifier/.test(s)) return true
  return false
}

function nombreLegibleTorneo(slug) {
  return slug
    .replace(/^\/event\/\d+\//, '')
    .split('-')
    .map((p) => {
      if (['vct', 'emea', 'cn', 'na', 'latam', 'sen', 'sea'].includes(p)) return p.toUpperCase()
      return p.charAt(0).toUpperCase() + p.slice(1)
    })
    .join(' ')
}

async function pedirTexto(url, intentos = 2) {
  for (let i = 0; i < intentos; i++) {
    try {
      const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(12000) })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return await r.text()
    } catch (e) {
      if (i === intentos - 1) throw e
      await esperar(1200 * (i + 1))
    }
  }
  throw new Error(`No se pudo cargar ${url}`)
}

function normalizarAgente(raw) {
  const clave = raw.toLowerCase().replace(/[^a-z0-9]/g, '')
  return MAPA_AGENTES.get(clave) ?? null
}

function extraerComposDePartida(html, urlRelativa, torneo) {
  const fechaRaw = html.match(/data-utc-ts="(\d{4}-\d{2}-\d{2})/)?.[1] ?? ''
  const parche = html.match(/Patch\s+[\d.]+/i)?.[0]?.replace(/\s+/g, ' ') ?? ''
  const url = `https://www.vlr.gg${urlRelativa}`

  const bloques = html.split(/<div class="vm-stats-game(?=["\s])/).slice(1)
  const salidas = []

  for (const b of bloques) {
    const gid = b.match(/data-game-id="(\d+)"/)?.[1]
    if (!gid) continue

    const mapM = b.match(/<div class="map-name">[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>/)
    const rawMap = mapM ? mapM[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().split(' ')[0] : ''
    const mapa = MAPA_MAPAS.get(rawMap.toLowerCase())
    if (!mapa) continue

    const rawAgs = [...b.matchAll(/\/img\/vlr\/game\/agents\/([a-z0-9_-]+)\.png/g)].map((m) => m[1])
    if (rawAgs.length < 10) continue

    const nombresEq = [...b.matchAll(/<div class="team-name">\s*([\s\S]*?)\s*<\/div>/g)]
      .slice(0, 2)
      .map((m) => m[1].replace(/<[^>]+>/g, '').trim())
    const scoresM = [...b.matchAll(/<div class="score([^"]*)"[^>]*>\s*(\d+)\s*<\/div>/g)].slice(0, 2)
    const scores = scoresM.map((m) => ({ gano: m[1].includes('mod-win'), rondas: Number(m[2]) }))

    const equipos = [rawAgs.slice(0, 5), rawAgs.slice(5, 10)]
    equipos.forEach((eq, idx) => {
      const agentes = eq.map(normalizarAgente).filter(Boolean)
      const unicos = [...new Set(agentes)]
      if (unicos.length !== 5) return
      const otro = idx === 0 ? 1 : 0
      const rPropias = scores[idx]?.rondas
      const rRival = scores[otro]?.rondas
      const marcador = rPropias != null && rRival != null ? `${rPropias}-${rRival}` : ''
      salidas.push({
        mapa,
        agentes: unicos.sort(),
        gano: Boolean(scores[idx]?.gano),
        partido: {
          equipo: nombresEq[idx] || 'Equipo',
          rival: nombresEq[otro] || 'Rival',
          marcador,
          gano: Boolean(scores[idx]?.gano),
          fecha: fechaRaw,
          parche,
          torneo,
          url,
        },
      })
    })
  }
  return salidas
}

async function obtenerTorneosTier12() {
  const html = await pedirTexto('https://www.vlr.gg/events/?tier=60')
  const colCompletados = html.split(/events-container-col/)[2] ?? html
  const todos = [...new Set([...colCompletados.matchAll(/href="(\/event\/(\d+)\/[^"]+)"/g)].map((m) => m[1]))]
  const filtrados = todos.filter(esTorneoImportante)

  const ordenados = [
    ...filtrados.filter((s) => /champions|masters|stage-2|sen-city-classic/i.test(s)),
    ...filtrados.filter((s) => !/champions|masters|stage-2|sen-city-classic/i.test(s)),
  ]
  return [...new Set(ordenados)].slice(0, MAX_TORNEOS)
}

async function obtenerPartidasDeTorneo(slug) {
  const id = slug.match(/\/event\/(\d+)/)?.[1]
  if (!id) return []
  const html = await pedirTexto(`https://www.vlr.gg/event/matches/${id}/?series_id=all`)
  const urls = [...new Set([...html.matchAll(/href="(\/\d+\/[^"]+)"/g)].map((m) => m[1]))]
  return urls.slice(-MAX_PARTIDAS_POR_TORNEO).reverse()
}

async function main() {
  console.log('Buscando torneos Tier 1 y Tier 2 completados en VLR.gg…')
  const torneos = await obtenerTorneosTier12()
  const nombresTorneos = torneos.map(nombreLegibleTorneo)
  console.log(`Torneos seleccionados (${torneos.length}):`, nombresTorneos.join(' | '))

  const colaPartidas = []
  const vistas = new Set()
  for (const t of torneos) {
    const nombreT = nombreLegibleTorneo(t)
    try {
      const partidas = await obtenerPartidasDeTorneo(t)
      console.log(`  - ${nombreT}: ${partidas.length} partidas`)
      for (const u of partidas) {
        if (vistas.has(u)) continue
        vistas.add(u)
        colaPartidas.push({ url: u, torneo: nombreT })
      }
      await esperar(PAUSA_MS)
    } catch (e) {
      console.warn(`  ! Error leyendo ${t}: ${e.message}`)
    }
  }

  console.log(`Extrayendo composiciones, pickrates y partidos de ${colaPartidas.length} encuentros Tier 1/2…`)

  const porMapa = new Map()
  const pickPorMapa = new Map()
  let partidasOk = 0
  let totalCompos = 0

  for (let i = 0; i < colaPartidas.length; i += CONCURRENCIA) {
    const lote = colaPartidas.slice(i, i + CONCURRENCIA)
    const resultados = await Promise.allSettled(
      lote.map(async (item) => ({ item, html: await pedirTexto(`https://www.vlr.gg${item.url}`) })),
    )
    for (const r of resultados) {
      if (r.status !== 'fulfilled') continue
      partidasOk++
      const { item, html } = r.value
      const compos = extraerComposDePartida(html, item.url, item.torneo)
      for (const c of compos) {
        totalCompos++
        if (!porMapa.has(c.mapa)) porMapa.set(c.mapa, new Map())
        if (!pickPorMapa.has(c.mapa)) pickPorMapa.set(c.mapa, { total: 0, agentes: new Map() })

        const mapaCont = porMapa.get(c.mapa)
        const clave = c.agentes.join('|')
        const prev = mapaCont.get(clave) ?? { agentes: c.agentes, veces: 0, victorias: 0, partidos: [] }
        prev.veces++
        if (c.gano) prev.victorias++
        prev.partidos.push(c.partido)
        mapaCont.set(clave, prev)

        const pk = pickPorMapa.get(c.mapa)
        pk.total++
        for (const ag of c.agentes) {
          pk.agentes.set(ag, (pk.agentes.get(ag) ?? 0) + 1)
        }
      }
    }
    if (i + CONCURRENCIA < colaPartidas.length) await esperar(PAUSA_MS)
  }

  const hoy = new Date().toISOString().slice(0, 10)
  const resultadoFinal = {}
  const pickratesFinal = {}

  for (const mapa of MAPAS_OFICIALES) {
    const mapaCont = porMapa.get(mapa)
    if (mapaCont && mapaCont.size > 0) {
      const lista = [...mapaCont.values()]
      const totalMapa = lista.reduce((acc, x) => acc + x.veces, 0)
      resultadoFinal[mapa] = lista
        .sort((a, b) => b.veces - a.veces || b.victorias - a.victorias)
        .slice(0, TOP_POR_MAPA)
        .map((c, idx) => ({
          nombre: `Meta #${idx + 1} (${mapa})`,
          agentes: c.agentes,
          uso: Math.max(1, Math.round((c.veces * 100) / totalMapa)),
          veces: c.veces,
          totalMapa,
          winrate: Math.round((c.victorias * 100) / c.veces),
          fuente: 'VLR.gg Tier 1/2',
          partidos: [...c.partidos]
            .sort((a, b) => b.fecha.localeCompare(a.fecha))
            .slice(0, MAX_PARTIDOS_POR_COMPO),
        }))
    } else {
      resultadoFinal[mapa] = []
    }

    const pk = pickPorMapa.get(mapa)
    if (pk && pk.total > 0) {
      pickratesFinal[mapa] = [...pk.agentes.entries()]
        .map(([agente, veces]) => ({
          agente,
          veces,
          uso: Math.round((veces * 100) / pk.total),
        }))
        .sort((a, b) => b.veces - a.veces || a.agente.localeCompare(b.agente))
        .slice(0, 10)
    } else {
      pickratesFinal[mapa] = []
    }
  }

  const contenido = `/**
 * Composiciones meta, pickrate de agentes y partidos profesionales por mapa (VLR.gg Tier 1/2).
 * Generado automáticamente con \`npm run compos:vlr\`.
 */
export interface PartidoMetaVlr {
  equipo: string
  rival: string
  marcador: string
  gano: boolean
  fecha: string
  parche: string
  torneo: string
  url: string
}

export interface PresetCompoMeta {
  nombre: string
  agentes: string[]
  /** % de aparición sobre las composiciones analizadas en ese mapa. */
  uso: number | null
  veces: number
  totalMapa: number
  /** % de victorias en la muestra. */
  winrate: number | null
  fuente: 'VLR.gg Tier 1/2'
  partidos: PartidoMetaVlr[]
}

export interface PickrateAgenteMapa {
  agente: string
  veces: number
  /** % de aparición sobre las composiciones jugadas en ese mapa. */
  uso: number
}

export const META_ACTUALIZADO = '${hoy}'
export const META_PARTIDAS_ANALIZADAS = ${partidasOk}
export const META_TORNEOS: string[] = ${JSON.stringify(nombresTorneos, null, 2)}

export const COMPOS_META: Record<string, PresetCompoMeta[]> = ${JSON.stringify(resultadoFinal, null, 2)}

export const PICKRATES_META: Record<string, PickrateAgenteMapa[]> = ${JSON.stringify(pickratesFinal, null, 2)}
`

  const destino = resolve(process.cwd(), 'src/data/composMeta.ts')
  writeFileSync(destino, contenido, 'utf8')
  console.log(`Listo: ${totalCompos} composiciones y pickrates de ${partidasOk} partidas Tier 1/2 -> src/data/composMeta.ts`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
