import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, Pencil, Plus, RotateCcw, X } from 'lucide-react'
import { XP } from '../data/niveles'
import {
  cumpleRegistro,
  esObjetivoCasilla,
  evaluarObjetivo,
  formatearMetrica,
  MAPA_METRICAS,
  textoMeta,
} from '../lib/objetivos'
import { useStore } from '../lib/store'
import { fechaCorta, hoy, uid } from '../lib/util'
import type { Objetivo, RegistroObjetivo } from '../types'
import { Borrar } from './ui'

export function FilaObjetivo({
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
  const [valor, setValor] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [borrandoId, setBorrandoId] = useState<string | null>(null)

  useEffect(() => {
    if (!borrandoId) return
    const t = setTimeout(() => setBorrandoId(null), 3000)
    return () => clearTimeout(t)
  }, [borrandoId])

  const perfil = db.perfiles.find((p) => p.id === objetivo.perfil_id)
  const proponente = objetivo.propuesto_por ? db.perfiles.find((p) => p.id === objetivo.propuesto_por) : null
  const def = MAPA_METRICAS[objetivo.metrica]
  const ev = evaluarObjetivo(objetivo, registros)
  const esCheck = esObjetivoCasilla(objetivo)
  const completado = objetivo.estado === 'Completado'

  const ordenados = [...registros].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado.localeCompare(b.creado))
  const totalCasillas = Math.max(objetivo.partidas_meta, ordenados.length + (completado ? 0 : 1))
  const casillasVisibles = Math.min(totalCasillas, 10)
  const offset = Math.max(0, ordenados.length + (completado ? 0 : 1) - casillasVisibles)

  const registrarValor = async (v: number) => {
    if (guardando) return
    setGuardando(true)
    const ok = await crear('registros_objetivo', {
      id: uid(),
      objetivo_id: objetivo.id,
      perfil_id: objetivo.perfil_id,
      fecha: hoy(),
      ambito: objetivo.ambito === 'Scrim' ? 'Scrim' : 'Ranked',
      valor: v,
      nota: '',
      creado: new Date().toISOString(),
    })
    setGuardando(false)
    if (ok) {
      setValor('')
      if (cumpleRegistro(v, objetivo.valor_meta, objetivo.direccion)) {
        avisar(`Casilla cumplida (+${XP.registroObjetivo} XP)`)
      }
    }
  }

  const enviarNumero = async (e: React.FormEvent) => {
    e.preventDefault()
    const v = Number(valor)
    if (!valor.trim() || !Number.isFinite(v)) {
      avisar('Escribe un número para guardar la casilla.', true)
      return
    }
    await registrarValor(v)
  }

  const ciclarCheck = async (r: RegistroObjetivo) => {
    if (guardando) return
    setGuardando(true)
    if (r.valor >= 1) {
      await editar('registros_objetivo', r.id, { valor: 0 })
    } else {
      await borrar('registros_objetivo', r.id)
    }
    setGuardando(false)
  }

  return (
    <li className={`grid items-center gap-3 border-l-4 px-4 py-3.5 transition-colors hover:bg-alza/40 lg:grid-cols-[minmax(190px,1.2fr)_minmax(260px,2fr)_auto] ${completado || ev.listoParaCompletar ? 'border-verde' : 'border-rojo'}`}>
      {/* 1. Objetivo y meta */}
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gris">
          {mostrarJugador && <span className="font-semibold text-hueso">{perfil?.nombre ?? 'Jugador'}</span>}
          <span>{objetivo.ambito}</span>
          <span>·</span>
          <span className="font-semibold text-hueso">{textoMeta(objetivo.valor_meta, objetivo.unidad, objetivo.direccion, objetivo.metrica)}</span>
          {proponente && <span className="ficha py-0! text-[11px] text-ambar">De {proponente.nombre}</span>}
        </p>
        <p className="mt-0.5 truncate text-base font-semibold text-hueso">{objetivo.titulo}</p>
      </div>

      {/* 2. Casillas / Huecos en fila */}
      <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
        {Array.from({ length: casillasVisibles }, (_, i) => {
          const idx = offset + i
          const reg = ordenados[idx]

          // Casilla ya rellena
          if (reg) {
            const ok = cumpleRegistro(reg.valor, objetivo.valor_meta, objetivo.direccion)
            if (esCheck) {
              return (
                <button
                  key={reg.id}
                  type="button"
                  disabled={guardando || completado}
                  onClick={() => void ciclarCheck(reg)}
                  title={`${ok ? 'Cumplido' : 'No cumplido'} (${fechaCorta(reg.fecha)}) · Pulsa para cambiar o borrar`}
                  className={`grid size-9 place-items-center border text-sm font-semibold transition-colors ${
                    ok
                      ? 'border-verde bg-verde/20 text-verde hover:bg-verde/30'
                      : 'border-rojo bg-rojo/15 text-rojo hover:bg-rojo/25'
                  }`}
                >
                  {ok ? <Check size={16} strokeWidth={3} /> : <X size={16} strokeWidth={3} />}
                </button>
              )
            }
            const confirmando = borrandoId === reg.id
            return (
              <button
                key={reg.id}
                type="button"
                disabled={guardando || completado}
                onClick={() => {
                  if (confirmando) {
                    setBorrandoId(null)
                    void borrar('registros_objetivo', reg.id)
                  } else {
                    setBorrandoId(reg.id)
                  }
                }}
                title={
                  confirmando
                    ? 'Pulsa otra vez para borrar este registro'
                    : `${formatearMetrica(reg.valor, objetivo.unidad, objetivo.metrica)} (${fechaCorta(reg.fecha)}) · Pulsa dos veces para borrar`
                }
                className={`h-9 min-w-12 border px-2 text-xs font-semibold transition-colors ${
                  confirmando
                    ? 'border-rojo bg-rojo text-fondo'
                    : ok
                      ? 'border-verde/70 bg-verde/15 text-verde hover:opacity-80'
                      : 'border-ambar/70 bg-ambar/15 text-ambar hover:opacity-80'
                }`}
              >
                {confirmando ? '¿Borrar?' : reg.valor.toLocaleString('es-ES', { maximumFractionDigits: def.decimales })}
              </button>
            )
          }

          // Siguiente casilla libre (interactiva)
          const esSiguiente = !completado && idx === ordenados.length
          if (esSiguiente) {
            if (esCheck) {
              return (
                <div key={`next-${idx}`} className="flex items-center border border-linea bg-fondo">
                  <button
                    type="button"
                    disabled={guardando}
                    onClick={() => void registrarValor(1)}
                    title={`Marcar cumplido (+${XP.registroObjetivo} XP)`}
                    aria-label={`Marcar cumplido en ${objetivo.titulo}`}
                    className="grid h-9 w-8 place-items-center text-verde hover:bg-verde/20"
                  >
                    <Check size={15} strokeWidth={3} />
                  </button>
                  <button
                    type="button"
                    disabled={guardando}
                    onClick={() => void registrarValor(0)}
                    title="Marcar no cumplido"
                    aria-label={`Marcar no cumplido en ${objetivo.titulo}`}
                    className="grid h-9 w-8 place-items-center border-l border-linea text-rojo hover:bg-rojo/20"
                  >
                    <X size={15} strokeWidth={3} />
                  </button>
                </div>
              )
            }

            return (
              <form key={`next-${idx}`} onSubmit={enviarNumero} className="flex items-center">
                <input
                  type="number"
                  step="any"
                  className="h-9 w-16 border border-linea bg-fondo px-2 text-center text-xs text-hueso placeholder:text-gris focus:border-hueso focus:outline-none"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  placeholder={def.ejemplo}
                  aria-label={`Nuevo dato para ${objetivo.titulo}`}
                />
                <button
                  type="submit"
                  disabled={guardando}
                  title="Guardar dato"
                  aria-label={`Guardar dato en ${objetivo.titulo}`}
                  className="grid size-9 place-items-center bg-rojo text-fondo hover:brightness-110"
                >
                  <Plus size={15} />
                </button>
              </form>
            )
          }

          // Casillas futuras vacías
          return (
            <span
              key={`empty-${idx}`}
              aria-hidden
              className={`grid h-9 place-items-center border border-dashed border-linea/70 bg-fondo/50 text-xs text-gris/40 ${esCheck ? 'w-9' : 'w-12'}`}
            >
              —
            </span>
          )
        })}
      </div>

      {/* 3. Progreso + completar (+40 XP) + editar/borrar */}
      <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
        <div className="mr-1 text-right tabular-nums">
          <p className="font-titulo text-2xl leading-none font-semibold">
            {objetivo.modo === 'partidas'
              ? `${ev.cumplidas}/${objetivo.partidas_meta}`
              : ev.media !== null
                ? formatearMetrica(ev.media, objetivo.unidad, objetivo.metrica)
                : `0/${objetivo.partidas_meta}`}
          </p>
          {objetivo.modo === 'media' && (
            <p className="text-[11px] text-gris">{ev.total}/{objetivo.partidas_meta} part.</p>
          )}
        </div>

        {!completado ? (
          <button
            type="button"
            disabled={ev.total === 0}
            className={ev.listoParaCompletar ? 'btn-verde btn-sm' : 'btn-gris btn-sm'}
            onClick={async () => {
              if (await editar('objetivos', objetivo.id, { estado: 'Completado' })) {
                avisar(`¡Objetivo superado! +${XP.objetivoSuperado} XP`)
              }
            }}
            title={
              ev.total === 0
                ? 'Registra al menos una partida antes de completar este objetivo'
                : `Completar objetivo (+${XP.objetivoSuperado} XP)`
            }
          >
            <Check size={14} />{ev.listoParaCompletar ? `Completar (+${XP.objetivoSuperado} XP)` : `+${XP.objetivoSuperado} XP`}
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            {!esCheck && (
              <button type="button" className="btn-rojo btn-sm" onClick={alSubirListon}>
                <ArrowUpRight size={14} />Subir
              </button>
            )}
            <button
              type="button"
              className="btn-gris btn-sm"
              onClick={async () => {
                if (await editar('objetivos', objetivo.id, { estado: 'Activo' })) avisar('Objetivo reabierto')
              }}
            >
              <RotateCcw size={14} />Reabrir
            </button>
          </div>
        )}

        <div className="-mr-2 flex shrink-0">
          <button className="btn-icono" aria-label={`Editar ${objetivo.titulo}`} onClick={alEditar}>
            <Pencil size={15} />
          </button>
          <Borrar que={objetivo.titulo} alBorrar={() => borrar('objetivos', objetivo.id)} />
        </div>
      </div>
    </li>
  )
}
