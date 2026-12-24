import { Crosshair } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { EleccionMirilla } from '../lib/mirillaActiva'
import { useStore } from '../lib/store'

/** Donde se abre el campo de entrenamiento directamente (ver CalentamientoAim). */
export const RUTA_CAMPO = '/entrenamiento?ver=aim&campo=abierto'

/** Pone esta mirilla como activa y abre el campo de entrenamiento con ella. */
export function ProbarMirilla({ mirilla }: { mirilla: EleccionMirilla }) {
  const { activeCrosshair, setActiveCrosshair } = useStore()
  const navegar = useNavigate()
  const enUso = activeCrosshair.ref === mirilla.ref
  return (
    <>
      <button type="button" className="btn-rojo" onClick={() => {
        if (enUso || setActiveCrosshair(mirilla)) navegar(RUTA_CAMPO)
      }}><Crosshair size={16} aria-hidden />Probar en entrenamiento</button>
      {enUso && <span className="ficha order-last text-verde">Activa</span>}
    </>
  )
}
