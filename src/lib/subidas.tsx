import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Vod } from '../types'
import { SITIO_CLIPS, prepararClip, tituloDe } from './clips'
import { useStore } from './store'
import { backend } from './supabase'
import { uid } from './util'

type DatosClip = Pick<Vod, 'titulo' | 'mapa_id' | 'jugadores' | 'tipo_error' | 'notas'>
export interface Subida {
  id: string; archivo: File; datos: DatosClip; perfil_id: string
  fase: 'espera' | 'preparando' | 'subiendo' | 'fallo'; porciento: number; error: string
}

interface Subidas {
  subidas: Subida[]
  /** Pone los vídeos a la cola y devuelve los VODs que se han llegado a crear. */
  subir: (archivos: File[], datos?: DatosClip) => Promise<string[]>
  reintentar: (s: Subida) => void
  quitar: (id: string) => void
}

const Ctx = createContext<Subidas | null>(null)
export const useSubidas = () => useContext(Ctx)!

/** Vive por encima de las páginas para que la subida siga aunque cambies de sección. */
export function SubidasProvider({ children }: { children: ReactNode }) {
  const store = useStore()
  const ahora = useRef(store)
  ahora.current = store
  const [subidas, setSubidas] = useState<Subida[]>([])
  const cola = useRef<Promise<unknown>>(Promise.resolve())
  const activas = subidas.some((s) => s.fase !== 'fallo')

  useEffect(() => {
    if (!activas) return
    const avisa = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', avisa)
    return () => window.removeEventListener('beforeunload', avisa)
  }, [activas])

  const quitar = (id: string) => setSubidas((l) => l.filter((x) => x.id !== id))
  const cambiar = (id: string, c: Partial<Subida>) => setSubidas((l) => l.map((x) => (x.id === id ? { ...x, ...c } : x)))

  const procesar = async (s: Subida): Promise<string[]> => {
    let ultimo = -1
    const progreso = (parte: number) => {
      const porciento = Math.floor(parte * 100)
      if (porciento !== ultimo) cambiar(s.id, { porciento: (ultimo = porciento) })
    }
    try {
      cambiar(s.id, { fase: 'preparando', porciento: 0 })
      const video = await prepararClip(s.archivo, progreso)
      if (ocupado(ahora.current.db.vods) + video.size > SITIO_CLIPS)
        throw new Error('No queda sitio para más clips. Borra alguno antiguo y prueba otra vez.')
      cambiar(s.id, { fase: 'subiendo', porciento: 0 })
      const archivo = `${uid()}.mp4`
      await backend.subirClip(archivo, video, progreso)
      const id = uid()
      const ok = await ahora.current.crear('vods', { id, url: '', archivo, tamano: video.size, perfil_id: s.perfil_id, creado: new Date().toISOString(), ...s.datos })
      if (!ok) {
        await backend.borrarClip(archivo)
        throw new Error('El vídeo ha subido, pero no se ha podido guardar en la lista.')
      }
      quitar(s.id)
      ahora.current.avisar(`Clip subido: ${s.datos.titulo}`)
      return [id]
    } catch (e) {
      console.error(e)
      cambiar(s.id, { fase: 'fallo', error: (e as Error).message })
      ahora.current.avisar(`No se ha subido ${s.archivo.name}`, true)
      return []
    }
  }
  // De uno en uno: convertir varios vídeos a la vez deja el ordenador sin aire.
  const encolar = (s: Subida) => {
    const hecho = cola.current.then(() => procesar(s))
    cola.current = hecho
    return hecho
  }

  const valor: Subidas = {
    subidas, quitar,
    subir: async (archivos, datos) => {
      const nuevas = archivos.map((archivo): Subida => ({
        id: uid(), archivo, perfil_id: store.yo!.id, fase: 'espera', porciento: 0, error: '',
        datos: datos ?? { titulo: tituloDe(archivo), mapa_id: null, jugadores: [], tipo_error: null, notas: '' },
      }))
      setSubidas((l) => [...l, ...nuevas])
      return (await Promise.all(nuevas.map(encolar))).flat()
    },
    reintentar: (s) => {
      cambiar(s.id, { fase: 'espera', porciento: 0, error: '' })
      void encolar(s)
    },
  }
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

/** Lo que ocupan los clips que hay subidos. */
export const ocupado = (vods: Vod[]) => vods.reduce((n, v) => n + (v.tamano ?? 0), 0)
