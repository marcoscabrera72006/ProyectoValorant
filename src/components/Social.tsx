import { useState } from 'react'
import { Eye, Flame, Handshake, MessageSquare, Send, Target, ThumbsUp, TrendingUp, type LucideIcon } from 'lucide-react'
import type { ObjetoSocial } from '../types'
import { useStore } from '../lib/store'
import { aSegundos, mmss, uid } from '../lib/util'
import { Borrar, cuentaNombres } from './ui'

export const REACCIONES: Record<ObjetoSocial, { tipo: string; icono: LucideIcon }[]> = {
  diario: [{ tipo: '¡Bien visto!', icono: Eye }, { tipo: 'Lo practicamos hoy', icono: Target }, { tipo: 'Crack', icono: Flame }],
  fallo: [{ tipo: '¡Ánimo!', icono: ThumbsUp }, { tipo: 'Te ayudo', icono: Handshake }, { tipo: 'Se nota la mejora', icono: TrendingUp }],
  vod: [{ tipo: '¡Bien visto!', icono: Eye }, { tipo: 'Crack', icono: Flame }],
}

/** Reacciones y comentarios de una entrada, un fallo o un VOD. */
export function Social({ tipo, id, conTiempo, irA, abierto = false }: {
  tipo: ObjetoSocial; id: string; conTiempo?: boolean; irA?: (segundo: number) => void; abierto?: boolean
}) {
  const { db, yo, crear, borrar } = useStore()
  const [ver, setVer] = useState(abierto)
  const [texto, setTexto] = useState('')
  const [tiempo, setTiempo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const mias = db.reacciones.filter((r) => r.objeto_tipo === tipo && r.objeto_id === id)
  const comentarios = db.comentarios
    .filter((c) => c.objeto_tipo === tipo && c.objeto_id === id)
    .sort((a, b) => (conTiempo ? (a.segundo ?? -1) - (b.segundo ?? -1) : 0) || a.creado.localeCompare(b.creado))
  const tiempoMal = tiempo.trim() !== '' && aSegundos(tiempo) === null

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-1.5">
        {REACCIONES[tipo].map((r) => {
          const quien = mias.filter((x) => x.tipo === r.tipo)
          const mia = quien.find((x) => x.perfil_id === yo!.id)
          const Icono = r.icono
          return (
            <button key={r.tipo} type="button" aria-pressed={!!mia}
              title={cuentaNombres(quien.map((x) => x.perfil_id), db.perfiles) || 'Sé el primero'}
              onClick={() => mia ? borrar('reacciones', mia.id)
                : crear('reacciones', { id: uid(), objeto_tipo: tipo, objeto_id: id, perfil_id: yo!.id, tipo: r.tipo })}
              className={`inline-flex min-h-9 items-center gap-1.5 px-2.5 text-sm font-medium transition-colors ${mia ? 'bg-hueso text-fondo' : 'bg-alza text-hueso hover:bg-linea'}`}>
              <Icono size={14} strokeWidth={1.75} aria-hidden />{r.tipo}{quien.length > 0 && <span className="tabular-nums">{quien.length}</span>}
            </button>
          )
        })}
        <button type="button" onClick={() => setVer(!ver)} aria-expanded={ver}
          className="inline-flex min-h-9 items-center gap-1.5 px-2.5 text-sm text-gris hover:text-hueso">
          <MessageSquare size={16} aria-hidden />{comentarios.length === 1 ? '1 comentario' : `${comentarios.length} comentarios`}
        </button>
      </div>
      {ver && (
        <div className="grid gap-3 border-l-2 border-linea pl-4">
          {comentarios.map((c) => (
            <div key={c.id} className="flex items-start gap-3">
              {c.segundo !== null && (irA
                ? <button type="button" onClick={() => irA(c.segundo!)} title="Ir a este momento"
                    className="bg-rojo px-1.5 text-sm font-semibold text-fondo tabular-nums hover:bg-hueso">{mmss(c.segundo)}</button>
                : <span className="bg-alza px-1.5 text-sm font-semibold tabular-nums">{mmss(c.segundo)}</span>)}
              <p className="min-w-0 flex-1 break-words">
                <b className="font-semibold">{db.perfiles.find((p) => p.id === c.perfil_id)?.nombre}</b>{' '}
                <span className="text-hueso/90">{c.texto}</span>
              </p>
              {c.perfil_id === yo!.id && <span className="-my-2"><Borrar que="comentario" alBorrar={() => borrar('comentarios', c.id)} /></span>}
            </div>
          ))}
          <form className="flex flex-wrap gap-2" onSubmit={async (e) => {
            e.preventDefault()
            if (!texto.trim() || tiempoMal || enviando) return
            setEnviando(true)
            const ok = await crear('comentarios', {
              id: uid(), objeto_tipo: tipo, objeto_id: id, perfil_id: yo!.id, texto: texto.trim(),
              segundo: conTiempo ? aSegundos(tiempo) : null, creado: new Date().toISOString(),
            })
            setEnviando(false)
            if (ok) { setTexto(''); setTiempo('') }
          }}>
            {conTiempo && (
              <input className="campo w-24! tabular-nums" value={tiempo} onChange={(e) => setTiempo(e.target.value)}
                placeholder="MM:SS" aria-label="Minuto del vídeo (MM:SS)" aria-invalid={tiempoMal} />
            )}
            <input className="campo min-w-40 flex-1" value={texto} onChange={(e) => setTexto(e.target.value)}
              placeholder={tipo === 'fallo' ? 'Anímale o dale un consejo' : 'Escribe un comentario'} aria-label="Comentario" />
            <button className="btn-gris px-3" aria-label="Enviar comentario" disabled={!texto.trim() || tiempoMal || enviando}><Send size={16} /></button>
            {tiempoMal && <p className="w-full text-sm text-ambar">Escribe el minuto como 02:35.</p>}
          </form>
        </div>
      )}
    </div>
  )
}
