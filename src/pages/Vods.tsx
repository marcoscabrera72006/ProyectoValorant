import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Clapperboard, ExternalLink, Pencil, Plus, Send, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { BotonVideos, ElegirVideos, SoltarVideos, SubidasEnMarcha, VideoClip } from '../components/Clips'
import { FormFallo } from '../components/FormFallo'
import { FondoMapa } from '../components/MediaValorant'
import { SalaVodReview } from '../components/SalaVodReview'
import { Social } from '../components/Social'
import { Avatar, Borrar, Cabecera, Campo, Elegir, ElegirJugadores, Formulario, Modal, Vacio, cuentaNombres } from '../components/ui'
import { CATEGORIAS } from '../data/juego'
import { SITIO_CLIPS, enMB, tituloDe } from '../lib/clips'
import { useStore } from '../lib/store'
import { ocupado, useSubidas } from '../lib/subidas'
import { uid, urlValida, video } from '../lib/util'
import type { Categoria, Vod } from '../types'

type Subir = ReturnType<typeof useSubidas>['subir']

function FormVod({ vod, archivo, elegirArchivo, subir, cerrar, alCrear }: {
  vod?: Vod; archivo: File | null; elegirArchivo: (a: File | null) => void; subir: Subir; cerrar: () => void; alCrear: (id: string) => void
}) {
  const { db, yo, crear, editar, avisar } = useStore()
  const [v, setV] = useState({ titulo: '', url: '', mapa_id: null as string | null, jugadores: [] as string[], tipo_error: null as Categoria | null, notas: '', ...vod })
  useEffect(() => { if (archivo) setV((x) => ({ ...x, titulo: x.titulo || tituloDe(archivo) })) }, [archivo])
  return (
    <Modal titulo={vod ? 'Editar VOD' : 'Añadir VOD o clip'} cerrar={cerrar}>
      <Formulario cerrar={cerrar} boton={vod ? 'Guardar cambios' : 'Añadir'} guardar={async () => {
        const comunes = { titulo: v.titulo.trim(), mapa_id: v.mapa_id || null, jugadores: v.jugadores, tipo_error: v.tipo_error || null, notas: v.notas.trim() }
        if (archivo) { void subir([archivo], comunes); return true }
        if (vod?.archivo) {
          const ok = await editar('vods', vod.id, comunes)
          if (ok) avisar('Cambios guardados')
          return ok
        }
        const url = /^https?:\/\//i.test(v.url.trim()) ? v.url.trim() : `https://${v.url.trim()}`
        if (!urlValida(url) || !new URL(url).hostname.includes('.')) { avisar('Ese enlace no es válido. Cópialo entero desde el navegador.', true); return false }
        const datos = { ...comunes, url }
        const id = vod?.id ?? uid()
        const ok = vod ? await editar('vods', id, datos) : await crear('vods', { id, perfil_id: yo!.id, creado: new Date().toISOString(), ...datos })
        if (ok) { avisar(vod ? 'Cambios guardados' : 'VOD añadido'); if (!vod) alCrear(id) }
        return ok
      }}>
        {archivo ? (
          <div className="flex items-center gap-3 bg-fondo py-1 pl-4">
            <p className="min-w-0 flex-1 truncate">{archivo.name} <span className="text-gris">({enMB(archivo.size)})</span></p>
            <button type="button" className="btn-icono" aria-label="Quitar el vídeo" onClick={() => elegirArchivo(null)}><X size={17} /></button>
          </div>
        ) : !vod?.archivo && (
          <>
            <Campo nombre="Enlace" ayuda="YouTube, Twitch, Medal, Streamable o cualquier otra web"><input className="campo" required value={v.url} onChange={(e) => setV({ ...v, url: e.target.value })} placeholder="https://" /></Campo>
            {!vod && <div className="flex flex-wrap items-center justify-between gap-3 border border-dashed border-linea p-3 text-sm text-gris">O arrastra aquí un vídeo de tu ordenador<BotonVideos alElegir={([a]) => elegirArchivo(a)} /></div>}
          </>
        )}
        <Campo nombre="Título"><input className="campo" required value={v.titulo} onChange={(e) => setV({ ...v, titulo: e.target.value })} placeholder="Ronda 14, retake de A" /></Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nombre="Mapa"><Elegir valor={v.mapa_id ?? ''} vacio="Sin mapa" cambiar={(mapa_id) => setV({ ...v, mapa_id: mapa_id || null })} opciones={db.mapas.map((m) => ({ v: m.id, t: m.nombre }))} /></Campo>
          <Campo nombre="Tipo de error"><Elegir valor={v.tipo_error ?? ''} vacio="Ninguno" cambiar={(t) => setV({ ...v, tipo_error: t || null })} opciones={CATEGORIAS} /></Campo>
        </div>
        <fieldset><legend className="mb-2 text-sm font-medium">Jugadores implicados</legend><ElegirJugadores valor={v.jugadores} cambiar={(jugadores) => setV({ ...v, jugadores })} /></fieldset>
        <Campo nombre="Notas"><textarea className="campo" value={v.notas} onChange={(e) => setV({ ...v, notas: e.target.value })} /></Campo>
      </Formulario>
    </Modal>
  )
}

function VerVod({ vod, volver, editar }: { vod: Vod; volver: () => void; editar: () => void }) {
  const { db, borrar } = useStore()
  const [seg, setSeg] = useState(0)
  const [enviar, setEnviar] = useState(false)
  const clip = useRef<HTMLVideoElement>(null)
  const v = video(vod.url, seg)
  const saltar = (s: number) => {
    if (clip.current) { clip.current.currentTime = s; void clip.current.play().catch(() => {}) } else setSeg(s)
    window.scrollTo(0, 0)
  }
  const mapa = db.mapas.find((m) => m.id === vod.mapa_id)?.nombre
  const nombres = cuentaNombres(vod.jugadores, db.perfiles)
  const objetivos = db.fallos.filter((f) => f.vod_id === vod.id)
  return (
    <div className="grid gap-5">
      <button className="inline-flex items-center gap-2 justify-self-start text-sm text-gris hover:text-hueso" onClick={volver}><ArrowLeft size={16} aria-hidden />Todos los VODs</button>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0"><h1 className="text-5xl break-words">{vod.titulo}</h1><p className="text-gris">{[mapa, nombres, vod.tipo_error].filter(Boolean).join('. ')}</p></div>
        <div className="flex"><button className="btn-icono" aria-label="Editar VOD" onClick={editar}><Pencil size={17} /></button><Borrar que="VOD" alBorrar={async () => { if (await borrar('vods', vod.id)) volver() }} /></div>
      </header>
      <div className="grid items-start gap-5 xl:grid-cols-[1.45fr_1fr]">
        <div className="grid gap-4">
          {vod.archivo ? <VideoClip ref={clip} archivo={vod.archivo} titulo={vod.titulo} /> : v.embed ? (
            <iframe key={v.embed} src={v.embed} title={vod.titulo} className="aspect-video w-full bg-fondo" allowFullScreen
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
          ) : <div className="carta text-gris">{v.sitio} no se puede ver aquí dentro. Ábrelo en otra pestaña y comenta por minuto igualmente.</div>}
          <div className="flex flex-wrap gap-2">
            <button className="btn-rojo" onClick={() => setEnviar(true)}><Send size={16} />Enviar a Entrenamiento</button>
            {urlValida(vod.url) && <a className="btn-gris" href={vod.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} />Abrir en {v.sitio}</a>}
          </div>
          {objetivos.length > 0 && <p className="text-sm text-gris">Ya enviado a Entrenamiento para {cuentaNombres([...new Set(objetivos.map((o) => o.perfil_id))], db.perfiles)}.</p>}
          {vod.notas && <p className="max-w-[75ch] whitespace-pre-wrap">{vod.notas}</p>}
          <Social tipo="vod" id={vod.id} conTiempo irA={vod.archivo || v.salta ? saltar : undefined} />
        </div>
        <SalaVodReview
          vod={vod}
          irA={vod.archivo || v.salta ? saltar : undefined}
          obtenerSegundoActual={vod.archivo ? () => clip.current?.currentTime ?? null : undefined}
        />
      </div>
      {enviar && (
        <Modal titulo="Enviar a Entrenamiento" cerrar={() => setEnviar(false)}>
          <FormFallo cerrar={() => setEnviar(false)} inicial={{ vod_id: vod.id, categoria: vod.tipo_error ?? undefined, perfil_id: vod.jugadores.find((j) => db.perfiles.some((p) => p.id === j)), descripcion: vod.titulo }} />
        </Modal>
      )}
    </div>
  )
}

export default function Vods() {
  const { db } = useStore()
  const [params, setParams] = useSearchParams()
  const { subir } = useSubidas()
  const [form, setForm] = useState<Vod | 'nuevo' | null>(null)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [elegir, setElegir] = useState<File[] | null>(null)
  const [mapa, setMapa] = useState('')
  const [quien, setQuien] = useState('')
  const [error, setError] = useState('')
  const abierto = db.vods.find((v) => v.id === params.get('ver'))
  useEffect(() => { window.scrollTo(0, 0) }, [abierto?.id])
  const lista = db.vods.filter((v) => (!mapa || v.mapa_id === mapa) && (!quien || v.jugadores.includes(quien)) && (!error || v.tipo_error === error)).sort((a, b) => b.creado.localeCompare(a.creado))

  // Al terminar de subir un solo clip se abre, salvo que ya estés con otra cosa.
  const libre = useRef(false)
  useEffect(() => { libre.current = !form && !elegir && !params.get('ver'); return () => { libre.current = false } })
  const subirYVer: Subir = async (videos, datos) => {
    const ids = await subir(videos, datos)
    if (videos.length === 1 && ids.length && libre.current) setParams({ ver: ids[0] })
    return ids
  }
  const cerrar = () => { setForm(null); setArchivo(null) }
  const recibir = (videos: File[], carpeta: boolean) => {
    if (form === 'nuevo' && videos.length === 1) return setArchivo(videos[0])
    if (form === 'nuevo') cerrar()
    if (carpeta && videos.length > 1) setElegir(videos)
    else void subirYVer(videos)
  }
  const comun = (
    <>
      <SoltarVideos alSoltar={recibir} />
      {form && <FormVod vod={form === 'nuevo' ? undefined : form} archivo={archivo} elegirArchivo={setArchivo} subir={subirYVer} cerrar={cerrar} alCrear={(ver) => setParams({ ver })} />}
      {elegir && <ElegirVideos videos={elegir} cerrar={() => setElegir(null)} subir={(videos) => void subirYVer(videos)} />}
    </>
  )
  if (abierto) return <><SubidasEnMarcha /><VerVod key={abierto.id} vod={abierto} volver={() => setParams({})} editar={() => setForm(abierto)} />{comun}</>
  return (
    <>
      <Cabecera titulo="VODs y clips" texto="Arrastra un clip o pega un enlace, comenta por minuto y convierte el error en un objetivo de entrenamiento.">
        <button className="btn-rojo" onClick={() => setForm('nuevo')}><Plus size={17} />Añadir VOD o clip</button>
      </Cabecera>
      <SubidasEnMarcha />
      <section className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border border-dashed border-linea p-5">
        <div className="min-w-0">
          <p className="font-semibold">Arrastra aquí un clip, o la carpeta donde los guardas</p>
          <p className="text-sm text-gris">Hasta 5 minutos por clip. Para partidas enteras, mejor pega un enlace. Ocupado: {enMB(ocupado(db.vods))} de {enMB(SITIO_CLIPS)}.</p>
        </div>
        <BotonVideos varios alElegir={(videos) => void subirYVer(videos)} />
      </section>
      <div className="mb-6 flex flex-wrap gap-3">
        <select className="campo w-auto!" aria-label="Mapa" value={mapa} onChange={(e) => setMapa(e.target.value)}><option value="">Todos los mapas</option>{db.mapas.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select>
        <select className="campo w-auto!" aria-label="Jugador" value={quien} onChange={(e) => setQuien(e.target.value)}><option value="">Todos los jugadores</option>{db.perfiles.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select>
        <select className="campo w-auto!" aria-label="Tipo de error" value={error} onChange={(e) => setError(e.target.value)}><option value="">Todos los errores</option>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      {!lista.length && <Vacio>{db.vods.length ? 'Ningún VOD coincide con esos filtros.' : 'Aún no hay VODs. Arrastra un clip o pega el enlace de la última partida y repasadla juntos.'}</Vacio>}
      <ul className="grid gap-2.5">
        {lista.map((v) => {
          const n = db.comentarios.filter((c) => c.objeto_tipo === 'vod' && c.objeto_id === v.id).length
          const nombreMapa = db.mapas.find((m) => m.id === v.mapa_id)?.nombre
          const jugadores = v.jugadores.map((id) => db.perfiles.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => Boolean(p))
          return (
            <li key={v.id} className="group relative overflow-hidden border border-linea/50 bg-carta transition-colors hover:border-linea">
              {nombreMapa && <FondoMapa nombre={nombreMapa} fila />}
              <button className="relative flex w-full items-center gap-4 px-4 py-3.5 text-left" onClick={() => setParams({ ver: v.id })}>
                <span className="corte grid size-12 shrink-0 place-items-center bg-alza/90 text-rojo"><Clapperboard size={20} aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate pt-0.5 font-titulo text-2xl leading-none font-bold">{v.titulo}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gris">
                    <span>{[v.archivo ? 'Clip subido' : video(v.url).sitio, nombreMapa].filter(Boolean).join(' · ')}</span>
                    {v.tipo_error && <span className="ficha py-0! text-[11px] text-ambar">{v.tipo_error}</span>}
                  </span>
                </span>
                {jugadores.length > 0 && (
                  <span className="hidden items-center gap-1.5 sm:flex" aria-label="Jugadores implicados">
                    {jugadores.slice(0, 4).map((p) => (
                      <span key={p.id} title={p.nombre}><Avatar perfil={p} /></span>
                    ))}
                  </span>
                )}
                <span className="hidden shrink-0 text-xs text-gris md:block">{n === 1 ? '1 comentario' : `${n} comentarios`}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {comun}
    </>
  )
}
