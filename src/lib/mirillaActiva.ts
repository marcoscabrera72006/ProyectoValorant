import { MIRILLAS_PRESET, PRESET_INICIAL } from '../data/mirillasPreset'
import { MIRILLAS_PRO } from '../data/mirillasPro'
import type { DB, RefMirilla } from '../types'
import { parseValorantCrosshair, type ConfigMirilla } from './mirilla'

/**
 * La mirilla activa: con la que se entrena. Manda Supabase, y en el navegador queda una copia para no
 * depender de la conexión. Aquí está la lógica pura; el estado (`activeCrosshair`) está en store.tsx.
 */
export interface EleccionMirilla { ref: RefMirilla; nombre: string; codigo: string }
export interface MirillaLista extends EleccionMirilla { config: ConfigMirilla }

/** Copia en el navegador. `pendiente` es que Supabase todavía no ha confirmado que la tiene. */
export interface CopiaMirilla extends EleccionMirilla { elegida: string; pendiente: boolean }

const CLAVE = 'ermelo:mirilla'
/** Una por perfil: en un mismo ordenador puede entrar más de uno. */
export type CopiasMirilla = Record<string, CopiaMirilla>

const esRef = (v: unknown): v is RefMirilla => typeof v === 'string' && /^(mirilla|preset|pro):./.test(v)
const esCopia = (c: unknown): c is CopiaMirilla => {
  const x = c as CopiaMirilla | null
  return !!x && esRef(x.ref) && typeof x.nombre === 'string' && typeof x.codigo === 'string' && !Number.isNaN(Date.parse(x.elegida))
}
export function leerCopias(): CopiasMirilla {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Record<string, unknown> | null
    return Object.fromEntries(Object.entries(guardado ?? {}).filter((par): par is [string, CopiaMirilla] => esCopia(par[1])))
  } catch { return {} }
}
export function guardarCopias(copias: CopiasMirilla) {
  // Con el almacenamiento lleno o bloqueado, la elección sigue en memoria y en Supabase.
  try { localStorage.setItem(CLAVE, JSON.stringify(copias)) } catch (e) { console.warn('No se ha podido guardar la mirilla en el navegador:', e) }
}

/** Cómo está ahora mismo la mirilla elegida. `null` si ya no existe. */
function enVivo(db: Pick<DB, 'mirillas'>, ref: RefMirilla): Omit<EleccionMirilla, 'ref'> | null {
  const clave = ref.slice(ref.indexOf(':') + 1)
  if (ref.startsWith('mirilla:')) return db.mirillas.find((m) => m.id === clave) ?? null
  if (ref.startsWith('preset:')) return MIRILLAS_PRESET.find((m) => m.clave === clave) ?? null
  const pro = MIRILLAS_PRO.find((m) => m.id === clave)
  return pro ? { nombre: `La de ${pro.jugador}`, codigo: pro.codigo } : null
}

/** ¿Hay que mandar la copia a Supabase? Solo si se eligió aquí después de lo que él tiene. */
export const faltaSubir = (copia: CopiaMirilla, fila: { elegida: string } | undefined) =>
  copia.pendiente && (!fila || Date.parse(copia.elegida) > Date.parse(fila.elegida))

/**
 * Con qué mirilla entrena un jugador. Siempre devuelve una válida, y mientras haya elegido alguna es esa:
 * si se borra o su código deja de leerse, se usa la última copia buena.
 */
export function mirillaDe(db: Pick<DB, 'mirillas' | 'mirillas_activas'>, perfilId: string | undefined, copia?: CopiaMirilla): MirillaLista {
  const fila = db.mirillas_activas.find((m) => m.perfil_id === perfilId)
  const elegida = copia && faltaSubir(copia, fila) ? copia : fila ?? copia
  // Quien no ha elegido ninguna usa la primera que guardó: así, guardar otra más no le cambia la mirilla.
  const suya = db.mirillas.filter((m) => m.perfil_id === perfilId).sort((a, b) => a.creado.localeCompare(b.creado))[0]
  const viva = elegida && enVivo(db, elegida.ref)
  const candidatas: EleccionMirilla[] = [
    ...(elegida && viva ? [{ ...viva, ref: elegida.ref }] : []),
    // Esta copia se refresca cada vez que se edita la mirilla; la de Supabase es de cuando se eligió.
    ...(elegida && copia?.ref === elegida.ref ? [copia] : []),
    ...(elegida ? [elegida] : []),
    ...(suya ? [{ ref: `mirilla:${suya.id}` as const, nombre: suya.nombre, codigo: suya.codigo }] : []),
    { ref: `preset:${PRESET_INICIAL.clave}`, nombre: PRESET_INICIAL.nombre, codigo: PRESET_INICIAL.codigo },
  ]
  for (const { ref, nombre, codigo } of candidatas) {
    const leida = parseValorantCrosshair(codigo)
    if (leida.ok) return { ref, nombre, codigo: leida.codigo, config: leida.config }
  }
  throw new Error(`El preset «${PRESET_INICIAL.nombre}» no se puede leer.`)
}
