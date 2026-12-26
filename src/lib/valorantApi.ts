import { useEffect, useState } from 'react'

export interface MediaAgente {
  icono: string
  retrato: string | null
  /** Ilustración grande, con fondo transparente. */
  completo: string | null
  /** Rótulo decorativo que va detrás de la ilustración. */
  fondo: string | null
}

export interface MediaMapa {
  splash: string
  tira: string | null
  minimapa: string | null
}

export interface CatalogoValorant {
  agentes: Record<string, MediaAgente>
  mapas: Record<string, MediaMapa>
  /** Clave normalizada de rango (ej. "hierro3", "radiante") -> URL del icono oficial. */
  rangos: Record<string, string>
  /** Rol en español ("Duelista", "Iniciador", "Controlador", "Centinela") -> URL del icono oficial. */
  roles: Record<string, string>
}

interface CacheValorant {
  guardado: number
  datos: CatalogoValorant
}

interface RespuestaApi<T> {
  status: number
  data?: T[]
}

interface AgenteApi {
  displayName?: string
  displayIcon?: string | null
  bustPortrait?: string | null
  fullPortrait?: string | null
  background?: string | null
  role?: {
    displayName?: string
    displayIcon?: string | null
  } | null
}

interface MapaApi {
  displayName?: string
  splash?: string | null
  listViewIcon?: string | null
  displayIcon?: string | null
}

interface TierApi {
  tierName?: string
  smallIcon?: string | null
  largeIcon?: string | null
}

interface ConjuntoTiersApi {
  tiers?: TierApi[]
}

const CLAVE_CACHE = 'er-melo:valorant-api:v4'
const TTL_MS = 24 * 60 * 60 * 1000
const URL_AGENTES = 'https://valorant-api.com/v1/agents?isPlayableCharacter=true'
const URL_MAPAS = 'https://valorant-api.com/v1/maps'
const URL_RANGOS = 'https://valorant-api.com/v1/competitivetiers?language=es-ES'

const ROL_API_A_ES: Record<string, string> = {
  duelist: 'Duelista',
  initiator: 'Iniciador',
  controller: 'Controlador',
  sentinel: 'Centinela',
}

const VACIO: CatalogoValorant = { agentes: {}, mapas: {}, rangos: {}, roles: {} }

let memoria: CatalogoValorant | null = null
let peticionEnCurso: Promise<CatalogoValorant> | null = null

/** Normaliza nombres de agentes y mapas (ej. "KAY/O" -> "kayo"). */
export function claveValorant(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function leerCache(): CatalogoValorant | null {
  try {
    const crudo = localStorage.getItem(CLAVE_CACHE)
    if (!crudo) return null
    const parsed = JSON.parse(crudo) as CacheValorant
    if (!parsed?.datos || Date.now() - parsed.guardado > TTL_MS) return null
    return parsed.datos
  } catch {
    return null
  }
}

function guardarCache(datos: CatalogoValorant): void {
  try {
    const payload: CacheValorant = { guardado: Date.now(), datos }
    localStorage.setItem(CLAVE_CACHE, JSON.stringify(payload))
  } catch {
    // Si localStorage está lleno o bloqueado, seguimos con caché en memoria.
  }
}

async function descargarCatalogo(): Promise<CatalogoValorant> {
  const [resAgentes, resMapas, resRangos] = await Promise.all([
    fetch(URL_AGENTES).then((r) => (r.ok ? (r.json() as Promise<RespuestaApi<AgenteApi>>) : null)),
    fetch(URL_MAPAS).then((r) => (r.ok ? (r.json() as Promise<RespuestaApi<MapaApi>>) : null)),
    fetch(URL_RANGOS).then((r) => (r.ok ? (r.json() as Promise<RespuestaApi<ConjuntoTiersApi>>) : null)),
  ])

  const agentes: Record<string, MediaAgente> = {}
  const roles: Record<string, string> = {}
  for (const a of resAgentes?.data ?? []) {
    if (!a.displayName || !a.displayIcon) continue
    agentes[claveValorant(a.displayName)] = {
      icono: a.displayIcon,
      retrato: a.bustPortrait ?? a.fullPortrait ?? null,
      completo: a.fullPortrait ?? a.bustPortrait ?? null,
      fondo: a.background ?? null,
    }
    if (a.role?.displayName && a.role.displayIcon) {
      const rolEs = ROL_API_A_ES[claveValorant(a.role.displayName)]
      if (rolEs && !roles[rolEs]) roles[rolEs] = a.role.displayIcon
    }
  }

  const mapas: Record<string, MediaMapa> = {}
  for (const m of resMapas?.data ?? []) {
    if (!m.displayName || !m.splash) continue
    const clave = claveValorant(m.displayName)
    // Prioriza entradas con minimapa si la API devuelve variantes duplicadas del mismo mapa.
    if (mapas[clave] && !m.displayIcon) continue
    mapas[clave] = {
      splash: m.splash,
      tira: m.listViewIcon ?? null,
      minimapa: m.displayIcon ?? null,
    }
  }

  const rangos: Record<string, string> = {}
  const ultimoSet = resRangos?.data?.at(-1)
  for (const t of ultimoSet?.tiers ?? []) {
    const icono = t.smallIcon ?? t.largeIcon
    if (!t.tierName || !icono) continue
    rangos[claveValorant(t.tierName)] = icono
  }

  const datos: CatalogoValorant = { agentes, mapas, rangos, roles }
  if (Object.keys(agentes).length || Object.keys(mapas).length || Object.keys(rangos).length) {
    memoria = datos
    guardarCache(datos)
  }
  return datos
}

export function obtenerCatalogoValorant(): Promise<CatalogoValorant> {
  if (memoria) return Promise.resolve(memoria)
  const enCache = leerCache()
  if (enCache) {
    memoria = enCache
    return Promise.resolve(enCache)
  }
  if (!peticionEnCurso) {
    peticionEnCurso = descargarCatalogo()
      .catch(() => VACIO)
      .finally(() => {
        peticionEnCurso = null
      })
  }
  return peticionEnCurso
}

export interface TarjetaValorant {
  uuid: string
  nombre: string
  wide: string
  large: string
  small: string
}

/** URL determinista de una Player Card oficial de Valorant a partir de su UUID. */
export function urlTarjetaValorant(uuid: string, formato: 'wide' | 'large' | 'small' = 'wide'): string {
  return `https://media.valorant-api.com/playercards/${uuid}/${formato}art.png`
}

interface TarjetaApi {
  uuid?: string
  displayName?: string
  wideArt?: string | null
  largeArt?: string | null
  smallArt?: string | null
  isHiddenIfNotOwned?: boolean
}

let cacheTarjetas: TarjetaValorant[] | null = null
let peticionTarjetas: Promise<TarjetaValorant[]> | null = null

/** Descarga el catálogo oficial de Player Cards solo cuando se abre el selector. */
export function obtenerTarjetasValorant(): Promise<TarjetaValorant[]> {
  if (cacheTarjetas) return Promise.resolve(cacheTarjetas)
  if (!peticionTarjetas) {
    peticionTarjetas = fetch('https://valorant-api.com/v1/playercards?language=es-ES')
      .then((r) => (r.ok ? (r.json() as Promise<RespuestaApi<TarjetaApi>>) : null))
      .then((res) => {
        const lista: TarjetaValorant[] = []
        for (const c of res?.data ?? []) {
          if (!c.uuid || !c.displayName || !c.wideArt || !c.largeArt) continue
          lista.push({
            uuid: c.uuid,
            nombre: c.displayName,
            wide: c.wideArt,
            large: c.largeArt,
            small: c.smallArt ?? c.wideArt,
          })
        }
        cacheTarjetas = lista
        return lista
      })
      .catch(() => [])
      .finally(() => {
        peticionTarjetas = null
      })
  }
  return peticionTarjetas
}

export interface ArmaValorantMedia {
  nombre: string
  icono: string
}

interface ArmaApi {
  displayName?: string
  displayIcon?: string | null
}

let cacheArmas: Record<string, string> | null = null
let peticionArmas: Promise<Record<string, string>> | null = null

/** Descarga y cachea los iconos oficiales de las armas de Valorant (Vandal, Phantom, Operator, Sheriff…). */
export function obtenerArmasValorant(): Promise<Record<string, string>> {
  if (cacheArmas) return Promise.resolve(cacheArmas)
  if (!peticionArmas) {
    peticionArmas = fetch('https://valorant-api.com/v1/weapons?language=es-ES')
      .then((r) => (r.ok ? (r.json() as Promise<RespuestaApi<ArmaApi>>) : null))
      .then((res) => {
        const mapa: Record<string, string> = {}
        for (const w of res?.data ?? []) {
          if (!w.displayName || !w.displayIcon) continue
          mapa[claveValorant(w.displayName)] = w.displayIcon
        }
        if (Object.keys(mapa).length > 0) cacheArmas = mapa
        return mapa
      })
      .catch(() => ({}))
      .finally(() => {
        peticionArmas = null
      })
  }
  return peticionArmas
}

export function useArmasValorant(): Record<string, string> {
  const [armas, setArmas] = useState<Record<string, string>>(() => cacheArmas ?? {})
  useEffect(() => {
    if (cacheArmas) return
    let vivo = true
    void obtenerArmasValorant().then((m) => {
      if (vivo && Object.keys(m).length > 0) setArmas(m)
    })
    return () => {
      vivo = false
    }
  }, [])
  return armas
}

export function useValorantMedia(): CatalogoValorant {
  const [catalogo, setCatalogo] = useState<CatalogoValorant>(() => {
    if (memoria) return memoria
    const enCache = leerCache()
    if (enCache) {
      memoria = enCache
      return enCache
    }
    return VACIO
  })

  useEffect(() => {
    if (memoria) return
    let activo = true
    void obtenerCatalogoValorant().then((datos) => {
      if (activo && (Object.keys(datos.agentes).length || Object.keys(datos.mapas).length)) {
        setCatalogo(datos)
      }
    })
    return () => {
      activo = false
    }
  }, [])

  return catalogo
}
