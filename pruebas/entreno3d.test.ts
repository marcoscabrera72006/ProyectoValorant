import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ARMAS, DEADZONE_VALORANT, DISPARO_BOT, REACCION_BOT } from '../src/data/entreno3d'
import type { BlockGeometry, BotSpawn, Vec3 } from '../src/data/maps3d/types'
import { armaNueva, avanzarArma, cambiarArma, danoDe, desvioRecoil, disparar, errorMovimiento, recargar } from '../src/lib/armas3d'
import { avanzarBots, crearBots, ojosDe, OJOS_BOT, PARTES, rayoBots, sitioQuieto, type Mundo } from '../src/lib/bots3d'
import { buildCollidersFromGeometry, collidesXZ, createPlayerPhysicsState, updatePlayerMovement, type InputState } from '../src/lib/fpsMovement'
import { bordeZona, direccionDe, lineaLimpia, rayoCaja, rayoMundo } from '../src/lib/mundo3d'
import { cm360 } from '../src/lib/sensibilidad'
import type { Ajustes3D } from '../src/lib/ajustes3d'
import { apuntarDisparo, apuntarRonda, cuentaNueva, filaSesion3D, meritos3D, RECIENTES_JUGADOR, RECIENTES_ZONA, recientes3D, resumen3D } from '../src/lib/sesion3d'
import { diasBots } from '../src/lib/sesionAim'
import type { Sesion3D } from '../src/types'
import { semilla } from './azar'

const cerca = (a: number, b: number, margen = 1e-6) => assert.ok(Math.abs(a - b) <= margen, `${a} ≠ ${b}`)
const QUIETO: InputState = { w: false, a: false, s: false, d: false }
const bloque = (position: Vec3, size: Vec3, extra: Partial<BlockGeometry> = {}): BlockGeometry => ({ id: `${position}`, position, size, kind: 'wall', ...extra })
/** Una cámara y una velocidad de mentira: updatePlayerMovement solo usa x, y, z. */
const cuerpo = (x = 0, z = 0) => ({ camara: { position: { x, y: 0, z } }, velocidad: { x: 0, y: 0, z: 0 } })
type Cuerpo = ReturnType<typeof cuerpo>
const andar = (c: Cuerpo, teclas: Partial<InputState>, segundos: number, choques: ReturnType<typeof buildCollidersFromGeometry> = [], yaw = 0) => {
  let ultimo = { speed: 0, speedRatio: 0 }
  for (let t = 0; t < segundos - 1e-9; t += 1 / 60)
    ultimo = updatePlayerMovement(c.camara as never, c.velocidad as never, yaw, { ...QUIETO, ...teclas }, choques, 1 / 60)
  return ultimo
}

// ---------------------------------------------------------------- armas
test('el daño de cada arma es el de Valorant, también con la distancia de la Phantom', () => {
  for (const m of [5, 20, 60]) assert.deepEqual([danoDe(ARMAS.Vandal, 'cabeza', m), danoDe(ARMAS.Vandal, 'cuerpo', m)], [160, 40])
  const p = (m: number) => [danoDe(ARMAS.Phantom, 'cabeza', m), danoDe(ARMAS.Phantom, 'cuerpo', m)]
  assert.deepEqual([p(14.9), p(15), p(29.9), p(30)], [[156, 39], [140, 35], [140, 35], [124, 31]])
})
test('con el gatillo apretado salen las balas por segundo de cada arma, vaya a los fps que vaya', () => {
  for (const [arma, por] of [['Vandal', 9.75], ['Phantom', 11]] as const)
    for (const fps of [30, 60, 144, 240]) {
      const e = armaNueva(arma)
      let salen = disparar(e, 0, false, 0, 0.275, Math.random) ? 1 : 0
      for (let i = 1; i / fps < 2; i++) if (disparar(e, i / fps, true, 0, 0.275, Math.random)) salen++
      assert.ok(Math.abs(salen - Math.min(ARMAS[arma].cargador, 1 + Math.floor(2 * por))) <= 1, `${arma} a ${fps} fps: ${salen}`)
    }
})
test('a clics no se dispara más deprisa que con el gatillo apretado', () => {
  const e = armaNueva('Vandal')
  let salen = 0
  for (let t = 0; t < 2; t += 0.004) if (disparar(e, t, false, 0, 0.275, Math.random)) salen++
  assert.ok(salen <= 20, String(salen))
})
test('dos balas exactas, cuatro que suben y desde la séptima arriba, con vaivén', () => {
  const r = Array.from({ length: 25 }, (_, i) => desvioRecoil(i + 1))
  assert.deepEqual(r.slice(0, 2), [{ x: 0, y: 0 }, { x: 0, y: 0 }])
  for (let i = 2; i < 6; i++) { assert.equal(r[i].x, 0); assert.ok(r[i].y > r[i - 1].y) }
  const resto = r.slice(6)
  assert.ok(resto.every((d) => Math.abs(d.y - 3.6) <= 0.13 && Math.abs(d.x) <= 0.95))
  assert.ok(resto.some((d) => d.x > 0.5) && resto.some((d) => d.x < -0.5))
})
test('la ráfaga se olvida a los 0,40 s con la Vandal y a los 0,35 s con la Phantom', () => {
  for (const [arma, reset] of [['Vandal', 0.4], ['Phantom', 0.35]] as const) {
    const bala = (pausa: number) => {
      const e = armaNueva(arma)
      for (let i = 0; i < 4; i++) disparar(e, i * 0.12, false, 0, 0, Math.random)
      return disparar(e, 0.36 + pausa, false, 0, 0, Math.random)!.bala
    }
    assert.deepEqual([bala(reset - 0.02), bala(reset + 0.001)], [5, 1])
  }
})
test('recargar tarda, no se dispara mientras y no hace nada con el cargador lleno', () => {
  const e = armaNueva('Phantom')
  assert.equal(recargar(e, 0), false)
  for (let i = 0; i < 30; i++) assert.ok(disparar(e, i, false, 0, 0, Math.random))
  assert.equal(disparar(e, 31, false, 0, 0, Math.random), null)
  assert.equal(recargar(e, 31), true)
  assert.equal(recargar(e, 32), false)
  avanzarArma(e, 33.4)
  assert.equal(disparar(e, 33.4, false, 0, 0, Math.random), null)
  avanzarArma(e, 33.5)
  assert.deepEqual([e.balas.Phantom, e.recargaHasta], [30, null])
})
test('al cambiar de arma cada una guarda sus balas y se pierde la recarga a medias', () => {
  const e = armaNueva('Vandal')
  disparar(e, 0, false, 0, 0, Math.random)
  recargar(e, 1)
  assert.equal(cambiarArma(e, 'Vandal', 1), false)
  assert.equal(cambiarArma(e, 'Phantom', 1), true)
  avanzarArma(e, 9)
  assert.deepEqual(e.balas, { Vandal: 24, Phantom: 30 })
})

// ---------------------------------------------------------------- zona muerta y movimiento
test('la zona muerta: cero hasta el 27,5 % y de ahí a uno corriendo a tope', () => {
  assert.equal(DEADZONE_VALORANT, 0.275)
  assert.deepEqual([0, 0.2, 0.275].map((v) => errorMovimiento(v, 0.275)), [0, 0, 0])
  cerca(errorMovimiento(0.6375, 0.275), 0.5)
  assert.equal(errorMovimiento(1, 0.275), 1)
  assert.ok(errorMovimiento(0.01, 0) > 0)
})
test('parado, la primera bala va al centro exacto; corriendo, se abre', () => {
  const quieto = disparar(armaNueva('Vandal'), 0, false, 0.27, 0.275, Math.random)!
  assert.deepEqual([quieto.movimiento, quieto.recoil, quieto.desvio], [0, 0, { x: 0, y: 0 }])
  const corriendo = disparar(armaNueva('Vandal'), 0, false, 1, 0.275, () => 0.6)!
  assert.equal(corriendo.movimiento, 1)
  assert.ok(Math.hypot(corriendo.desvio.x, corriendo.desvio.y) > 2)
})
test('W va hacia donde se mira, a 5,4 m/s, y al soltar se frena en menos de dos décimas', () => {
  const c = cuerpo()
  cerca(andar(c, { w: true }, 1).speed, 5.4)
  assert.ok(c.camara.position.z < -4.5 && Math.abs(c.camara.position.x) < 1e-9)
  assert.equal(andar(c, {}, 0.2).speedRatio, 0)
  const girado = cuerpo()
  andar(girado, { w: true }, 1, [], Math.PI / 2)
  assert.ok(girado.camara.position.x < -4.5)
  const lado = cuerpo()
  andar(lado, { d: true }, 1)
  assert.ok(lado.camara.position.x > 4.5)
})
test('se resbala por las paredes sin atravesarlas, también por las giradas', () => {
  const recta = buildCollidersFromGeometry([bloque([0, 2, -3], [20, 4, 1])])
  const c = cuerpo()
  andar(c, { w: true, d: true }, 2, recta)
  assert.ok(c.camara.position.z >= -2.5 + 0.42 - 1e-6 && c.camara.position.x > 5)
  // Un muro a 45 grados que tapa el origen por delante.
  const girada = buildCollidersFromGeometry([bloque([0, 2, -3], [12, 4, 0.5], { rotationY: Math.PI / 4 })])
  assert.equal(collidesXZ(3, -6, 0.42, girada), true)
  assert.equal(collidesXZ(3, 0, 0.42, girada), false)
  const d = cuerpo()
  andar(d, { w: true }, 2, girada)
  assert.equal(collidesXZ(d.camara.position.x, d.camara.position.z, 0.42, girada), false)
  assert.ok(d.camara.position.z > -3)
})
test('por debajo de lo que está en alto se pasa; el suelo del site no estorba', () => {
  assert.equal(buildCollidersFromGeometry([bloque([0, 3, 0], [4, 0.4, 4]), bloque([0, 0.01, 0], [4, 0.02, 4], { kind: 'site-floor' })]).length, 0)
  assert.equal(buildCollidersFromGeometry([bloque([0, 0.5, 0], [4, 1, 4], { kind: 'box' })]).length, 1)
})
test('counter-strafe frena en seco mucho antes que soltar, walk y crouch reducen ritmo y saltar permite subir a cajas y rampas', () => {
  const sinContra = cuerpo()
  andar(sinContra, { d: true }, 0.5)
  const suelto = andar(sinContra, {}, 0.05)

  const conContra = cuerpo()
  andar(conContra, { d: true }, 0.5)
  const frenado = andar(conContra, { a: true }, 0.05)
  assert.ok(frenado.speedRatio < DEADZONE_VALORANT && frenado.speed < suelto.speed * 0.55)

  const sigilo = cuerpo()
  cerca(andar(sigilo, { w: true, walk: true }, 0.6).speed, 5.4 * 0.55, 0.02)

  // Salto encima de una caja de 1,1 m y subida por rampa
  const cajaBaja = buildCollidersFromGeometry([
    bloque([0, 0.55, -1.6], [2, 1.1, 2], { kind: 'box' }),
    bloque([4, 1.1, -2], [2, 2.2, 4], { kind: 'ramp', rampDir: '-z' }),
  ])
  const j = cuerpo(0, 0)
  const st = createPlayerPhysicsState(0)
  const enAire = updatePlayerMovement(j.camara as never, j.velocidad as never, 0, { ...QUIETO, jump: true, w: true }, cajaBaja, 1 / 60, undefined, st)
  assert.equal(enAire.grounded, false)
  assert.equal(enAire.accuracyRatio, 1)
  for (let i = 0; i < 60; i++) {
    updatePlayerMovement(j.camara as never, j.velocidad as never, 0, { ...QUIETO, w: i < 24 }, cajaBaja, 1 / 60, undefined, st)
  }
  assert.equal(st.grounded, true)
  cerca(st.feetY, 1.1, 0.02)

  // Agacharse baja la vista a ~1,15 m sobre la superficie actual
  for (let i = 0; i < 30; i++) {
    updatePlayerMovement(j.camara as never, j.velocidad as never, 0, { ...QUIETO, crouch: true }, cajaBaja, 1 / 60, undefined, st)
  }
  cerca(j.camara.position.y, 1.1 + 1.15, 0.03)
})

// ---------------------------------------------------------------- rayos
test('la mirilla y la bala limpia van al mismo sitio, y el recoil se mide en la pantalla', () => {
  assert.deepEqual(direccionDe(0, 0).map((n) => Math.round(n * 1e6) / 1e6 + 0), [0, 0, -1])
  const izquierda = direccionDe(Math.PI / 2, 0)
  cerca(izquierda[0], -1); cerca(izquierda[2], 0)
  cerca(direccionDe(0, 0.3)[1], Math.sin(0.3))
  // Mirando a 60 grados hacia abajo, un desvío de 3 grados sigue siendo de 3 grados.
  const [a, b] = [direccionDe(0.7, -1.05), direccionDe(0.7, -1.05, { x: 3, y: 0 })]
  cerca(Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) * 180 / Math.PI, 3, 1e-6)
})
test('las balas paran en paredes, cajas giradas y suelo', () => {
  const muro = rayoMundo([0, 1.62, 0], [0, 0, -1], [bloque([0, 2, -5], [4, 4, 1])])!
  assert.deepEqual([muro.distancia, muro.normal.map((n) => n + 0)], [4.5, [0, 0, 1]])
  cerca(rayoCaja([0, 1, 0], [0, 0, -1], [0, 1, -5], [2, 2, 2], Math.PI / 4)!.distancia, 5 - Math.SQRT2)
  assert.equal(rayoMundo([0, 1.62, 0], [0, 0, 1], [bloque([0, 2, -5], [4, 4, 1])]), null)
  const suelo = rayoMundo([0, 1.62, 0], direccionDe(0, -Math.PI / 4), [])!
  cerca(suelo.punto[1], 0); cerca(suelo.punto[2], -1.62)
})

// ---------------------------------------------------------------- bots
const TIPOS: BotSpawn[] = [
  { id: 'quieto', position: [0, 0, -10], facingAngle: 0, behavior: { type: 'static' } },
  { id: 'jiggle', position: [5, 0, -10], behavior: { type: 'jiggle', peekOffset: [1.8, 0], peekDuration: 0.4, hideDuration: 1, speed: 5 } },
  { id: 'strafe', position: [-5, 0, -10], behavior: { type: 'strafe', axis: 'z', range: 1.5, speed: 3 } },
]
const mundo = (m: Partial<Mundo> = {}): Mundo => ({ reaccion: null, movimiento: true, jugador: [0, 1.62, 0], solidos: [], azar: semilla(7), ...m })

test('la cabeza del bot está a la altura de la mirilla y manda sobre el cuerpo', () => {
  const [bot] = crearBots(TIPOS, semilla(1))
  const a = (y: number) => rayoBots([0, y, 0], [0, 0, -1], [bot], 99)?.zona ?? null
  assert.deepEqual([a(1.5), a(1.1), a(0.3), a(1.9)], ['cabeza', 'cuerpo', null, null])
  assert.equal(PARTES[0].centro[1], OJOS_BOT)
  assert.equal(rayoBots([0, 1.5, 0], [0, 0, -1], [bot], 5), null) // hay una pared antes
  bot.vida = 0
  assert.equal(rayoBots([0, 1.5, 0], [0, 0, -1], [bot], 99), null)
})
test('el quieto no se mueve, el jiggle asoma y se esconde, y el strafe no se sale de su tramo', () => {
  const bots = crearBots(TIPOS, semilla(3))
  const m = mundo()
  const xs: number[] = []
  const zs: number[] = []
  for (let i = 0; i < 60 * 20; i++) {
    avanzarBots(bots, 1 / 60, m)
    assert.deepEqual(bots[0].posicion, [0, 0, -10])
    xs.push(bots[1].posicion[0]); zs.push(bots[2].posicion[2])
  }
  cerca(Math.min(...xs), 5); cerca(Math.max(...xs), 6.8)
  cerca(Math.min(...zs), -11.5); cerca(Math.max(...zs), -8.5)
  const fuera = xs.filter((x) => x === 6.8).length / 60
  assert.ok(fuera > 3 && fuera < 8, `asomado ${fuera} s de 20`)
})
test('con el movimiento apagado nadie se mueve y el del jiggle se queda asomado', () => {
  const bots = crearBots(TIPOS, semilla(3))
  for (let i = 0; i < 200; i++) avanzarBots(bots, 1 / 60, mundo({ movimiento: false }))
  assert.deepEqual(bots.map((b) => b.posicion), TIPOS.map(sitioQuieto))
  assert.deepEqual(bots[1].posicion, [6.8, 0, -10])
})
test('en Modo Combate avisa al verte y dispara tras su reacción; en Chill, nunca', () => {
  for (const [nombre, reaccion] of Object.entries(REACCION_BOT)) {
    const bots = crearBots([TIPOS[0]], semilla(1))
    let aviso = -1
    let disparo = -1
    let balas = 0
    for (let i = 0; i < 240; i++) for (const s of avanzarBots(bots, 1 / 240, mundo({ reaccion }))) {
      if (s.tipo === 'alerta') aviso = i / 240
      else { balas++; if (disparo < 0) disparo = i / 240 }
    }
    assert.equal(aviso, 0)
    cerca(disparo, reaccion, 0.006)
    assert.equal(balas, 1 + Math.floor((1 - 1 / 240 - reaccion) / DISPARO_BOT.cadencia), nombre)
  }
  const chill = crearBots(TIPOS, semilla(1))
  for (let i = 0; i < 600; i++) assert.equal(avanzarBots(chill, 1 / 60, mundo()).length, 0)
})
test('la pared corta la vista, y al dejar de verte la reacción empieza de cero', () => {
  const muro = [bloque([0, 2, -5], [2, 4, 1])]
  const [bot] = crearBots([TIPOS[0]], semilla(1))
  assert.equal(lineaLimpia(ojosDe(bot), [0, 1.62, 0], muro), false)
  assert.equal(lineaLimpia(ojosDe(bot), [6, 1.62, 0], muro), true)
  let disparos = 0
  // Asoma 0,4 s y se esconde: con una reacción de 0,5 s no llega a disparar nunca.
  for (let i = 0; i < 600; i++) {
    const visto = i % 60 < 24
    for (const s of avanzarBots([bot], 1 / 60, mundo({ reaccion: 0.5, solidos: muro, jugador: visto ? [6, 1.62, 0] : [0, 1.62, 0] }))) if (s.tipo === 'disparo') disparos++
  }
  assert.equal(disparos, 0)
})
test('un bot en jiggle solo reacciona mientras está asomado', () => {
  const solidos = [bloque([5, 1.1, -8], [2.4, 2.2, 1], { kind: 'box' })]
  const [bot] = crearBots([TIPOS[1]], semilla(5))
  const m = mundo({ reaccion: 0.3, solidos, jugador: [5, 1.62, 0] })
  let alertas = 0
  for (let i = 0; i < 60 * 15; i++) {
    const antes = bot.posicion[0]
    for (const s of avanzarBots([bot], 1 / 60, m)) { if (s.tipo === 'alerta') alertas++; assert.ok(bot.posicion[0] > 5.5, `reacciona en ${antes}`) }
    if (bot.posicion[0] === 5) assert.equal(bot.viendo, null)
  }
  assert.ok(alertas >= 4)
})

// ---------------------------------------------------------------- sensibilidad
test('los centímetros por vuelta salen de la fórmula del panel', () => {
  cerca(cm360(800 * 0.4)!, (360 / (320 * 0.07)) * 2.54, 1e-9)
})

// ---------------------------------------------------------------- sesiones
const AJUSTES: Ajustes3D = { mapa: 'bind', site: 'A', modo: 'retake', arma: 'Vandal', combate: true, dificultad: 'Normal', movimiento: true, spike: true, guia: true, graficaError: true, deadzone: 0.275, calibracion: 1, sonido: true }
const ZONA = { mapa: 'bind', site: 'A', modo: 'retake' } as const
let n = 0
const sesion = (s: Partial<Sesion3D> = {}): Sesion3D => ({
  id: `s${n++}`, perfil_id: 'ana', ...ZONA, arma: 'Vandal', combate: true, dificultad: 'Normal', movimiento: true, spike: true, duracion: 90,
  rondas: 4, ganadas: 3, bajas: 12, cabeza: 8, cuerpo: 4, fallos: 8, limpios: 18, ms_medio: 20_000, ms_mejor: 15_000, sensibilidad: 0.4, meritos: 0,
  creado: '2026-12-24T12:00:00.000Z', ...s,
})
test('la fila guardada sale de lo contado; sin disparos ni rondas no se guarda nada', () => {
  const c = cuentaNueva(ZONA)
  c.ms = 40_000
  assert.equal(filaSesion3D(c, 'ana', AJUSTES, 0.4), null)
  const bala = (movimiento: number) => ({ arma: 'Phantom' as const, bala: 1, movimiento, recoil: 0, desvio: { x: 0, y: 0 } })
  apuntarDisparo(c, bala(0), 'cabeza'); apuntarDisparo(c, bala(0.4), 'cuerpo'); apuntarDisparo(c, bala(0), null)
  apuntarRonda(c, 'desactivada', 21_000.04, true); apuntarRonda(c, 'explota', 45_000, true); apuntarRonda(c, 'limpia', 15_000, true)
  const f = filaSesion3D(c, 'ana', AJUSTES, 0.4)!
  assert.deepEqual([f.mapa, f.site, f.modo, f.arma, f.duracion, f.rondas, f.ganadas], ['bind', 'A', 'retake', 'Phantom', 40, 3, 2])
  assert.deepEqual([f.cabeza, f.cuerpo, f.fallos, f.limpios, f.ms_medio, f.ms_mejor, f.combate, f.spike], [1, 1, 1, 2, 18_000, 15_000, true, true])
  apuntarRonda(c, 'limpia', 9_000, false)
  assert.equal(filaSesion3D(c, 'ana', AJUSTES, 0.4)!.combate, false)
  assert.equal(filaSesion3D({ ...c, zona: { ...ZONA, modo: 'entry' } }, 'ana', AJUSTES, 0.4)!.spike, false)
})
test('los méritos piden un minuto y diez disparos, y el de rondas solo vale en Combate', () => {
  assert.deepEqual(meritos3D(sesion()), ['hs', 'limpios', 'rondas'])
  assert.deepEqual(meritos3D(sesion({ combate: false, limpios: 10 })), ['hs'])
  assert.deepEqual(meritos3D(sesion({ cabeza: 1, limpios: 5, rondas: 2, ganadas: 2 })), [])
  assert.deepEqual(meritos3D(sesion({ duracion: 59 })), [])
  assert.deepEqual(meritos3D(sesion({ cabeza: 5, cuerpo: 2, fallos: 2, limpios: 9 })), [])
})
test('las sesiones 3D entran en el mismo tope de tres al día que las de aim', () => {
  const dias = diasBots([sesion({ meritos: 3 }), sesion({ meritos: 1 }), sesion({ meritos: 2 }), sesion({ meritos: 0 }), sesion({ duracion: 20, meritos: 3 }), sesion({ perfil_id: 'bea', meritos: 1 })])
  assert.deepEqual(dias.map((d) => [d.perfil_id, d.dia, d.sesiones, d.meritos, d.records]).sort(), [['ana', '2026-12-24', 3, 6, 0], ['bea', '2026-12-24', 1, 1, 0]])
})
test('de cada zona solo se leen las últimas, con un máximo por jugador', () => {
  const hora = (i: number) => new Date(Date.UTC(2026, 11, 1) + i * 60_000).toISOString()
  const una = Array.from({ length: 40 }, (_, i) => sesion({ creado: hora(i) }))
  const leidas = recientes3D(una)
  assert.equal(leidas.length, RECIENTES_ZONA)
  assert.equal(leidas[0].creado, hora(39))
  const muchas = Array.from({ length: 400 }, (_, i) => sesion({ creado: hora(i), mapa: `mapa-${i % 20}` }))
  assert.equal(recientes3D([...muchas, sesion({ perfil_id: 'bea' })]).length, RECIENTES_JUGADOR + 1)
})
test('el resumen de una zona suma los disparos y no hace la media de las medias', () => {
  const r = resumen3D([sesion({ cabeza: 9, cuerpo: 1, fallos: 0, limpios: 10 }), sesion({ cabeza: 0, cuerpo: 90, fallos: 10, limpios: 50, ms_mejor: 9_000 })])
  assert.deepEqual([r.hs, r.limpiosPct, r.ganadasPct, r.mejor, r.sesiones], [9, 54.5, 75, 9_000, 2])
  assert.equal(resumen3D([sesion({ rondas: 0, ganadas: 0, ms_medio: null, ms_mejor: null })]).ganadasPct, null)
})

test('la zona de plantar hecha de varios rectángulos se pinta con un solo borde', () => {
  const suelo = (x: number, z: number, ancho: number, fondo: number) => bloque([x, 0.01, z], [ancho, 0.02, fondo], { kind: 'site-floor' })
  const mide = (zonas: BlockGeometry[]) => bordeZona(zonas).reduce((s, [x1, z1, x2, z2]) => s + Math.abs(x2 - x1) + Math.abs(z2 - z1), 0)
  cerca(mide([suelo(0, 0, 4, 2)]), 12)
  cerca(mide([suelo(0, 0, 4, 2), suelo(4, 0, 4, 2)]), 20)
  // Una L: el lado largo solo pierde lo que toca al otro.
  cerca(mide([suelo(0, 0, 4, 2), suelo(-1, 2, 2, 2)]), 16)
})
