import { useMemo, useState } from 'react'
import { Check, Copy, Flame, Target, TriangleAlert, Trophy } from 'lucide-react'
import { generarInformeSemanal, informeADiscord } from '../lib/resumenSemanal'
import { useStore } from '../lib/store'
import { copiar, fechaCorta, num } from '../lib/util'
import { Avatar, Modal, Pestanas } from './ui'

/** Modal con el informe automático del equipo (7 o 30 días) listo para copiar en Discord. */
export function ModalInformeSemanal({ cerrar }: { cerrar: () => void }) {
  const { db, avisar } = useStore()
  const [periodo, setPeriodo] = useState<'7' | '30'>('7')
  const [copiado, setCopiado] = useState(false)

  const informe = useMemo(() => generarInformeSemanal(db, Number(periodo)), [db, periodo])
  const textoDiscord = useMemo(() => informeADiscord(informe), [informe])

  const alCopiar = async () => {
    if (await copiar(textoDiscord)) {
      setCopiado(true)
      avisar('Informe copiado para Discord')
      setTimeout(() => setCopiado(false), 2500)
    } else {
      avisar('No se pudo copiar al portapapeles', true)
    }
  }

  return (
    <Modal titulo="Informe del equipo" cerrar={cerrar} grande>
      <div className="grid gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Pestanas
            nombre="Periodo del informe"
            valor={periodo}
            cambiar={setPeriodo}
            opciones={[
              { v: '7', t: 'Últimos 7 días' },
              { v: '30', t: 'Últimos 30 días' },
            ]}
          />
          <span className="text-xs text-gris">
            {fechaCorta(informe.desde)} — {fechaCorta(informe.hasta)}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-linea/50 bg-fondo p-3.5">
            <p className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-gris uppercase">
              <span>Equipo</span>
              <Trophy size={13} className="text-verde" aria-hidden />
            </p>
            <p className="mt-1 font-titulo text-4xl leading-none font-bold tabular-nums">
              {informe.balanceEquipo.jugadas ? `${num(informe.balanceEquipo.winrate, 0)}%` : '–'}
            </p>
            <p className="mt-1 text-xs text-gris tabular-nums">
              {informe.balanceEquipo.jugadas
                ? `${informe.balanceEquipo.ganadas}V / ${informe.balanceEquipo.jugadas - informe.balanceEquipo.ganadas}D`
                : 'Sin partidas de equipo'}
            </p>
          </div>

          <div className="border border-linea/50 bg-fondo p-3.5">
            <p className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-gris uppercase">
              <span>MVP</span>
              <Flame size={13} className="text-rojo" aria-hidden />
            </p>
            {informe.mvp ? (
              <div className="mt-1.5 flex items-center gap-2">
                <Avatar perfil={informe.mvp.perfil} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{informe.mvp.perfil.nombre}</p>
                  <p className="text-xs text-gris tabular-nums">
                    {informe.mvp.acs !== null ? `${num(informe.mvp.acs, 0)} ACS · ` : ''}
                    {num(informe.mvp.kd, 2)} K/D
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-gris">Sin datos suficientes</p>
            )}
          </div>

          <div className="border border-linea/50 bg-fondo p-3.5">
            <p className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-gris uppercase">
              <span>Líder Aim</span>
              <Target size={13} className="text-ambar" aria-hidden />
            </p>
            <p className="mt-1 truncate font-titulo text-3xl leading-none font-bold">
              {informe.liderAim ? informe.liderAim.perfil.nombre : '–'}
            </p>
            <p className="mt-1 text-xs text-gris tabular-nums">
              {informe.liderAim ? `${num(informe.liderAim.puntos, 0)} puntos` : 'Sin marcas esta semana'}
            </p>
          </div>

          <div className="border border-linea/50 bg-fondo p-3.5">
            <p className="text-[11px] font-semibold tracking-wider text-gris uppercase">Mejor mapa</p>
            <p className="mt-1 truncate font-titulo text-3xl leading-none font-bold uppercase">
              {informe.mejorMapa ? informe.mejorMapa.nombre : '–'}
            </p>
            <p className="mt-1 text-xs text-gris tabular-nums">
              {informe.mejorMapa
                ? `${num(informe.mejorMapa.winrate, 0)}% (${informe.mejorMapa.ganadas}/${informe.mejorMapa.jugadas})`
                : 'Sin partidas'}
            </p>
          </div>
        </div>

        {informe.focoScrim && (
          <p className="flex items-center gap-2 border-l-4 border-ambar bg-fondo px-3.5 py-2.5 text-xs">
            <TriangleAlert size={14} className="shrink-0 text-ambar" aria-hidden />
            <span>
              Foco detectado para la próxima semana: <b className="text-ambar">{informe.focoScrim.fallo}</b> (repetido en {informe.focoScrim.seguidos} scrims seguidos).
            </span>
          </p>
        )}

        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wider text-gris uppercase">Vista previa para Discord</span>
            <button type="button" className="btn-rojo btn-sm" onClick={() => void alCopiar()}>
              {copiado ? <Check size={14} /> : <Copy size={14} />}
              {copiado ? 'Copiado' : 'Copiar para Discord'}
            </button>
          </div>
          <pre className="overflow-x-auto border border-linea/50 bg-fondo p-4 font-sans text-xs leading-relaxed whitespace-pre-wrap text-hueso/90">
            {textoDiscord}
          </pre>
        </div>
      </div>
    </Modal>
  )
}
