import { useState } from 'react'
import { BookOpen, Check, Mic, Pencil, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { codigosIgl } from '../lib/stratbook'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'

const VOZ_DEFECTO =
  '• Pre-ronda: solo habla el IGL para cantar el plan base.\n• Mid-round: info corta (número + zona + utilidad) y el IGL decide.\n• Clutch (1vX): silencio absoluto tras dar la última posición.'

const RESET_DEFECTO =
  '1. Si caen 3 rondas seguidas, se pide Timeout sin esperar.\n2. 15 segundos de calma: prohibido discutir la ronda anterior.\n3. Se canta 1 jugada sencilla de confort para cortar la racha.'

export function ManualEquipo() {
  const { db, guardar, avisar } = useStore()
  const actual = db.manual_equipo[0]
  const [editando, setEditando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [voz, setVoz] = useState(actual?.jerarquia_voz || VOZ_DEFECTO)
  const [reset, setReset] = useState(actual?.protocolo_reset || RESET_DEFECTO)

  const codigos = codigosIgl(db.tacticas)
  const faltaSql = backend.pendientes.has('manual_equipo')

  const guardarManual = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guardando) return
    setGuardando(true)
    const ok = await guardar(
      'manual_equipo',
      {
        id: 'principal',
        jerarquia_voz: voz.trim(),
        protocolo_reset: reset.trim(),
        actualizado: new Date().toISOString(),
      },
      ['id'],
    )
    setGuardando(false)
    if (ok) {
      setEditando(false)
      avisar('Manual del equipo guardado')
    }
  }

  return (
    <div className="grid gap-6">
      {faltaSql && (
        <p className="border-l-4 border-ambar bg-carta px-4 py-3 text-sm text-gris">
          Falta ejecutar el último bloque de <code className="text-hueso">supabase/schema.sql</code> para guardar el manual en la nube.
        </p>
      )}

      {!editando ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="carta grid content-start gap-3 border-l-4 border-rojo">
            <header className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-3xl">
                <Mic size={20} className="text-rojo" aria-hidden />Jerarquía de voz
              </h2>
              <button
                type="button"
                className="btn-icono"
                aria-label="Editar manual del equipo"
                onClick={() => {
                  setVoz(actual?.jerarquia_voz || VOZ_DEFECTO)
                  setReset(actual?.protocolo_reset || RESET_DEFECTO)
                  setEditando(true)
                }}
              >
                <Pencil size={16} />
              </button>
            </header>
            <p className="whitespace-pre-wrap text-hueso/90">{actual?.jerarquia_voz || VOZ_DEFECTO}</p>
          </section>

          <section className="carta grid content-start gap-3 border-l-4 border-verde">
            <header className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-3xl">
                <RotateCcw size={20} className="text-verde" aria-hidden />Protocolo de Timeout y Reset
              </h2>
              <button
                type="button"
                className="btn-icono"
                aria-label="Editar protocolo de reset"
                onClick={() => {
                  setVoz(actual?.jerarquia_voz || VOZ_DEFECTO)
                  setReset(actual?.protocolo_reset || RESET_DEFECTO)
                  setEditando(true)
                }}
              >
                <Pencil size={16} />
              </button>
            </header>
            <p className="whitespace-pre-wrap text-hueso/90">{actual?.protocolo_reset || RESET_DEFECTO}</p>
          </section>
        </div>
      ) : (
        <form onSubmit={guardarManual} className="carta grid gap-4">
          <h2 className="text-3xl">Editar manual del equipo</h2>
          <div className="grid gap-4 lg:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">
              Jerarquía de voz (pre-ronda, mid-round, clutch)
              <textarea className="campo min-h-36!" value={voz} onChange={(e) => setVoz(e.target.value)} />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Protocolo de Timeout y Reset mental
              <textarea className="campo min-h-36!" value={reset} onChange={(e) => setReset(e.target.value)} />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-gris" onClick={() => setEditando(false)}>Cancelar</button>
            <button type="submit" disabled={guardando} className="btn-rojo">
              <Check size={16} />Guardar manual
            </button>
          </div>
        </form>
      )}

      {/* Glosario global automático de códigos IGL */}
      <section className="carta grid gap-4">
        <div>
          <h2 className="inline-flex items-center gap-2 text-3xl">
            <BookOpen size={20} className="text-ambar" aria-hidden />Glosario de códigos IGL
          </h2>
          <p className="text-sm text-gris">Se rellena solo con el código corto que pongáis en vuestras tácticas de cada mapa.</p>
        </div>
        {codigos.length ? (
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {codigos.map((c) => {
              const mapa = db.mapas.find((m) => m.id === c.mapa_id)
              return (
                <li key={c.id}>
                  <Link
                    to={mapa ? `/mapas/${mapa.id}` : '/mapas'}
                    className="flex items-center justify-between gap-3 border-l-4 border-ambar bg-fondo px-3.5 py-2.5 transition-colors hover:bg-alza"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-ambar">«{c.codigo_igl}» <span className="font-normal text-hueso">· {c.titulo}</span></p>
                      <p className="text-xs text-gris">{[mapa?.nombre, c.lado, c.tipo].filter(Boolean).join(' · ')}</p>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-sm text-gris">
            Todavía no hay tácticas con código corto. Añade un «Código IGL» en cualquier táctica de <Link to="/mapas" className="underline underline-offset-4 hover:text-hueso">Mapas</Link> y saldrá aquí.
          </p>
        )}
      </section>
    </div>
  )
}
