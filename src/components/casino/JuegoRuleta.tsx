import { useEffect, useMemo, useRef, useState } from 'react'
import { Eraser, Repeat, RotateCcw, Trash2, Zap } from 'lucide-react'
import {
  calcularPremioRuletaEuropea,
  colorNumeroEuropeo,
  ORDEN_RUEDA_EUROPEA,
  SECTORES_RULETA,
  vecinosRueda,
  type ClaveApuestaRuleta,
} from '../../lib/casino'
import { sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'

const FICHAS = [
  { valor: 10, color: 'border-sky-300 bg-sky-600 text-white' },
  { valor: 25, color: 'border-emerald-300 bg-emerald-600 text-white' },
  { valor: 50, color: 'border-derrota bg-red-700 text-white' },
  { valor: 100, color: 'border-gris bg-zinc-900 text-hueso' },
  { valor: 500, color: 'border-oro-brillo bg-oro text-fondo' },
  { valor: 1000, color: 'border-fuchsia-300 bg-fuchsia-700 text-white' },
  { valor: 2500, color: 'border-amber-200 bg-amber-700 text-white' },
  { valor: 5000, color: 'border-cyan-200 bg-cyan-800 text-white' },
  { valor: 10000, color: 'border-oro-brillo bg-gradient-to-br from-oro-brillo via-oro to-oro-oscuro text-fondo' },
  { valor: 100000, color: 'border-oro-oscuro bg-hueso text-fondo' },
] as const

function formatearValorFicha(valor: number): string {
  if (valor >= 1000) {
    const miles = valor / 1000
    return `${Number.isInteger(miles) ? miles : miles.toFixed(1)}k`
  }
  return String(valor)
}

const FILAS_TABLERO = [
  [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36],
  [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35],
  [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34],
] as const

function FichaPuesta({ monto }: { monto: number }) {
  const estilo =
    monto >= 100000
      ? 'border-oro-oscuro bg-hueso text-fondo'
      : monto >= 10000
        ? 'border-oro-brillo bg-gradient-to-br from-oro-brillo via-oro to-oro-oscuro text-fondo'
        : monto >= 5000
          ? 'border-cyan-200 bg-cyan-800 text-white'
          : monto >= 2500
            ? 'border-amber-200 bg-amber-700 text-white'
            : monto >= 1000
              ? 'border-fuchsia-300 bg-fuchsia-700 text-white'
              : monto >= 500
                ? 'border-oro-brillo bg-oro text-fondo'
                : monto >= 100
                  ? 'border-hueso bg-zinc-900 text-hueso'
                  : monto >= 50
                    ? 'border-red-300 bg-red-700 text-white'
                    : monto >= 25
                      ? 'border-emerald-300 bg-emerald-600 text-white'
                      : 'border-sky-300 bg-sky-600 text-white'
  return (
    <span
      className={`pointer-events-none absolute top-1/2 left-1/2 z-10 grid h-6 min-w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-dashed px-0.5 text-[9px] whitespace-nowrap font-extrabold shadow-md tabular-nums ${estilo}`}
    >
      {formatearValorFicha(monto)}
    </span>
  )
}

function RuedaEuropeaSvg({
  anguloRueda,
  anguloBola,
  radioBola,
  girando,
  duracionSeg,
}: {
  anguloRueda: number
  anguloBola: number
  radioBola: number
  girando: boolean
  duracionSeg: number
}) {
  const n = ORDEN_RUEDA_EUROPEA.length
  const paso = 360 / n
  const rExt = 92
  const rInt = 60

  return (
    <div className="relative mx-auto size-72 shrink-0 select-none sm:size-80">
      <svg
        viewBox="-114 -114 228 228"
        className="size-full drop-shadow-[0_18px_38px_rgba(0,0,0,0.75)]"
      >
        <defs>
          <radialGradient id="rueda-madera" cx="50%" cy="50%" r="50%">
            <stop offset="78%" stopColor="#1b1410" />
            <stop offset="93%" stopColor="#3a2314" />
            <stop offset="100%" stopColor="#120c08" />
          </radialGradient>
          <radialGradient id="bola-perla" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#e5e7eb" />
            <stop offset="100%" stopColor="#9ca3af" />
          </radialGradient>
        </defs>

        {/* Aro exterior de madera oscura + pista metálica de la bola */}
        <circle r="110" fill="url(#rueda-madera)" stroke="#e5b442" strokeWidth="3" />
        <circle r="101" fill="none" stroke="#f6d16a" strokeOpacity="0.35" strokeWidth="1" />
        {/* 8 deflectores dorados en la pista exterior */}
        {Array.from({ length: 8 }, (_, i) => (
          <rect
            key={i}
            x="-2.5"
            y="-105"
            width="5"
            height="2.5"
            rx="1"
            fill="#f6d16a"
            transform={`rotate(${i * 45})`}
          />
        ))}

        {/* Rotor giratorio con los 37 números */}
        <g
          style={{
            transform: `rotate(${anguloRueda}deg)`,
            transition: girando ? `transform ${duracionSeg}s cubic-bezier(0.12, 0.86, 0.14, 1)` : 'none',
          }}
        >
          <circle r="94" fill="#121216" stroke="#e5b442" strokeWidth="1.5" />
          {ORDEN_RUEDA_EUROPEA.map((num, idx) => {
            const a0 = ((idx * paso - 90 - paso / 2) * Math.PI) / 180
            const a1 = (((idx + 1) * paso - 90 - paso / 2) * Math.PI) / 180
            const x0 = Math.cos(a0) * rExt
            const y0 = Math.sin(a0) * rExt
            const x1 = Math.cos(a1) * rExt
            const y1 = Math.sin(a1) * rExt
            const xi0 = Math.cos(a0) * rInt
            const yi0 = Math.sin(a0) * rInt
            const xi1 = Math.cos(a1) * rInt
            const yi1 = Math.sin(a1) * rInt
            const col = colorNumeroEuropeo(num)
            const fill = col === 'verde' ? '#15803d' : col === 'rojo' ? '#b91c1c' : '#111115'
            const angMid = idx * paso
            return (
              <g key={num}>
                <path
                  d={`M${xi0} ${yi0} L${x0} ${y0} A${rExt} ${rExt} 0 0 1 ${x1} ${y1} L${xi1} ${yi1} A${rInt} ${rInt} 0 0 0 ${xi0} ${yi0} Z`}
                  fill={fill}
                  stroke="#e5b442"
                  strokeWidth="0.65"
                />
                <text
                  x="0"
                  y="-78"
                  textAnchor="middle"
                  fill="#f4efe6"
                  fontSize="6.6"
                  fontWeight="700"
                  transform={`rotate(${angMid})`}
                >
                  {num}
                </text>
              </g>
            )
          })}
          {/* Torreta central dorada */}
          <circle r="58" fill="#121216" stroke="#e5b442" strokeWidth="1.5" />
          <circle r="44" fill="#18181f" stroke="#e5b442" strokeOpacity="0.4" strokeWidth="1" />
          <line x1="-26" y1="0" x2="26" y2="0" stroke="#e5b442" strokeWidth="3" strokeLinecap="round" />
          <line x1="0" y1="-26" x2="0" y2="26" stroke="#e5b442" strokeWidth="3" strokeLinecap="round" />
          <circle r="14" fill="#e5b442" stroke="#fff1b0" strokeWidth="1.5" />
          <circle r="5" fill="#09090b" />
        </g>

        {/* Bola real perlada girando en sentido contrario y cayendo en la casilla ganadora */}
        <g
          style={{
            transform: `rotate(${anguloBola}deg)`,
            transition: girando ? `transform ${duracionSeg}s cubic-bezier(0.08, 0.88, 0.16, 1)` : 'none',
          }}
        >
          <circle
            cx="0"
            cy={-radioBola}
            r="4.6"
            fill="url(#bola-perla)"
            stroke="#09090b"
            strokeOpacity="0.35"
            strokeWidth="0.6"
            style={{
              transition: girando ? 'cy 4.2s cubic-bezier(0.45, 0.05, 0.55, 0.95)' : 'none',
            }}
          />
        </g>
      </svg>
    </div>
  )
}

function CircuitoOvalado({
  apuestas,
  vecinos,
  girando,
  onPintarNumeros,
}: {
  apuestas: Partial<Record<ClaveApuestaRuleta, number>>
  vecinos: 0 | 1 | 2
  girando: boolean
  onPintarNumeros: (nums: number[]) => void
}) {
  const [hoverNum, setHoverNum] = useState<number | null>(null)
  const resaltados = useMemo(
    () => new Set(hoverNum !== null ? vecinosRueda(hoverNum, vecinos) : []),
    [hoverNum, vecinos],
  )

  // Distribución ovalada real: 14 arriba, 5 curva derecha, 13 abajo, 5 curva izquierda = 37
  // Empezamos por 33 (lado izquierdo superior) siguiendo el sentido horario real de la rueda
  const orden = useMemo(() => {
    const idxInicio = ORDEN_RUEDA_EUROPEA.indexOf(10)
    return Array.from({ length: 37 }, (_, i) => ORDEN_RUEDA_EUROPEA[(idxInicio + i) % 37])
  }, [])

  const arriba = orden.slice(0, 14)
  const derecha = orden.slice(14, 19)
  const abajo = orden.slice(19, 32).reverse()
  const izquierda = orden.slice(32, 37).reverse()

  const botonCasilla = (num: number, extraClass = '') => {
    const col = colorNumeroEuropeo(num)
    const monto = apuestas[`pleno:${num}` as ClaveApuestaRuleta]
    const iluminado = resaltados.has(num)
    return (
      <button
        key={num}
        type="button"
        disabled={girando}
        onMouseEnter={() => setHoverNum(num)}
        onMouseLeave={() => setHoverNum(null)}
        onClick={() => onPintarNumeros(vecinosRueda(num, vecinos))}
        title={`Pintar ${num}${vecinos > 0 ? ` y ±${vecinos} vecinos` : ''}`}
        className={`relative grid place-items-center border text-[11px] font-bold text-white transition-colors tabular-nums ${
          col === 'verde'
            ? 'border-emerald-400 bg-emerald-700'
            : col === 'rojo'
              ? 'border-derrota/70 bg-red-800/90'
              : 'border-linea bg-zinc-950'
        } ${iluminado ? 'z-10 scale-105 brightness-125 ring-2 ring-oro-brillo' : ''} ${
          monto && !iluminado ? 'ring-1 ring-oro-brillo/80' : ''
        } ${extraClass}`}
      >
        {num}
        {monto && (
          <span className="pointer-events-none absolute -top-1 -right-1 size-2.5 rounded-full bg-oro-brillo shadow" />
        )}
      </button>
    )
  }

  return (
    <div className="overflow-x-auto pb-1">
      <div className="mx-auto grid min-w-[660px] max-w-[780px] grid-cols-[44px_1fr_44px] grid-rows-[36px_116px_36px] gap-1 rounded-[72px] border border-oro/50 bg-[radial-gradient(ellipse_at_center,#1b1917_0%,#0e0e12_100%)] p-3 shadow-[inset_0_0_45px_rgba(0,0,0,0.85)]">
        {/* Esquina sup izq vacía para dar forma ovalada */}
        <div />
        {/* Fila superior (14 números) */}
        <div className="grid grid-cols-14 gap-0.5">{arriba.map((n) => botonCasilla(n, 'h-full'))}</div>
        <div />

        {/* Curva izquierda (5 números) */}
        <div className="grid grid-rows-5 gap-0.5">{izquierda.map((n) => botonCasilla(n, 'w-full'))}</div>

        {/* Interior del hipódromo: sectores clásicos clicables */}
        <div className="grid grid-cols-3 gap-1.5 rounded-[44px] border border-oro/35 bg-fondo/80 p-2">
          <button
            type="button"
            disabled={girando}
            onClick={() => onPintarNumeros([...SECTORES_RULETA.tiers])}
            className="flex flex-col items-center justify-center rounded-l-[36px] border border-oro/25 bg-carta/80 px-2 text-center transition-colors hover:border-oro-brillo hover:bg-oro/15"
          >
            <span className="font-titulo text-lg leading-none font-bold text-oro-brillo">TIERS</span>
            <span className="mt-0.5 text-[10px] text-gris">12 números</span>
          </button>
          <button
            type="button"
            disabled={girando}
            onClick={() => onPintarNumeros([...SECTORES_RULETA.orphelins])}
            className="flex flex-col items-center justify-center border border-oro/25 bg-carta/80 px-2 text-center transition-colors hover:border-oro-brillo hover:bg-oro/15"
          >
            <span className="font-titulo text-lg leading-none font-bold text-oro-brillo">ORPHELINS</span>
            <span className="mt-0.5 text-[10px] text-gris">8 números</span>
          </button>
          <button
            type="button"
            disabled={girando}
            onClick={() => onPintarNumeros([...SECTORES_RULETA.voisins])}
            className="flex flex-col items-center justify-center rounded-r-[36px] border border-oro/25 bg-carta/80 px-2 text-center transition-colors hover:border-oro-brillo hover:bg-oro/15"
          >
            <span className="font-titulo text-lg leading-none font-bold text-oro-brillo">VOISINS</span>
            <span className="mt-0.5 text-[10px] text-gris">17 números</span>
          </button>
        </div>

        {/* Curva derecha (5 números) */}
        <div className="grid grid-rows-5 gap-0.5">{derecha.map((n) => botonCasilla(n, 'w-full'))}</div>

        <div />
        {/* Fila inferior (13 números) */}
        <div className="grid grid-cols-13 gap-0.5">{abajo.map((n) => botonCasilla(n, 'h-full'))}</div>
        <div />
      </div>
    </div>
  )
}

export function JuegoRuleta({
  saldo,
  onResultado,
}: {
  saldo: number
  onResultado: (apuesta: number, premio: number) => void
}) {
  const [fichaSel, setFichaSel] = useState<number>(25)
  const [modoBorrar, setModoBorrar] = useState(false)
  const [turbo, setTurbo] = useState(false)
  const [vecinos, setVecinos] = useState<0 | 1 | 2>(2)
  const [apuestas, setApuestas] = useState<Partial<Record<ClaveApuestaRuleta, number>>>({})
  const [apuestaAnterior, setApuestaAnterior] = useState<Partial<Record<ClaveApuestaRuleta, number>> | null>(null)
  const [pilaUndo, setPilaUndo] = useState<{ claves: ClaveApuestaRuleta[]; monto: number }[]>([])
  const [pintando, setPintando] = useState(false)
  const [hoverInfo, setHoverInfo] = useState<{ nums: number[]; texto: string } | null>(null)
  const [girando, setGirando] = useState(false)
  const [anguloRueda, setAnguloRueda] = useState(0)
  const [anguloBola, setAnguloBola] = useState(0)
  const [radioBola, setRadioBola] = useState(98)
  const [ultimo, setUltimo] = useState<{ numero: number; premio: number; apostado: number } | null>(null)
  const [historial, setHistorial] = useState<number[]>([])
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    const soltar = () => setPintando(false)
    window.addEventListener('pointerup', soltar)
    return () => {
      window.removeEventListener('pointerup', soltar)
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const totalApostado = useMemo(
    () => Object.values(apuestas).reduce<number>((acc, v) => acc + (v ?? 0), 0),
    [apuestas],
  )

  const quitarFichaDe = (clave: ClaveApuestaRuleta) => {
    if (girando || !apuestas[clave]) return
    setApuestas((prev) => {
      const copia = { ...prev }
      delete copia[clave]
      return copia
    })
  }

  const colocarVariasFichas = (claves: ClaveApuestaRuleta[]) => {
    if (girando || claves.length === 0) return
    if (modoBorrar) {
      setApuestas((prev) => {
        const copia = { ...prev }
        for (const c of claves) delete copia[c]
        return copia
      })
      return
    }
    const coste = fichaSel * claves.length
    if (totalApostado + coste > saldo) return
    setApuestas((prev) => {
      const copia = { ...prev }
      for (const c of claves) copia[c] = (copia[c] ?? 0) + fichaSel
      return copia
    })
    setPilaUndo((prev) => [...prev, { claves, monto: fichaSel }])
  }

  const colocarFicha = (clave: ClaveApuestaRuleta) => colocarVariasFichas([clave])

  const deshacer = () => {
    if (girando || pilaUndo.length === 0) return
    const ultima = pilaUndo[pilaUndo.length - 1]
    setPilaUndo((prev) => prev.slice(0, -1))
    setApuestas((prev) => {
      const copia = { ...prev }
      for (const c of ultima.claves) {
        const actual = (copia[c] ?? 0) - ultima.monto
        if (actual <= 0) delete copia[c]
        else copia[c] = actual
      }
      return copia
    })
  }

  const limpiar = () => {
    if (girando) return
    setApuestas({})
    setPilaUndo([])
  }

  const doblarApuestas = () => {
    if (girando || totalApostado <= 0 || totalApostado * 2 > saldo) return
    const copia: Partial<Record<ClaveApuestaRuleta, number>> = {}
    for (const [k, v] of Object.entries(apuestas)) {
      if (v) copia[k as ClaveApuestaRuleta] = v * 2
    }
    setApuestas(copia)
  }

  const repetirAnterior = () => {
    if (girando || !apuestaAnterior) return
    const coste = Object.values(apuestaAnterior).reduce<number>((a, v) => a + (v ?? 0), 0)
    if (coste <= 0 || coste > saldo) return
    sonidoTick()
    setApuestas({ ...apuestaAnterior })
    setPilaUndo([])
  }

  const girar = () => {
    if (girando || totalApostado <= 0 || totalApostado > saldo) return
    const idxGanador = Math.floor(Math.random() * ORDEN_RUEDA_EUROPEA.length)
    const numeroGanador = ORDEN_RUEDA_EUROPEA[idxGanador]
    const paso = 360 / ORDEN_RUEDA_EUROPEA.length

    // La rueda gira en sentido horario y la bola en sentido antihorario, cayendo justo en el bolsillo ganador
    const anguloFinalCasilla = (idxGanador * paso + Math.random() * 360) % 360
    const baseRueda = anguloRueda - (anguloRueda % 360)
    const nuevoAnguloRueda = baseRueda + 360 * 4 + (anguloFinalCasilla - idxGanador * paso)
    const baseBola = anguloBola - (anguloBola % 360)
    const nuevoAnguloBola = baseBola - 360 * 6 + anguloFinalCasilla

    setGirando(true)
    sonidoTick()
    setRadioBola(99)
    requestAnimationFrame(() => {
      setAnguloRueda(nuevoAnguloRueda)
      setAnguloBola(nuevoAnguloBola)
      setRadioBola(68)
    })

    const apuestasSnapshot = { ...apuestas }
    const totalSnapshot = totalApostado
    setApuestaAnterior(apuestasSnapshot)
    const esperaMs = turbo ? 1650 : 4500

    timerRef.current = window.setTimeout(() => {
      const premio = calcularPremioRuletaEuropea(apuestasSnapshot, numeroGanador)
      setGirando(false)
      setUltimo({ numero: numeroGanador, premio, apostado: totalSnapshot })
      setHistorial((prev) => [numeroGanador, ...prev].slice(0, 14))
      if (premio > 0) sonidoVictoria()
      onResultado(totalSnapshot, premio)
    }, esperaMs)
  }

  return (
    <div className="carta grid gap-6">
      {/* Cabecera: rueda grande + bola + resultado + historial */}
      <div className="grid items-center gap-6 lg:grid-cols-[330px_1fr]">
        <RuedaEuropeaSvg
          anguloRueda={anguloRueda}
          anguloBola={anguloBola}
          radioBola={radioBola}
          girando={girando}
          duracionSeg={turbo ? 1.55 : 4.4}
        />

        <div className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-oro">
                Ruleta Europea (0 – 36)
              </p>
              <p className="text-xs text-gris">
                Elige ficha y haz clic o arrastra sobre el tapete para pintar tus apuestas. Pleno paga x36.
              </p>
            </div>
            {historial.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                {historial.map((n, i) => {
                  const col = colorNumeroEuropeo(n)
                  return (
                    <span
                      key={i}
                      className={`grid size-6 place-items-center border text-[11px] font-bold tabular-nums ${
                        col === 'verde'
                          ? 'border-emerald-400 bg-emerald-700 text-white'
                          : col === 'rojo'
                            ? 'border-derrota bg-red-800 text-white'
                            : 'border-linea bg-fondo text-hueso'
                      }`}
                    >
                      {n}
                    </span>
                  )
                })}
              </div>
            )}
          </div>

          {/* Selector de fichas + borrador */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold text-gris">Fichas:</span>
            {FICHAS.map((f) => {
              const activa = !modoBorrar && fichaSel === f.valor
              return (
                <button
                  key={f.valor}
                  type="button"
                  disabled={girando}
                  onClick={() => {
                    setModoBorrar(false)
                    setFichaSel(f.valor)
                  }}
                  className={`grid size-11 place-items-center rounded-full border-2 border-dashed text-xs font-extrabold transition-transform tabular-nums ${f.color} ${
                    activa ? 'scale-110 ring-2 ring-oro-brillo ring-offset-2 ring-offset-carta' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {formatearValorFicha(f.valor)}
                </button>
              )
            })}
            <button
              type="button"
              disabled={girando}
              onClick={() => setModoBorrar((v) => !v)}
              title="Activa el borrador y pulsa en cualquier casilla para quitar sus fichas (o usa clic derecho)"
              className={`btn-sm inline-flex items-center gap-1.5 border px-3 py-2 text-xs font-semibold ${
                modoBorrar
                  ? 'border-derrota bg-derrota/20 text-derrota ring-1 ring-derrota'
                  : 'border-linea/60 bg-fondo text-gris hover:border-derrota/60 hover:text-hueso'
              }`}
            >
              <Eraser size={14} aria-hidden />
              {modoBorrar ? 'Borrando fichas' : 'Borrar ficha'}
            </button>
          </div>

          {/* Barra de acciones arriba para girar sin hacer scroll */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-linea/40 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={girando || totalApostado === 0 || totalApostado > saldo}
                onClick={girar}
                className="btn-rojo px-6"
              >
                {girando ? 'Girando rueda…' : `Girar ruleta (${totalApostado.toLocaleString('es-ES')} MC)`}
              </button>
              <button type="button" disabled={girando || pilaUndo.length === 0} onClick={deshacer} className="btn-gris btn-sm">
                <RotateCcw size={14} aria-hidden />Deshacer
              </button>
              <button type="button" disabled={girando || totalApostado === 0} onClick={limpiar} className="btn-gris btn-sm">
                <Trash2 size={14} aria-hidden />Limpiar todo
              </button>
              <button
                type="button"
                disabled={girando || totalApostado === 0 || totalApostado * 2 > saldo}
                onClick={doblarApuestas}
                className="btn-gris btn-sm"
              >
                x2 Tapete
              </button>
              {apuestaAnterior && (
                <button
                  type="button"
                  disabled={girando}
                  onClick={repetirAnterior}
                  className="btn-gris btn-sm border-oro/40 text-oro-brillo"
                >
                  <Repeat size={13} aria-hidden />Repetir anterior
                </button>
              )}
              <button
                type="button"
                disabled={girando}
                onClick={() => setTurbo((t) => !t)}
                aria-pressed={turbo}
                className={`btn-sm inline-flex items-center gap-1 border px-2.5 text-xs font-bold ${
                  turbo ? 'border-oro-brillo bg-oro/20 text-oro-brillo' : 'border-linea/60 bg-fondo text-gris hover:text-hueso'
                }`}
              >
                <Zap size={13} aria-hidden />Turbo {turbo ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Resultado */}
          {ultimo && !girando && (
            <div className="flex flex-wrap items-center gap-3 border border-linea/60 bg-fondo/80 px-4 py-2.5">
              <span
                className={`grid size-9 place-items-center border font-titulo text-xl font-bold tabular-nums ${
                  colorNumeroEuropeo(ultimo.numero) === 'verde'
                    ? 'border-emerald-400 bg-emerald-700 text-white'
                    : colorNumeroEuropeo(ultimo.numero) === 'rojo'
                      ? 'border-derrota bg-red-800 text-white'
                      : 'border-linea bg-carta text-hueso'
                }`}
              >
                {ultimo.numero}
              </span>
              <p className={`font-titulo text-2xl font-bold ${ultimo.premio > 0 ? 'text-verde' : 'text-gris'}`}>
                {ultimo.premio > 0
                  ? `¡Premio de +${ultimo.premio.toLocaleString('es-ES')} MC!`
                  : `Sin premio (-${ultimo.apostado} MC)`}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Tapete pintable en obsidiana y oro */}
      <div className="overflow-x-auto border border-oro/45 bg-[radial-gradient(ellipse_at_center,#18171c_0%,#0b0b0f_100%)] p-3.5 shadow-[inset_0_0_50px_rgba(0,0,0,0.85)] select-none">
        <div className="grid min-w-[640px] gap-1">
          <div className="grid grid-cols-[54px_repeat(12,minmax(0,1fr))] gap-1">
            {/* Cero verde */}
            <button
              type="button"
              onContextMenu={(e) => {
                e.preventDefault()
                quitarFichaDe('pleno:0')
              }}
              onPointerDown={() => {
                setPintando(true)
                colocarFicha('pleno:0')
              }}
              onPointerEnter={() => pintando && colocarFicha('pleno:0')}
              className="relative row-span-3 grid place-items-center border border-emerald-500/60 bg-emerald-800/80 font-titulo text-2xl font-bold text-white hover:brightness-115"
            >
              0
              {apuestas['pleno:0'] && <FichaPuesta monto={apuestas['pleno:0']!} />}
            </button>

            {/* Números 1..36 con zonas de Caballo (2 nums, x18) y Cuadro (4 nums, x9) */}
            {FILAS_TABLERO.map((fila, fIdx) =>
              fila.map((num, cIdx) => {
                const clave = `pleno:${num}` as ClaveApuestaRuleta
                const esRojo = colorNumeroEuropeo(num) === 'rojo'
                const ganador = !girando && ultimo?.numero === num

                // Caballo horizontal (con el número de la derecha)
                const numDer = cIdx < 11 ? FILAS_TABLERO[fIdx][cIdx + 1] : null
                const claveCabDer = numDer
                  ? (`caballo:${Math.min(num, numDer)}-${Math.max(num, numDer)}` as ClaveApuestaRuleta)
                  : null

                // Caballo vertical (con el número de abajo)
                const numAbajo = fIdx < 2 ? FILAS_TABLERO[fIdx + 1][cIdx] : null
                const claveCabAbajo = numAbajo
                  ? (`caballo:${Math.min(num, numAbajo)}-${Math.max(num, numAbajo)}` as ClaveApuestaRuleta)
                  : null

                // Cuadro (intersección de 4 números: este, derecha, abajo, diagonal)
                const numDiag = fIdx < 2 && cIdx < 11 ? FILAS_TABLERO[fIdx + 1][cIdx + 1] : null
                const claveCuadro =
                  numDer && numAbajo && numDiag
                    ? (`cuadro:${[num, numDer, numAbajo, numDiag].sort((a, b) => a - b).join('-')}` as ClaveApuestaRuleta)
                    : null

                const iluminado = hoverInfo?.nums.includes(num) ?? false

                return (
                  <div key={num} className="relative">
                    <button
                      type="button"
                      onContextMenu={(e) => {
                        e.preventDefault()
                        quitarFichaDe(clave)
                      }}
                      onMouseEnter={() => setHoverInfo({ nums: [num], texto: `Pleno ${num} (paga x36)` })}
                      onMouseLeave={() => setHoverInfo(null)}
                      onPointerDown={() => {
                        setPintando(true)
                        colocarFicha(clave)
                      }}
                      onPointerEnter={() => pintando && colocarFicha(clave)}
                      className={`relative grid h-12 w-full place-items-center border font-titulo text-xl font-bold text-white transition-colors ${
                        esRojo ? 'border-derrota/60 bg-red-800/85' : 'border-linea bg-zinc-900/95'
                      } ${iluminado ? 'brightness-135 ring-2 ring-oro-brillo/90' : 'hover:brightness-125'} ${
                        ganador ? 'ring-2 ring-oro-brillo' : ''
                      }`}
                    >
                      {num}
                      {apuestas[clave] && <FichaPuesta monto={apuestas[clave]!} />}
                    </button>

                    {/* Zona Caballo derecha (x18) — amplia e intuitiva */}
                    {claveCabDer && numDer && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverInfo({ nums: [num, numDer], texto: `Caballo ${num} / ${numDer} (paga x18)` })
                        }
                        onMouseLeave={() => setHoverInfo(null)}
                        onClick={(e) => {
                          e.stopPropagation()
                          colocarFicha(claveCabDer)
                        }}
                        className="absolute top-2 -right-2 z-20 h-8 w-4 cursor-pointer bg-transparent"
                        aria-label={`Caballo ${num} y ${numDer}`}
                      >
                        {apuestas[claveCabDer] && <FichaPuesta monto={apuestas[claveCabDer]!} />}
                      </button>
                    )}

                    {/* Zona Caballo abajo (x18) — amplia e intuitiva */}
                    {claveCabAbajo && numAbajo && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverInfo({ nums: [num, numAbajo], texto: `Caballo ${num} / ${numAbajo} (paga x18)` })
                        }
                        onMouseLeave={() => setHoverInfo(null)}
                        onClick={(e) => {
                          e.stopPropagation()
                          colocarFicha(claveCabAbajo)
                        }}
                        className="absolute -bottom-2 left-2 z-20 h-4 w-8 cursor-pointer bg-transparent"
                        aria-label={`Caballo ${num} y ${numAbajo}`}
                      >
                        {apuestas[claveCabAbajo] && <FichaPuesta monto={apuestas[claveCabAbajo]!} />}
                      </button>
                    )}

                    {/* Zona Cuadro 4 números (x9) — amplia e intuitiva */}
                    {claveCuadro && numDer && numAbajo && numDiag && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverInfo({
                            nums: [num, numDer, numAbajo, numDiag],
                            texto: `Cuadro ${[num, numDer, numAbajo, numDiag].sort((a, b) => a - b).join(' / ')} (paga x9)`,
                          })
                        }
                        onMouseLeave={() => setHoverInfo(null)}
                        onClick={(e) => {
                          e.stopPropagation()
                          colocarFicha(claveCuadro)
                        }}
                        className="absolute -right-2.5 -bottom-2.5 z-30 size-5 cursor-pointer rounded-full bg-transparent"
                        aria-label={`Cuadro ${num}, ${numDer}, ${numAbajo}, ${numDiag}`}
                      >
                        {apuestas[claveCuadro] && <FichaPuesta monto={apuestas[claveCuadro]!} />}
                      </button>
                    )}
                  </div>
                )
              }),
            )}
          </div>

          {/* Docenas */}
          <div className="grid grid-cols-[54px_1fr_1fr_1fr] gap-1">
            <div />
            {(
              [
                ['docena1', '1ª 12 (x3)'],
                ['docena2', '2ª 12 (x3)'],
                ['docena3', '3ª 12 (x3)'],
              ] as const
            ).map(([clave, texto]) => (
              <button
                key={clave}
                type="button"
                onClick={() => colocarFicha(clave)}
                className="relative h-10 border border-oro/35 bg-fondo/70 text-xs font-semibold text-hueso hover:border-oro"
              >
                {texto}
                {apuestas[clave] && <FichaPuesta monto={apuestas[clave]!} />}
              </button>
            ))}
          </div>

          {/* Suertes sencillas */}
          <div className="grid grid-cols-[54px_repeat(6,minmax(0,1fr))] gap-1">
            <div />
            {(
              [
                ['bajo', '1 – 18'],
                ['par', 'PAR'],
                ['rojo', 'ROJO'],
                ['negro', 'NEGRO'],
                ['impar', 'IMPAR'],
                ['alto', '19 – 36'],
              ] as const
            ).map(([clave, texto]) => (
              <button
                key={clave}
                type="button"
                onClick={() => colocarFicha(clave)}
                className={`relative h-10 border text-xs font-bold ${
                  clave === 'rojo'
                    ? 'border-derrota/70 bg-red-800/80 text-white'
                    : clave === 'negro'
                      ? 'border-linea bg-zinc-950 text-hueso'
                      : 'border-oro/35 bg-fondo/70 text-hueso hover:border-oro'
                }`}
              >
                {texto}
                {apuestas[clave] && <FichaPuesta monto={apuestas[clave]!} />}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Indicador claro de la casilla / caballo / cuadro bajo el cursor */}
      <div className="flex min-h-6 items-center justify-between text-xs text-gris">
        <span>
          {hoverInfo ? (
            <b className="text-oro-brillo">{hoverInfo.texto}</b>
          ) : (
            'Pasa el ratón por el centro (Pleno x36), borde entre 2 (Caballo x18) o esquina entre 4 (Cuadro x9).'
          )}
        </span>
      </div>

      {/* Circuito ovalado de la rueda (Racetrack real con vecinos y sectores) */}
      <div className="grid gap-3 border border-oro/30 bg-fondo/70 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-oro">
            Circuito de la rueda (pasa el ratón para ver vecinos)
          </span>
          <div className="flex items-center gap-1">
            {([0, 1, 2] as const).map((v) => (
              <button
                key={v}
                type="button"
                disabled={girando}
                onClick={() => setVecinos(v)}
                className={`btn-sm border px-2.5 py-0.5 text-[11px] ${
                  vecinos === v
                    ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                    : 'border-linea/60 bg-carta text-gris'
                }`}
              >
                {v === 0 ? 'Solo 1' : `±${v} vecinos`}
              </button>
            ))}
          </div>
        </div>

        <CircuitoOvalado
          apuestas={apuestas}
          vecinos={vecinos}
          girando={girando}
          onPintarNumeros={(nums) =>
            colocarVariasFichas(nums.map((n) => `pleno:${n}` as ClaveApuestaRuleta))
          }
        />
      </div>

      {/* Fin del circuito */}
    </div>
  )
}
