import { useEffect, useMemo, useState } from 'react'
import { Check, Search } from 'lucide-react'
import { obtenerTarjetasValorant, type TarjetaValorant } from '../lib/valorantApi'

const FILTROS_RAPIDOS = ['VCT', 'Champions', 'Oni', 'Prime', 'Reaver', 'Jett', 'Omen'] as const

/**
 * Selector compacto de Player Cards oficiales de Valorant en formato cuadrado (`smallart.png`)
 * para elegirla como foto de perfil sin salir del formulario.
 */
export function SelectorTarjetaValorant({
  activa,
  alElegir,
}: {
  activa: string | null
  alElegir: (uuid: string) => void
}) {
  const [catalogo, setCatalogo] = useState<TarjetaValorant[]>([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')

  useEffect(() => {
    let vivo = true
    void obtenerTarjetasValorant().then((lista) => {
      if (!vivo) return
      setCatalogo(lista)
      setCargando(false)
    })
    return () => { vivo = false }
  }, [])

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    const base = q ? catalogo.filter((c) => c.nombre.toLowerCase().includes(q)) : catalogo
    return base.slice(0, 48)
  }, [catalogo, busqueda])

  return (
    <div className="grid gap-2.5 border-t border-linea/60 pt-3">
      <div className="relative">
        <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gris" aria-hidden />
        <input
          className="campo min-h-9! py-1.5! pl-8! text-sm!"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar tarjeta de Valorant (VCT, Oni, Prime, Reyna…)"
        />
      </div>

      <div className="flex flex-wrap gap-1">
        {FILTROS_RAPIDOS.map((tag) => {
          const on = busqueda.toLowerCase() === tag.toLowerCase()
          return (
            <button
              key={tag}
              type="button"
              onClick={() => setBusqueda(on ? '' : tag)}
              className={`px-2 py-0.5 text-xs transition-colors ${on ? 'bg-hueso font-semibold text-fondo' : 'bg-alza text-gris hover:text-hueso'}`}
            >
              {tag}
            </button>
          )
        })}
      </div>

      {cargando ? (
        <p className="py-4 text-center text-xs text-gris">Cargando tarjetas oficiales…</p>
      ) : visibles.length === 0 ? (
        <p className="py-4 text-center text-xs text-gris">No hay tarjetas con ese nombre.</p>
      ) : (
        <div className="grid max-h-52 grid-cols-5 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-6">
          {visibles.map((c) => {
            const elegida = activa === c.uuid
            return (
              <button
                key={c.uuid}
                type="button"
                title={c.nombre}
                aria-label={c.nombre}
                aria-pressed={elegida}
                onClick={() => alElegir(c.uuid)}
                className={`relative aspect-square overflow-hidden bg-alza transition-transform hover:scale-[1.03] ${
                  elegida ? 'ring-2 ring-rojo ring-offset-1 ring-offset-fondo' : ''
                }`}
              >
                <img src={c.small} alt="" loading="lazy" className="size-full object-cover" />
                {elegida && (
                  <span className="absolute right-0.5 bottom-0.5 bg-rojo p-0.5 text-fondo" aria-hidden>
                    <Check size={10} strokeWidth={3} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
