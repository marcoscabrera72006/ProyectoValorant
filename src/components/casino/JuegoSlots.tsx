import {
  useEffect,
  useRef,
  useState } from 'react'
import { Crown,
  Flame,
  Pause,
  Repeat,
  Play,
  Trophy,
  Zap,
} from 'lucide-react'
import { sonidoMoneda, sonidoRareza, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import {
  LINEAS_PAGO,
  MULTIPLICADOR_INICIAL_BONO,
  SIMBOLOS_SLOT,
  celdasDeLinea,
  describirConexiones,
  evaluarTablero,
  siguienteMultiplicadorBono,
  sortearSimbolo,
  sortearTablero,
  tiradasGratis,
  type GrupoGanador,
  type LineaGanadora,
  type SimboloSlot,
} from '../../lib/slots'
import { claveValorant, useValorantMedia } from '../../lib/valorantApi'
import { Logo } from '../Logo'

const ALTO_CELDA = 96 // px por casilla (3 filas = 288px exactos por rodillo)

/** Color de cada símbolo: el fondo de su casilla y el trazo que une a los que conectan. */
const ESTILO_SIMBOLO: Record<string, { celda: string; trazo: string }> = {
  sova: { celda: 'border-sky-400/35 from-sky-950/45 to-fondo', trazo: 'stroke-sky-400' },
  omen: { celda: 'border-indigo-400/35 from-indigo-950/45 to-fondo', trazo: 'stroke-indigo-400' },
  cypher: { celda: 'border-amber-200/35 from-stone-900/70 to-fondo', trazo: 'stroke-amber-200' },
  sage: { celda: 'border-emerald-300/40 from-emerald-950/50 to-fondo', trazo: 'stroke-emerald-300' },
  chamber: { celda: 'border-oro/50 from-amber-950/50 to-fondo', trazo: 'stroke-oro' },
  raze: { celda: 'border-orange-400/45 from-orange-950/50 to-fondo', trazo: 'stroke-orange-400' },
  reyna: { celda: 'border-fuchsia-400/45 from-fuchsia-950/45 to-fondo', trazo: 'stroke-fuchsia-400' },
  jett: { celda: 'border-cyan-300/55 from-cyan-950/50 to-fondo', trazo: 'stroke-cyan-300' },
  wild: { celda: 'border-oro-brillo/80 from-fuchsia-950/65 via-amber-950/50 to-fondo', trazo: 'stroke-oro-brillo' },
  scatter: { celda: 'border-oro-brillo from-oro/30 via-amber-950/65 to-fondo', trazo: 'stroke-oro-brillo' },
}

const centroCelda = (col: number, fila: number) => `${col * 100 + 50},${fila * ALTO_CELDA + ALTO_CELDA / 2}`

const formatoPagos = (pagos: readonly number[]) => pagos.map((p) => p.toLocaleString('es-ES')).join(' · ')

function CeldaSimbolo({
  simbolo,
  ganadora,
  atenuada,
  iconoAgente,
}: {
  simbolo: SimboloSlot
  ganadora: boolean
  atenuada: boolean
  iconoAgente?: string | null
}) {
  return (
    <div style={{ height: `${ALTO_CELDA}px` }} className="p-1">
      <div
        className={`relative flex size-full flex-col items-center justify-center overflow-hidden rounded-sm border bg-gradient-to-b transition-colors duration-200 select-none ${
          ganadora
            ? 'slot-ganadora z-10 border-oro-brillo bg-gradient-to-b from-oro/35 via-oro/15 to-fondo'
            : ESTILO_SIMBOLO[simbolo.id].celda
        } ${atenuada ? 'opacity-40 saturate-50' : ''}`}
      >
        {/* Brillo superior de vitrina */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />

        {simbolo.esScatter ? (
          <div className="relative flex flex-col items-center gap-0.5">
            <div className="rounded-full bg-oro/15 p-1">
              <Logo alto={44} />
            </div>
            <span className="rounded-xs bg-oro-brillo px-1.5 py-px text-[8px] font-black text-fondo shadow">
              SCATTER
            </span>
          </div>
        ) : simbolo.esWild ? (
          <div className="flex flex-col items-center gap-1 text-oro-brillo">
            <div className="grid size-11 place-items-center rounded-full border border-oro-brillo/60 bg-oro/20">
              <Crown size={26} aria-hidden />
            </div>
            <span className="rounded-xs border border-oro-brillo/60 bg-fondo/90 px-2 py-px text-[9px] font-black text-oro-brillo">
              WILD
            </span>
          </div>
        ) : iconoAgente ? (
          <div className="relative flex flex-col items-center">
            <img
              src={iconoAgente}
              alt={simbolo.nombre}
              draggable={false}
              className="size-14 rounded-xs border border-white/15 bg-fondo/90 object-cover shadow-[0_6px_14px_rgba(0,0,0,0.6)] sm:size-15"
            />
            <span className="mt-0.5 text-[9px] font-bold text-hueso/85">
              {simbolo.nombre}
            </span>
          </div>
        ) : (
          <span className="font-titulo text-lg font-bold text-hueso">{simbolo.nombre}</span>
        )}
      </div>
    </div>
  )
}

interface EstadoRodillo {
  tira: SimboloSlot[]
  desplazado: boolean
  duracionMs: number
  clavado: boolean
  anticipacion: boolean
}

export function JuegoSlots({
  saldo,
  onResultado,
}: {
  saldo: number
  onResultado: (apuesta: number, premio: number) => void
}) {
  const { agentes } = useValorantMedia()
  const [apuesta, setApuesta] = useState(50)
  const [turbo, setTurbo] = useState(false)
  const [autoRestantes, setAutoRestantes] = useState<number>(0) // 0 = apagado, -1 = infinito, >0 = tiradas restantes
  const [matriz, setMatriz] = useState<SimboloSlot[][]>(() => sortearTablero())
  const [rodillos, setRodillos] = useState<EstadoRodillo[] | null>(null)
  const [tiradaId, setTiradaId] = useState(0)
  const [celdasGan, setCeldasGan] = useState<Set<string>>(new Set())
  const [trazosGan, setTrazosGan] = useState<LineaGanadora[]>([])
  const [gruposGan, setGruposGan] = useState<GrupoGanador[]>([])
  const [ultimoPremio, setUltimoPremio] = useState(0)
  const [premioAnimado, setPremioAnimado] = useState(0)
  const [bonoRestantes, setBonoRestantes] = useState(0)
  const [bonoMult, setBonoMult] = useState(MULTIPLICADOR_INICIAL_BONO)
  const [bonoApuesta, setBonoApuesta] = useState(0)
  const [bonoAcumulado, setBonoAcumulado] = useState(0)
  const [mensaje, setMensaje] = useState('4 iguales donde sea o 3 seguidos conectan · 3+ LINCES activan el Bono de Tiradas Gratis.')

  const timersRef = useRef<number[]>([])
  const rafRef = useRef<number | null>(null)

  const limpiarTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id)
    timersRef.current = []
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }

  useEffect(() => limpiarTimers, [])

  // Animación count-up del premio ganado
  useEffect(() => {
    if (ultimoPremio <= 0) {
      setPremioAnimado(0)
      return
    }
    const inicio = performance.now()
    const dur = Math.min(900, 320 + ultimoPremio * 0.15)
    let frame = 0
    const tick = (ahora: number) => {
      const t = Math.min(1, (ahora - inicio) / dur)
      const ease = 1 - Math.pow(1 - t, 3)
      setPremioAnimado(Math.round(ultimoPremio * ease))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [ultimoPremio, tiradaId])

  const girando = rodillos !== null && rodillos.some((r) => !r.clavado)
  const enBono = bonoRestantes > 0

  const girar = () => {
    // Las tiradas gratis juegan con la apuesta que activó el bono, aunque te quedaras a cero al hacerla
    const monto = enBono ? bonoApuesta : Math.max(10, Math.min(saldo, Math.floor(apuesta)))
    if (girando || (!enBono && (monto < 10 || monto > saldo))) return

    limpiarTimers()

    const esTiradaBono = bonoRestantes > 0
    const multActual = esTiradaBono ? bonoMult : 1
    const coste = esTiradaBono ? 0 : monto
    if (esTiradaBono) setBonoRestantes((n) => n - 1)

    const finales = sortearTablero()

    // Detecta si en las primeras columnas caen 2+ Scatters para activar tensión ("Scatter Tease") en los siguientes rodillos
    let scattersPrevios = 0
    const anticipacionPorCol = [false, false, false, false, false]
    for (let c = 0; c < 5; c++) {
      if (scattersPrevios >= 2) anticipacionPorCol[c] = true
      for (let f = 0; f < 3; f++) {
        if (finales[c][f].esScatter) scattersPrevios += 1
      }
    }

    const baseMs = turbo ? 520 : 880
    const pasoMs = turbo ? 140 : 270
    let extraTease = 0
    const tiempos = finales.map((_, c) => {
      if (anticipacionPorCol[c] && !turbo) extraTease += 420
      return baseMs + c * pasoMs + extraTease
    })

    // Construimos la tira vertical física: [actuales (3), relleno aleatorio..., finales (3)]
    const nuevosRodillos: EstadoRodillo[] = finales.map((colFinal, c) => {
      const pasosRelleno = (turbo ? 9 : 14) + c * (turbo ? 2 : 4) + (anticipacionPorCol[c] ? 6 : 0)
      const relleno = Array.from({ length: pasosRelleno }, () => sortearSimbolo())
      return {
        tira: [...matriz[c], ...relleno, ...colFinal],
        desplazado: false,
        duracionMs: tiempos[c],
        clavado: false,
        anticipacion: false,
      }
    })

    setCeldasGan(new Set())
    setTrazosGan([])
    setGruposGan([])
    setUltimoPremio(0)
    setTiradaId((n) => n + 1)
    setRodillos(nuevosRodillos)
    sonidoTick()

    // Dispara la transición CSS en el siguiente frame tras pintar las tiras en offset 0
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = requestAnimationFrame(() => {
        setRodillos((prev) =>
          prev
            ? prev.map((r, idx) => ({
                ...r,
                desplazado: true,
                anticipacion: idx === 0 ? false : prev[idx].anticipacion,
              }))
            : null,
        )
      })
    })

    tiempos.forEach((ms, cIdx) => {
      const t = window.setTimeout(() => {
        const tieneScatter = finales[cIdx].some((s) => s.esScatter)
        if (tieneScatter) sonidoMoneda()
        else sonidoTick()

        setMatriz((prev) => prev.map((col, i) => (i === cIdx ? finales[cIdx] : col)))
        setRodillos((prev) =>
          prev
            ? prev.map((r, i) => {
                if (i === cIdx) return { ...r, clavado: true, anticipacion: false }
                if (i === cIdx + 1 && anticipacionPorCol[i]) return { ...r, anticipacion: true }
                return r
              })
            : null,
        )

        if (cIdx === 4) {
          const finT = window.setTimeout(() => {
            setRodillos(null)
            const ev = evaluarTablero(finales, monto, multActual)
            const premio = ev.premio
            const extra = tiradasGratis(ev.scatters)
            setCeldasGan(ev.celdasGanadoras)
            setTrazosGan(ev.lineas)
            setGruposGan([...ev.verticales, ...ev.grupos])
            setUltimoPremio(premio)

            if (esTiradaBono) {
              setBonoAcumulado((a) => a + premio)
              setBonoMult((m) => siguienteMultiplicadorBono(m, ev.lineas.length))
            }

            if (extra > 0) {
              setBonoRestantes((n) => n + extra)
              // Pausa el auto-giro al entrar en el Bono del Lince para disfrutarlo o reanudarlo a voluntad
              if (!esTiradaBono) {
                setAutoRestantes(0)
                setBonoMult(MULTIPLICADOR_INICIAL_BONO)
                setBonoApuesta(monto)
                setBonoAcumulado(premio)
              }
              sonidoRareza('reliquia')
              setMensaje(`BONO DEL LINCE ${ev.scatters} Scatters → +${extra} tiradas GRATIS con multiplicador creciente.`)
            } else if (premio > 0) {
              if (premio >= monto * 8) sonidoRareza('legendaria')
              else if (premio >= monto) sonidoVictoria()
              else sonidoMoneda()
              setMensaje(
                `¡${describirConexiones(ev)}! Cobras +${premio.toLocaleString('es-ES')} MC${
                  esTiradaBono ? ` (Bono x${multActual})` : ''
                }`,
              )
            } else {
              setMensaje(esTiradaBono ? 'Tirada gratis sin premio · el multiplicador se mantiene.' : 'Sin premio en esta tirada.')
            }

            onResultado(coste, premio)
          }, 90)
          timersRef.current.push(finT)
        }
      }, ms)
      timersRef.current.push(t)
    })
  }

  const hayGanancia = !girando && celdasGan.size > 0
  const esGranPremio = !girando && ultimoPremio >= Math.max(10, apuesta) * 6
  const autoActivo = autoRestantes !== 0

  // Ciclo automático seguro entre tiradas cuando el modo AUTO está encendido
  useEffect(() => {
    if (!autoActivo || girando) return
    const monto = Math.max(10, Math.floor(apuesta))
    if (!enBono && (saldo < 10 || monto > saldo)) {
      setAutoRestantes(0)
      return
    }
    const pausaMs = turbo ? 360 : hayGanancia ? 950 : 540
    const id = window.setTimeout(() => {
      if (!enBono && autoRestantes > 0) {
        setAutoRestantes((n) => Math.max(0, n - 1))
      }
      girar()
    }, pausaMs)
    return () => window.clearTimeout(id)
  }, [autoActivo, autoRestantes, girando, saldo, apuesta, enBono, turbo, hayGanancia])

  return (
    <div className="carta grid gap-6 lg:grid-cols-[1fr_300px]">
      {/* Cabina VIP 5×3 con cristal, luces de línea, sombras cilíndricas y haces SVG */}
      <div
        className={`relative grid gap-4 overflow-hidden border-2 p-4 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(246,209,106,0.28)] transition-colors duration-500 ${
          enBono
            ? 'border-oro-brillo bg-[radial-gradient(ellipse_at_top,#3d290a_0%,#151210_55%,#070709_100%)]'
            : 'border-oro/45 bg-[radial-gradient(ellipse_at_top,#211d16_0%,#111115_58%,#08080a_100%)]'
        }`}
      >
        {/* Filo metálico superior */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-oro-brillo to-transparent"
        />

        {/* Marquesina superior de la máquina */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-oro/25 pb-3">
          <div className="flex items-center gap-2.5">
            <Logo alto={28} />
            <div>
              <p className="font-titulo text-2xl leading-none font-bold text-oro-brillo">
                {enBono ? '★ BONO IMPERIAL DEL LINCE ★' : 'LINCE DE ORO · 5×3 VIP'}
              </p>
              <p className="text-[11px] text-gris">
                4 iguales donde sea o 3 seguidos en horizontal o vertical · Bono hasta x10
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {enBono ? (
              <>
                <span className="inline-flex items-center gap-1 border border-oro-brillo bg-oro/25 px-3 py-1 font-bold text-oro-brillo">
                  <Flame size={13} aria-hidden />
                  {bonoRestantes} GRATIS · x{bonoMult}
                </span>
                <span className="border border-verde/60 bg-verde/15 px-2.5 py-1 font-bold text-verde tabular-nums">
                  Acumulado: +{bonoAcumulado.toLocaleString('es-ES')} MC
                </span>
              </>
            ) : (
              <span className="border border-oro/40 bg-fondo/80 px-2.5 py-1 text-[11px] font-bold text-oro-brillo">
                3+ LINCES = 8 TIRADAS GRATIS
              </span>
            )}
          </div>
        </div>

        {/* Ventana del tambor mecánico + indicadores laterales de líneas */}
        <div className="relative grid grid-cols-[18px_1fr_18px] items-center gap-1.5 sm:gap-2">
          {/* Pines izquierdos de las 5 líneas */}
          <div className="hidden sm:flex h-[288px] flex-col justify-around py-3">
            {[LINEAS_PAGO[1], LINEAS_PAGO[3], LINEAS_PAGO[0], LINEAS_PAGO[4], LINEAS_PAGO[2]].map((l) => {
              const activa = trazosGan.some((t) => LINEAS_PAGO[t.indice].etiqueta === l.etiqueta)
              return (
                <span
                  key={l.etiqueta}
                  style={{ borderColor: l.color, color: activa ? '#09090b' : l.color, backgroundColor: activa ? l.color : 'rgba(9,9,11,0.85)' }}
                  className="grid size-4.5 place-items-center rounded-full border text-[9px] font-black transition-transform"
                >
                  {l.etiqueta}
                </span>
              )
            })}
          </div>

          {/* Marco interior de los 5 rodillos */}
          <div className="relative col-span-3 sm:col-span-1 overflow-hidden rounded-sm border-2 border-oro/55 bg-[#060608] p-1.5 shadow-[inset_0_0_32px_rgba(0,0,0,0.95)]">
            <div className="relative grid grid-cols-5 gap-1.5">
              {[0, 1, 2, 3, 4].map((cIdx) => {
                const r = rodillos?.[cIdx]
                const mostrarTira = r && !r.clavado
                const items = mostrarTira ? r.tira : matriz[cIdx]
                const offsetPx = mostrarTira && r.desplazado ? -((r.tira.length - 3) * ALTO_CELDA) : 0

                return (
                  <div
                    key={`${cIdx}-${mostrarTira ? tiradaId : 'fijo'}`}
                    style={{ height: `${ALTO_CELDA * 3}px` }}
                    className={`relative overflow-hidden rounded-xs border transition-shadow ${
                      r?.anticipacion
                        ? 'border-oro-brillo'
                        : 'border-linea/40 bg-[#0b0b10]'
                    }`}
                  >
                    <div
                      style={{
                        transform: `translate3d(0, ${offsetPx}px, 0)`,
                        transition:
                          mostrarTira && r.desplazado
                            ? `transform ${r.duracionMs}ms cubic-bezier(0.15, 1.06, 0.32, 1)`
                            : 'none',
                        willChange: mostrarTira ? 'transform' : 'auto',
                      }}
                    >
                      {items.map((sim, idx) => {
                        const icono = sim.agente ? agentes[claveValorant(sim.agente)]?.icono : null
                        const esGanadora = !mostrarTira && hayGanancia && celdasGan.has(`${cIdx}-${idx}`)
                        const atenuada = !mostrarTira && hayGanancia && !esGanadora
                        return (
                          <CeldaSimbolo
                            key={idx}
                            simbolo={sim}
                            ganadora={esGanadora}
                            atenuada={atenuada}
                            iconoAgente={icono}
                          />
                        )
                      })}
                    </div>

                    {/* Sombra cilíndrica 3D arriba y abajo del tambor */}
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(4,4,6,0.78) 0%, rgba(4,4,6,0) 17%, rgba(255,255,255,0.03) 50%, rgba(4,4,6,0) 83%, rgba(4,4,6,0.78) 100%)',
                      }}
                    />
                  </div>
                )
              })}

              {/* Haces láser SVG: unen a los agentes que conectan y marcan las líneas ganadoras */}
              {!girando && (gruposGan.length > 0 || trazosGan.length > 0) && (
                <svg
                  viewBox="0 0 500 288"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 z-20 size-full"
                  aria-hidden
                >
                  {gruposGan.map((g, i) => (
                    <polyline
                      key={i}
                      points={g.celdas.map((c) => centroCelda(c.col, c.fila)).join(' ')}
                      fill="none"
                      strokeWidth="4"
                      strokeOpacity="0.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={ESTILO_SIMBOLO[g.simbolo.id].trazo}
                    />
                  ))}
                  {trazosGan.map((trazo) => {
                    const puntos = trazo.filas.map((fila, col) => centroCelda(col, fila)).join(' ')
                    const activas = celdasDeLinea(trazo)
                    const puntosActivos = activas.map((c) => centroCelda(c.col, c.fila)).join(' ')
                    return (
                      <g key={`${trazo.indice}-${trazo.inicio}`}>
                        <polyline
                          points={puntos}
                          fill="none"
                          stroke={trazo.color}
                          strokeOpacity="0.22"
                          strokeWidth="3"
                          strokeDasharray="6 5"
                        />
                        <polyline
                          points={puntosActivos}
                          fill="none"
                          stroke={trazo.color}
                          strokeWidth="5.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="slot-laser"
                          style={{ filter: `drop-shadow(0 0 8px ${trazo.color})` }}
                        />
                        {activas.map(({ col, fila }) => (
                          <circle
                            key={col}
                            cx={col * 100 + 50}
                            cy={fila * ALTO_CELDA + ALTO_CELDA / 2}
                            r="6"
                            fill="#09090b"
                            stroke={trazo.color}
                            strokeWidth="3"
                          />
                        ))}
                      </g>
                    )
                  })}
                </svg>
              )}
            </div>

            {/* Placa flotante de Gran Premio */}
            {esGranPremio && (
              <div className="premio-vip-pop pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center">
                <div className="flex items-center gap-2.5 rounded-sm border-2 border-oro-brillo bg-fondo/95 px-5 py-2">
                  <Trophy size={20} className="text-oro-brillo" aria-hidden />
                  <span className="font-titulo text-2xl font-bold text-oro-brillo">
                    GRAN PREMIO +{premioAnimado.toLocaleString('es-ES')} MC
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Pines derechos de las 5 líneas */}
          <div className="hidden sm:flex h-[288px] flex-col justify-around py-3">
            {[LINEAS_PAGO[1], LINEAS_PAGO[3], LINEAS_PAGO[0], LINEAS_PAGO[4], LINEAS_PAGO[2]].map((l) => {
              const activa = trazosGan.some((t) => LINEAS_PAGO[t.indice].etiqueta === l.etiqueta)
              return (
                <span
                  key={l.etiqueta}
                  style={{ borderColor: l.color, color: activa ? '#09090b' : l.color, backgroundColor: activa ? l.color : 'rgba(9,9,11,0.85)' }}
                  className="grid size-4.5 place-items-center rounded-full border text-[9px] font-black"
                >
                  {l.etiqueta}
                </span>
              )
            })}
          </div>
        </div>

        {/* Barra inferior de estado y visor digital de ganancias */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-oro/20 pt-3">
          <p className="font-titulo text-xl font-bold text-hueso sm:text-2xl">
            {girando ? 'Girando tambores…' : mensaje}
          </p>
          {ultimoPremio > 0 && !girando && (
            <span className="premio-vip-pop border border-verde/60 bg-verde/15 px-3.5 py-1 font-titulo text-2xl font-bold text-verde tabular-nums">
              +{premioAnimado.toLocaleString('es-ES')} MC
            </span>
          )}
        </div>
      </div>

      {/* Panel derecho: Apuesta, Turbo y Tabla de Pagos */}
      <div className="grid content-between gap-4 border border-oro/30 bg-fondo/75 p-5">
        <div className="grid gap-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gris">
              Apuesta total (MC)
            </span>
            <button
              type="button"
              onClick={() => setTurbo((t) => !t)}
              className={`inline-flex items-center gap-1 border px-2.5 py-0.5 text-[11px] font-bold uppercase transition-colors ${
                turbo
                  ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                  : 'border-linea/60 bg-fondo text-gris hover:text-hueso'
              }`}
            >
              <Zap size={12} aria-hidden />
              Turbo {turbo ? 'ON' : 'OFF'}
            </button>
          </div>

          <input
            type="number"
            min={10}
            max={Math.max(10, saldo)}
            value={apuesta}
            disabled={girando || enBono}
            onChange={(e) => setApuesta(Math.max(0, Number(e.target.value)))}
            aria-label="Apuesta por tirada en MC"
            className="campo font-titulo text-2xl font-bold tabular-nums"
          />

          <div className="grid grid-cols-6 gap-1.5">
            {[25, 50, 100, 250].map((v) => (
              <button
                key={v}
                type="button"
                disabled={girando || enBono || autoActivo || saldo < v}
                onClick={() => setApuesta(v)}
                className={`btn-sm border font-bold tabular-nums ${
                  apuesta === v
                    ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                    : 'border-linea/60 bg-alza/60 text-hueso hover:border-oro/40'
                }`}
              >
                {v}
              </button>
            ))}
            <button
              type="button"
              disabled={girando || enBono || autoActivo}
              onClick={() => setApuesta((a) => Math.max(10, Math.floor(a / 2)))}
              className="btn-sm border border-linea/60 bg-fondo text-[11px] font-bold text-gris hover:text-hueso"
            >
              ½
            </button>
            <button
              type="button"
              disabled={girando || enBono || autoActivo || saldo < 20}
              onClick={() => setApuesta((a) => Math.min(saldo, Math.max(10, a * 2)))}
              className="btn-sm border border-linea/60 bg-fondo text-[11px] font-bold text-gris hover:text-hueso"
            >
              2×
            </button>
          </div>

          {/* Selector de Tiradas Automáticas (AUTO) */}
          <div className="grid gap-1.5 rounded-xs border border-oro/25 bg-alza/40 p-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 font-bold text-oro-brillo">
                <Repeat size={12} aria-hidden />
                Auto-Giro
              </span>
              <span className="text-gris tabular-nums">
                {autoRestantes === -1
                  ? 'Continuo (∞)'
                  : autoRestantes > 0
                    ? `${autoRestantes} restantes`
                    : 'Desactivado'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { n: 10, t: '10' },
                { n: 25, t: '25' },
                { n: 50, t: '50' },
                { n: -1, t: '∞' },
              ].map((op) => {
                const seleccionado = autoRestantes === op.n
                return (
                  <button
                    key={op.t}
                    type="button"
                    disabled={!enBono && (apuesta < 10 || apuesta > saldo)}
                    onClick={() => setAutoRestantes((actual) => (actual === op.n ? 0 : op.n))}
                    aria-pressed={seleccionado}
                    className={`btn-sm border text-xs font-bold tabular-nums transition-colors ${
                      seleccionado
                        ? 'border-oro-brillo bg-oro/25 text-oro-brillo'
                        : 'border-linea/60 bg-fondo/80 text-gris hover:border-oro/40 hover:text-hueso'
                    }`}
                  >
                    {op.t}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Tabla de pagos con iconos */}
          <div className="grid gap-1.5 border-t border-oro/20 pt-3 text-xs text-gris">
            <p className="font-semibold text-oro-brillo">Tabla de Pagos (× tu apuesta)</p>
            <table className="w-full">
              <thead>
                <tr className="text-[10px] text-gris">
                  <th className="text-left font-semibold">Agente</th>
                  <th className="pb-1 text-right leading-tight font-semibold">
                    Donde sea
                    <br />4 · 5 · 6+
                  </th>
                  <th className="pb-1 text-right leading-tight font-semibold">
                    En línea
                    <br />3 · 4 · 5
                  </th>
                </tr>
              </thead>
              <tbody>
                {[...SIMBOLOS_SLOT]
                  .filter((s) => !s.esScatter)
                  .reverse()
                  .map((s) => {
                    const icono = s.agente ? agentes[claveValorant(s.agente)]?.icono : null
                    return (
                      <tr key={s.id} className="border-t border-linea/25">
                        <td className="py-1">
                          <span className="flex items-center gap-1.5">
                            {s.esWild ? (
                              <Crown size={14} className="text-oro-brillo" aria-hidden />
                            ) : icono ? (
                              <img src={icono} alt="" className="size-4 rounded-xs object-cover" />
                            ) : null}
                            <span className={s.esWild ? 'font-bold text-oro-brillo' : 'text-hueso/90'}>{s.nombre}</span>
                          </span>
                        </td>
                        <td className="text-right text-[11px] whitespace-nowrap text-verde tabular-nums">
                          {s.esWild ? '–' : formatoPagos(s.pagosGrupo)}
                        </td>
                        <td className="text-right text-[11px] whitespace-nowrap text-oro tabular-nums">
                          {formatoPagos(s.pagosLinea)}
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
            <p className="text-[11px]">
              3 iguales en vertical pagan como 3 en línea. Las horizontales valen empiecen donde empiecen; las líneas 4 y 5 (en V), solo desde la izquierda. El WILD solo cuenta en las líneas. Si conectan varios agentes, cobras todos.
            </p>
            <div className="mt-1 rounded-xs border border-oro/30 bg-oro/10 p-2 text-[11px] text-oro-brillo">
              <b>LINCE SCATTER:</b> 3 o 4+ en cualquier posición activan <b>8 o 12 tiradas GRATIS</b>. El multiplicador sube +1 con cada tirada que haga línea.
            </div>
          </div>
        </div>

        <div className="grid gap-2">
          {autoActivo ? (
            <button
              type="button"
              onClick={() => setAutoRestantes(0)}
              className="btn border-2 border-oro-brillo bg-oro/20 py-3.5 text-base font-bold text-oro-brillo hover:bg-oro/30"
            >
              <Pause size={16} aria-hidden />
              PARAR AUTO {autoRestantes > 0 ? `(${autoRestantes})` : '(∞)'}
            </button>
          ) : (
            <button
              type="button"
              disabled={girando || (!enBono && (apuesta < 10 || apuesta > saldo))}
              onClick={girar}
              className="btn-rojo w-full py-3.5 text-base font-bold"
            >
              <Play size={16} className={girando ? 'animate-spin' : ''} aria-hidden />
              {girando
                ? 'Girando…'
                : enBono
                  ? `TIRADA GRATIS (${bonoRestantes})`
                  : `GIRAR (${Math.min(saldo, Math.max(10, apuesta)).toLocaleString('es-ES')} MC)`}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
