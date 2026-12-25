import { TABLAS, type Backend, type DB, type Fila, type ModoImportacion, type Perfil, type Tabla } from '../types'
import { ejemplo } from '../data/ejemplo'
import { partidasDemoImportables } from './importarPartidas'
import { cierrePendiente, diaMadrid, resultados, semanaDe } from './semanaAim'
import { recientes3D } from './sesion3d'
import { diasBots, sesionesRecientes } from './sesionAim'

/**
 * Modo local: guarda todo en localStorage, solo en este navegador.
 * Imita las mismas reglas que la base de datos real para que la web se comporte igual.
 */
const DATOS = 'ermelo:datos'
const PINES = 'ermelo:pines'
const ABIERTOS = 'ermelo:abiertos'
const DENTRO = 'ermelo:dentro'

// Qué se borra (o se vacía) al borrar una fila, igual que las claves ajenas del SQL.
const HIJOS: Partial<Record<Tabla, [Tabla, string, 'borrar' | 'vaciar'][]>> = {
  perfiles: [
    ['diario', 'perfil_id', 'borrar'], ['fallos', 'perfil_id', 'borrar'], ['reacciones', 'perfil_id', 'borrar'],
    ['comentarios', 'perfil_id', 'borrar'], ['puntuaciones', 'perfil_id', 'borrar'], ['dominadas', 'perfil_id', 'borrar'],
    ['disponibilidad', 'perfil_id', 'borrar'], ['asistencias', 'perfil_id', 'borrar'],
    ['partida_stats', 'perfil_id', 'borrar'], ['mirillas', 'perfil_id', 'borrar'], ['mirillas_activas', 'perfil_id', 'borrar'], ['sesiones_aim', 'perfil_id', 'borrar'], ['sesiones_3d', 'perfil_id', 'borrar'],
    ['puntuaciones_aim', 'perfil_id', 'borrar'],
    ['rutinas_hechas', 'perfil_id', 'borrar'], ['semanas_aim', 'perfil_id', 'borrar'], ['premios_aim', 'perfil_id', 'borrar'],
    ['rutinas_equipo', 'creado_por', 'vaciar'], ['sesiones_rutina', 'perfil_id', 'borrar'],
    ['objetivos', 'perfil_id', 'borrar'], ['objetivos', 'propuesto_por', 'vaciar'], ['registros_objetivo', 'perfil_id', 'borrar'],
    ['vods', 'perfil_id', 'vaciar'],
  ],
  mapas: [
    ['puntuaciones', 'mapa_id', 'borrar'], ['composiciones', 'mapa_id', 'borrar'], ['tacticas', 'mapa_id', 'borrar'],
    ['eventos', 'mapa_id', 'vaciar'], ['vods', 'mapa_id', 'vaciar'], ['partidas', 'mapa_id', 'vaciar'],
  ],
  tacticas: [['dominadas', 'tactica_id', 'borrar']],
  eventos: [['asistencias', 'evento_id', 'borrar']],
  partidas: [['partida_stats', 'partida_id', 'borrar']],
  vods: [['fallos', 'vod_id', 'vaciar'], ['comentarios', 'objeto_id', 'borrar'], ['reacciones', 'objeto_id', 'borrar']],
  diario: [['comentarios', 'objeto_id', 'borrar'], ['reacciones', 'objeto_id', 'borrar']],
  fallos: [['comentarios', 'objeto_id', 'borrar'], ['reacciones', 'objeto_id', 'borrar'], ['rutinas_hechas', 'fallo_id', 'vaciar']],
  objetivos: [['registros_objetivo', 'objetivo_id', 'borrar']],
}

type FilaSuelta = Record<string, unknown> & { id: string }
type Datos = Record<Tabla, FilaSuelta[]>

const lee = <T,>(k: string, defecto: T): T => {
  try { return JSON.parse(localStorage.getItem(k) ?? '') as T } catch { return defecto }
}
const escribe = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v))

function datos(): Datos {
  const d = lee<Datos | null>(DATOS, null)
  // Los datos guardados con una versión anterior de la web no traen las tablas nuevas.
  if (d?.perfiles) return { ...(Object.fromEntries(TABLAS.map((t) => [t, []])) as unknown as Datos), ...d }
  const nuevo = ejemplo(true) as unknown as Datos
  escribe(DATOS, nuevo)
  return nuevo
}

/** Lo mismo que la vista `dias_aim` de Supabase (en hora de España). */
function diasAim(partidas: FilaSuelta[]): FilaSuelta[] {
  const dias = new Map<string, FilaSuelta & { partidas: number }>()
  for (const p of partidas) {
    const dia = diaMadrid(new Date(p.creado as string))
    const id = `${p.perfil_id}_${dia}`
    dias.set(id, { id, perfil_id: p.perfil_id, dia, partidas: (dias.get(id)?.partidas ?? 0) + 1 })
  }
  return [...dias.values()]
}

function borrarEn(d: Datos, tabla: Tabla, id: string) {
  d[tabla] = d[tabla].filter((f) => f.id !== id)
  for (const [hija, col, accion] of HIJOS[tabla] ?? []) {
    if (accion === 'vaciar') d[hija] = d[hija].map((f) => (f[col] === id ? { ...f, [col]: null } : f))
    else for (const f of d[hija].filter((x) => x[col] === id)) borrarEn(d, hija, f.id)
  }
}

// Los vídeos no caben en localStorage: van a IndexedDB.
function almacenClips<T>(modo: IDBTransactionMode, pedir: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((ok, mal) => {
    const abrir = indexedDB.open('ermelo', 1)
    abrir.onupgradeneeded = () => abrir.result.createObjectStore('clips')
    abrir.onerror = () => mal(abrir.error)
    abrir.onsuccess = () => {
      const t = abrir.result.transaction('clips', modo)
      const r = pedir(t.objectStore('clips'))
      t.oncomplete = () => { abrir.result.close(); ok(r.result) }
      t.onabort = () => { abrir.result.close(); mal(t.error ?? r.error) }
    }
  })
}

const abiertos = () => lee<string[]>(ABIERTOS, [])

export const backendLocal: Backend = {
  modo: 'local',
  pendientes: new Set(),

  // Aquí solo hay datos de este navegador: vale cualquier contraseña. La de verdad la comprueba Supabase.
  async entrar() {
    escribe(DENTRO, true)
    return { ok: true }
  },
  async reanudar() { return lee(DENTRO, false) },
  async salir() {
    localStorage.removeItem(DENTRO)
    localStorage.removeItem(ABIERTOS)
  },

  async cargar<T extends Tabla>(tabla: T) {
    const d = datos()
    let filas = d[tabla] ?? []
    if (tabla === 'dias_aim') filas = diasAim(d.puntuaciones_aim)
    if (tabla === 'dias_bots') return diasBots([...(d as unknown as DB).sesiones_aim, ...(d as unknown as DB).sesiones_3d]) as unknown as DB[T]
    if (tabla === 'sesiones_3d') return recientes3D((d as unknown as DB).sesiones_3d) as unknown as DB[T]
    if (tabla === 'sesiones_aim') return sesionesRecientes((d as unknown as DB).sesiones_aim) as unknown as DB[T]
    if (tabla === 'aim_semana') return resultados((d as unknown as DB).puntuaciones_aim).filter((f) => f.semana === semanaDe()) as unknown as DB[T]
    const ab = abiertos()
    if (tabla === 'diario') filas = filas.filter((f) => f.publica || ab.includes(f.perfil_id as string))
    if (tabla === 'comentarios' || tabla === 'reacciones') {
      const diariosVisibles = new Set(d.diario.filter((e) => e.publica || ab.includes(e.perfil_id as string)).map((e) => e.id))
      filas = filas.filter((f) => f.objeto_tipo !== 'diario' || diariosVisibles.has(f.objeto_id as string))
    }
    return filas as unknown as DB[T]
  },
  async insertar(tabla, filas) {
    const d = datos()
    d[tabla].push(...(filas as unknown as FilaSuelta[]))
    escribe(DATOS, d)
  },
  async actualizar(tabla, id, cambios) {
    const d = datos()
    d[tabla] = d[tabla].map((f) => (f.id === id ? { ...f, ...cambios } : f))
    escribe(DATOS, d)
  },
  async guardar<T extends Tabla>(tabla: T, fila: Fila<T>, unicas: string[]) {
    const d = datos()
    const nueva = fila as unknown as FilaSuelta
    const vieja = d[tabla].find((f) => unicas.every((c) => f[c] === nueva[c]))
    if (vieja) Object.assign(vieja, nueva, { id: vieja.id })
    else d[tabla].push(nueva)
    escribe(DATOS, d)
  },
  async borrar(tabla, id) {
    const d = datos()
    if (tabla === 'perfiles' && !abiertos().includes(id) && d.diario.some((e) => e.perfil_id === id && !e.publica))
      throw new Error('Este perfil tiene entradas privadas en su diario: solo puede borrarlo su dueño.')
    const archivo = tabla === 'vods' && d.vods.find((v) => v.id === id)?.archivo
    if (archivo) await this.borrarClip(archivo as string)
    borrarEn(d, tabla, id)
    escribe(DATOS, d)
  },

  async subirClip(nombre, video) { await almacenClips('readwrite', (s) => s.put(video, nombre)) },
  async verClip(nombre) {
    const video = await almacenClips<Blob | undefined>('readonly', (s) => s.get(nombre))
    if (!video) throw new Error('Este vídeo ya no está en este navegador.')
    return URL.createObjectURL(video)
  },
  async borrarClip(nombre) { await almacenClips('readwrite', (s) => s.delete(nombre)) },

  async pinEstado(perfilId) {
    return { tiene_pin: perfilId in lee<Record<string, string>>(PINES, {}), abierto: abiertos().includes(perfilId) }
  },
  async pinUsar(perfilId, pin) {
    if (!/^\d{6,12}$/.test(pin)) return { ok: false, mensaje: 'El PIN tiene que ser de 6 a 12 números.' }
    const pines = lee<Record<string, string>>(PINES, {})
    if (perfilId in pines && pines[perfilId] !== pin) return { ok: false, mensaje: 'Ese no es el PIN de este perfil.' }
    escribe(PINES, { ...pines, [perfilId]: pin })
    escribe(ABIERTOS, [...new Set([...abiertos(), perfilId])])
    return { ok: true }
  },
  async pinCambiar(perfilId, pin) {
    if (!abiertos().includes(perfilId)) return { ok: false, mensaje: 'Abre primero tu diario con el PIN actual.' }
    if (!/^\d{6,12}$/.test(pin)) return { ok: false, mensaje: 'El PIN tiene que ser de 6 a 12 números.' }
    escribe(PINES, { ...lee<Record<string, string>>(PINES, {}), [perfilId]: pin })
    return { ok: true }
  },

  async cerrarSemanasAim() {
    const d = datos() as unknown as DB
    const { semanas, premios } = cierrePendiente(d.puntuaciones_aim, d.semanas_aim)
    if (semanas.length) escribe(DATOS, { ...d, semanas_aim: [...d.semanas_aim, ...semanas], premios_aim: [...d.premios_aim, ...premios] })
    return new Set(semanas.map((s) => s.semana)).size
  },

  async refrescarRango(riotId) {
    // Simulación determinista en modo local para poder probar el botón sin gastar cuota de HenrikDev.
    const perfiles = (datos().perfiles ?? []) as unknown as Perfil[]
    const p = perfiles.find((x) => x.riot_id.trim().toLowerCase() === riotId.trim().toLowerCase())
    const base = p?.rango ?? 'Platino 2'
    const rrActual = p?.rr ?? 45
    return { rango: base, rr: (rrActual + 14) % 99, rango_pico: p?.rango_pico ?? base }
  },

  async importarPartidas(riotId, modo: ModoImportacion = 'all') {
    return partidasDemoImportables((datos().perfiles ?? []) as unknown as Perfil[], modo, riotId)
  },

  suscribir(alCambiar) {
    // Sincroniza entre pestañas del mismo navegador.
    const f = (e: StorageEvent) => { if (e.key === DATOS || e.key === null) alCambiar(null) }
    window.addEventListener('storage', f)
    return () => window.removeEventListener('storage', f)
  },
}

/** Vuelve a los datos de ejemplo, o deja solo agentes y mapas para empezar de cero. */
export function reiniciarLocal(conEjemplos: boolean) {
  for (const k of [PINES, ABIERTOS, DENTRO, 'ermelo:yo']) localStorage.removeItem(k)
  indexedDB.deleteDatabase('ermelo')
  escribe(DATOS, ejemplo(conEjemplos))
}
