import { useState } from 'react'
import { ArrowUpRight, Check, ChevronDown, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import {
  evaluarObjetivo,
  formatearMetrica,
  MAPA_METRICAS,
  textoMeta,
} from '../lib/objetivos'
import { useStore } from '../lib/store'
import { fechaCorta, hoy, uid } from '../lib/util'
import type { Objetivo, RegistroObjetivo } from '../types'
import { GraficaObjetivo } from './GraficaObjetivo'
import { Borrar } from './ui'

export function TarjetaObjetivo({
  objetivo,
  registros,
  mostrarJugador,
  alEditar,
  alSubirListon,
}: {
  objetivo: Objetivo
  registros: RegistroObjetivo[]
  mostrarJugador?: boolean
  alEditar: () => void
  alSubirListon: () => void
}) {
  const { db, crear, editar, borrar, avisar } = useStore()
  const [verHistorial, setVerHistorial] = useState(false)
  const [valor, setValor] = useState('')
  const [ambitoReg, setAmbitoReg] = useState<'Ranked' | 'Scrim'>(objetivo.ambito === 'Scrim' ? 'Scrim' : 'Ranked')
  const [guardando, setGuardando] = useState(false)

  const perfil = db.perfiles.find((p) => p.id === objetivo.perfil_id)
  const proponente = objetivo.propuesto_por ? db.perfiles.find((p) => p.id === objetivo.propuesto_por) : null
  const def = MAPA_METRICAS[objetivo.metrica]
  const ev = evaluarObjetivo(objetivo, registros)
  const completado = objetivo.estado === 'Completado'

  const guardarPartida = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guardando) return
    const v = Number(valor)
    if (!valor.trim() || !Number.isFinite(v)) {
      avisar('Escribe el número que sacaste en la partida.', true)
      return
    }
    setGuardando(true)
    const ok = await crear('registros_objetivo', {
      id: uid(),
      objetivo_id: objetivo.id,
      perfil_id: objetivo.perfil_id,
      fecha: hoy(),
      ambito: objetivo.ambito === 'Ambos' ? ambitoReg : objetivo.ambito,
      valor: v,
      nota: '',
      creado: new Date().toISOString(),
    })
    setGuardando(false)
    if (ok) setValor('')
  }

  return (
    <article className={`carta grid content-start gap-4 border-l-4 ${completado || ev.listoParaCompletar ? 'border-verde' : 'border-rojo'}`}>
      {/* Cabecera limpia y sin ruido */}
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gris">
            {mostrarJugador && <span className="font-semibold text-hueso">{perfil?.nombre ?? 'Jugador'}</span>}
            <span>{objetivo.ambito}</span>
            <span>·</span>
            <span>{def.corto}</span>
            {proponente && <span className="text-ambar">· De {proponente.nombre}</span>}
          </p>
          <h3 className="mt-0.5 text-3xl leading-tight break-words">{objetivo.titulo}</h3>
        </div>

        <div className="-mt-1 -mr-2 flex shrink-0">
          <button className="btn-icono" aria-label={`Editar ${objetivo.titulo}`} onClick={alEditar}>
            <Pencil size={16} />
          </button>
          <Borrar que={objetivo.titulo} alBorrar={() => borrar('objetivos', objetivo.id)} />
        </div>
      </header>

      {/* Tres datos clave limpios */}
      <dl className="grid grid-cols-3 gap-3 border-y border-linea/70 py-2.5 tabular-nums">
        <div>
          <dt className="text-xs text-gris">Meta</dt>
          <dd className="font-titulo text-3xl leading-none font-semibold">
            {textoMeta(objetivo.valor_meta, objetivo.unidad, objetivo.direccion, objetivo.metrica)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-gris">Tu media</dt>
          <dd className={`font-titulo text-3xl leading-none font-semibold ${ev.media === null ? 'text-gris' : ev.mediaCumple ? 'text-verde' : 'text-ambar'}`}>
            {ev.media === null ? '—' : formatearMetrica(ev.media, objetivo.unidad, objetivo.metrica)}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-xs text-gris">{objetivo.modo === 'partidas' ? 'Cumplidas' : 'Partidas'}</dt>
          <dd className="font-titulo text-3xl leading-none font-semibold">
            {objetivo.modo === 'partidas' ? `${ev.cumplidas}/${objetivo.partidas_meta}` : `${ev.total}/${objetivo.partidas_meta}`}
          </dd>
        </div>
      </dl>

      {/* Gráfica SVG */}
      <GraficaObjetivo objetivo={objetivo} registros={registros} />

      {/* Entrada directa de 1 línea */}
      {!completado && (
        <form onSubmit={guardarPartida} className="flex flex-wrap items-center gap-2">
          <input
            type="number"
            step="any"
            required
            className="campo min-w-28 flex-1"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder={`Dato (${objetivo.unidad || def.ejemplo})`}
            aria-label={`Nuevo dato para ${objetivo.titulo}`}
          />
          {objetivo.ambito === 'Ambos' && (
            <select
              className="campo w-auto!"
              aria-label="Tipo de partida"
              value={ambitoReg}
              onChange={(e) => setAmbitoReg(e.target.value as 'Ranked' | 'Scrim')}
            >
              <option value="Ranked">Ranked</option>
              <option value="Scrim">Scrim</option>
            </select>
          )}
          <button className="btn-rojo shrink-0" disabled={guardando}>
            <Plus size={16} />Apuntar
          </button>
        </form>
      )}

      {/* Acciones discretas */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          {!completado ? (
            <button
              className={ev.listoParaCompletar ? 'btn bg-verde text-fondo' : 'btn-gris'}
              onClick={async () => {
                if (await editar('objetivos', objetivo.id, { estado: 'Completado' })) avisar('¡Objetivo superado!')
              }}
            >
              <Check size={15} />
              {ev.listoParaCompletar ? '¡Meta alcanzada! Completar' : 'Marcar superado'}
            </button>
          ) : (
            <>
              <button className="btn-rojo" onClick={alSubirListon}>
                <ArrowUpRight size={15} />Subir meta
              </button>
              <button
                className="btn-gris"
                onClick={async () => {
                  if (await editar('objetivos', objetivo.id, { estado: 'Activo' })) avisar('Objetivo reabierto')
                }}
              >
                <RotateCcw size={15} />Reabrir
              </button>
            </>
          )}
        </div>

        {registros.length > 0 && (
          <button
            type="button"
            onClick={() => setVerHistorial((v) => !v)}
            className="inline-flex items-center gap-1 text-xs text-gris hover:text-hueso"
          >
            {registros.length} {registros.length === 1 ? 'dato' : 'datos'}
            <ChevronDown size={14} className={`transition-transform ${verHistorial ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>

      {verHistorial && registros.length > 0 && (
        <ul className="divide-y divide-linea border-t border-linea pt-2 text-xs">
          {[...registros]
            .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado))
            .map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 py-1.5">
                <span className="truncate">
                  <b className="text-hueso">{formatearMetrica(r.valor, objetivo.unidad, objetivo.metrica)}</b>
                  <span className="text-gris"> · {r.ambito} · {fechaCorta(r.fecha)}</span>
                </span>
                <button
                  type="button"
                  className="btn-icono size-7!"
                  aria-label="Borrar dato"
                  onClick={() => void borrar('registros_objetivo', r.id)}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
        </ul>
      )}
    </article>
  )
}
