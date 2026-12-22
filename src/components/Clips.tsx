import { useEffect, useRef, useState, type Ref } from 'react'
import { RotateCcw, Upload, X } from 'lucide-react'
import { enMB, videosSoltados } from '../lib/clips'
import { useStore } from '../lib/store'
import { useSubidas, type Subida } from '../lib/subidas'
import { backend } from '../lib/supabase'
import { Modal } from './ui'

/** Escucha toda la ventana: da igual dónde se suelte el vídeo mientras esta página esté abierta. */
export function SoltarVideos({ alSoltar }: { alSoltar: (videos: File[], carpeta: boolean) => void }) {
  const { avisar } = useStore()
  const [encima, setEncima] = useState(false)
  const capa = useRef<HTMLDivElement>(null)
  const recibir = useRef(alSoltar)
  recibir.current = alSoltar

  useEffect(() => {
    const conArchivos = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files')
    const sobre = (e: DragEvent) => { if (conArchivos(e)) { e.preventDefault(); setEncima(true) } }
    const fuera = (e: DragEvent) => { if (!e.relatedTarget) setEncima(false) }
    const suelta = async (e: DragEvent) => {
      if (!conArchivos(e)) return
      e.preventDefault()
      setEncima(false)
      try {
        const { videos, carpeta } = await videosSoltados(e.dataTransfer!)
        if (videos.length) recibir.current(videos, carpeta)
        else avisar('Ahí no hay ningún vídeo. Sirven MP4, MOV, MKV y WebM.', true)
      } catch (err) {
        console.error(err)
        avisar('No he podido leer lo que has soltado. Prueba con el botón Elegir vídeo.', true)
      }
    }
    window.addEventListener('dragover', sobre)
    window.addEventListener('dragleave', fuera)
    window.addEventListener('drop', suelta)
    return () => {
      window.removeEventListener('dragover', sobre)
      window.removeEventListener('dragleave', fuera)
      window.removeEventListener('drop', suelta)
    }
  }, [avisar])
  // Como "popover" para que se vea también por encima de los modales.
  useEffect(() => { if (encima) capa.current?.showPopover?.() }, [encima])

  return encima && (
    <div ref={capa} popover="manual" className="pointer-events-none fixed inset-0 m-0 size-full place-items-center border-4 border-dashed border-rojo bg-fondo/95 p-6 text-hueso open:grid">
      <p className="grid justify-items-center gap-3 text-center font-titulo text-5xl font-semibold"><Upload size={48} aria-hidden />Suelta aquí tu clip</p>
    </div>
  )
}

export function BotonVideos({ alElegir, varios }: { alElegir: (videos: File[]) => void; varios?: boolean }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <>
      <button type="button" className="btn-gris" onClick={() => ref.current!.click()}><Upload size={16} aria-hidden />Elegir vídeo</button>
      <input ref={ref} type="file" hidden accept="video/*,.mkv" multiple={varios} aria-label="Elegir vídeo"
        onChange={(e) => { const videos = [...e.target.files!]; e.target.value = ''; if (videos.length) alElegir(videos) }} />
    </>
  )
}

/** Una carpeta de grabaciones puede traer cientos: se pregunta cuáles antes de llenar el almacén. */
export function ElegirVideos({ videos, cerrar, subir }: { videos: File[]; cerrar: () => void; subir: (videos: File[]) => void }) {
  const [si, setSi] = useState<File[]>([videos[0]])
  return (
    <Modal titulo={`Hay ${videos.length} vídeos`} cerrar={cerrar}>
      <p className="mb-3 text-gris">Marca los que quieras subir. Están ordenados del más nuevo al más antiguo.</p>
      <ul className="max-h-[50dvh] divide-y divide-linea overflow-y-auto">
        {videos.map((v, i) => (
          <li key={i}>
            <label className="flex cursor-pointer items-center gap-3 px-1 py-2.5 hover:bg-alza">
              <input type="checkbox" className="size-5 shrink-0 accent-rojo" checked={si.includes(v)}
                onChange={() => setSi(si.includes(v) ? si.filter((x) => x !== v) : [...si, v])} />
              <span className="min-w-0 flex-1 break-words">{v.name}</span>
              <span className="shrink-0 text-right text-sm text-gris">
                {new Date(v.lastModified).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}<br />{enMB(v.size)}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn-gris" onClick={cerrar}>Cancelar</button>
        <button type="button" className="btn-rojo" disabled={!si.length} onClick={() => { cerrar(); subir(videos.filter((v) => si.includes(v))) }}>
          {si.length === 1 ? 'Subir 1 clip' : `Subir ${si.length} clips`}
        </button>
      </div>
    </Modal>
  )
}

const FASE: Record<Subida['fase'], string> = { espera: 'En cola', preparando: 'Preparando el vídeo', subiendo: 'Subiendo', fallo: '' }

export function SubidasEnMarcha() {
  const { subidas, reintentar, quitar } = useSubidas()
  if (!subidas.length) return null
  return (
    <ul className="mb-6 grid gap-2" aria-label="Clips que se están subiendo">
      {subidas.map((s) => (
        <li key={s.id} className="carta flex items-center gap-4 py-3!">
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{s.datos.titulo}</p>
            {s.fase === 'fallo' ? <p className="text-sm text-ambar">{s.error}</p> : (
              <>
                <p className="text-sm text-gris tabular-nums">{FASE[s.fase]}{s.fase !== 'espera' && ` ${s.porciento} %`}</p>
                <div className="mt-1.5 h-1.5 bg-fondo" role="progressbar" aria-label={s.datos.titulo} aria-valuenow={s.porciento}>
                  <div className="h-full bg-rojo" style={{ width: `${s.porciento}%` }} />
                </div>
              </>
            )}
          </div>
          {s.fase === 'fallo' && (
            <div className="flex shrink-0">
              <button className="btn-icono" aria-label="Reintentar" title="Reintentar" onClick={() => reintentar(s)}><RotateCcw size={17} /></button>
              <button className="btn-icono" aria-label="Quitar" title="Quitar" onClick={() => quitar(s.id)}><X size={17} /></button>
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}

export function VideoClip({ archivo, titulo, ref }: { archivo: string; titulo: string; ref: Ref<HTMLVideoElement> }) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)
  useEffect(() => {
    let vale = true
    backend.verClip(archivo, intento > 0).then((u) => { if (vale) setUrl(u) }).catch((e: Error) => { if (vale) setError(e.message) })
    return () => { vale = false }
  }, [archivo, intento])
  if (error) return <div className="carta text-gris">{error}</div>
  return (
    <video ref={ref} src={url || undefined} controls playsInline preload="metadata" aria-label={titulo} className="aspect-video w-full max-w-4xl bg-black"
      // El enlace caduca: si falla, se pide otro una vez antes de darlo por perdido.
      onError={() => (intento ? setError('No se ha podido cargar el vídeo. Recarga la página y prueba otra vez.') : setIntento(1))} />
  )
}
