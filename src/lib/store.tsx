import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { TABLAS, type DB, type Fila, type MirillaActiva, type Perfil, type Tabla } from '../types'
import { parseValorantCrosshair } from './mirilla'
import { faltaSubir, guardarCopias, leerCopias, mirillaDe, type CopiaMirilla, type EleccionMirilla, type MirillaLista } from './mirillaActiva'
import { semanaDe } from './semanaAim'
import { backend } from './supabase'
import { uid } from './util'

type Fase = 'cargando' | 'fuera' | 'dentro' | 'error'
interface Aviso { id: number; texto: string; malo: boolean }

interface Store {
  fase: Fase
  error: string
  db: DB
  yo: Perfil | null
  /** La mirilla con la que entrena quien usa la web, ya leída. Es la misma en todas las páginas y siempre es válida. */
  activeCrosshair: MirillaLista
  /** La cambia al momento y la guarda por detrás. Si el código no se puede leer, avisa, se queda la que había y devuelve false. */
  setActiveCrosshair: (m: EleccionMirilla) => boolean
  /** Nombre escrito al entrar, por si hay que crear el perfil. */
  nombre: string
  elegirPerfil: (id: string) => void
  entrar: (nombre: string, clave: string) => Promise<string | null>
  salir: () => Promise<void>
  reintentar: () => void
  refrescar: (tabla: Tabla) => Promise<void>
  avisar: (texto: string, malo?: boolean) => void
  avisos: Aviso[]
  crear: <T extends Tabla>(tabla: T, ...filas: Fila<T>[]) => Promise<boolean>
  editar: <T extends Tabla>(tabla: T, id: string, cambios: Partial<Fila<T>>) => Promise<boolean>
  guardar: <T extends Tabla>(tabla: T, fila: Fila<T>, unicas: (keyof Fila<T> & string)[]) => Promise<boolean>
  borrar: (tabla: Tabla, id: string) => Promise<boolean>
}

const Ctx = createContext<Store | null>(null)
export const useStore = () => useContext(Ctx)!
const VACIA = Object.fromEntries(TABLAS.map((t) => [t, []])) as unknown as DB
// Lo que hay que volver a leer cuando cambia otra tabla: que se vea una entrada depende del
// diario, y sus comentarios de ella; los días y la semana de aim se cuentan a partir de las partidas.
const ARRASTRA: Partial<Record<Tabla, Tabla[]>> = { diario: ['comentarios', 'reacciones'], puntuaciones_aim: ['dias_aim', 'aim_semana'], sesiones_aim: ['dias_bots'], sesiones_3d: ['dias_bots'] }
// Tablas hijas afectadas por cascadas ON DELETE CASCADE / SET NULL al borrar una fila.
const BORRADO_ARRASTRA: Partial<Record<Tabla, Tabla[]>> = {
  perfiles: [
    'diario', 'fallos', 'reacciones', 'comentarios', 'puntuaciones', 'dominadas', 'disponibilidad',
    'asistencias', 'partida_stats', 'mirillas', 'puntuaciones_aim', 'dias_aim', 'aim_semana',
    'semanas_aim', 'premios_aim', 'rutinas_hechas', 'rutinas_equipo', 'sesiones_rutina', 'mirillas_activas',
    'sesiones_aim', 'sesiones_3d', 'dias_bots',
    'objetivos', 'registros_objetivo', 'vods',
  ],
  mapas: ['puntuaciones', 'composiciones', 'tacticas', 'dominadas', 'eventos', 'vods', 'partidas'],
  tacticas: ['dominadas'],
  eventos: ['asistencias'],
  partidas: ['partida_stats'],
  vods: ['fallos', 'comentarios', 'reacciones'],
  diario: ['comentarios', 'reacciones'],
  fallos: ['comentarios', 'reacciones', 'rutinas_hechas'],
  objetivos: ['registros_objetivo'],
}
const YO = 'ermelo:yo'
const NOMBRE = 'ermelo:nombre'

export function StoreProvider({ children }: { children: ReactNode }) {
  const [fase, setFase] = useState<Fase>('cargando')
  const [error, setError] = useState('')
  const [db, setDb] = useState<DB>(VACIA)
  const [yoId, setYoId] = useState(() => localStorage.getItem(YO))
  const [nombre, setNombre] = useState(() => localStorage.getItem(NOMBRE) ?? '')
  const [avisos, setAvisos] = useState<Aviso[]>([])
  const enVuelo = useRef(0)
  const sucias = useRef(new Set<Tabla>())

  const avisar = useCallback((texto: string, malo = false) => {
    const id = Date.now() + Math.random()
    setAvisos((a) => [...a.slice(-2), { id, texto, malo }])
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), malo ? 7000 : 3000)
  }, [])

  const refrescar = useCallback(async (tabla: Tabla) => {
    const filas = await backend.cargar(tabla)
    // Si hay un guardado a medias, lo recién leído puede ser viejo: se pide otra vez al terminar.
    if (enVuelo.current > 0) { sucias.current.add(tabla); return }
    setDb((d) => ({ ...d, [tabla]: filas }))
  }, [])

  const cargarTodo = useCallback(async () => {
    const pares = await Promise.all(TABLAS.map(async (t) => [t, await backend.cargar(t)] as const))
    setDb(Object.fromEntries(pares) as unknown as DB)
  }, [])

  const arrancar = useCallback(async () => {
    setFase('cargando')
    try {
      if (!(await backend.reanudar())) return setFase('fuera')
      await cargarTodo()
      setFase('dentro')
    } catch (e) {
      setError((e as Error).message)
      setFase('error')
    }
  }, [cargarTodo])

  useEffect(() => { void arrancar() }, [arrancar])

  // Vacía la lista de tablas pendientes en cuanto no quedan guardados a medias.
  const vaciarSucias = useCallback(async () => {
    if (enVuelo.current > 0) return
    const ts = [...sucias.current]
    sucias.current.clear()
    await Promise.all(ts.map((t) => refrescar(t).catch(() => {})))
  }, [refrescar])

  useEffect(() => {
    if (fase !== 'dentro') return
    let reloj: ReturnType<typeof setTimeout>
    const quitar = backend.suscribir((tabla) => {
      for (const t of tabla ? [tabla] : TABLAS) sucias.current.add(t)
      if (tabla) ARRASTRA[tabla]?.forEach((t) => sucias.current.add(t))
      clearTimeout(reloj)
      reloj = setTimeout(() => void vaciarSucias(), 200)
    })
    return () => { clearTimeout(reloj); quitar() }
  }, [fase, vaciarSucias])

  // El plan gratuito no tiene un servidor que cierre la semana de aim a su hora: lo pide la web al abrirse
  // y, si se queda abierta, en cuanto cambia la semana.
  const semanaAlDia = useRef('')
  const cerrarSemanas = useCallback(async () => {
    const semana = semanaDe()
    if (semanaAlDia.current === semana) return
    const yaEstabaAbierta = !!semanaAlDia.current
    semanaAlDia.current = semana
    try {
      const cerradas = await backend.cerrarSemanasAim()
      if (cerradas) await Promise.all([refrescar('semanas_aim'), refrescar('premios_aim')])
      if (yaEstabaAbierta) await refrescar('aim_semana')
    } catch (e) {
      // No se insiste: la próxima vez que alguien abra la web se vuelve a intentar.
      avisar(`No se ha podido cerrar la semana de aim. ${(e as Error).message}`, true)
    }
  }, [avisar, refrescar])

  useEffect(() => {
    if (fase !== 'dentro') { semanaAlDia.current = ''; return }
    void cerrarSemanas()
    const cadaMinuto = setInterval(() => void cerrarSemanas(), 60_000)
    return () => clearInterval(cadaMinuto)
  }, [fase, cerrarSemanas])

  /** Pinta el cambio al momento, lo guarda y, si falla, vuelve a la verdad y avisa. */
  const mutar = useCallback(async (tabla: Tabla, pinta: (filas: never[]) => unknown[], guarda: () => Promise<void>, conHijas = false) => {
    enVuelo.current++
    setDb((d) => ({ ...d, [tabla]: pinta(d[tabla] as never[]) }))
    let ok = true
    try { await guarda() } catch (e) {
      ok = false
      sucias.current.add(tabla)
      avisar((e as Error).message, true)
    }
    enVuelo.current--
    ARRASTRA[tabla]?.forEach((t) => sucias.current.add(t))
    if (conHijas) BORRADO_ARRASTRA[tabla]?.forEach((t) => sucias.current.add(t))
    await vaciarSucias()
    return ok
  }, [avisar, vaciarSucias])

  const yo = useMemo(() => db.perfiles.find((p) => p.id === yoId) ?? null, [db.perfiles, yoId])

  const [copias, setCopias] = useState(leerCopias)
  const copiar = useCallback((perfilId: string, copia: CopiaMirilla) => {
    // Se parte de lo guardado y no del estado: otra pestaña puede haber cambiado la de otro perfil.
    const nuevas = { ...leerCopias(), [perfilId]: copia }
    guardarCopias(nuevas)
    setCopias(nuevas)
  }, [])
  const copia = yo ? copias[yo.id] : undefined
  const activeCrosshair = useMemo(() => mirillaDe(db, yo?.id, copia), [db.mirillas, db.mirillas_activas, yo?.id, copia])

  const subirMirilla = useCallback(async (perfilId: string, nueva: CopiaMirilla) => {
    // Sin su tabla en Supabase se queda en este navegador, pendiente de subir.
    if (backend.pendientes.has('mirillas_activas')) return
    const { pendiente: _, ...eleccion } = nueva
    const ok = await mutar('mirillas_activas',
      (fs: MirillaActiva[]) => [...fs.filter((f) => f.perfil_id !== perfilId), { id: uid(), perfil_id: perfilId, ...eleccion }],
      () => backend.guardar('mirillas_activas', { id: uid(), perfil_id: perfilId, ...eleccion }, ['perfil_id']))
    // Mientras se guardaba se puede haber elegido otra, y esa todavía no la tiene Supabase.
    if (ok && leerCopias()[perfilId]?.elegida === nueva.elegida) copiar(perfilId, { ...nueva, pendiente: false })
  }, [mutar, copiar])

  const setActiveCrosshair = useCallback((m: EleccionMirilla) => {
    const leida = parseValorantCrosshair(m.codigo)
    if (!leida.ok) { avisar(`Sigues con la mirilla de antes. ${leida.error}`, true); return false }
    if (!yo) return false
    // Siempre posterior a la anterior, aunque aquella se eligiera en un ordenador con el reloj adelantado.
    const anterior = db.mirillas_activas.find((f) => f.perfil_id === yo.id)?.elegida
    const elegida = new Date(Math.max(Date.now(), anterior ? Date.parse(anterior) + 1 : 0)).toISOString()
    const nueva: CopiaMirilla = { ref: m.ref, nombre: m.nombre, codigo: leida.codigo, elegida, pendiente: true }
    copiar(yo.id, nueva)
    void subirMirilla(yo.id, nueva)
    return true
  }, [yo, db.mirillas_activas, avisar, copiar, subirMirilla])

  // Al entrar: se sube la que se eligió sin conexión y la copia de este navegador se pone al día.
  const alDia = useRef('')
  useEffect(() => {
    if (fase !== 'dentro' || !yo) { alDia.current = ''; return }
    const fila = db.mirillas_activas.find((f) => f.perfil_id === yo.id)
    if (copia && faltaSubir(copia, fila)) {
      if (alDia.current === yo.id) return
      alDia.current = yo.id
      void subirMirilla(yo.id, copia)
      return
    }
    alDia.current = yo.id
    if (!fila) return
    const { ref, nombre: n, codigo } = activeCrosshair
    if (ref === fila.ref && (copia?.ref !== ref || copia.nombre !== n || copia.codigo !== codigo || copia.elegida !== fila.elegida))
      copiar(yo.id, { ref, nombre: n, codigo, elegida: fila.elegida, pendiente: false })
  }, [fase, yo, db.mirillas_activas, copia, activeCrosshair, copiar, subirMirilla])

  const valor = useMemo<Store>(() => ({
    fase, error, db, yo, nombre, avisos, avisar, refrescar, activeCrosshair, setActiveCrosshair,
    reintentar: () => void arrancar(),
    elegirPerfil: (id) => { localStorage.setItem(YO, id); setYoId(id) },
    entrar: async (n, clave) => {
      try {
        const r = await backend.entrar(n, clave)
        if (!r.ok) return r.mensaje ?? 'No se ha podido entrar.'
        await cargarTodo()
        localStorage.setItem(NOMBRE, n)
        localStorage.removeItem(YO)
        setNombre(n)
        setYoId(null)
        setFase('dentro')
        return null
      } catch (e) { return (e as Error).message }
    },
    salir: async () => {
      await backend.salir().catch(() => {})
      localStorage.removeItem(YO)
      setYoId(null)
      setDb(VACIA)
      setFase('fuera')
    },
    crear: (tabla, ...filas) => mutar(tabla, (fs) => [...fs, ...filas], () => backend.insertar(tabla, filas)),
    editar: (tabla, id, cambios) =>
      mutar(tabla, (fs: { id: string }[]) => fs.map((f) => (f.id === id ? { ...f, ...cambios } : f)), () => backend.actualizar(tabla, id, cambios)),
    guardar: (tabla, fila, unicas) =>
      mutar(tabla, (fs: Record<string, unknown>[]) => {
        const nueva = fila as unknown as Record<string, unknown>
        const i = fs.findIndex((f) => unicas.every((c) => f[c] === nueva[c]))
        return i < 0 ? [...fs, nueva] : fs.map((f, j) => (j === i ? { ...f, ...nueva, id: f.id } : f))
      }, async () => { await backend.guardar(tabla, fila, unicas); sucias.current.add(tabla) }),
    borrar: (tabla, id) =>
      mutar(tabla, (fs: { id: string }[]) => fs.filter((f) => f.id !== id), () => backend.borrar(tabla, id), true),
  }), [fase, error, db, yo, nombre, avisos, avisar, refrescar, activeCrosshair, setActiveCrosshair, arrancar, cargarTodo, mutar])
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}
