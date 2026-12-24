import type { CSSProperties } from 'react'
import type { Perfil, RolJugador } from '../types'
import { auraDePerfil } from '../lib/rangos'
import { equipado } from '../lib/semanaAim'
import { useStore } from '../lib/store'
import { num } from '../lib/util'
import { agentePrincipal, agentesJugados, resumenJugador, type AgentePrincipal } from '../lib/vitrina'
import { InsigniaRango } from './InsigniaRango'
import { ArteAgente } from './MediaValorant'
import { InsigniaPremio, MarcoVitrina, TituloPremio } from './Premio'
import { Avatar, ICONO_ROL, IconoRol, Rolito } from './ui'

/** Color de cada rol, como texto: el fondo y la insignia lo toman con `current`. */
const TONO_ROL: Record<RolJugador, string> = {
  Duelista: 'text-rojo', Iniciador: 'text-ambar', Controlador: 'text-gris', Centinela: 'text-verde', Flex: 'text-hueso',
}

function porQue(origen: AgentePrincipal['origen'], partidas: number) {
  if (origen === 'fijado') return 'Su main'
  if (origen === 'pool') return 'El primero de su Main Pool'
  return `Su agente más jugado, ${partidas === 1 ? '1 partida' : `${partidas} partidas`}`
}

/** Cabecera del perfil: el agente a lo grande, quién es, sus números y los premios de aim que lleva puestos. */
export function VitrinaAgente({ perfil: p }: { perfil: Perfil }) {
  const { db } = useStore()
  const agente = agentePrincipal(db, p)
  const rol = agente?.rol ?? p.rol_principal
  const SiluetaRol = ICONO_ROL[rol]
  const { jugadas, kd, winrate, acs, hs, adr, aim } = resumenJugador(db, p.id)
  const { marco, titulo, insignia } = equipado(db, p)
  const aura = p.brillo_rango ? auraDePerfil(p) : null
  const estiloAura = aura ? ({ '--aura': aura.cssVar } as CSSProperties) : undefined
  const cifras: [string, string][] = [
    ...(kd !== null ? [['K/D medio', num(kd, 2)] as [string, string]] : []),
    ...(winrate !== null ? [['Victorias', `${num(winrate, 0)} %`] as [string, string], ['Partidas', String(jugadas.length)] as [string, string]] : []),
    ...(acs !== null ? [['ACS medio', num(acs, 0)] as [string, string]] : []),
    ...(hs !== null ? [['% HS', `${num(hs, 0)} %`] as [string, string]] : []),
    ...(adr !== null ? [['ADR medio', num(adr, 0)] as [string, string]] : []),
    ...(aim.Gridshot ? [['Récord Gridshot', num(aim.Gridshot.puntos, 0)] as [string, string]] : []),
    ...(aim.Microshot ? [['Récord Microshot', num(aim.Microshot.puntos, 0)] as [string, string]] : []),
  ]
  const silueta = <SiluetaRol className="absolute top-1/2 right-[8%] size-56 -translate-y-1/2 opacity-15 lg:size-96" strokeWidth={1} aria-hidden />

  return (
    <MarcoVitrina marco={marco}>
      <section
        style={estiloAura}
        className={`relative isolate overflow-hidden bg-carta ${aura ? 'aura-rango' : ''}`}
        aria-label={`Vitrina de ${p.nombre}`}
      >
        <div className={`pointer-events-none absolute inset-0 -z-10 ${aura ? aura.texto : TONO_ROL[rol]}`} aria-hidden>
          <div className="absolute inset-0 bg-linear-to-bl from-current/35 via-current/8 to-transparent" />
          <div className="absolute inset-x-0 top-0 h-80 sm:inset-y-0 sm:left-[42%] sm:h-auto">
            {agente ? <ArteAgente nombre={agente.nombre} alternativa={silueta} /> : silueta}
          </div>
          <div className="absolute inset-0 bg-linear-to-t from-carta from-40% via-carta/60 via-60% to-transparent to-80% sm:from-0% sm:via-carta/20 sm:via-30% sm:to-100%" />
          <div className="absolute inset-0 hidden bg-linear-to-r from-carta from-30% to-transparent to-65% sm:block" />
        </div>

        <div className="grid grid-cols-1 gap-8 p-5 pt-52 sm:min-h-[32rem] sm:content-between sm:p-8">
          <div className="sm:max-w-[62%]">
            <div className="flex items-start gap-4 sm:gap-5">
              {p.avatar && (
                <Avatar
                  perfil={p}
                  grande
                  className="mt-0.5 size-16! border border-linea/60 sm:size-[5.25rem]!"
                />
              )}
              <div className="min-w-0">
                <h1 className="text-[clamp(3rem,7.5vw,5.25rem)] leading-[.86] break-words [text-shadow:0_2px_24px_var(--color-fondo)]">{p.nombre}</h1>
                <p className="mt-2 break-words text-sm leading-none text-gris sm:text-[15px]">{p.riot_id || 'Sin Riot ID'}</p>
              </div>
            </div>
            {titulo && <div className="mt-3"><TituloPremio clave={titulo} /></div>}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <InsigniaRango rango={p.rango} rr={p.rr} />
              {p.rango_pico && <span className="text-[13px] text-gris">Pico: {p.rango_pico}</span>}
              {insignia && <InsigniaPremio clave={insignia} />}
            </div>
            <p className="mt-3 flex flex-wrap gap-x-4">
              <span className="font-semibold"><Rolito rol={p.rol_principal} /></span>
              {p.rol_secundario && <span className="text-gris"><Rolito rol={p.rol_secundario} /></span>}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {agente ? (
              <div className="flex items-center gap-3">
                <span className={`corte grid size-14 shrink-0 place-items-center bg-current ${TONO_ROL[rol]}`} title={agente.rol ?? undefined}>
                  <IconoRol rol={rol} size={28} oscuro className="text-fondo" />
                </span>
                <div className="min-w-0">
                  <h2 className="pt-1 text-5xl leading-[.8] break-words">{agente.nombre}</h2>
                  <p className="text-sm text-gris">{porQue(agente.origen, agentesJugados(db, p.id)[0]?.partidas ?? 0)}</p>
                </div>
              </div>
            ) : <p className="max-w-[45ch] text-gris">Su vitrina está esperando agente. Saldrá en cuanto elija su Main Pool o se apunte una partida.</p>}
            {cifras.length ? (
              <dl className="flex flex-wrap gap-x-8 gap-y-3">
                {cifras.map(([k, v]) => (
                  <div key={k}><dt className="text-sm text-gris">{k}</dt><dd className="font-titulo text-4xl leading-none font-semibold tabular-nums">{v}</dd></div>
                ))}
              </dl>
            ) : <p className="text-sm text-gris">Sus números saldrán con la primera partida apuntada o la primera marca de aim.</p>}
          </div>
        </div>
      </section>
    </MarcoVitrina>
  )
}
