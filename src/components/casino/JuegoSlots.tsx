import { useEffect, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { sonidoRareza, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { claveValorant, useValorantMedia } from '../../lib/valorantApi'
import { Logo } from '../Logo'

interface SimboloSlot {
  id: string
  nombre: string
  agente?: string
  peso: number
  pago3: number
  esJackpot?: boolean
}

const SIMBOLOS_SLOT: readonly SimboloSlot[] = [
  { id: 'sova', nombre: 'Sova', agente: 'Sova', peso: 28, pago3: 4 },
  { id: 'omen', nombre: 'Omen', agente: 'Omen', peso: 24, pago3: 5 },
  { id: 'chamber', nombre: 'Chamber', agente: 'Chamber', peso: 18, pago3: 7 },
  { id: 'reyna', nombre: 'Reyna', agente: 'Reyna', peso: 14, pago3: 10 },
  { id: 'jett', nombre: 'Jett', agente: 'Jett', peso: 10, pago3: 15 },
  { id: 'lince', nombre: 'LINCE ORO', peso: 6, pago3: 25, esJackpot: true },
]

const PESO_TOTAL = SIMBOLOS_SLOT.reduce((a, s) => a + s.peso, 0)

function sortearSimbolo(): SimboloSlot {
  let r = Math.random() * PESO_TOTAL
  for (const s of SIMBOLOS_SLOT) {
    r -= s.peso
    if (r <= 0) return s
  }
  return SIMBOLOS_SLOT[0]
}

function CeldaSlot({
  simbolo,
  central,
  ganadora,
  girando,
}: {
  simbolo: SimboloSlot
  central: boolean
  ganadora: boolean
  girando: boolean
}) {
  const { agentes } = useValorantMedia()
  const icono = simbolo.agente ? agentes[claveValorant(simbolo.agente)]?.icono : null

  return (
    <div
      className={`relative grid h-24 place-items-center border transition-all duration-200 ${
        central
          ? ganadora
            ? 'border-oro-brillo bg-oro/20 shadow-[0_0_24px_-4px_rgba(246,209,106,0.75)]'
            : 'border-oro/45 bg-alza/80'
          : 'border-linea/35 bg-fondo/60 opacity-45'
      } ${girando ? 'blur-[1.5px]' : ''}`}
    >
      {simbolo.esJackpot ? (
        <div className="flex flex-col items-center gap-0.5">
          <Logo alto={48} />
          <span className="text-[9px] font-black tracking-widest text-oro-brillo uppercase">JACKPOT</span>
        </div>
      ) : icono ? (
        <img
          src={icono}
          alt={simbolo.nombre}
          className="size-16 border border-linea/60 bg-fondo object-cover select-none"
        />
      ) : (
        <span className="font-titulo text-xl font-bold text-hueso">{simbolo.nombre}</span>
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
  const [rodillos, setRodillos] = useState<SimboloSlot[][]>(() => [
    [SIMBOLOS_SLOT[0], SIMBOLOS_SLOT[5], SIMBOLOS_SLOT[2]],
    [SIMBOLOS_SLOT[1], SIMBOLOS_SLOT[5], SIMBOLOS_SLOT[3]],
    [SIMBOLOS_SLOT[2], SIMBOLOS_SLOT[5], SIMBOLOS_SLOT[4]],
  ])
  const [girandoRodillo, setGirandoRodillo] = useState<[boolean, boolean, boolean]>([false, false, false])
  const [ultimo, setUltimo] = useState<{ texto: string; premio: number; esJackpot: boolean } | null>(null)
  const timersRef = useRef<number[]>([])

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) window.clearTimeout(id)
    }
  }, [])

  const girando = girandoRodillo[0] || girandoRodillo[1] || girandoRodillo[2]

  const girar = () => {
    const monto = Math.max(10, Math.min(saldo, Math.floor(apuesta)))
    if (girando || monto < 10 || monto > saldo) return

    for (const id of timersRef.current) window.clearTimeout(id)
    timersRef.current = []

    const finales: SimboloSlot[][] = [
      [sortearSimbolo(), sortearSimbolo(), sortearSimbolo()],
      [sortearSimbolo(), sortearSimbolo(), sortearSimbolo()],
      [sortearSimbolo(), sortearSimbolo(), sortearSimbolo()],
    ]

    setUltimo(null)
    setGirandoRodillo([true, true, true])
    sonidoTick()

    // Animación rápida de mezcla visual mientras giran
    const intervalo = window.setInterval(() => {
      setRodillos((prev) =>
        prev.map((col, idx) =>
          idx === 0 || idx === 1 || idx === 2 ? [sortearSimbolo(), sortearSimbolo(), sortearSimbolo()] : col,
        ),
      )
    }, 85)
    timersRef.current.push(intervalo)

    // Frenado escalonado de los 3 rodillos
    const tiempos = [750, 1200, 1650]
    tiempos.forEach((ms, rIdx) => {
      const t = window.setTimeout(() => {
        sonidoTick()
        if (rIdx === 2) window.clearInterval(intervalo)
        setRodillos((prev) => prev.map((col, i) => (i === rIdx ? finales[rIdx] : col)))
        setGirandoRodillo((prev) => {
          const next = [...prev] as [boolean, boolean, boolean]
          next[rIdx] = false
          return next
        })

        if (rIdx === 2) {
          const [c0, c1, c2] = [finales[0][1], finales[1][1], finales[2][1]]
          let premio = 0
          let texto = 'Sin premio en línea central.'
          let esJackpot = false

          if (c0.id === c1.id && c1.id === c2.id) {
            premio = monto * c0.pago3
            esJackpot = Boolean(c0.esJackpot)
            texto = esJackpot
              ? `¡JACKPOT DEL LINCE! x${c0.pago3} (+${premio.toLocaleString('es-ES')} MC)`
              : `¡TRIPLE ${c0.nombre.toUpperCase()}! x${c0.pago3} (+${premio.toLocaleString('es-ES')} MC)`
          } else if (c0.id === c1.id || c1.id === c2.id || c0.id === c2.id) {
            const par = c0.id === c1.id ? c0 : c1.id === c2.id ? c1 : c0
            const mult = par.esJackpot ? 2 : 1.1
            premio = Math.floor(monto * mult)
            texto = `Pareja de ${par.nombre} (x${mult}) — +${premio.toLocaleString('es-ES')} MC`
          }

          setUltimo({ texto, premio, esJackpot })
          if (esJackpot) sonidoRareza('reliquia')
          else if (premio > 0) sonidoVictoria()
          onResultado(monto, premio)
        }
      }, ms)
      timersRef.current.push(t)
    })
  }

  return (
    <div className="carta grid gap-6 lg:grid-cols-[1fr_300px]">
      {/* Máquina tragaperras */}
      <div className="grid gap-4 border-2 border-oro/45 bg-gradient-to-b from-alza/60 via-fondo to-fondo p-5 shadow-[inset_0_0_50px_rgba(0,0,0,0.75)]">
        <div className="flex items-center justify-between text-xs">
          <span className="font-titulo text-xl font-bold tracking-wider text-oro-brillo uppercase">
            ER MELO SLOTS ★ 777
          </span>
          <span className="border border-oro/40 bg-oro/10 px-2 py-0.5 text-[11px] font-bold text-oro-brillo">
            JACKPOT x25
          </span>
        </div>

        {/* 3 rodillos con línea central marcada */}
        <div className="relative grid grid-cols-3 gap-2.5 p-2">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-0.5 -translate-y-1/2 bg-oro-brillo/60" />
          {rodillos.map((col, rIdx) => (
            <div key={rIdx} className="grid gap-1.5">
              {col.map((sim, fIdx) => (
                <CeldaSlot
                  key={fIdx}
                  simbolo={sim}
                  central={fIdx === 1}
                  ganadora={!girando && Boolean(ultimo && ultimo.premio > 0)}
                  girando={girandoRodillo[rIdx]}
                />
              ))}
            </div>
          ))}
        </div>

        <p
          className={`min-h-7 text-center font-titulo text-2xl font-bold ${
            ultimo?.esJackpot
              ? 'text-oro-brillo'
              : ultimo && ultimo.premio > 0
                ? 'text-verde'
                : 'text-gris'
          }`}
        >
          {girando ? 'Rodillos girando…' : ultimo ? ultimo.texto : 'Alinea 3 iguales en la fila central para multiplicar tu apuesta.'}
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
              disabled={girando}
              onChange={(e) => setApuesta(Math.max(0, Number(e.target.value)))}
              className="campo font-titulo text-2xl font-bold tabular-nums"
            />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {[25, 50, 100, 250].map((v) => (
              <button
                key={v}
                type="button"
                disabled={girando || saldo < v}
                onClick={() => setApuesta(v)}
                className="btn-gris btn-sm tabular-nums"
              >
                {v}
              </button>
            ))}
          </div>

          <div className="grid gap-1 border-t border-linea/40 pt-3 text-xs text-gris">
            <p className="font-semibold text-hueso uppercase">Tabla de pagos (3 en línea)</p>
            {SIMBOLOS_SLOT.slice()
              .reverse()
              .map((s) => (
                <div key={s.id} className="flex items-center justify-between">
                  <span className={s.esJackpot ? 'font-bold text-oro-brillo' : ''}>{s.nombre}</span>
                  <span className="font-bold text-oro tabular-nums">x{s.pago3}</span>
                </div>
              ))}
            <div className="flex items-center justify-between border-t border-linea/30 pt-1">
              <span>2 iguales en línea</span>
              <span className="font-bold text-hueso">x1.1 (Lince x2)</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={girando || apuesta < 10 || apuesta > saldo}
          onClick={girar}
          className="btn-rojo w-full py-3.5"
        >
          <Sparkles size={15} aria-hidden />
          {girando ? 'Girando…' : `Tirar (${Math.min(saldo, apuesta).toLocaleString('es-ES')} MC)`}
        </button>
      </div>
    </div>
  )
}
