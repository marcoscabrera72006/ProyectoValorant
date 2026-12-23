import { useMemo, useState } from 'react'
import { Crown, Sparkles } from 'lucide-react'
import { campeonesDeSemana, desbloqueosDePerfil, TITULOS_CATALOGO } from '../lib/competicion'
import { useStore } from '../lib/store'
import { hoy } from '../lib/util'
import { ChapaSvg, claseMarcoTarjeta, ModalCosmeticos, TituloRocket } from './CosmeticosPerfil'
import { Avatar } from './ui'

/** Vista limpia centrada únicamente en Recompensas Semanales y Personalización del perfil. */
export function PanelCompeticion() {
  const { db, yo } = useStore()
  const hoyIso = hoy()
  const [abriendoCosm, setAbriendoCosm] = useState(false)

  const coronas = useMemo(() => campeonesDeSemana(db, hoyIso), [db, hoyIso])
  const desb = useMemo(() => desbloqueosDePerfil(db, yo!, hoyIso), [db, yo, hoyIso])

  const cosm = yo!.cosmeticos
  const tituloActivo = cosm?.titulo && desb.titulos.has(cosm.titulo) ? cosm.titulo : null
  const marcoActivo = cosm?.marco && desb.marcos.has(cosm.marco) ? cosm.marco : null
  const chapasActivas = (cosm?.chapas ?? []).filter((c) => desb.chapas.has(c)).slice(0, 3)

  return (
    <div className="grid gap-6">
      {/* 1. Tu personalización actual + acceso directo al vestuario */}
      <section className={`carta flex flex-wrap items-center justify-between gap-5 ${claseMarcoTarjeta(marcoActivo)}`}>
        <div className="flex min-w-0 items-center gap-4">
          <Avatar perfil={yo!} grande />
          <div className="min-w-0">
            <p className="text-xs text-gris">Tu estilo equipado · Rango <b className="text-hueso">{desb.nivelNombre}</b></p>
            <h2 className="truncate text-3xl">{yo!.nombre}</h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              {tituloActivo ? <TituloRocket id={tituloActivo} /> : <span className="text-xs text-gris">Sin título equipado</span>}
              {chapasActivas.length > 0 && (
                <span className="inline-flex items-center gap-1">
                  {chapasActivas.map((c) => <ChapaSvg key={c} id={c} tamano={20} />)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <p className="text-right text-xs text-gris">
            <b className="block text-sm text-hueso">{desb.titulos.size}/{TITULOS_CATALOGO.length} títulos</b>
            desbloqueados
          </p>
          <button className="btn-rojo" onClick={() => setAbriendoCosm(true)}>
            <Sparkles size={16} />Personalizar mi perfil
          </button>
        </div>
      </section>

      {/* 2. Recompensas de la semana (separadas del rango permanente) */}
      <section className="grid gap-4">
        <div>
          <h2 className="inline-flex items-center gap-2 text-3xl">
            <Crown size={22} className="text-ambar" aria-hidden />
            Recompensas de la semana
          </h2>
          <p className="text-sm text-gris">
            Van aparte del rango: quien lidera cada corona de lunes a domingo desbloquea el marco dorado, la chapa Corona y títulos brillantes exclusivos hasta la semana siguiente.
          </p>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {coronas.map((c) => (
            <li key={c.id} className="carta grid gap-3 border-t-2 border-ambar/70">
              <div>
                <p className="text-xs font-semibold tracking-wider text-ambar uppercase">{c.nombre}</p>
                <p className="text-xs text-gris">{c.descripcion}</p>
              </div>
              {c.ganador ? (
                <div className="flex items-center gap-3">
                  <Avatar perfil={c.ganador} />
                  <div className="min-w-0">
                    <p className="truncate font-titulo text-2xl leading-none font-semibold">{c.ganador.nombre}</p>
                    <p className="truncate text-xs text-gris">{c.dato}</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gris">Sin ganador todavía</p>
              )}
            </li>
          ))}
        </ul>
      </section>

      {abriendoCosm && <ModalCosmeticos perfil={yo!} cerrar={() => setAbriendoCosm(false)} />}
    </div>
  )
}
