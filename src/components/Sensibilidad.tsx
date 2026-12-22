import { useState, type ReactNode } from 'react'
import { Crosshair } from 'lucide-react'
import { sensibilidadAntigua } from '../lib/ajustesAim'
import {
  comoTexto, DPI_HABITUALES, edpi, errorCampo, leerCampo, numSens, resumenRaton, sugerencias, type CampoRaton, type TextosRaton,
} from '../lib/sensibilidad'
import { useStore } from '../lib/store'
import type { AjustesRaton } from '../types'
import { Campo } from './ui'

function Cifra({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-gris">{nombre}</dt>
      <dd className="font-titulo text-2xl leading-none font-semibold tabular-nums">{children}</dd>
    </div>
  )
}

/** DPI, sensibilidad y eDPI de un jugador, solo para leer. */
export function DatosSensibilidad({ perfil }: { perfil: AjustesRaton }) {
  const total = edpi(perfil)
  if (!perfil.dpi && !perfil.sensibilidad) return <p className="text-sm text-gris">Sin DPI ni sensibilidad.</p>
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-1.5">
      <Cifra nombre="DPI">{perfil.dpi ?? '–'}</Cifra>
      <Cifra nombre="Sensibilidad">{perfil.sensibilidad ? numSens(perfil.sensibilidad) : '–'}</Cifra>
      <Cifra nombre="eDPI">{total ? numSens(total, 1) : '–'}</Cifra>
    </dl>
  )
}

/** Los dos campos y el eDPI. No guarda nada: eso lo decide quien lo usa. */
export function CamposSensibilidad({ textos, cambiar, alSalir, obligatoria }: {
  textos: TextosRaton
  /** `listo` es que el valor ya está elegido (un botón), no a medio escribir. */
  cambiar: (campo: CampoRaton, texto: string, listo: boolean) => void
  alSalir?: (campo: CampoRaton) => void
  obligatoria?: boolean
}) {
  const errores = { dpi: errorCampo('dpi', textos.dpi), sensibilidad: errorCampo('sensibilidad', textos.sensibilidad) }
  const total = edpi({ dpi: leerCampo('dpi', textos.dpi), sensibilidad: leerCampo('sensibilidad', textos.sensibilidad) })
  const entrada = (campo: CampoRaton, ejemplo: string) => (
    // Es de texto y no numérico para que valgan la coma y el punto en cualquier navegador.
    <input className="campo max-w-28" inputMode={campo === 'dpi' ? 'numeric' : 'decimal'} autoComplete="off" placeholder={ejemplo}
      required={obligatoria && campo === 'sensibilidad'} aria-invalid={!!errores[campo]} value={textos[campo]}
      ref={(el) => el?.setCustomValidity(errores[campo])}
      onChange={(e) => cambiar(campo, e.target.value, false)} onBlur={() => alSalir?.(campo)}
      onKeyDown={(e) => { if (alSalir && e.key === 'Enter') { e.preventDefault(); alSalir(campo) } }} />
  )
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <div className="flex flex-wrap items-end gap-1.5">
          <Campo nombre="DPI del ratón">{entrada('dpi', '800')}</Campo>
          <div role="group" aria-label="DPI habituales" className="flex gap-1.5">
            {DPI_HABITUALES.map((n) => {
              const si = textos.dpi === String(n)
              return (
                <button key={n} type="button" aria-pressed={si} onClick={() => cambiar('dpi', String(n), true)}
                  className={`min-h-10 px-2.5 text-sm tabular-nums ${si ? 'bg-hueso font-semibold text-fondo' : 'bg-alza hover:bg-linea'}`}>{n}</button>
              )
            })}
          </div>
        </div>
        <Campo nombre="Sensibilidad en Valorant">{entrada('sensibilidad', '0,35')}</Campo>
        <div aria-live="polite">
          <span className="text-sm text-gris">eDPI</span>
          <p className="flex min-h-10 items-center font-titulo text-4xl leading-none font-semibold tabular-nums">{total ? numSens(total, 1) : '–'}</p>
        </div>
      </div>
      {Object.values(errores).filter(Boolean).map((e) => <p key={e} className="text-sm text-ambar">{e}</p>)}
    </div>
  )
}

/** La sensibilidad de quien está usando la web. Se guarda en su perfil, así que es la misma en todas las páginas. */
export function MiSensibilidad({ obligatoria }: { obligatoria?: boolean }) {
  const { db, yo, editar, avisar } = useStore()
  // Solo lo que se está escribiendo. Lo demás sale del perfil, que puede cambiar desde otro sitio.
  const [borrador, setBorrador] = useState<Partial<TextosRaton>>({})
  const perfil = yo!
  const textos: TextosRaton = {
    dpi: borrador.dpi ?? comoTexto(perfil.dpi), sensibilidad: borrador.sensibilidad ?? comoTexto(perfil.sensibilidad),
  }
  const guardar = async (cambios: AjustesRaton) => {
    if (await editar('perfiles', perfil.id, cambios)) { avisar('Sensibilidad guardada en tu perfil'); return true }
    return false
  }
  const guardarCampo = async (campo: CampoRaton, texto: string) => {
    const valor = leerCampo(campo, texto)
    if (valor === undefined) return
    setBorrador((b) => ({ ...b, [campo]: undefined }))
    // Si no se ha podido guardar, lo escrito se queda en el campo para volver a intentarlo.
    if (valor !== (perfil[campo] ?? null) && !(await guardar({ [campo]: valor }))) setBorrador((b) => ({ ...b, [campo]: b[campo] ?? texto }))
  }
  const ofrecidas = sugerencias(perfil, db.mirillas.filter((m) => m.perfil_id === perfil.id), sensibilidadAntigua())
  return (
    <div className="grid gap-3">
      <CamposSensibilidad textos={textos} obligatoria={obligatoria}
        cambiar={(campo, texto, listo) => {
          if (listo) void guardarCampo(campo, texto)
          else setBorrador((b) => ({ ...b, [campo]: texto }))
        }}
        alSalir={(campo) => { if (borrador[campo] !== undefined) void guardarCampo(campo, borrador[campo]) }} />
      {ofrecidas.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {ofrecidas.map(({ valores, de }) => (
            <button key={de + resumenRaton(valores)} type="button" className="btn-gris max-w-full" onClick={() => { setBorrador({}); void guardar(valores) }}>
              <Crosshair size={16} className="shrink-0" aria-hidden />
              <span className="truncate">Usar {resumenRaton(valores)}, {de}</span>
            </button>
          ))}
        </div>
      )}
      <p className="text-sm text-gris">Se guarda sola en tu perfil y es la misma en Mirillas, en Equipo y en Entrenamiento.</p>
    </div>
  )
}

export function TarjetaSensibilidad() {
  return (
    <section className="carta mb-6 grid gap-3">
      <h2 className="text-3xl">Tu sensibilidad</h2>
      <MiSensibilidad />
    </section>
  )
}
