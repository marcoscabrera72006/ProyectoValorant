import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aCamara, focal, type Camara, type Punto } from '../src/lib/aim'
import { ALTO_BOT, DETALLES, dentro, MEDIO_ANCHO_BOT, SILUETA, zonaEn } from '../src/lib/bot'
import { enBot, gradosEntre, puntoBot, rayoDe, SUELO, zonaTocada } from '../src/lib/galeria'
import { semilla } from './azar'

test('cabeza, cuerpo y aire', () => {
  assert.equal(zonaEn(0, 1.72), 'HEAD')
  assert.equal(zonaEn(0.1, 1.72), 'HEAD')
  assert.equal(zonaEn(0, 1.54), 'BODY', 'el cuello es cuerpo')
  assert.equal(zonaEn(0, 1.35), 'BODY')
  assert.equal(zonaEn(-0.27, 1.2), 'BODY', 'un brazo')
  assert.equal(zonaEn(0.1, 0.3), 'BODY', 'una pierna')
  // Dentro del rectángulo que rodea al bot, pero fuera de su silueta.
  for (const [u, v] of [[0.2, 1.72], [0.13, 1.6], [0, 0.4], [0.3, 0.5], [0.3, 1.8], [0.215, 1]]) assert.equal(zonaEn(u, v), null, `${u}, ${v}`)
  assert.equal(zonaEn(0, 1.9), null)
  assert.equal(zonaEn(0, -0.1), null)
})

test('los detalles nunca se salen de la zona que dicen', () => {
  for (const d of DETALLES) {
    const zonas = SILUETA.filter((p) => p.zona === d.zona)
    d.puntos.forEach(([u1, v1], i) => {
      const [u2, v2] = d.puntos[(i + 1) % d.puntos.length]
      for (let t = 0; t <= 1; t += 0.1) {
        const [u, v] = [u1 + (u2 - u1) * t, v1 + (v2 - v1) * t]
        assert.ok(zonas.some((z) => dentro(u, v, z.puntos)), `${d.zona} ${d.material}: ${u.toFixed(3)}, ${v.toFixed(3)}`)
      }
    })
  }
  for (const [u, v] of SILUETA.flatMap((p) => p.puntos)) assert.ok(Math.abs(u) <= MEDIO_ANCHO_BOT && v >= 0 && v <= ALTO_BOT)
})

test('lo que se ve en pantalla es lo que se toca, desde cualquier ángulo', () => {
  const azar = semilla(7)
  const f = focal(1920)
  for (let i = 0; i < 4000; i++) {
    const pies: Punto = { x: (azar() - 0.5) * 30, y: SUELO + azar() * 3, z: 5 + azar() * 25 }
    const camara: Camara = { giro: (Math.atan2(pies.x, pies.z) * 180) / Math.PI + (azar() - 0.5) * 60, inclinacion: (azar() - 0.5) * 30 }
    const [u, v] = [(azar() - 0.5) * 0.8, azar() * 2]
    const enPantalla = aCamara(puntoBot(pies, u, v), camara)
    const rayo = rayoDe(camara, (f * enPantalla.x) / enPantalla.z, (-f * enPantalla.y) / enPantalla.z, f)
    const en = enBot(pies, rayo)!
    assert.ok(Math.hypot(en.u - u, en.v - v) < 1e-9, 'pintar y disparar son la misma cuenta')
    assert.equal(zonaTocada(pies, rayo), zonaEn(en.u, en.v))
  }
})

test('la mirilla centrada apunta al frente, y de espaldas no se toca nada', () => {
  assert.deepEqual(rayoDe({ giro: 0, inclinacion: 0 }), { x: 0, y: 0, z: 1 })
  const bot = { x: 0, y: SUELO, z: 10 }
  assert.equal(zonaTocada(bot, rayoDe({ giro: 0, inclinacion: 0 })), 'HEAD', 'a la altura de los ojos está la cabeza')
  assert.equal(zonaTocada(bot, rayoDe({ giro: 0, inclinacion: -3 })), 'BODY')
  assert.equal(zonaTocada(bot, rayoDe({ giro: 5, inclinacion: 0 })), null)
  assert.equal(zonaTocada(bot, rayoDe({ giro: 180, inclinacion: 0 })), null)
  assert.ok(Math.abs(gradosEntre(rayoDe({ giro: 10, inclinacion: 0 }), rayoDe({ giro: 40, inclinacion: 0 })) - 30) < 1e-9)
})
