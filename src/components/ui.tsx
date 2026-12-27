import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Crosshair, Eye, Shield, Shuffle, Trash2, Wind, X, type LucideIcon } from 'lucide-react'
import type { Perfil, RolJugador } from '../types'
import { agenteDeAvatar, tarjetaDeAvatar } from '../lib/avatar'
import { sonarUi } from '../lib/sonidoUi'
import { useStore } from '../lib/store'
import { claveValorant, urlTarjetaValorant, useValorantMedia } from '../lib/valorantApi'

export const ICONO_ROL: Record<RolJugador, LucideIcon> = {
  Duelista: Crosshair,
  Iniciador: Eye,
  Controlador: Wind,
  Centinela: Shield,
  Flex: Shuffle,
}

/** Icono oficial de Valorant para los 4 roles clásicos y Shuffle para Flex (con fallback a Lucide si no carga). */
export function IconoRol({
  rol,
  size = 15,
  className = '',
  oscuro = false,
}: {
  rol: RolJugador
  size?: number
  className?: string
  /** Pone el icono oficial en oscuro para fondos claros/coloreados. */
  oscuro?: boolean
}) {
  const { roles } = useValorantMedia()
  const [fallo, setFallo] = useState(false)
  const src = rol === 'Flex' ? null : roles?.[rol] ?? null
  useEffect(() => { setFallo(false) }, [src])

  if (src && !fallo) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden
        width={size}
        height={size}
        loading="lazy"
        onError={() => setFallo(true)}
        style={{ width: size, height: size }}
        className={`inline-block shrink-0 object-contain select-none ${oscuro ? 'brightness-0 opacity-85' : 'opacity-80'} ${className}`}
      />
    )
  }
  const I = ICONO_ROL[rol]
  return <I size={size} className={`shrink-0 ${className}`} aria-hidden />
}

export function Rolito({ rol }: { rol: RolJugador }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <IconoRol rol={rol} size={14} className="text-gris" />
      {rol}
    </span>
  )
}

export function Cabecera({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-linea/60 pb-5">
      <div className="min-w-0">
        <h1 className="hero-titulo text-4xl sm:text-5xl">{titulo}</h1>
        {texto && <p className="mt-1.5 max-w-[65ch] text-sm text-gris sm:text-[15px]">{texto}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  )
}

export function Modal({ titulo, cerrar, grande, children }: { titulo: string; cerrar: () => void; grande?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current!
    if (!d.open) {
      d.showModal()
      sonarUi('abrir')
    }
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); cerrar() }}
      onMouseDown={(e) => { if (e.target === ref.current) cerrar() }}
      className={`max-h-[92dvh] ${grande ? 'w-[min(56rem,calc(100vw-1.5rem))]' : 'w-[min(40rem,calc(100vw-1.5rem))]'} overflow-y-auto border border-linea bg-carta p-5 text-hueso shadow-2xl backdrop:bg-fondo/80 sm:p-7`}
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <h2 id={id} className="text-3xl">{titulo}</h2>
        <button type="button" className="btn-icono -mr-2 -mt-2" onClick={cerrar} aria-label="Cerrar"><X size={20} /></button>
      </div>
      {children}
    </dialog>
  )
}

/** Formulario dentro de un modal: evita el doble envío y solo se cierra si se ha guardado. */
export function Formulario({ guardar, cerrar, boton, children }: {
  guardar: () => Promise<boolean>; cerrar: () => void; boton: string; children: ReactNode
}) {
  const [ocupado, setOcupado] = useState(false)
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault()
        if (ocupado) return
        setOcupado(true)
        const ok = await guardar()
        setOcupado(false)
        if (ok) cerrar()
      }}
    >
      {children}
      <div className="mt-2 flex justify-end gap-2">
        <button type="button" className="btn-gris" onClick={cerrar}>Cancelar</button>
        <button className="btn-rojo" disabled={ocupado}>{boton}</button>
      </div>
    </form>
  )
}

export function Campo({ nombre, ayuda, children }: { nombre: string; ayuda?: string; children: ReactNode }) {
  return (
    <label className="grid content-start gap-1.5 text-sm font-medium">
      {nombre}
      {children}
      {ayuda && <span className="font-normal text-gris">{ayuda}</span>}
    </label>
  )
}

export function Elegir<T extends string>({ valor, opciones, cambiar, vacio, ...resto }: {
  valor: T | ''; opciones: readonly (T | { v: T; t: string })[]; cambiar: (v: T) => void; vacio?: string; 'aria-label'?: string; required?: boolean
}) {
  return (
    <select className="campo" value={valor} onChange={(e) => cambiar(e.target.value as T)} {...resto}>
      {vacio !== undefined && <option value="">{vacio}</option>}
      {opciones.map((o) => {
        const { v, t } = typeof o === 'string' ? { v: o, t: o as string } : o
        return <option key={v} value={v}>{t}</option>
      })}
    </select>
  )
}

export function Pestanas<T extends string>({ valor, opciones, cambiar, nombre }: {
  valor: T; opciones: readonly (T | { v: T; t: string })[]; cambiar: (v: T) => void; nombre: string
}) {
  const caja = useRef<HTMLDivElement>(null)
  const [indicador, setIndicador] = useState<{ left: number; width: number; animar: boolean } | null>(null)

  useLayoutEffect(() => {
    const cont = caja.current
    if (!cont) return

    const medir = (animar: boolean) => {
      const elegida = cont.querySelector<HTMLElement>('[aria-pressed="true"]')
      if (!elegida) return
      // Medición subpíxel exacta respecto al borde interior (inmune al escalado DPI 125%/150% de Windows).
      const contRect = cont.getBoundingClientRect()
      const btnRect = elegida.getBoundingClientRect()
      const nextLeft = btnRect.left - contRect.left + cont.scrollLeft - cont.clientLeft
      const nextWidth = btnRect.width
      if (nextWidth <= 0) return
      setIndicador((prev) =>
        prev && Math.abs(prev.left - nextLeft) < 0.25 && Math.abs(prev.width - nextWidth) < 0.25
          ? prev
          : { left: nextLeft, width: nextWidth, animar: animar && prev !== null },
      )
      if (cont.scrollWidth > cont.clientWidth) {
        cont.scrollTo({ left: Math.max(0, nextLeft - 40), behavior: 'smooth' })
      }
    }

    medir(true)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => medir(false)) : null
    if (ro) {
      ro.observe(cont)
      const elegida = cont.querySelector<HTMLElement>('[aria-pressed="true"]')
      if (elegida) ro.observe(elegida)
    }
    let cancelado = false
    void document.fonts?.ready.then(() => {
      if (!cancelado) medir(false)
    })
    return () => {
      cancelado = true
      ro?.disconnect()
    }
  }, [valor, opciones.length])

  return (
    <div
      ref={caja}
      role="group"
      aria-label={nombre}
      className="relative flex w-fit max-w-full overflow-x-auto border border-linea/50 bg-carta p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {indicador && (
        <span
          aria-hidden
          style={{
            width: `${indicador.width}px`,
            transform: `translate3d(${indicador.left}px, 0, 0)`,
            contain: 'layout style paint',
          }}
          className={`pointer-events-none absolute top-1 bottom-1 left-0 bg-hueso will-change-transform ${
            indicador.animar ? 'transition-[transform,width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]' : ''
          }`}
        />
      )}
      {opciones.map((o) => {
        const { v, t } = typeof o === 'string' ? { v: o, t: o as string } : o
        const activo = v === valor
        return (
          <button
            key={v}
            type="button"
            aria-pressed={activo}
            onClick={() => cambiar(v)}
            className={`relative z-10 min-h-9 px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
              activo ? 'text-fondo' : 'text-gris hover:text-hueso'
            }`}
          >
            {t}
          </button>
        )
      })}
    </div>
  )
}

export function Interruptor({ activo, cambiar, children }: { activo: boolean; cambiar: (v: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={activo} onClick={() => cambiar(!activo)}
      className="inline-flex min-h-10 items-center gap-2.5 text-left text-sm font-medium">
      <span className={`relative h-6 w-11 shrink-0 transition-colors duration-150 ${activo ? 'bg-verde' : 'bg-linea'}`}>
        <span className={`absolute top-1 left-1 size-4 bg-fondo transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${activo ? 'translate-x-5' : ''}`} />
      </span>
      {children}
    </button>
  )
}

/** Borrar en dos toques, sin ventanas emergentes. */
export function Borrar({ que, alBorrar }: { que: string; alBorrar: () => unknown }) {
  const [seguro, setSeguro] = useState(false)
  useEffect(() => {
    if (!seguro) return
    const t = setTimeout(() => setSeguro(false), 4000)
    return () => clearTimeout(t)
  }, [seguro])
  return seguro ? (
    <button type="button" className="btn min-h-10 bg-derrota px-3 text-hueso hover:bg-derrota/90" onClick={() => alBorrar()}>¿Borrar?</button>
  ) : (
    <button type="button" className="btn-icono" aria-label={`Borrar ${que}`} title={`Borrar ${que}`} onClick={() => setSeguro(true)}>
      <Trash2 size={17} />
    </button>
  )
}

export function Vacio({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-4 border border-dashed border-linea p-6 text-gris">
      <p className="max-w-[60ch]">{children}</p>
      {accion}
    </div>
  )
}

export function Avatar({ perfil, grande, className = '' }: { perfil: Perfil | undefined; grande?: boolean; className?: string }) {
  const { agentes } = useValorantMedia()
  const [fallo, setFallo] = useState(false)
  const avatar = perfil?.avatar ?? null
  useEffect(() => { setFallo(false) }, [avatar])

  const nombreAgente = agenteDeAvatar(avatar)
  const uuidTarjeta = tarjetaDeAvatar(avatar)
  const src = nombreAgente
    ? agentes[claveValorant(nombreAgente)]?.icono ?? null
    : uuidTarjeta
      ? urlTarjetaValorant(uuidTarjeta, 'small')
      : avatar

  return (
    <span
      aria-hidden
      className={`${src && !fallo ? '' : 'corte '}inline-grid shrink-0 place-items-center overflow-hidden bg-alza font-titulo leading-none font-semibold ${grande ? 'size-14 text-3xl' : 'size-9 text-xl'} ${className}`}
    >
      {src && !fallo ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFallo(true)}
          className="size-full object-cover"
        />
      ) : (
        <span className="pt-1">{perfil?.nombre.slice(0, 2) ?? '?'}</span>
      )}
    </span>
  )
}

export function ElegirJugadores({ valor, cambiar }: { valor: string[]; cambiar: (v: string[]) => void }) {
  const { db } = useStore()
  return (
    <div className="flex flex-wrap gap-1.5">
      {db.perfiles.map((p) => {
        const si = valor.includes(p.id)
        return (
          <button key={p.id} type="button" aria-pressed={si}
            onClick={() => cambiar(si ? valor.filter((x) => x !== p.id) : [...valor, p.id])}
            className={`min-h-9 px-3 text-sm font-medium transition-colors ${si ? 'bg-hueso text-fondo' : 'bg-alza text-hueso hover:bg-linea'}`}>
            {p.nombre}
          </button>
        )
      })}
    </div>
  )
}

export function Avisos() {
  const { avisos } = useStore()
  // Como "popover" para que se vea también por encima de los modales.
  const ref = useRef<HTMLDivElement>(null)
  const ultimoId = useRef<number | null>(null)
  useEffect(() => {
    const ultimo = avisos[avisos.length - 1]
    if (ultimo && ultimo.id !== ultimoId.current) {
      ultimoId.current = ultimo.id
      sonarUi(ultimo.malo ? 'error' : 'exito')
    }
    const d = ref.current
    if (!d?.showPopover) return
    if (d.matches(':popover-open')) d.hidePopover()
    if (avisos.length) d.showPopover()
  }, [avisos])
  return (
    <div ref={ref} popover="manual" role="status" aria-live="polite"
      className="fixed inset-auto right-4 bottom-20 left-4 m-0 bg-transparent p-0 text-hueso sm:left-auto sm:w-96 lg:bottom-4">
      <div className="grid gap-2">
        {avisos.map((a) => (
          <p key={a.id} className="aviso-entrar flex items-center gap-2.5 border border-linea bg-alza px-4 py-3 text-sm shadow-xl">
            <span className={`size-2 shrink-0 rounded-full ${a.malo ? 'bg-derrota' : 'bg-verde'}`} aria-hidden />
            <span>{a.texto}</span>
          </p>
        ))}
      </div>
    </div>
  )
}

export const cuentaNombres = (ids: string[], perfiles: Perfil[]) =>
  ids.map((id) => perfiles.find((p) => p.id === id)?.nombre).filter(Boolean).join(', ')
