import { useEffect, useState } from 'react'
import { ArrowLeft, Clapperboard, ExternalLink, Pencil, Plus, Send } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { FormFallo } from '../components/FormFallo'
import { Social } from '../components/Social'
import { Borrar, Cabecera, Campo, Elegir, ElegirJugadores, Formulario, Modal, Vacio, cuentaNombres } from '../components/ui'
import { CATEGORIAS } from '../data/juego'
import { useStore } from '../lib/store'
import { uid, urlValida, video } from '../lib/util'
import type { Categoria, Vod } from '../types'

function FormVod({ vod, cerrar, alCrear }: { vod?: Vod; cerrar: () => void; alCrear: (id: string) => void }) {
  const { db, yo, crear, editar, avisar } = useStore()
  const [v, setV] = useState({ titulo: '', url: '', mapa_id: null as string | null, jugadores: [] as string[], tipo_error: null as Categoria | null, notas: '', ...vod })
  return (
    <Modal titulo={vod ? 'Editar VOD' : 'Añadir VOD o clip'} cerrar={cerrar}>
      <Formulario cerrar={cerrar} boton={vod ? 'Guardar cambios' : 'Añadir'} guardar={async () => {
        const url = /^https?:\/\//i.test(v.url.trim()) ? v.url.trim() : `https://${v.url.trim()}`
        if (!urlValida(url) || !new URL(url).hostname.includes('.')) { avisar('Ese enlace no es válido. Cópialo entero desde el navegador.', true); return false }
        const datos = { titulo: v.titulo.trim(), url, mapa_id: v.mapa_id || null, jugadores: v.jugadores, tipo_error: v.tipo_error || null, notas: v.notas.trim() }
        const id = vod?.id ?? uid()
        const ok = vod ? await editar('vods', id, datos) : await crear('vods', { id, perfil_id: yo!.id, creado: new Date().toISOString(), ...datos })
        if (ok) { avisar(vod ? 'Cambios guardados' : 'VOD añadido'); if (!vod) alCrear(id) }
        return ok
      }}>
        <Campo nombre="Enlace" ayuda="YouTube, Twitch, Medal, Streamable o cualquier otra web"><input className="campo" required value={v.url} onChange={(e) => setV({ ...v, url: e.target.value })} placeholder="https://" /></Campo>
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
  const v = video(vod.url, seg)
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
      {v.embed ? (
        <iframe key={v.embed} src={v.embed} title={vod.titulo} className="aspect-video w-full max-w-4xl bg-black" allowFullScreen
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
      ) : <div className="carta text-gris">{v.sitio} no se puede ver aquí dentro. Ábrelo en otra pestaña y comenta por minuto igualmente.</div>}
      <div className="flex flex-wrap gap-2">
        <button className="btn-rojo" onClick={() => setEnviar(true)}><Send size={16} />Enviar a Entrenamiento</button>
        {urlValida(vod.url) && <a className="btn-gris" href={vod.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} />Abrir en {v.sitio}</a>}
      </div>
      {objetivos.length > 0 && <p className="text-sm text-gris">Ya enviado a Entrenamiento para {cuentaNombres([...new Set(objetivos.map((o) => o.perfil_id))], db.perfiles)}.</p>}
      {vod.notas && <p className="max-w-[75ch] whitespace-pre-wrap">{vod.notas}</p>}
      <Social tipo="vod" id={vod.id} conTiempo abierto irA={v.salta ? (s) => { setSeg(s); window.scrollTo(0, 0) } : undefined} />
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
  const [form, setForm] = useState<Vod | 'nuevo' | null>(null)
  const [mapa, setMapa] = useState('')
  const [quien, setQuien] = useState('')
  const [error, setError] = useState('')
  const abierto = db.vods.find((v) => v.id === params.get('ver'))
  useEffect(() => { window.scrollTo(0, 0) }, [abierto?.id])
  const lista = db.vods.filter((v) => (!mapa || v.mapa_id === mapa) && (!quien || v.jugadores.includes(quien)) && (!error || v.tipo_error === error)).sort((a, b) => b.creado.localeCompare(a.creado))
  const modal = form && <FormVod vod={form === 'nuevo' ? undefined : form} cerrar={() => setForm(null)} alCrear={(ver) => setParams({ ver })} />
  if (abierto) return <><VerVod key={abierto.id} vod={abierto} volver={() => setParams({})} editar={() => setForm(abierto)} />{modal}</>
  return (
    <>
      <Cabecera titulo="VODs y clips" texto="Pega un enlace, comenta por minuto y convierte el error en un objetivo de entrenamiento.">
        <button className="btn-rojo" onClick={() => setForm('nuevo')}><Plus size={17} />Añadir VOD o clip</button>
      </Cabecera>
      <div className="mb-6 flex flex-wrap gap-3">
        <select className="campo w-auto!" aria-label="Mapa" value={mapa} onChange={(e) => setMapa(e.target.value)}><option value="">Todos los mapas</option>{db.mapas.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select>
        <select className="campo w-auto!" aria-label="Jugador" value={quien} onChange={(e) => setQuien(e.target.value)}><option value="">Todos los jugadores</option>{db.perfiles.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select>
        <select className="campo w-auto!" aria-label="Tipo de error" value={error} onChange={(e) => setError(e.target.value)}><option value="">Todos los errores</option>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      {!lista.length && <Vacio>{db.vods.length ? 'Ningún VOD coincide con esos filtros.' : 'Aún no hay VODs. Pega el enlace de la última partida y repasadla juntos.'}</Vacio>}
      <ul className="divide-y divide-linea">
        {lista.map((v) => {
          const n = db.comentarios.filter((c) => c.objeto_tipo === 'vod' && c.objeto_id === v.id).length
          return (
            <li key={v.id}>
              <button className="flex w-full items-center gap-4 px-2 py-4 text-left hover:bg-carta" onClick={() => setParams({ ver: v.id })}>
                <span className="corte grid size-14 shrink-0 place-items-center bg-alza"><Clapperboard size={22} aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate pt-1 font-titulo text-2xl leading-none font-semibold">{v.titulo}</span>
                  <span className="block text-sm text-gris">{[video(v.url).sitio, db.mapas.find((m) => m.id === v.mapa_id)?.nombre, cuentaNombres(v.jugadores, db.perfiles)].filter(Boolean).join('. ')}</span>
                  {v.tipo_error && <span className="ficha mt-1.5">{v.tipo_error}</span>}
                </span>
                <span className="hidden text-sm text-gris sm:block">{n === 1 ? '1 comentario' : `${n} comentarios`}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {modal}
    </>
  )
}
