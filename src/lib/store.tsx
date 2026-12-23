import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { TABLAS, type DB, type Fila, type Perfil, type Tabla } from '../types'
import { semanaDe } from './semanaAim'
import { backend } from './supabase'

type Fase = 'cargando' | 'fuera' | 'dentro' | 'error'
interface Aviso { id: number; texto: string; malo: boolean }

interface Store {
  fase: Fase
  error: string
  db: DB
  yo: Perfil | null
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
const ARRASTRA: Partial<Record<Tabla, Tabla[]>> = { diario: ['comentarios', 'reacciones'], puntuaciones_aim: ['dias_aim', 'aim_semana'] }
// Tablas hijas afectadas por cascadas ON DELETE CASCADE / SET NULL al borrar una fila.
const BORRADO_ARRASTRA: Partial<Record<Tabla, Tabla[]>> = {
  perfiles: [
    'diario', 'fallos', 'reacciones', 'comentarios', 'puntuaciones', 'dominadas', 'disponibilidad',
    'asistencias', 'partida_stats', 'mirillas', 'puntuaciones_aim', 'dias_aim', 'aim_semana',
    'semanas_aim', 'premios_aim', 'rutinas_hechas', 'rutinas_equipo', 'sesiones_rutina',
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

  const valor = useMemo<Store>(() => ({
    fase, error, db, yo, nombre, avisos, avisar, refrescar,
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
  }), [fase, error, db, yo, nombre, avisos, avisar, refrescar, arrancar, cargarTodo, mutar])
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}
