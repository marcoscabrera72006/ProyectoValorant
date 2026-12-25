import { useMemo, useState } from 'react'
import { BookmarkPlus, Check, Clock, Copy, Filter, Play } from 'lucide-react'
import { FALLOS_SCRIM } from '../data/juego'
import { useStore } from '../lib/store'
import { aSegundos, mmss, uid } from '../lib/util'
import { exportarResumenVodDiscord, formatearMarcaVod, parsearMarcaVod } from '../lib/vodReview'
import type { FalloScrim, Vod } from '../types'
import { Borrar } from './ui'

export function SalaVodReview({
  vod,
  irA,
  obtenerSegundoActual,
}: {
  vod: Vod
  irA?: (segundo: number) => void
  obtenerSegundoActual?: () => number | null
}) {
  const { db, yo, crear, borrar, avisar } = useStore()
  const [tiempo, setTiempo] = useState('')
  const [causa, setCausa] = useState<FalloScrim | ''>('')
  const [mencion, setMencion] = useState('')
  const [texto, setTexto] = useState('')
  const [filtroCausa, setFiltroCausa] = useState<FalloScrim | 'Todas'>('Todas')
  const [enviando, setEnviando] = useState(false)
  const [copiado, setCopiado] = useState(false)

  const marcas = useMemo(
    () =>
      db.comentarios
        .filter((c) => c.objeto_tipo === 'vod' && c.objeto_id === vod.id)
        .sort((a, b) => (a.segundo ?? 1e9) - (b.segundo ?? 1e9) || a.creado.localeCompare(b.creado))
        .map(parsearMarcaVod),
    [db.comentarios, vod.id],
  )

  const filtradas = useMemo(
    () => (filtroCausa === 'Todas' ? marcas : marcas.filter((m) => m.causa === filtroCausa)),
    [marcas, filtroCausa],
  )

  const resumenCausas = useMemo(() => {
    const mapa = new Map<FalloScrim, number>()
    for (const m of marcas) {
      if (m.causa) mapa.set(m.causa, (mapa.get(m.causa) ?? 0) + 1)
    }
    return FALLOS_SCRIM.filter((c) => (mapa.get(c) ?? 0) > 0).map((c) => ({ causa: c, n: mapa.get(c)! }))
  }, [marcas])

  const tiempoMal = tiempo.trim() !== '' && aSegundos(tiempo) === null

  const capturarMinuto = () => {
    const actual = obtenerSegundoActual?.()
    if (actual === null || actual === undefined) return
    setTiempo(mmss(Math.floor(actual)))
  }

  const guardarMarca = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!texto.trim() || tiempoMal || enviando) return
    setEnviando(true)
    const seg = tiempo.trim() ? aSegundos(tiempo) : null
    const ok = await crear('comentarios', {
      id: uid(),
      objeto_tipo: 'vod',
      objeto_id: vod.id,
      perfil_id: yo!.id,
      texto: formatearMarcaVod(texto, causa || null, mencion || null),
      segundo: seg,
      creado: new Date().toISOString(),
    })
    setEnviando(false)
    if (ok) {
      setTexto('')
      setTiempo('')
      setCausa('')
      setMencion('')
      avisar('Marca añadida al VOD')
    }
  }

  const copiarDiscord = async () => {
    if (!marcas.length) return
    try {
      await navigator.clipboard.writeText(exportarResumenVodDiscord(vod.titulo, marcas))
      setCopiado(true)
      avisar('Resumen de VOD Review copiado para Discord')
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      avisar('No se pudo copiar al portapapeles.', true)
    }
  }

  return (
    <aside className="carta grid content-start gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-linea/60 pb-3">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-rojo uppercase">Sala de VOD Review</p>
          <h2 className="text-2xl">
            Marcas clicables <span className="text-gris">({marcas.length})</span>
          </h2>
        </div>
        {marcas.length > 0 && (
          <button type="button" className="btn-gris btn-sm" onClick={() => void copiarDiscord()}>
            {copiado ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
            {copiado ? 'Copiado' : 'Discord'}
          </button>
        )}
      </header>

      {/* Formulario rápido de marca */}
      <form className="grid gap-2.5 border border-linea/50 bg-fondo/65 p-3" onSubmit={(e) => void guardarMarca(e)}>
        <div className="flex flex-wrap items-center gap-2">
          <input
            className="campo w-24! tabular-nums"
            value={tiempo}
            onChange={(e) => setTiempo(e.target.value)}
            placeholder="04:18"
            aria-label="Minuto exacto (MM:SS)"
            aria-invalid={tiempoMal}
          />
          {obtenerSegundoActual && (
            <button
              type="button"
              onClick={capturarMinuto}
              className="btn-gris btn-sm"
              title="Capturar el segundo actual del clip"
            >
              <Clock size={13} aria-hidden />Ahora
            </button>
          )}
          <select
            className="campo w-auto! flex-1 text-xs"
            aria-label="Qué trabajamos en esta jugada"
            value={causa}
            onChange={(e) => setCausa(e.target.value as FalloScrim | '')}
          >
            <option value="">¿Qué trabajamos? (opcional)</option>
            {FALLOS_SCRIM.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            className="campo w-auto! text-xs"
            aria-label="Jugador implicado"
            value={mencion}
            onChange={(e) => setMencion(e.target.value)}
          >
            <option value="">@Jugador</option>
            {db.perfiles.map((p) => (
              <option key={p.id} value={p.nombre}>{p.nombre}</option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <input
            className="campo flex-1"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Ej. Mal spacing en retake B, esperar flash antes de salir"
            aria-label="Nota de la marca"
          />
          <button
            type="submit"
            className="btn-rojo btn-sm shrink-0"
            disabled={!texto.trim() || tiempoMal || enviando}
          >
            <BookmarkPlus size={14} aria-hidden />Marcar
          </button>
        </div>
        {tiempoMal && <p className="text-xs text-ambar">Usa formato MM:SS, por ejemplo 02:35.</p>}
      </form>

      {/* Filtro rápido por causa raíz */}
      {resumenCausas.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <Filter size={12} className="text-gris" aria-hidden />
          <button
            type="button"
            onClick={() => setFiltroCausa('Todas')}
            className={`px-2 py-0.5 transition-colors ${
              filtroCausa === 'Todas' ? 'bg-hueso font-semibold text-fondo' : 'bg-alza text-gris hover:text-hueso'
            }`}
          >
            Todas ({marcas.length})
          </button>
          {resumenCausas.map((r) => (
            <button
              key={r.causa}
              type="button"
              onClick={() => setFiltroCausa(filtroCausa === r.causa ? 'Todas' : r.causa)}
              className={`px-2 py-0.5 tabular-nums transition-colors ${
                filtroCausa === r.causa ? 'bg-ambar font-semibold text-fondo' : 'bg-alza text-ambar hover:bg-linea'
              }`}
            >
              {r.causa} · {r.n}
            </button>
          ))}
        </div>
      )}

      {/* Timeline de marcas */}
      {!filtradas.length ? (
        <p className="border border-dashed border-linea/70 p-4 text-xs text-gris">
          {marcas.length
            ? 'No hay marcas con esa etiqueta.'
            : 'Añade la primera marca con minuto exacto para saltar directo a cada jugada clave.'}
        </p>
      ) : (
        <ul className="grid max-h-[28rem] gap-2 overflow-y-auto pr-1">
          {filtradas.map((m) => {
            const autor = db.perfiles.find((p) => p.id === m.comentario.perfil_id)?.nombre
            return (
              <li
                key={m.comentario.id}
                className="flex items-start gap-2.5 border border-linea/45 bg-fondo/70 p-2.5 text-sm"
              >
                {m.comentario.segundo !== null ? (
                  irA ? (
                    <button
                      type="button"
                      onClick={() => irA(m.comentario.segundo!)}
                      title="Saltar a este segundo del vídeo"
                      className="inline-flex shrink-0 items-center gap-1 bg-rojo px-2 py-0.5 text-xs font-bold text-fondo tabular-nums transition-colors hover:bg-hueso"
                    >
                      <Play size={10} fill="currentColor" aria-hidden />
                      {mmss(m.comentario.segundo)}
                    </button>
                  ) : (
                    <span className="shrink-0 bg-alza px-2 py-0.5 text-xs font-semibold tabular-nums">
                      {mmss(m.comentario.segundo)}
                    </span>
                  )
                ) : (
                  <span className="shrink-0 bg-alza px-1.5 py-0.5 text-[11px] text-gris">Nota</span>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {m.causa && <span className="bg-ambar/15 px-1.5 py-0.2 font-semibold text-ambar">{m.causa}</span>}
                    {m.mencion && <span className="font-semibold text-rojo">@{m.mencion}</span>}
                    <span className="text-gris">{autor}</span>
                  </div>
                  <p className="mt-0.5 break-words text-xs text-hueso/95">{m.cuerpo}</p>
                </div>

                {m.comentario.perfil_id === yo!.id && (
                  <span className="-my-1.5">
                    <Borrar que="marca" alBorrar={() => borrar('comentarios', m.comentario.id)} />
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}
