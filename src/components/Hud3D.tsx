import type { ReactNode } from 'react'
import { Crosshair, Heart, Route, ShieldCheck, Swords } from 'lucide-react'
import { ARMAS, DISPAROS_GRAFICA } from '../data/entreno3d'
import type { ClearingRoute } from '../data/maps3d/types'
import type { Ajustes3D } from '../lib/ajustes3d'
import type { Barra, Hud3D as DatosHud } from '../lib/partida3d'
import { DEFUSE_SEGUNDOS } from '../lib/spike'
import { mmss } from '../lib/util'

const TECLA = 'inline-grid min-w-6 place-items-center border border-linea bg-fondo/80 px-1.5 text-xs font-semibold'
export const Tecla = ({ children }: { children: ReactNode }) => <kbd className={`${TECLA} font-sans`}>{children}</kbd>

/** Los últimos disparos, de izquierda a derecha: azul es error por moverse y naranja, por la ráfaga. Sin barra, bala limpia. */
export function GraficaError({ barras }: { barras: Barra[] }) {
  const huecos = Array.from({ length: DISPAROS_GRAFICA }, (_, i) => barras[barras.length - DISPAROS_GRAFICA + i])
  const conAzul = barras.filter((b) => b.movimiento > 0).length
  return (
    <figure className="w-56 border border-linea/50 bg-fondo/75 p-3" data-grafica-error>
      <figcaption className="flex items-baseline justify-between text-xs text-gris">
        <span className="font-semibold text-hueso">Error de disparo</span>
        {barras.length > 0 && <span>{barras.length - conAzul} de {barras.length} limpios</span>}
      </figcaption>
      <div className="mt-2 flex h-24 items-end gap-0.5 border-b border-linea" aria-hidden>
        {huecos.map((b, i) => (
          <span key={b?.id ?? `v${i}`} className="flex h-full flex-1 flex-col justify-end">
            {b && (b.movimiento > 0 || b.recoil > 0 ? (
              <>
                {/* Cada error llena como mucho media altura: así caben los dos, uno encima del otro. */}
                <span className="bg-error-recoil" style={{ height: `${b.recoil * 50}%` }} />
                <span className="bg-error-movimiento" style={{ height: `${b.movimiento * 50}%` }} />
              </>
            ) : <span className="h-0.5 bg-gris" />)}
          </span>
        ))}
      </div>
      <p className="mt-2 flex gap-3 text-[11px] text-gris">
        <span className="flex items-center gap-1"><i className="size-2 bg-error-movimiento" />Movimiento</span>
        <span className="flex items-center gap-1"><i className="size-2 bg-error-recoil" />Ráfaga</span>
      </p>
    </figure>
  )
}

const RADIO = 52
const VUELTA = 2 * Math.PI * RADIO
/** El círculo de 7 s, con la muesca fija de la mitad. */
function AroDefuse({ progreso, mitad }: { progreso: number; mitad: boolean }) {
  return (
    <div className="absolute top-[62%] left-1/2 grid -translate-x-1/2 justify-items-center gap-1" data-defuse>
      <div className="relative size-32">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
          <circle cx="60" cy="60" r={RADIO} className="fill-fondo/70 stroke-linea" strokeWidth="8" />
          <circle cx="60" cy="60" r={RADIO} className={`fill-none ${mitad ? 'stroke-error-movimiento' : 'stroke-hueso'}`} strokeWidth="8"
            strokeDasharray={VUELTA} strokeDashoffset={VUELTA * (1 - progreso / DEFUSE_SEGUNDOS)} />
          {/* El 50 %: justo enfrente de donde empieza. */}
          <line x1="2" y1="60" x2="15" y2="60" className="stroke-white" strokeWidth="4" />
        </svg>
        <span className="absolute inset-0 grid place-items-center font-titulo text-3xl font-semibold tabular-nums">{(DEFUSE_SEGUNDOS - progreso).toFixed(1).replace('.', ',')}</span>
        {mitad && <span key="destello" className="destello-mitad pointer-events-none absolute inset-0 rounded-full bg-error-movimiento" aria-hidden />}
      </div>
      {mitad && <span className="bg-error-movimiento px-3 pt-0.5 font-titulo text-xl leading-tight font-bold text-fondo">MITAD</span>}
    </div>
  )
}

/** Todo lo que va encima del campo mientras se juega. No recibe clics. */
export function Hud3D({ titulo, ajustes, hud, barras, ruta }: {
  titulo: string; ajustes: Ajustes3D; hud: DatosHud; barras: Barra[]; ruta: ClearingRoute | undefined
}) {
  const arma = ARMAS[hud.arma]
  const { spike, golpe } = hud
  const hechos = new Set(hud.pasos.split(',').filter(Boolean).map(Number))
  const urgente = spike && spike.segundos <= 10
  return (
    <div className="pointer-events-none absolute inset-0 select-none" data-hud>
      {hud.herida > 0 && <span key={hud.herida} className="golpe-recibido absolute inset-0" aria-hidden />}

      <div className="absolute top-4 left-1/2 grid -translate-x-1/2 justify-items-center">
        <p className={`min-w-28 bg-fondo/75 px-4 pt-2 pb-1 text-center font-titulo text-5xl leading-none font-bold tabular-nums ${urgente ? 'text-rojo' : ''}`} data-reloj>
          {spike ? mmss(spike.segundos) : mmss(hud.segundos)}
        </p>
        <p className="bg-fondo/75 px-3 pb-1.5 text-xs text-gris">{spike ? 'Spike plantada' : titulo}</p>
      </div>

      <div className="absolute top-4 left-4 grid max-w-72 gap-2 text-sm">
        <p className="flex w-fit items-center gap-2 bg-fondo/75 px-3 py-1.5" data-bots>
          <Crosshair size={15} className="text-rojo" aria-hidden /><b className="tabular-nums">{hud.bots}</b> de {hud.total} bots
          <span className="ml-1 flex items-center gap-1 text-gris">{ajustes.combate ? <><Swords size={14} aria-hidden />Combate</> : <><ShieldCheck size={14} aria-hidden />Chill</>}</span>
        </p>
        {ruta && ajustes.guia && (
          <ol className="grid w-fit gap-0.5 bg-fondo/75 px-3 py-2">
            {ruta.steps.map((s) => (
              <li key={s.order} className={hechos.has(s.order) ? 'text-verde line-through opacity-70' : ''}>{s.label}</li>
            ))}
          </ol>
        )}
        <p className="flex w-fit items-center gap-1.5 bg-fondo/75 px-3 py-1.5 text-xs text-gris"><Route size={14} aria-hidden /><Tecla>G</Tecla> {ruta ? (ajustes.guia ? 'oculta la guía' : 'enseña la guía') : 'sin guía aquí'}</p>
      </div>

      {ajustes.graficaError && <div className="absolute top-1/2 right-4 -translate-y-1/2"><GraficaError barras={barras} /></div>}

      {golpe && (
        <p key={golpe.id} className={`golpe-dado absolute top-[56%] left-1/2 bg-fondo/70 px-2 text-sm font-semibold whitespace-nowrap ${golpe.zona === 'cabeza' ? 'text-rojo' : 'text-hueso'}`}>
          {golpe.zona === 'cabeza' ? 'Cabeza' : 'Cuerpo'} −{golpe.dano}{golpe.baja && golpe.callout ? `, ${golpe.callout} limpio` : ''}
        </p>
      )}
      {spike && (spike.desactivando || (spike.mitad && spike.cerca)
        ? <AroDefuse progreso={spike.progreso} mitad={spike.mitad} />
        : spike.cerca && <p className="absolute top-[64%] left-1/2 flex -translate-x-1/2 items-center gap-2 bg-fondo/80 px-4 py-2 text-sm">Mantén <Tecla>4</Tecla> para desactivar</p>)}

      <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-end gap-8">
        {ajustes.combate && (
          <p className="flex items-center gap-2 bg-fondo/75 px-4 pt-2 pb-1 font-titulo text-4xl leading-none font-bold tabular-nums" data-vida>
            <Heart size={20} className={hud.vida <= 40 ? 'text-rojo' : 'text-gris'} aria-label="Vida" />{hud.vida}
          </p>
        )}
        <div className="bg-fondo/75 px-4 pt-2 pb-1.5" data-balas>
          <p className="font-titulo text-4xl leading-none font-bold tabular-nums">
            {hud.recargando ? <span className="text-2xl text-ambar">Recargando…</span> : <><span className={hud.balas <= 5 ? 'text-rojo' : ''}>{hud.balas}</span><span className="text-xl text-gris"> / {arma.cargador}</span></>}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gris">
            <Tecla>{arma.tecla}</Tecla>{arma.id}
            {hud.postura !== 'normal' && (
              <span className="ml-1 border border-linea/70 bg-alza/70 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-oro-brillo uppercase">
                {hud.postura === 'agachado' ? 'Agachado' : hud.postura === 'sigilo' ? 'Sigilo' : 'En el aire'}
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
  )
}
