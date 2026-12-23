import { useState } from 'react'
import { Check, ClipboardList, Pencil } from 'lucide-react'
import { FALLOS_SCRIM } from '../data/juego'
import { useStore } from '../lib/store'
import type { AarScrim, FalloScrim, Partida } from '../types'

const VACIO: AarScrim = { objetivo: '', realidad: '', cuello: '', mantener: '', cambiar: '' }

/**
 * Repaso rápido post-scrim (AAR) y etiquetas de causa raíz en rondas perdidas.
 * Se guarda directamente en la partida (opcional, nunca bloquea el registro).
 */
export function RepasoScrim({ partida }: { partida: Partida }) {
  const { db, editar, avisar } = useStore()
  const [editando, setEditando] = useState(false)
  const [guardando, setGuardando] = useState(false)

  // Si hubo un evento en el calendario el mismo día con foco, lo proponemos como objetivo inicial.
  const focoCalendario =
    db.eventos.find((e) => e.fecha === partida.fecha && (e.tipo === 'Scrim' || e.tipo === 'Premier') && e.foco.trim())
      ?.foco ?? ''

  const [aar, setAar] = useState<AarScrim>(() => ({
    ...VACIO,
    objetivo: focoCalendario,
    ...(partida.aar ?? {}),
  }))

  const fallos = partida.fallos_scrim ?? []
  const tieneAar = Object.values(partida.aar ?? {}).some((v) => Boolean(v?.trim()))

  const toggleFallo = async (f: FalloScrim) => {
    const siguientes = fallos.includes(f) ? fallos.filter((x) => x !== f) : [...fallos, f]
    await editar('partidas', partida.id, { fallos_scrim: siguientes })
  }

  const guardarAar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guardando) return
    setGuardando(true)
    const limpio: AarScrim = {
      objetivo: aar.objetivo.trim(),
      realidad: aar.realidad.trim(),
      cuello: aar.cuello.trim(),
      mantener: aar.mantener.trim(),
      cambiar: aar.cambiar.trim(),
    }
    const hayAlgo = Object.values(limpio).some(Boolean)
    const ok = await editar('partidas', partida.id, { aar: hayAlgo ? limpio : null })
    setGuardando(false)
    if (ok) {
      setEditando(false)
      avisar('Repaso post-scrim guardado')
    }
  }

  return (
    <div className="grid gap-3 border-t border-linea pt-3">
      {/* Etiquetas de qué trabajar tras el scrim (1 clic) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-gris uppercase">¿Qué trabajamos?:</span>
        {FALLOS_SCRIM.map((f) => {
          const activo = fallos.includes(f)
          return (
            <button
              key={f}
              type="button"
              aria-pressed={activo}
              onClick={() => void toggleFallo(f)}
              className={`px-2.5 py-1 text-xs font-semibold transition-colors ${
                activo ? 'bg-rojo text-fondo' : 'bg-alza text-gris hover:bg-linea hover:text-hueso'
              }`}
            >
              {f}
            </button>
          )
        })}
      </div>

      {/* Bloque AAR (After-Action Review) */}
      {!editando ? (
        tieneAar ? (
          <div className="grid gap-2 border-l-4 border-ambar bg-carta p-3.5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ambar">
                <ClipboardList size={15} aria-hidden />Repaso post-scrim (AAR)
              </span>
              <button type="button" className="btn-icono size-8!" aria-label="Editar repaso AAR" onClick={() => setEditando(true)}>
                <Pencil size={14} />
              </button>
            </div>
            {partida.aar?.objetivo && <p><b className="text-gris">Objetivo:</b> {partida.aar.objetivo}</p>}
            {partida.aar?.realidad && <p><b className="text-gris">Qué pasó:</b> {partida.aar.realidad}</p>}
            {partida.aar?.cuello && <p><b className="text-gris">Cuello de botella:</b> {partida.aar.cuello}</p>}
            {(partida.aar?.mantener || partida.aar?.cambiar) && (
              <div className="grid gap-1 border-t border-linea pt-2 sm:grid-cols-2">
                {partida.aar?.mantener && <p><b className="text-verde">Mantener:</b> {partida.aar.mantener}</p>}
                {partida.aar?.cambiar && <p><b className="text-rojo">Cambiar:</b> {partida.aar.cambiar}</p>}
              </div>
            )}
          </div>
        ) : (
          <div>
            <button type="button" className="btn-gris py-1.5! text-xs!" onClick={() => setEditando(true)}>
              <ClipboardList size={14} aria-hidden />Añadir repaso post-scrim (AAR)
            </button>
          </div>
        )
      ) : (
        <form onSubmit={guardarAar} className="grid gap-3 border-l-4 border-ambar bg-carta p-4">
          <p className="text-sm font-semibold text-ambar">Repaso post-scrim (2 minutos)</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs text-gris">
              1. Objetivo de la sesión
              <input
                className="campo py-1.5! text-sm!"
                value={aar.objetivo}
                onChange={(e) => setAar({ ...aar, objetivo: e.target.value })}
                placeholder="Ej.: Ejecutar protocolo de retake en A"
              />
            </label>
            <label className="grid gap-1 text-xs text-gris">
              2. ¿Qué pasó realmente?
              <input
                className="campo py-1.5! text-sm!"
                value={aar.realidad}
                onChange={(e) => setAar({ ...aar, realidad: e.target.value })}
                placeholder="Qué salió y qué no"
              />
            </label>
            <label className="grid gap-1 text-xs text-gris sm:col-span-2">
              3. Mayor cuello de botella
              <input
                className="campo py-1.5! text-sm!"
                value={aar.cuello}
                onChange={(e) => setAar({ ...aar, cuello: e.target.value })}
                placeholder="El fallo principal que nos costó rondas"
              />
            </label>
            <label className="grid gap-1 text-xs text-gris">
              4a. 1 cosa que mantenemos
              <input
                className="campo py-1.5! text-sm!"
                value={aar.mantener}
                onChange={(e) => setAar({ ...aar, mantener: e.target.value })}
                placeholder="Lo que funcionó bien"
              />
            </label>
            <label className="grid gap-1 text-xs text-gris">
              4b. 1 cosa que cambiamos
              <input
                className="campo py-1.5! text-sm!"
                value={aar.cambiar}
                onChange={(e) => setAar({ ...aar, cambiar: e.target.value })}
                placeholder="El foco del próximo entreno"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-gris py-1.5! text-xs!" onClick={() => setEditando(false)}>Cancelar</button>
            <button type="submit" disabled={guardando} className="btn-rojo py-1.5! text-xs!">
              <Check size={14} />Guardar repaso
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
