/** Cádiz dibujada como si fuera un mapa de Valorant: casco antiguo, istmo y playa. */
const COSTA = 'M58 128 L84 82 L138 52 L204 44 L256 70 L280 118 L322 150 L392 178 L468 226 L540 290 L584 346 L572 372 L536 364 L462 304 L384 252 L312 218 L262 204 L232 220 L180 206 L138 214 L118 190 L132 164 L104 150 L70 156 Z'
const MANZANAS = [
  'M118 92 L160 76 L170 104 L132 122 Z', 'M184 68 L228 72 L236 100 L192 104 Z',
  'M150 140 L196 126 L206 160 L162 176 Z', 'M222 122 L254 122 L262 164 L228 172 Z',
  'M338 176 L374 190 L366 214 L330 200 Z', 'M400 204 L440 228 L428 254 L388 230 Z', 'M456 246 L490 276 L476 296 L442 268 Z',
]
const SITIOS: [string, number, number, 'start' | 'end'][] = [
  ['La Caleta', 96, 172, 'end'], ['Catedral', 214, 238, 'start'], ['Puerta Tierra', 306, 134, 'start'],
  ['La Victoria', 452, 204, 'start'], ['Cortadura', 596, 340, 'start'],
]

export function MapaCadiz({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 20 680 372" className={className} role="img" aria-label="La ciudad de Cádiz dibujada como un mapa de Valorant">
      <path d={COSTA} className="tras-trazo fill-carta" />
      <path d={COSTA} pathLength={1} className="trazo fill-none stroke-hueso" strokeWidth={2.5} strokeLinejoin="bevel" />
      <g className="tras-trazo">
        {MANZANAS.map((d) => <path key={d} d={d} className="fill-fondo stroke-linea" strokeWidth={1.5} />)}
        <path d="M84 112 L104 84 L116 132 L92 140 Z" className="fill-rojo/25 stroke-rojo" strokeWidth={2} />
        <text x={100} y={122} textAnchor="middle" className="fill-hueso font-titulo text-[28px] font-semibold">A</text>
        <path d="M510 272 L548 312 L532 336 L506 316 Z" className="fill-rojo/25 stroke-rojo" strokeWidth={2} />
        <text x={526} y={316} textAnchor="middle" className="fill-hueso font-titulo text-[28px] font-semibold">B</text>
        {SITIOS.map(([n, x, y, ancla]) => (
          <text key={n} x={x} y={y} textAnchor={ancla} className="fill-gris text-[14px] font-medium">{n}</text>
        ))}
      </g>
    </svg>
  )
}
