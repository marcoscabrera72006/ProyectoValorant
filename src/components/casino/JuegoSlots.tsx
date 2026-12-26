import { useEffect, useRef, useState } from 'react'
import { Crown, Flame, Sparkles } from 'lucide-react'
import { sonidoRareza, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { claveValorant, useValorantMedia } from '../../lib/valorantApi'
import { Logo } from '../Logo'

interface SimboloSlot {
  id: string
  nombre: string
  agente?: string
  peso: number
  pagos: [number, number, number] // 3, 4, 5 en línea
  esWild?: boolean
  esScatter?: boolean
}

const SIMBOLOS_SLOT: readonly SimboloSlot[] = [
  { id: 'sova', nombre: 'Sova', agente: 'Sova', peso: 22, pagos: [0.4, 1.2, 3.5] },
  { id: 'omen', nombre: 'Omen', agente: 'Omen', peso: 20, pagos: [0.5, 1.5, 4.5] },
  { id: 'cypher', nombre: 'Cypher', agente: 'Cypher', peso: 18, pagos: [0.6, 2, 5.5] },
  { id: 'chamber', nombre: 'Chamber', agente: 'Chamber', peso: 14, pagos: [0.8, 2.8, 8] },
  { id: 'reyna', nombre: 'Reyna', agente: 'Reyna', peso: 11, pagos: [1.1, 4, 12] },
  { id: 'jett', nombre: 'Jett', agente: 'Jett', peso: 8, pagos: [1.5, 6, 20] },
  { id: 'wild', nombre: 'WILD', peso: 4, pagos: [2.5, 10, 35], esWild: true },
  { id: 'scatter', nombre: 'LINCE SCATTER', peso: 5, pagos: [0, 0, 0], esScatter: true },
]

const PESO_TOTAL = SIMBOLOS_SLOT.reduce((a, s) => a + s.peso, 0)

// 5 líneas de pago clásicas sobre 5 rodillos × 3 filas (índices de fila 0, 1, 2)
const LINEAS_PAGO: readonly [number, number, number, number, number][] = [
  [1, 1, 1, 1, 1], // Centro
  [0, 0, 0, 0, 0], // Arriba
  [2, 2, 2, 2, 2], // Abajo
  [0, 1, 2, 1, 0], // V
  [2, 1, 0, 1, 2], // Λ
]

function sortearSimbolo(): SimboloSlot {
  let r = Math.random() * PESO_TOTAL
  for (const s of SIMBOLOS_SLOT) {
    r -= s.peso
    if (r <= 0) return s
  }
  return SIMBOLOS_SLOT[0]
}

function evaluarTablero(
  matriz: SimboloSlot[][],
  apuesta: number,
  multiplicadorBono: number,
): {
  premio: number
  celdasGanadoras: Set<string>
  scatters: number
  lineasGanadas: number
} {
  const celdasGanadoras = new Set<string>()
  let premioBase = 0
  let lineasGanadas = 0

  for (const linea of LINEAS_PAGO) {
    const seq = linea.map((fila, col) => matriz[col][fila])
    // Primer símbolo no-wild y no-scatter
    const objetivo = seq.find((s) => !s.esWild && !s.esScatter) ?? (seq[0].esWild ? seq[0] : null)
    if (!objetivo || objetivo.esScatter) continue

    let seguidos = 0
    for (let col = 0; col < 5; col++) {
      const s = seq[col]
      if (s.id === objetivo.id || s.esWild) seguidos += 1
      else break
    }

    if (seguidos >= 3) {
      const mult = objetivo.pagos[seguidos - 3]
      if (mult > 0) {
        premioBase += Math.floor(apuesta * mult)
        lineasGanadas += 1
        for (let col = 0; col < seguidos; col++) {
          celdasGanadoras.add(`${col}-${linea[col]}`)
        }
      }
    }
  }

  let scatters = 0
  for (let col = 0; col < 5; col++) {
    for (let fila = 0; fila < 3; fila++) {
      if (matriz[col][fila].esScatter) {
        scatters += 1
        celdasGanadoras.add(`${col}-${fila}`)
      }
    }
  }

  return {
    premio: Math.floor(premioBase * multiplicadorBono),
    celdasGanadoras: premioBase > 0 || scatters >= 3 ? celdasGanadoras : new Set(),
    scatters,
    lineasGanadas,
  }
}

function CeldaSlot({
  simbolo,
  ganadora,
  girando,
}: {
  simbolo: SimboloSlot
  ganadora: boolean
  girando: boolean
}) {
  const { agentes } = useValorantMedia()
  const icono = simbolo.agente ? agentes[claveValorant(simbolo.agente)]?.icono : null

  return (
    <div
      className={`relative grid h-20 place-items-center border transition-all duration-200 sm:h-24 ${
        ganadora
          ? 'border-oro-brillo bg-oro/25 shadow-[0_0_24px_-4px_rgba(246,209,106,0.85)]'
          : simbolo.esScatter
            ? 'border-oro/65 bg-amber-950/45'
            : simbolo.esWild
              ? 'border-fuchsia-400/65 bg-fuchsia-950/35'
              : 'border-linea/50 bg-fondo/80'
      } ${girando ? 'blur-[1.5px]' : ''}`}
    >
      {simbolo.esScatter ? (
        <div className="flex flex-col items-center gap-0.5">
          <Logo alto={44} />
          <span className="text-[8px] font-black tracking-widest text-oro-brillo uppercase">SCATTER</span>
        </div>
      ) : simbolo.esWild ? (
        <div className="flex flex-col items-center gap-0.5 text-oro-brillo">
          <Crown size={28} aria-hidden />
          <span className="text-[9px] font-black tracking-widest uppercase">WILD</span>
        </div>
      ) : icono ? (
        <img
          src={icono}
          alt={simbolo.nombre}
          className="size-14 border border-linea/60 bg-fondo object-cover select-none sm:size-16"
        />
      ) : (
        <span className="font-titulo text-lg font-bold text-hueso">{simbolo.nombre}</span>
      )}
    </div>
  )
}

export function JuegoSlots({
  saldo,
  onResultado,
}: {
  saldo: number
  onResultado: (apuesta: number, premio: number) => void
}) {
  const [apuesta, setApuesta] = useState(50)
  const [matriz, setMatriz] = useState<SimboloSlot[][]>(() =>
    Array.from({ length: 5 }, () => [sortearSimbolo(), sortearSimbolo(), sortearSimbolo()]),
  )
  const [girandoCol, setGirandoCol] = useState<boolean[]>([false, false, false, false, false])
  const [celdasGan, setCeldasGan] = useState<Set<string>>(new Set())
  const [bonoRestantes, setBonoRestantes] = useState(0)
  const [bonoMult, setBonoMult] = useState(1)
  const [bonoAcumulado, setBonoAcumulado] = useState(0)
  const [mensaje, setMensaje] = useState('5 líneas de pago · WILD sustituye · 3+ LINCES activan 8 tiradas GRATIS.')
  const timersRef = useRef<number[]>([])

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) window.clearTimeout(id)
    }
  }, [])

  const girando = girandoCol.some(Boolean)
  const enBono = bonoRestantes > 0

  const girar = () => {
    const monto = Math.max(10, Math.min(saldo, Math.floor(apuesta)))
    if (girando || (!enBono && (monto < 10 || monto > saldo))) return

    for (const id of timersRef.current) window.clearTimeout(id)
    timersRef.current = []

    const esTiradaBono = bonoRestantes > 0
    const multActual = esTiradaBono ? bonoMult : 1
    if (esTiradaBono) setBonoRestantes((n) => n - 1)

    const finales: SimboloSlot[][] = Array.from({ length: 5 }, () => [
      sortearSimbolo(),
      sortearSimbolo(),
      sortearSimbolo(),
    ])

    setCeldasGan(new Set())
    setGirandoCol([true, true, true, true, true])
    sonidoTick()

    const intervalo = window.setInterval(() => {
      setMatriz((prev) =>
        prev.map((col, idx) =>
          girandoCol[idx] ? [sortearSimbolo(), sortearSimbolo(), sortearSimbolo()] : col,
        ),
      )
    }, 80)
    timersRef.current.push(intervalo)

    const tiempos = [550, 820, 1090, 1360, 1650]
    tiempos.forEach((ms, cIdx) => {
      const t = window.setTimeout(() => {
        sonidoTick()
        if (cIdx === 4) window.clearInterval(intervalo)
        setMatriz((prev) => prev.map((col, i) => (i === cIdx ? finales[cIdx] : col)))
        setGirandoCol((prev) => prev.map((v, i) => (i === cIdx ? false : v)))

        if (cIdx === 4) {
          const ev = evaluarTablero(finales, monto, multActual)
          setCeldasGan(ev.celdasGanadoras)

          if (ev.scatters >= 3) {
            const extra = ev.scatters >= 4 ? 12 : 8
            setBonoRestantes((n) => n + extra)
            if (!esTiradaBono) {
              setBonoMult(2)
              setBonoAcumulado(ev.premio)
            } else {
              setBonoAcumulado((a) => a + ev.premio)
            }
            sonidoRareza('reliquia')
            setMensaje(`¡BONO DEL LINCE ACTIVADO! ${ev.scatters} Scatters → +${extra} tiradas GRATIS con multiplicador creciente.`)
          } else if (ev.premio > 0) {
            if (esTiradaBono) {
              setBonoAcumulado((a) => a + ev.premio)
              setBonoMult((m) => Math.min(10, m + 1))
            }
            sonidoVictoria()
            setMensaje(
              `¡${ev.lineasGanadas} ${ev.lineasGanadas === 1 ? 'línea' : 'líneas'}! Ganas +${ev.premio.toLocaleString('es-ES')} MC${
                esTiradaBono ? ` (x${multActual} Bono)` : ''
              }`,
            )
          } else {
            setMensaje(esTiradaBono ? 'Sin combinación en esta tirada gratis. ¡Sigue el bono!' : 'Sin combinación esta tirada.')
          }

          onResultado(esTiradaBono ? 0 : monto, ev.premio)
        }
      }, ms)
      timersRef.current.push(t)
    })
  }

  return (
    <div className="carta grid gap-6 lg:grid-cols-[1fr_290px]">
      {/* Máquina 5×3 cabina VIP obsidiana y oro */}
      <div
        className={`grid gap-4 border p-5 shadow-[inset_0_1px_0_rgba(246,209,106,0.22),inset_0_0_60px_rgba(0,0,0,0.85)] transition-colors ${
          enBono
            ? 'border-oro-brillo bg-[radial-gradient(ellipse_at_top,#38270c_0%,#141214_55%,#09090b_100%)]'
            : 'border-oro/45 bg-[radial-gradient(ellipse_at_top,#1c1a17_0%,#111116_55%,#09090b_100%)]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-titulo text-xl font-bold tracking-wider text-oro-brillo uppercase">
            {enBono ? '★ BONO DEL LINCE ACTIVO ★' : 'ER MELO SLOTS 5×3'}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {enBono ? (
              <>
                <span className="inline-flex items-center gap-1 border border-oro-brillo bg-oro/20 px-2.5 py-0.5 font-bold text-oro-brillo">
                  <Flame size={12} aria-hidden />
                  {bonoRestantes} Gratis · x{bonoMult}
                </span>
                <span className="border border-verde/60 bg-verde/15 px-2 py-0.5 font-bold text-verde tabular-nums">
                  Bono: +{bonoAcumulado.toLocaleString('es-ES')} MC
                </span>
              </>
            ) : (
              <span className="border border-oro/40 bg-oro/10 px-2 py-0.5 text-[11px] font-bold text-oro-brillo">
                3+ LINCES = 8 GRATIS
              </span>
            )}
          </div>
        </div>

        {/* 5 rodillos × 3 filas */}
        <div className="grid grid-cols-5 gap-2">
          {matriz.map((col, cIdx) => (
            <div key={cIdx} className="grid gap-1.5">
              {col.map((sim, fIdx) => (
                <CeldaSlot
                  key={fIdx}
                  simbolo={sim}
                  ganadora={!girando && celdasGan.has(`${cIdx}-${fIdx}`)}
                  girando={girandoCol[cIdx]}
                />
              ))}
            </div>
          ))}
        </div>

        <p className="min-h-7 text-center font-titulo text-2xl font-bold text-hueso">
          {girando ? 'Rodillos girando…' : mensaje}
        </p>
      </div>

      {/* Controles y tabla de pagos */}
      <div className="grid content-between gap-4 border border-linea/50 bg-fondo/60 p-5">
        <div className="grid gap-3">
          <label className="grid gap-1 text-xs font-semibold tracking-wider text-gris uppercase">
            Apuesta por tirada (MC)
            <input
              type="number"
              min={10}
              max={Math.max(10, saldo)}
              value={apuesta}
              disabled={girando || enBono}
              onChange={(e) => setApuesta(Math.max(0, Number(e.target.value)))}
              className="campo font-titulo text-2xl font-bold tabular-nums"
            />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {[25, 50, 100, 250].map((v) => (
              <button
                key={v}
                type="button"
                disabled={girando || enBono || saldo < v}
                onClick={() => setApuesta(v)}
                className="btn-gris btn-sm tabular-nums"
              >
                {v}
              </button>
            ))}
          </div>

          <div className="grid gap-1 border-t border-linea/40 pt-3 text-xs text-gris">
            <p className="font-semibold text-hueso uppercase">Combinaciones (3 / 4 / 5)</p>
            {SIMBOLOS_SLOT.filter((s) => !s.esScatter)
              .reverse()
              .map((s) => (
                <div key={s.id} className="flex items-center justify-between">
                  <span className={s.esWild ? 'font-bold text-oro-brillo' : ''}>{s.nombre}</span>
                  <span className="font-mono text-[11px] text-oro tabular-nums">
                    x{s.pagos[0]} / x{s.pagos[1]} / x{s.pagos[2]}
                  </span>
                </div>
              ))}
            <div className="mt-1 border-t border-linea/30 pt-1 text-[11px] text-oro-brillo">
              <b>LINCE (Scatter):</b> 3+ en cualquier casilla activan 8 tiradas GRATIS con multiplicador creciente.
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={girando || (!enBono && (apuesta < 10 || apuesta > saldo))}
          onClick={girar}
          className="btn-rojo w-full py-3.5"
        >
          <Sparkles size={15} aria-hidden />
          {girando
            ? 'Girando…'
            : enBono
              ? `Tirada GRATIS (${bonoRestantes} rest.)`
              : `Tirar (${Math.min(saldo, apuesta).toLocaleString('es-ES')} MC)`}
        </button>
      </div>
    </div>
  )
}
