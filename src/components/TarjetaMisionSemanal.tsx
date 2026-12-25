import { useMemo } from 'react'
import { CheckCircle2, Crosshair, Flame, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { generarMisionSemanal } from '../lib/misionSemanal'
import { textoMeta, type SugerenciaObjetivo } from '../lib/objetivos'
import { useStore } from '../lib/store'
import type { Perfil } from '../types'

export function TarjetaMisionSemanal({
  perfil,
  alAceptar,
}: {
  perfil: Perfil
  alAceptar: (s: SugerenciaObjetivo) => void
}) {
  const { db } = useStore()
  const mision = useMemo(() => generarMisionSemanal(db, perfil), [db, perfil])
  const yaActiva = useMemo(
    () =>
      db.objetivos.some(
        (o) =>
          o.perfil_id === perfil.id &&
          o.estado === 'Activo' &&
          (o.titulo === mision.sugerencia.titulo ||
            (mision.sugerencia.metrica !== 'personalizada' && o.metrica === mision.sugerencia.metrica)),
      ),
    [db.objetivos, perfil.id, mision],
  )

  return (
    <section className="flex flex-wrap items-center justify-between gap-4 border border-linea/60 border-l-4 border-l-rojo bg-carta px-4 py-3.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 bg-rojo/15 px-2 py-0.5 text-[11px] font-bold tracking-wider text-rojo uppercase">
            <Flame size={12} aria-hidden />Misión semanal · {mision.etiqueta}
          </span>
          <span className="text-xs text-gris">Para {perfil.nombre}</span>
        </div>
        <h3 className="mt-1.5 text-2xl">
          {mision.sugerencia.titulo}{' '}
          <span className="text-base font-normal text-gris">
            ({textoMeta(mision.sugerencia.valor_meta, mision.sugerencia.unidad, mision.sugerencia.direccion)} · {mision.sugerencia.partidas_meta} part.)
          </span>
        </h3>
        <p className="mt-0.5 text-xs text-gris">{mision.diagnostico}</p>
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-hueso/85">
          <Crosshair size={13} className="shrink-0 text-ambar" aria-hidden />
          <span>
            <b className="text-ambar">Calentamiento sugerido ({mision.modoAimRecomendado}):</b> {mision.motivoAim}
          </span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link to="/entrenamiento?ver=aim" className="btn-gris btn-sm">
          <Crosshair size={13} aria-hidden />Ir a {mision.modoAimRecomendado}
        </Link>
        {yaActiva ? (
          <span className="inline-flex items-center gap-1.5 bg-verde/15 px-3 py-1.5 text-xs font-semibold text-verde">
            <CheckCircle2 size={14} aria-hidden />Misión activa
          </span>
        ) : (
          <button
            type="button"
            className="btn-rojo btn-sm"
            onClick={() => alAceptar(mision.sugerencia)}
          >
            <Plus size={14} aria-hidden />Aceptar misión
          </button>
        )}
      </div>
    </section>
  )
}
