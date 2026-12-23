/**
 * La provincia de Cádiz dibujada como un mapa táctico de Valorant:
 * silueta limpia de la provincia (Bahía de Cádiz, Costa de la Luz, Sierra y Estrecho)
 * con Site A en La Caleta y Site B en Tarifa.
 */
const PROVINCIA = [
  // Sanlúcar y límite norte hacia la Sierra
  'M176 46 L232 40 L292 62 L358 46 L426 64 L478 88',
  // Sierra de Grazalema y límite este hacia el Campo de Gibraltar
  'L496 136 L470 186 L490 236 L466 278',
  // Bahía de Algeciras (muesca icónica del Estrecho)
  'L442 290 L432 268 L416 292 L396 312',
  // Punta de Tarifa (extremo sur)
  'L352 354 L326 350',
  // Costa de la Luz (Barbate, Trafalgar, Conil, Chiclana)
  'L280 314 L244 290 L220 252 L194 212',
  // Bahía de Cádiz y «La Tacita» (península de Cádiz)
  'L172 184 L144 176 L142 158 L174 162 L182 138',
  // Rota y Chipiona subiendo a Sanlúcar
  'L152 118 L140 88 L156 62 Z',
].join(' ')

/** Bloques limpios que forman los carriles tácticos (A, Mid y B) dentro de la provincia. */
const MANZANAS = [
  // Norte / Jerez
  'M202 82 L264 78 L272 122 L212 130 Z',
  // Sierra / interior NE
  'M324 84 L416 96 L408 144 L318 134 Z',
  // Mid (Medina / campiña central)
  'M256 164 L326 160 L334 212 L262 216 Z',
  // Interior este (Los Alcornocales)
  'M374 172 L442 180 L434 234 L368 226 Z',
  // Costa oeste hacia el sur (La Janda)
  'M246 240 L306 244 L298 286 L248 274 Z',
]

const SITIOS: [string, number, number, 'start' | 'middle' | 'end'][] = [
  ['Sanlúcar', 136, 54, 'end'],
  ['Jerez', 240, 110, 'middle'],
  ['Sierra', 494, 86, 'start'],
  ['La Caleta', 128, 174, 'end'],
  ['Algeciras', 476, 294, 'start'],
  ['Tarifa', 340, 376, 'middle'],
]

export function MapaCadiz({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 20 620 370" className={className} role="img" aria-label="La provincia de Cádiz dibujada como un mapa de Valorant">
      <path d={PROVINCIA} className="tras-trazo fill-carta" />
      <path d={PROVINCIA} pathLength={1} className="trazo fill-none stroke-hueso" strokeWidth={2.5} strokeLinejoin="bevel" />
      <g className="tras-trazo">
        {MANZANAS.map((d) => (
          <path key={d} d={d} className="fill-fondo stroke-linea" strokeWidth={1.5} />
        ))}

        {/* Site A: Bahía de Cádiz / La Caleta */}
        <path d="M180 154 L224 148 L228 194 L186 198 Z" className="fill-rojo/25 stroke-rojo" strokeWidth={2} />
        <text x={205} y={184} textAnchor="middle" className="fill-hueso font-titulo text-[28px] font-semibold">A</text>

        {/* Site B: Tarifa / Estrecho */}
        <path d="M320 286 L372 288 L364 334 L318 326 Z" className="fill-rojo/25 stroke-rojo" strokeWidth={2} />
        <text x={344} y={320} textAnchor="middle" className="fill-hueso font-titulo text-[28px] font-semibold">B</text>

        {SITIOS.map(([n, x, y, ancla]) => (
          <text key={n} x={x} y={y} textAnchor={ancla} className="fill-gris text-[14px] font-medium">{n}</text>
        ))}
      </g>
    </svg>
  )
}
