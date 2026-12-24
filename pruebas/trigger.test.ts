import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TRIGGER } from '../src/data/entreno'
import type { Punto } from '../src/lib/aim'
import { puntoBot } from '../src/lib/galeria'
import { mediaDe, precisionDe } from '../src/lib/marcador'
import { avanzarTrigger, dispararTrigger, nuevaTrigger, reanudarTrigger, type Momento, type PartidaTrigger } from '../src/lib/trigger'
import { DIFICULTADES } from '../src/data/entreno'
import { semilla } from './azar'

const LIMITES = { x: 1.257, y: 0.63, lejos: 30 }
const AL_AIRE: Punto = { x: 1, y: 0.4, z: 1 }
const aLa = (p: PartidaTrigger, v: number) => puntoBot(p.pies, 0, v)
const CABEZA = 1.72
const CUERPO = 1.35

/** Partida movida a mano, fotograma a fotograma, como hace el campo. */
function mesa(dificultad: PartidaTrigger['dificultad'] = 'Media', semillaAzar = 1) {
  const azar = semilla(semillaAzar)
  const m = (ms: number, rayo = AL_AIRE): Momento => ({ ms, rayo, limites: LIMITES, azar })
  let ahora = 0
  let p = nuevaTrigger(dificultad, m(0))
  const vistos: string[] = [p.estado]
  return {
    get p() { return p }, get ahora() { return ahora }, vistos,
    hasta(estado: PartidaTrigger['estado'], paso = 16) {
      for (let i = 0; p.estado !== estado; i++) {
        assert.ok(i < 1000, `No llega a ${estado}`)
        ahora += paso
        const antes = p
        p = avanzarTrigger(p, m(ahora)).partida
        if (p !== antes) vistos.push(p.estado)
      }
      return p
    },
    dispara(ms: number, rayo: Punto) { const r = dispararTrigger(p, m(ms, rayo)); p = r.partida; return r.evento },
    reanuda() { p = reanudarTrigger(p, m(ahora)) },
  }
}

test('impacto en la cabeza dentro de la ventana, con sus ms exactos', () => {
  const t = mesa()
  const { desde } = t.hasta('ACTIVE')
  const e = t.dispara(desde + 231.4, aLa(t.p, CABEZA))!
  assert.equal(e.tipo, 'cabeza')
  assert.ok(Math.abs(e.ms! - 231.4) < 1e-6)
  assert.equal(t.p.estado, 'HIT')
  assert.deepEqual([t.p.marcador.cabeza, t.p.marcador.cuerpo, t.p.marcador.fallos, t.p.marcador.racha], [1, 0, 0, 1])
  assert.ok(e.puntos > 150 && t.p.marcador.puntos === e.puntos)
})

test('el cuerpo cuenta aparte, y fallar dentro de la ventana es un fallo', () => {
  const t = mesa()
  t.hasta('ACTIVE')
  assert.equal(t.dispara(t.ahora + 300, aLa(t.p, CUERPO))!.tipo, 'cuerpo')
  t.hasta('WAITING'); t.hasta('ACTIVE')
  assert.equal(t.dispara(t.ahora + 300, AL_AIRE)!.tipo, 'fallo')
  assert.equal(t.p.estado, 'MISS')
  const { cabeza, cuerpo, fallos, racha, rachaMaxima } = t.p.marcador
  assert.deepEqual([cabeza, cuerpo, fallos, racha, rachaMaxima], [0, 1, 1, 0, 1])
  assert.equal(precisionDe(t.p.marcador), 50)
})

test('disparar antes de tiempo: ni impacto ni precisión, y se pierde la racha', () => {
  for (const estado of ['WAITING', 'WARNING'] as const) {
    const t = mesa()
    t.hasta('ACTIVE')
    t.dispara(t.ahora + 200, aLa(t.p, CABEZA))
    assert.equal(t.p.marcador.racha, 1)
    const puntos = t.p.marcador.puntos
    t.hasta('WAITING')
    if (estado === 'WARNING') t.hasta('WARNING')
    const activaba = estado === 'WAITING' ? t.p.hasta + t.p.aviso : t.p.hasta
    // Aunque la mirilla esté justo en la cabeza.
    const e = t.dispara(t.ahora + 10, aLa(t.p, CABEZA))!
    assert.equal(e.tipo, 'anticipado')
    assert.equal(e.ms, Math.round(activaba - t.ahora - 10), 'cuánto se ha adelantado')
    const { cabeza, anticipados, anticipos, fallos, racha, tiempos } = t.p.marcador
    assert.deepEqual([cabeza, anticipados, fallos, racha, tiempos.length, anticipos], [1, 1, 0, 0, 1, [e.ms]])
    assert.equal(t.p.marcador.puntos, puntos - 50)
    assert.equal(precisionDe(t.p.marcador), 100, 'los anticipados van aparte')
    t.hasta('WAITING')
  }
})

test('un clic hecho antes de que se pinte ACTIVE es anticipado, aunque llegue después', () => {
  const t = mesa()
  const { desde } = t.hasta('ACTIVE')
  const e = t.dispara(desde - 4, aLa(t.p, CABEZA))!
  assert.deepEqual([e.tipo, e.ms, t.p.estado], ['anticipado', 4, 'EARLY'])
})

test('sin disparar: caduca, corta la racha y pasa solo al siguiente bot', () => {
  const t = mesa()
  t.hasta('ACTIVE')
  t.dispara(t.ahora + 200, aLa(t.p, CABEZA))
  const { desde } = t.hasta('WAITING') && t.hasta('ACTIVE')
  t.hasta('EXPIRED')
  assert.ok(t.ahora - desde >= 1200 && t.ahora - desde < 1200 + 16, 'la ventana dura 1200 ms')
  assert.deepEqual([t.p.marcador.expirados, t.p.marcador.tardios, t.p.marcador.racha, t.p.marcador.fallos], [1, 0, 0, 0])
  assert.equal(t.dispara(t.ahora + 50, aLa(t.p, CABEZA))!.tipo, 'tardio')
  assert.equal(t.dispara(t.ahora + 80, aLa(t.p, CABEZA)), null, 'un segundo disparo ya no cuenta')
  assert.deepEqual([t.p.marcador.expirados, t.p.marcador.tardios, t.p.marcador.cabeza], [1, 1, 1])
  t.hasta('WAITING')
  assert.equal(t.p.bots, 2)
  assert.equal(precisionDe(t.p.marcador), 100, 'los expirados van aparte')
})

test('un clic pasada la ventana es tardío aunque el bot aún se vea activo', () => {
  const t = mesa()
  const { hasta } = t.hasta('ACTIVE')
  assert.equal(t.dispara(hasta + 1, aLa(t.p, CABEZA))!.tipo, 'tardio')
  assert.deepEqual([t.p.estado, t.p.marcador.expirados, t.p.marcador.tardios, t.p.marcador.cabeza], ['EXPIRED', 1, 1, 0])
})

test('cada bot admite un solo disparo', () => {
  const t = mesa()
  t.hasta('ACTIVE')
  t.dispara(t.ahora + 200, aLa(t.p, CABEZA))
  const { marcador } = t.p
  for (let i = 0; i < 5; i++) assert.equal(t.dispara(t.ahora + 210 + i, aLa(t.p, CABEZA)), null)
  assert.equal(t.p.marcador, marcador)
  t.hasta('WAITING')
  assert.equal(t.dispara(t.ahora - 5, aLa(t.p, CABEZA)), null, 'ni uno que llega tarde del bot anterior')
})

test('adivinar no vale como reacción', () => {
  const t = mesa()
  t.hasta('ACTIVE')
  assert.equal(t.dispara(t.ahora + 60, aLa(t.p, CABEZA))!.tipo, 'cabeza')
  assert.deepEqual([t.p.marcador.cabeza, t.p.marcador.tiempos.length, mediaDe(t.p.marcador.tiempos)], [1, 0, null])
})

test('los tiempos se respetan, varían y todos los estados se ven', () => {
  const esperas = new Set<number>()
  const avisos = new Set<number>()
  for (let s = 0; s < 300; s++) {
    const t = mesa('Media', s)
    const espera = t.p.hasta - t.p.desde
    assert.ok(espera >= 800 && espera <= 2500 && t.p.aviso >= 350 && t.p.aviso <= 900)
    esperas.add(Math.round(espera)); avisos.add(Math.round(t.p.aviso))
  }
  assert.ok(esperas.size > 200 && avisos.size > 150)
  const t = mesa()
  // Un parón de tres segundos no se salta ningún estado.
  t.hasta('EXPIRED', 3000)
  assert.deepEqual(t.vistos, ['WAITING', 'WARNING', 'ACTIVE', 'EXPIRED'])
})

test('volver de una pausa cambia de bot sin tocar el marcador', () => {
  const t = mesa()
  t.hasta('ACTIVE')
  const { marcador } = t.p
  t.reanuda()
  assert.equal(t.p.estado, 'WAITING')
  assert.equal(t.p.marcador, marcador)
  assert.equal(t.p.bots, 0)
})

test('el bot sale cerca del centro en todas las dificultades, también en un móvil', () => {
  assert.deepEqual(DIFICULTADES.map((d) => TRIGGER[d].ventana), [1400, 1200, 1000, 800])
  for (const dificultad of DIFICULTADES) for (const lejos of [8, 30]) {
    const azar = semilla(3)
    for (let i = 0; i < 200; i++) {
      const { pies } = nuevaTrigger(dificultad, { ms: 0, rayo: AL_AIRE, azar, limites: { x: 0.6, y: 0.7, lejos } })
      assert.ok(Math.abs(pies.x / pies.z) <= 0.0851 && pies.z <= lejos && pies.z > 3)
    }
  }
})
