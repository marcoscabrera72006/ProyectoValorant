import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { COLORES_BOLA } from '../data/bolas'
import { colorBolas, seConfunde } from '../lib/colorBolas'
import { leerPaleta } from '../lib/escenaAim'
import { useStore } from '../lib/store'

/** El color de las bolas de Gridshot y Microshot de quien usa la web. Se guarda en su perfil. */
export function ColorBolas() {
  const { yo, editar } = useStore()
  // Lo que se está probando en la paleta del navegador, que todavía no se ha guardado.
  const [probando, setProbando] = useState<string | null>(null)
  const guardado = colorBolas(yo)
  const color = probando ?? guardado
  const suyo = !COLORES_BOLA.some((c) => c.color === color)
  const pared = leerPaleta().carta

  const guardar = async (nuevo: string) => {
    if (nuevo !== guardado) await editar('perfiles', yo!.id, { color_bolas: nuevo })
    setProbando(null)
  }
  // El `onChange` de React salta con cada movimiento dentro de la paleta. El `change` del navegador, solo al cerrarla.
  const paleta = useRef<HTMLInputElement>(null)
  const alCerrar = useEffectEvent((nuevo: string) => void guardar(nuevo))
  useEffect(() => {
    const el = paleta.current!
    const oir = () => alCerrar(el.value)
    el.addEventListener('change', oir)
    return () => el.removeEventListener('change', oir)
  }, [])

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="grid size-24 shrink-0 place-items-center border border-linea bg-carta" aria-hidden>
        <span className="size-14 rounded-full" style={{ backgroundColor: color }} />
      </div>
      <div className="grid min-w-0 gap-2">
        <span className="text-sm font-medium">Color de las bolas</span>
        <div role="group" aria-label="Color de las bolas" className="flex flex-wrap items-center gap-1.5">
          {COLORES_BOLA.map((c) => (
            <button key={c.color} type="button" aria-label={c.nombre} title={c.nombre} aria-pressed={c.color === color} onClick={() => void guardar(c.color)}
              className={`grid size-9 place-items-center rounded-full border-2 ${c.color === color ? 'border-hueso' : 'border-transparent hover:border-linea'}`}>
              <span className="size-6 rounded-full" style={{ backgroundColor: c.color }} />
            </button>
          ))}
          <label className={`flex min-h-9 cursor-pointer items-center gap-2 border-2 bg-alza px-2.5 text-sm hover:bg-linea has-focus-visible:outline-2 has-focus-visible:outline-hueso ${suyo ? 'border-hueso' : 'border-transparent'}`}>
            <input ref={paleta} type="color" className="size-6 cursor-pointer appearance-none border-0 bg-transparent p-0" value={color} onChange={(e) => setProbando(e.target.value)} />
            Otro color
          </label>
        </div>
        <p className={`text-sm ${seConfunde(color, pared) ? 'text-ambar' : 'text-gris'}`} role="status">
          {seConfunde(color, pared) ? 'Este color se confunde con la pared: te costará ver las bolas.' : 'Es solo tuyo y se guarda en tu perfil.'}
        </p>
      </div>
    </div>
  )
}
