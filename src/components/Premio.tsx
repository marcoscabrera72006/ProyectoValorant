import type { ReactNode } from 'react'
import { Quote } from 'lucide-react'
import { PREMIOS, type ClavePremio, type Premio } from '../data/premios'

/** Rodea la vitrina con el marco que lleve puesto el jugador. El dibujo está en index.css. */
export function MarcoVitrina({ marco, children }: { marco?: ClavePremio; children: ReactNode }) {
  return marco ? <div className={`marco ${marco}`}>{children}</div> : children
}

export function TituloPremio({ clave }: { clave: ClavePremio }) {
  const { nombre, tono, icono: Icono }: Premio = PREMIOS[clave]
  return (
    <p className={`flex items-center gap-2 font-titulo text-3xl leading-none font-semibold ${tono}`}>
      <Icono size={22} className="-mt-1 shrink-0" aria-hidden /><span className="sr-only">Título: </span>{nombre}
    </p>
  )
}

export function InsigniaPremio({ clave }: { clave: ClavePremio }) {
  const { nombre, como, tono, icono: Icono }: Premio = PREMIOS[clave]
  return (
    <span className={`inline-flex items-center gap-1.5 bg-current/12 px-2 py-0.5 text-[13px] font-semibold ${tono}`} title={como}>
      <Icono size={15} aria-hidden /><span className="sr-only">Insignia: </span>{nombre}
    </span>
  )
}

/** Miniatura de un premio, para las listas. */
export function MuestraPremio({ clave, apagada }: { clave: ClavePremio; apagada?: boolean }) {
  const { tipo, tono, icono: Icono }: Premio = PREMIOS[clave]
  const Dibujo = tipo === 'titulo' ? Quote : Icono
  const relleno = tipo === 'insignia' ? 'bg-current' : 'bg-fondo'
  return (
    <span aria-hidden className={`block size-12 shrink-0 ${tipo === 'marco' ? `marco marco-mini ${clave}` : ''} ${apagada ? 'opacity-45' : ''}`}>
      <span className={`grid size-full place-items-center ${relleno} ${tono} ${tipo === 'insignia' ? 'corte' : ''}`}>
        {tipo !== 'marco' && <Dibujo size={24} className={tipo === 'insignia' ? 'text-fondo' : ''} />}
      </span>
    </span>
  )
}
