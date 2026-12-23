import { useMemo, useState } from 'react'
import { Check, Lock } from 'lucide-react'
import {
  CHAPAS_CATALOGO,
  desbloqueosDePerfil,
  MARCOS_CATALOGO,
  TITULOS_CATALOGO,
  type TonoTitulo,
} from '../lib/competicion'
import { useStore } from '../lib/store'
import { hoy } from '../lib/util'
import type { CosmeticosPerfil as TipoCosmeticos, MarcoPerfil, Perfil } from '../types'
import { FondoMapa } from './MediaValorant'
import { Avatar, Formulario, Modal } from './ui'

const CLASES_TITULO: Record<TonoTitulo, string> = {
  oro: 'text-ambar [text-shadow:0_0_10px_color-mix(in_srgb,var(--color-ambar)_70%,transparent)]',
  rojo: 'text-rojo [text-shadow:0_0_10px_color-mix(in_srgb,var(--color-rojo)_75%,transparent)]',
  verde: 'text-verde [text-shadow:0_0_10px_color-mix(in_srgb,var(--color-verde)_70%,transparent)]',
  cian: 'text-rango-platino [text-shadow:0_0_10px_color-mix(in_srgb,var(--color-rango-platino)_75%,transparent)]',
  morado: 'text-rango-diamante [text-shadow:0_0_10px_color-mix(in_srgb,var(--color-rango-diamante)_75%,transparent)]',
  hueso: 'text-hueso/85',
}

export function claseMarcoTarjeta(marco?: MarcoPerfil | null): string {
  if (marco === 'oro') return 'border-l-4 border-ambar shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-ambar)_35%,transparent)]'
  if (marco === 'rojo') return 'border-l-4 border-rojo shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-rojo)_35%,transparent)]'
  if (marco === 'verde') return 'border-l-4 border-verde shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-verde)_35%,transparent)]'
  if (marco === 'diamante') return 'border-l-4 border-rango-platino shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-rango-platino)_35%,transparent)]'
  return ''
}

/** Título equipable estilo Rocket League con brillo sutil en los colores del tema. */
export function TituloRocket({ id }: { id?: string | null }) {
  if (!id) return null
  const def = TITULOS_CATALOGO.find((t) => t.id === id)
  if (!def) return null
  return (
    <span className={`inline-block text-[11px] font-bold tracking-[0.14em] uppercase ${CLASES_TITULO[def.tono]}`}>
      {def.texto}
    </span>
  )
}

/** Chapas geométricas vectoriales estilo emblema táctico de Valorant (nítidas a cualquier tamaño). */
export function ChapaSvg({ id, tamano = 22 }: { id: string; tamano?: number }) {
  const info = CHAPAS_CATALOGO.find((c) => c.id === id)
  const titulo = info?.nombre ?? id

  const contenido = (() => {
    switch (id) {
      case 'corona':
        return (
          <>
            <polygon points="12,1 22,6 22,18 12,23 2,18 2,6" fill="var(--color-fondo)" stroke="var(--color-ambar)" strokeWidth="1.6" />
            <path d="M6 15.5L7.2 8.5L10.3 11.5L12 7L13.7 11.5L16.8 8.5L18 15.5Z" fill="var(--color-ambar)" />
          </>
        )
      case 'mira':
        return (
          <>
            <polygon points="12,1 22,6 22,18 12,23 2,18 2,6" fill="var(--color-fondo)" stroke="var(--color-rojo)" strokeWidth="1.6" />
            <circle cx="12" cy="12" r="4.5" fill="none" stroke="var(--color-rojo)" strokeWidth="1.6" />
            <path d="M12 5V8M12 16V19M5 12H8M16 12H19" stroke="var(--color-hueso)" strokeWidth="1.5" />
          </>
        )
      case 'llama':
        return (
          <>
            <polygon points="12,1 22,6 22,18 12,23 2,18 2,6" fill="var(--color-fondo)" stroke="var(--color-verde)" strokeWidth="1.6" />
            <path d="M12.3 5.5C15.5 8.2 16.5 10.7 16.5 13A4.5 4.5 0 1 1 7.5 13C7.5 11.2 8.5 9.6 10 8.5C9.8 10 10.6 10.8 11.4 10.8C10.9 8.7 11.4 7 12.3 5.5Z" fill="var(--color-verde)" />
          </>
        )
      case 'diana':
        return (
          <>
            <polygon points="12,1 22,6 22,18 12,23 2,18 2,6" fill="var(--color-fondo)" stroke="var(--color-rango-platino)" strokeWidth="1.6" />
            <circle cx="12" cy="12" r="5.5" fill="none" stroke="var(--color-rango-platino)" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="2.2" fill="var(--color-rojo)" />
          </>
        )
      case 'tactica':
        return (
          <>
            <polygon points="12,1 22,6 22,18 12,23 2,18 2,6" fill="var(--color-fondo)" stroke="var(--color-rango-platino)" strokeWidth="1.6" />
            <path d="M7 16L10.5 10L14 13L17 8" fill="none" stroke="var(--color-rango-platino)" strokeWidth="1.8" strokeLinecap="square" />
            <circle cx="17" cy="8" r="1.5" fill="var(--color-hueso)" />
          </>
        )
      case 'espadas':
        return (
          <>
            <polygon points="12,1 22,6 22,18 12,23 2,18 2,6" fill="var(--color-fondo)" stroke="var(--color-rojo)" strokeWidth="1.6" />
            <path d="M7 7L17 17M17 7L7 17" stroke="var(--color-rojo)" strokeWidth="2" strokeLinecap="square" />
            <circle cx="12" cy="12" r="2" fill="var(--color-hueso)" />
          </>
        )
      case 'estrella':
        return (
          <>
            <polygon points="12,1 22,6 22,18 12,23 2,18 2,6" fill="var(--color-fondo)" stroke="var(--color-ambar)" strokeWidth="1.6" />
            <polygon points="12,5.5 13.8,9.8 18.4,10.2 14.9,13.1 16,17.5 12,15.1 8,17.5 9.1,13.1 5.6,10.2 10.2,9.8" fill="var(--color-ambar)" />
          </>
        )
      default:
        return (
          <>
            <polygon points="12,1 22,6 22,18 12,23 2,18 2,6" fill="var(--color-fondo)" stroke="var(--color-rango-diamante)" strokeWidth="1.6" />
            <path d="M12 6.5L16.5 8.5V12.5C16.5 15.2 14.6 17.2 12 18C9.4 17.2 7.5 15.2 7.5 12.5V8.5Z" fill="var(--color-rango-diamante)" />
          </>
        )
    }
  })()

  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      className="shrink-0 select-none"
      role="img"
      aria-label={titulo}
    >
      <title>{titulo}</title>
      {contenido}
    </svg>
  )
}

/** Modal de personalización de cosméticos del jugador (título, marco, 3 chapas y fondo de mapa). */
export function ModalCosmeticos({ perfil, cerrar }: { perfil: Perfil; cerrar: () => void }) {
  const { db, editar, avisar } = useStore()
  const desb = useMemo(() => desbloqueosDePerfil(db, perfil, hoy()), [db, perfil])

  const inicial = perfil.cosmeticos ?? {}
  const [titulo, setTitulo] = useState<string>(inicial.titulo ?? '')
  const [marco, setMarco] = useState<MarcoPerfil>(inicial.marco ?? 'ninguno')
  const [chapas, setChapas] = useState<string[]>(inicial.chapas ?? [])
  const [fondoMapa, setFondoMapa] = useState<string>(inicial.fondo_mapa ?? '')

  const alternarChapa = (id: string) => {
    if (!desb.chapas.has(id)) return
    setChapas((prev) => {
      if (prev.includes(id)) return prev.filter((c) => c !== id)
      if (prev.length >= 3) return [...prev.slice(1), id]
      return [...prev, id]
    })
  }

  return (
    <Modal titulo={`Cosméticos de ${perfil.nombre}`} cerrar={cerrar} grande>
      <Formulario
        cerrar={cerrar}
        boton="Guardar estilo"
        guardar={async () => {
          const cosmeticos: TipoCosmeticos = {
            titulo: titulo && desb.titulos.has(titulo) ? titulo : null,
            marco: desb.marcos.has(marco) ? marco : 'ninguno',
            chapas: chapas.filter((c) => desb.chapas.has(c)).slice(0, 3),
            fondo_mapa: desb.fondoDesbloqueado && fondoMapa ? fondoMapa : null,
          }
          const ok = await editar('perfiles', perfil.id, { cosmeticos })
          if (ok) avisar('Perfil personalizado')
          return ok
        }}
      >
        {/* Vista previa en vivo de la tarjeta */}
        <div className={`relative overflow-hidden bg-fondo p-4 ${claseMarcoTarjeta(marco)}`}>
          {fondoMapa && <FondoMapa nombre={fondoMapa} />}
          <div className="relative flex items-center gap-3">
            <Avatar perfil={perfil} grande />
            <div className="min-w-0 flex-1">
              <p className="truncate font-titulo text-3xl leading-none font-semibold">{perfil.nombre}</p>
              <div className="mt-0.5 min-h-4">
                {titulo ? <TituloRocket id={titulo} /> : <span className="text-xs text-gris">Sin título equipado</span>}
              </div>
            </div>
            {chapas.length > 0 && (
              <div className="flex items-center gap-1.5">
                {chapas.map((c) => <ChapaSvg key={c} id={c} tamano={24} />)}
              </div>
            )}
          </div>
        </div>

        {/* 1. Títulos estilo Rocket League (separados: Rango vs. Semanales) */}
        <div className="grid gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-2xl">Títulos</h3>
            <span className="text-xs text-gris">Tu rango: <b className="text-hueso">{desb.nivelNombre}</b> · {desb.titulos.size}/{TITULOS_CATALOGO.length}</span>
          </div>

          <button
            type="button"
            onClick={() => setTitulo('')}
            className={`flex items-center justify-between border px-3 py-2 text-left text-xs ${
              !titulo ? 'border-hueso bg-alza text-hueso' : 'border-linea bg-fondo text-gris hover:bg-alza'
            }`}
          >
            <span>Sin título</span>
            {!titulo && <Check size={14} />}
          </button>

          <p className="text-xs font-semibold tracking-wider text-gris uppercase">Permanentes por rango de entreno</p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {TITULOS_CATALOGO.filter((t) => !t.semanal).map((t) => {
              const libre = desb.titulos.has(t.id)
              const activo = titulo === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={!libre}
                  onClick={() => setTitulo(t.id)}
                  className={`flex items-center justify-between gap-2 border px-3 py-2 text-left transition-colors ${
                    activo
                      ? 'border-hueso bg-alza'
                      : libre
                        ? 'border-linea bg-fondo hover:bg-alza'
                        : 'border-linea/50 bg-fondo/40 opacity-50'
                  }`}
                >
                  <div className="min-w-0">
                    <TituloRocket id={t.id} />
                    <p className="truncate text-[11px] text-gris">{t.requisito}</p>
                  </div>
                  {!libre ? <Lock size={14} className="shrink-0 text-gris" /> : activo && <Check size={14} className="shrink-0 text-verde" />}
                </button>
              )
            })}
          </div>

          <p className="mt-1 text-xs font-semibold tracking-wider text-ambar uppercase">Recompensas semanales (temporales)</p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {TITULOS_CATALOGO.filter((t) => t.semanal).map((t) => {
              const libre = desb.titulos.has(t.id)
              const activo = titulo === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={!libre}
                  onClick={() => setTitulo(t.id)}
                  className={`flex items-center justify-between gap-2 border px-3 py-2 text-left transition-colors ${
                    activo
                      ? 'border-ambar bg-alza'
                      : libre
                        ? 'border-ambar/50 bg-fondo hover:bg-alza'
                        : 'border-linea/50 bg-fondo/40 opacity-50'
                  }`}
                >
                  <div className="min-w-0">
                    <TituloRocket id={t.id} />
                    <p className="truncate text-[11px] text-gris">{t.requisito}</p>
                  </div>
                  {!libre ? <Lock size={14} className="shrink-0 text-gris" /> : activo && <Check size={14} className="shrink-0 text-verde" />}
                </button>
              )
            })}
          </div>
        </div>

        {/* 2. Marcos */}
        <div className="grid gap-2">
          <h3 className="text-2xl">Marco de tarjeta</h3>
          <div className="grid gap-1.5 sm:grid-cols-3">
            {MARCOS_CATALOGO.map((m) => {
              const libre = desb.marcos.has(m.id)
              const activo = marco === m.id
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={!libre}
                  onClick={() => setMarco(m.id)}
                  className={`flex items-center justify-between gap-2 bg-fondo px-3 py-2 text-left ${claseMarcoTarjeta(m.id)} ${
                    activo ? 'ring-2 ring-hueso' : libre ? 'hover:bg-alza' : 'opacity-45'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{m.nombre}</p>
                    <p className="truncate text-[11px] text-gris">{m.requisito}</p>
                  </div>
                  {!libre && <Lock size={13} className="shrink-0 text-gris" />}
                </button>
              )
            })}
          </div>
        </div>

        {/* 3. Chapas (hasta 3 equipables) */}
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-2xl">Chapas (máx. 3)</h3>
            <span className="text-xs text-gris">{chapas.length}/3 equipadas</span>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2 md:grid-cols-4">
            {CHAPAS_CATALOGO.map((c) => {
              const libre = desb.chapas.has(c.id)
              const puesta = chapas.includes(c.id)
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={!libre}
                  onClick={() => alternarChapa(c.id)}
                  className={`flex items-center gap-2.5 border p-2.5 text-left transition-colors ${
                    puesta
                      ? 'border-verde bg-alza'
                      : libre
                        ? 'border-linea bg-fondo hover:bg-alza'
                        : 'border-linea/40 bg-fondo/40 opacity-45'
                  }`}
                >
                  <ChapaSvg id={c.id} tamano={26} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{c.nombre}</p>
                    <p className="truncate text-[10px] text-gris">{c.requisito}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* 4. Fondo de mapa */}
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-2xl">Fondo de mapa favorito</h3>
            {!desb.fondoDesbloqueado && <span className="text-xs text-gris">Desbloqueado al llegar a Camarón sin Freír (50 XP)</span>}
          </div>
          <select
            className="campo"
            disabled={!desb.fondoDesbloqueado}
            value={fondoMapa}
            onChange={(e) => setFondoMapa(e.target.value)}
          >
            <option value="">Sin fondo de mapa</option>
            {db.mapas.map((m) => (
              <option key={m.id} value={m.nombre}>{m.nombre}</option>
            ))}
          </select>
        </div>
      </Formulario>
    </Modal>
  )
}
