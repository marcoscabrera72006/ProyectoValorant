import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { useStore } from '../lib/store'
import { generarTarjetaPartidoPng, prepararDatosTarjeta } from '../lib/tarjetaPartido'
import { claveValorant, useValorantMedia } from '../lib/valorantApi'
import type { Partida, Stat } from '../types'
import { Modal } from './ui'

export function ModalTarjetaPartido({
  partida,
  stats,
  cerrar,
}: {
  partida: Partida
  stats: Stat[]
  cerrar: () => void
}) {
  const { db, avisar } = useStore()
  const { mapas, agentes } = useValorantMedia()
  const [dataUrl, setDataUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)

  const datos = useMemo(() => prepararDatosTarjeta(db, partida, stats), [db, partida, stats])

  useEffect(() => {
    let cancelado = false
    setDataUrl(null)
    setError(null)
    const splashMapa = mapas[claveValorant(datos.mapa)]?.splash
    const iconosAgentes: Record<string, string | undefined> = {}
    for (const j of datos.jugadores) {
      iconosAgentes[j.agente] = agentes[claveValorant(j.agente)]?.icono
    }
    generarTarjetaPartidoPng(datos, { splashMapa, iconosAgentes })
      .then((url) => {
        if (!cancelado) setDataUrl(url)
      })
      .catch((err) => {
        if (!cancelado) setError(err instanceof Error ? err.message : 'No se pudo generar la tarjeta.')
      })
    return () => {
      cancelado = true
    }
  }, [datos, mapas, agentes])

  const descargar = () => {
    if (!dataUrl) return
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `el-melo-${datos.mapa.toLowerCase().replace(/\s+/g, '-')}-${datos.favor}-${datos.contra}.png`
    a.click()
    avisar('Tarjeta PNG descargada')
  }

  const copiarImagen = async () => {
    if (!dataUrl) return
    try {
      const res = await fetch(dataUrl)
      const blob = await res.blob()
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        setCopiado(true)
        avisar('Imagen copiada: pégala directo en Discord o WhatsApp')
        setTimeout(() => setCopiado(false), 2000)
        return
      }
      descargar()
    } catch {
      descargar()
    }
  }

  return (
    <Modal titulo={`Tarjeta de partido · ${datos.mapa} (${datos.favor}–${datos.contra})`} cerrar={cerrar} grande>
      <div className="grid gap-4">
        {error ? (
          <p className="border-l-4 border-rojo bg-fondo p-4 text-sm text-rojo">{error}</p>
        ) : !dataUrl ? (
          <div className="grid aspect-video w-full place-items-center border border-linea/50 bg-fondo text-sm text-gris">
            Generando tarjeta en alta resolución…
          </div>
        ) : (
          <img
            src={dataUrl}
            alt={`Tarjeta del partido en ${datos.mapa} (${datos.favor}-${datos.contra})`}
            className="w-full border border-linea/70 bg-fondo"
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-gris">1200×675 PNG listo para Discord, WhatsApp o redes.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-gris" disabled={!dataUrl} onClick={() => void copiarImagen()}>
              {copiado ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
              {copiado ? 'Copiada' : 'Copiar imagen'}
            </button>
            <button type="button" className="btn-rojo" disabled={!dataUrl} onClick={descargar}>
              <Download size={15} aria-hidden />Descargar PNG
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
