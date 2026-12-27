import { useState, type ReactNode } from 'react'
import { claveValorant, useValorantMedia } from '../lib/valorantApi'

type TamanoAgente = 'xs' | 'sm' | 'md' | 'lg'

const CLASES_AGENTE: Record<TamanoAgente, string> = {
  xs: 'size-5',
  sm: 'size-7',
  md: 'size-11',
  lg: 'size-14',
}

/**
 * Retrato cuadrado del agente cargado desde valorant-api.com.
 * Si no existe en la API (agente nuevo o sin conexión), no renderiza nada roto.
 */
export function FotoAgente({
  nombre,
  tamano = 'sm',
  className = '',
}: {
  nombre: string | null | undefined
  tamano?: TamanoAgente
  className?: string
}) {
  const { agentes } = useValorantMedia()
  const [urlFallida, setUrlFallida] = useState('')

  if (!nombre) return null
  const media = agentes[claveValorant(nombre)]
  if (!media?.icono || urlFallida === media.icono) return null

  return (
    <img
      src={media.icono}
      alt=""
      aria-hidden
      loading="lazy"
      decoding="async"
      onError={() => setUrlFallida(media.icono)}
      className={`${CLASES_AGENTE[tamano]} shrink-0 border border-linea/70 bg-fondo object-cover select-none ${className}`}
    />
  )
}

/**
 * Banner fotográfico superior para tarjetas de mapa.
 * Muestra el splash nítido con degradado inferior hacia `bg-carta` para que el título
 * y la nota se lean con total contraste.
 */
export function BannerMapa({
  nombre,
  children,
}: {
  nombre: string
  children: ReactNode
}) {
  const { mapas } = useValorantMedia()
  const [urlFallida, setUrlFallida] = useState('')

  const media = mapas[claveValorant(nombre)]
  const src = media?.splash && urlFallida !== media.splash ? media.splash : null

  return (
    <div className="relative flex min-h-32 items-end overflow-hidden bg-alza px-5 pt-10 pb-3">
      {src && (
        <>
          <img
            src={src}
            alt=""
            aria-hidden
            loading="lazy"
            decoding="async"
            onError={() => setUrlFallida(src)}
            className="pointer-events-none absolute inset-0 size-full object-cover object-center opacity-85 transition-opacity duration-200 group-hover:opacity-100 select-none"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-carta via-carta/50 to-fondo/10"
          />
        </>
      )}
      <div className="relative flex w-full items-end justify-between gap-3">{children}</div>
    </div>
  )
}

/**
 * Capa de fondo táctica con el splash del mapa y degradado oscuro hacia `bg-carta`
 * para cabeceras y tarjetas destacadas.
 */
export function FondoMapa({
  nombre,
  intenso = false,
  fila = false,
}: {
  nombre: string | null | undefined
  intenso?: boolean
  /** Variante horizontal para filas de historial: más claridad en el mapa y sin zoom al pasar el ratón. */
  fila?: boolean
}) {
  const { mapas } = useValorantMedia()
  const [urlFallida, setUrlFallida] = useState('')

  if (!nombre) return null
  const media = mapas[claveValorant(nombre)]
  const src = fila ? (media?.tira ?? media?.splash) : media?.splash
  if (!src || urlFallida === src) return null

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden>
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setUrlFallida(src)}
        className={
          fila
            ? 'size-full object-cover object-center opacity-60 transition-opacity duration-200 group-hover:opacity-75'
            : `size-full object-cover object-center transition-transform duration-500 group-hover:scale-105 ${
                intenso ? 'opacity-55 saturate-[.95]' : 'opacity-35 saturate-[.85]'
              }`
        }
      />
      <div
        className={
          fila
            ? 'absolute inset-0 bg-gradient-to-r from-carta/95 via-carta/60 to-carta/25'
            : intenso
              ? 'absolute inset-0 bg-gradient-to-r from-carta via-carta/75 to-carta/25'
              : 'absolute inset-0 bg-gradient-to-t from-carta via-carta/75 to-fondo/25'
        }
      />
    </div>
  )
}

/**
 * Ilustración grande del agente para la vitrina del perfil, con su rótulo detrás. Si falta o falla,
 * se queda `alternativa`. Las medidas van con los archivos de la API: figura centrada en un lienzo de
 * 2048×1860 con margen alrededor, así que se amplía y se recorta por debajo.
 */
export function ArteAgente({ nombre, alternativa }: { nombre: string; alternativa: ReactNode }) {
  const { agentes } = useValorantMedia()
  const [urlsFallidas, setUrlsFallidas] = useState<readonly string[]>([])
  const falla = (url: string) => setUrlsFallidas((u) => [...u, url])

  const media = agentes[claveValorant(nombre)]
  const fondo = media?.fondo && !urlsFallidas.includes(media.fondo) ? media.fondo : null
  const completo = media?.completo && !urlsFallidas.includes(media.completo) ? media.completo : null
  if (!completo) return alternativa

  return (
    <>
      {fondo && (
        <img src={fondo} alt="" aria-hidden decoding="async" onError={() => falla(fondo)}
          className="absolute -top-[20%] left-1/2 h-[140%] w-auto max-w-none -translate-x-1/2 opacity-20 select-none" />
      )}
      <img src={completo} alt="" aria-hidden decoding="async" onError={() => falla(completo)}
        className="absolute -top-[5%] left-1/2 h-[150%] w-auto max-w-none -translate-x-1/2 select-none" />
    </>
  )
}
