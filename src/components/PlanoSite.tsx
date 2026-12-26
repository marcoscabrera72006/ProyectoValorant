import { bordeZona } from '../lib/mundo3d'
import type { Site3DConfig, TrainingMode } from '../data/maps3d/types'

/** El site visto desde arriba, dibujado con la misma geometría que se juega. La flecha es por donde entras. */
export function PlanoSite({ site, modo, className = '' }: { site: Site3DConfig; modo: TrainingMode; className?: string }) {
  const escenario = site[modo]
  const [px, , pz] = escenario.playerSpawn
  const xs = [px, ...site.geometry.flatMap((b) => [b.position[0] - b.size[0] / 2, b.position[0] + b.size[0] / 2])]
  const zs = [pz, ...site.geometry.flatMap((b) => [b.position[2] - b.size[2] / 2, b.position[2] + b.size[2] / 2])]
  const [x, z] = [Math.min(...xs) - 1, Math.min(...zs) - 1]
  const [ancho, alto] = [Math.max(...xs) + 1 - x, Math.max(...zs) + 1 - z]
  // De arriba abajo: lo alto tapa a lo bajo, como en el juego.
  const bloques = [...site.geometry].sort((a, b) => a.position[1] + a.size[1] / 2 - b.position[1] - b.size[1] / 2)
  return (
    <svg viewBox={`${x} ${z} ${ancho} ${alto}`} className={`bg-fondo ${className}`} role="img" aria-label={`Plano de ${site.name}: ${escenario.bots.length} bots`}>
      {bloques.map((b) => (
        <rect key={b.id} x={-b.size[0] / 2} y={-b.size[2] / 2} width={b.size[0]} height={b.size[2]}
          transform={`translate(${b.position[0]} ${b.position[2]}) rotate(${(-(b.rotationY ?? 0) * 180) / Math.PI})`}
          className={b.kind === 'site-floor' ? 'fill-rojo/20' : b.kind === 'accent' ? 'fill-rojo' : b.kind === 'ramp' ? 'fill-ambar/45' : b.kind === 'box' ? 'fill-gris/70' : 'fill-linea'}
          opacity={b.position[1] - b.size[1] / 2 > 1.8 ? 0.45 : 1} />
      ))}
      {bordeZona(site.geometry.filter((b) => b.kind === 'site-floor')).map(([x1, y1, x2, y2]) => <line key={`${x1} ${y1} ${x2} ${y2}`} {...{ x1, y1, x2, y2 }} className="stroke-rojo" strokeWidth="0.15" strokeLinecap="square" />)}
      {escenario.clearingRoute && <polyline points={escenario.clearingRoute.path.map((p) => p.join(',')).join(' ')} className="fill-none stroke-ambar" strokeWidth="0.25" strokeDasharray="0.6 0.4" />}
      {escenario.spikePosition && <circle cx={escenario.spikePosition[0]} cy={escenario.spikePosition[2]} r="0.6" className="fill-error-movimiento" />}
      {escenario.bots.map((b) => <circle key={b.id} cx={b.position[0]} cy={b.position[2]} r="0.6" className="fill-rojo" />)}
      <path d="M0 -1.1 L0.8 0.8 L0 0.35 L-0.8 0.8 Z" transform={`translate(${px} ${pz}) rotate(${(-escenario.playerInitialYaw * 180) / Math.PI})`} className="fill-verde" />
    </svg>
  )
}
