import { useState } from 'react'

/**
 * Logo del equipo. Cuando exista `public/logo.png` se muestra solo, aquí y en la portada.
 * Mientras tanto se ve el icono provisional: una M hecha de dos ángulos.
 */
export function Logo({ alto = 36 }: { alto?: number }) {
  const [hay, setHay] = useState(false)
  return (
    <>
      <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" hidden={!hay} onLoad={() => setHay(true)} onError={() => setHay(false)}
        style={{ height: alto, width: 'auto' }} />
      {!hay && (
        <svg viewBox="0 0 32 26" height={alto * 0.8} aria-hidden className="shrink-0 fill-rojo">
          <path d="M0 0h8l8 12.5 8-12.5h8v26h-7V11.5L16 25 7 11.5V26H0z" />
        </svg>
      )}
    </>
  )
}

export function Marca({ alto }: { alto?: number }) {
  return (
    <span className="inline-flex items-center gap-3">
      <Logo alto={alto} />
      <span className="pt-1 font-titulo text-2xl leading-none font-semibold whitespace-nowrap">ER MELO DE CADIZ</span>
    </span>
  )
}
