import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MAPAS } from '../src/data/juego'
import { getActiveCompetitiveMaps3D, MAPS_3D } from '../src/data/maps3d/index'
import type { Site3DConfig, SiteScenario, TrainingMode, Vec2, Vec3 } from '../src/data/maps3d/types'
import { OJOS_BOT, PARTES } from '../src/lib/bots3d'
import { buildCollidersFromGeometry, collidesXZ, DEFAULT_MOVEMENT_CONFIG } from '../src/lib/fpsMovement'
import { esSolido, girarY, lineaLimpia } from '../src/lib/mundo3d'
import { DEFUSE_DISTANCIA } from '../src/lib/spike'

const { playerRadius: RADIO, eyeHeight: OJO } = DEFAULT_MOVEMENT_CONFIG
const CASILLA = 0.2
const zonas = Object.values(MAPS_3D).flatMap((mapa) => Object.values(mapa.sites).flatMap((site) =>
  (['entry', 'retake'] as TrainingMode[]).map((modo) => ({ nombre: `${mapa.name} ${site.site} ${modo}`, site, modo, escenario: site[modo] }))))
const cadaZona = (que: string, comprobar: (site: Site3DConfig, e: SiteScenario, modo: TrainingMode) => void) =>
  test(que, () => { for (const z of zonas) try { comprobar(z.site, z.escenario, z.modo) } catch (e) { throw new Error(`${z.nombre}: ${(e as Error).message}`) } })

/** Todo lo que se puede pisar andando desde un punto, en casillas de 20 cm. */
function pisable(site: Site3DConfig, [x0, z0]: Vec2) {
  const choques = buildCollidersFromGeometry(site.geometry)
  const vistas = new Map<string, Vec2>()
  const cola: [number, number][] = [[0, 0]]
  const mirar = (i: number, j: number) => {
    const clave = `${i},${j}`
    const p: Vec2 = [x0 + i * CASILLA, z0 + j * CASILLA]
    if (vistas.has(clave) || collidesXZ(p[0], p[1], RADIO, choques)) return
    vistas.set(clave, p)
    cola.push([i, j])
  }
  mirar(0, 0)
  for (let n = 0; n < cola.length && n < 60_000; n++) {
    const [i, j] = cola[n]
    mirar(i + 1, j); mirar(i - 1, j); mirar(i, j + 1); mirar(i, j - 1)
  }
  return [...vistas.values()]
}
const limites = (site: Site3DConfig) => {
  const xs = site.geometry.map((b) => b.position[0])
  const zs = site.geometry.map((b) => b.position[2])
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }
}
const lejos = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** Los puntos de una línea, cada 10 cm. */
const tramo = (a: Vec2, b: Vec2): Vec2[] => {
  const n = Math.max(1, Math.ceil(lejos(a, b) / 0.1))
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n])
}
/** Por dónde pasa cada bot, del principio al final de su movimiento. */
function recorrido(b: SiteScenario['bots'][number]): Vec3[] {
  const [x, y, z] = b.position
  const c = b.behavior
  if (c?.type === 'jiggle') return tramo([x, z], [x + c.peekOffset[0], z + c.peekOffset[1]]).map((p) => [p[0], y, p[1]])
  if (c?.type === 'strafe') return tramo(c.axis === 'x' ? [x - c.range, z] : [x, z - c.range], c.axis === 'x' ? [x + c.range, z] : [x, z + c.range]).map((p) => [p[0], y, p[1]])
  return [[x, y, z]]
}
const cabeza = ([x, y, z]: Vec3): Vec3 => [x, y + OJOS_BOT, z]
const encima = (site: Site3DConfig, [x, y, z]: Vec3) => site.geometry.filter(esSolido).some((b) => {
  const [lx, , lz] = girarY([x - b.position[0], 0, z - b.position[2]], Math.cos(b.rotationY ?? 0), -Math.sin(b.rotationY ?? 0))
  return Math.abs(lx) <= b.size[0] / 2 && Math.abs(lz) <= b.size[2] / 2 && Math.abs(b.position[1] + b.size[1] / 2 - y) < 0.02
})

test('cada mapa en rotación tiene su blockout, con todos sus sites', () => {
  const rotacion = MAPAS.filter((m) => m.en_rotacion)
  const mapas = getActiveCompetitiveMaps3D(rotacion.map((m) => m.nombre.toLowerCase()))
  assert.deepEqual(mapas.map((m) => [m.name, Object.keys(m.sites).length]), rotacion.map((m) => [m.nombre, m.sitios]))
  for (const [id, m] of Object.entries(MAPS_3D)) {
    assert.equal(m.id, id)
    for (const [letra, site] of Object.entries(m.sites)) assert.equal(site.site, letra)
  }
})
test('un mapa que sale de la rotación deja de salir, aunque tenga blockout', () => {
  assert.deepEqual(getActiveCompetitiveMaps3D(['bind', 'ascent']).map((m) => m.id), ['bind'])
  assert.deepEqual(getActiveCompetitiveMaps3D([]), [])
})
test('los bloques no repiten nombre y miden algo', () => {
  for (const m of Object.values(MAPS_3D)) for (const s of Object.values(m.sites)) {
    const ids = s.geometry.map((b) => b.id)
    assert.equal(new Set(ids).size, ids.length, `${m.name} ${s.site}`)
    assert.ok(s.geometry.every((b) => b.size.every((t) => t > 0) && [...b.position, ...b.size].every(Number.isFinite)), `${m.name} ${s.site}`)
    assert.ok(s.geometry.some((b) => b.kind === 'site-floor') && s.geometry.some((b) => b.kind === 'box'), `${m.name} ${s.site}`)
  }
})
cadaZona('la zona está cerrada: andando no se sale del blockout', (site, e) => {
  const l = limites(site)
  const suelo = pisable(site, [e.playerSpawn[0], e.playerSpawn[2]])
  assert.ok(suelo.length > 1500, `solo hay ${suelo.length} casillas`)
  assert.ok(suelo.every(([x, z]) => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1), 'hay un hueco en las paredes')
})
cadaZona('la ruta se puede andar entera y empieza donde apareces', (site, e) => {
  const choques = buildCollidersFromGeometry(site.geometry)
  const { path } = e.clearingRoute!
  assert.ok(lejos(path[0], [e.playerSpawn[0], e.playerSpawn[2]]) < 0.1, 'la ruta no sale del spawn')
  path.slice(1).forEach((b, i) => { for (const p of tramo(path[i], b)) assert.ok(!collidesXZ(p[0], p[1], RADIO - 0.03, choques), `choca en ${p.map((n) => n.toFixed(1))}`) })
})
cadaZona('cada paso de la ruta es de un bot, y desde su marca se le ve la cabeza', (site, e) => {
  const solidos = site.geometry.filter(esSolido)
  const { steps, path } = e.clearingRoute!
  assert.deepEqual(steps.map((s) => s.order), steps.map((_, i) => i + 1))
  assert.deepEqual(steps.map((s) => s.linkedBotId).sort(), e.bots.map((b) => b.id).sort())
  for (const s of steps) {
    assert.ok(path.slice(1).some((b, i) => tramo(path[i], b).some((p) => lejos(p, s.position) < 0.2)), `${s.label}: marca fuera de la ruta`)
    assert.ok(lineaLimpia([s.position[0], OJO, s.position[1]], s.aimTarget, solidos), `${s.label}: no se ve`)
    const bot = e.bots.find((b) => b.id === s.linkedBotId)!
    assert.ok(recorrido(bot).some((p) => Math.hypot(...cabeza(p).map((v, i) => v - s.aimTarget[i])) < 0.1), `${s.label}: apunta a otro sitio`)
  }
})
cadaZona('ningún bot atraviesa una pared ni flota', (site, e) => {
  const choques = buildCollidersFromGeometry(site.geometry)
  assert.equal(new Set(e.bots.map((b) => b.id)).size, e.bots.length)
  for (const b of e.bots) for (const p of recorrido(b)) {
    if (p[1] === 0) assert.ok(!collidesXZ(p[0], p[2], 0.28, choques), `${b.callout} atraviesa algo`)
    else assert.ok(encima(site, p), `${b.callout} flota`)
  }
})
cadaZona('nadie te ve nada más aparecer', (site, e) => {
  const solidos = site.geometry.filter(esSolido)
  const [x, , z] = e.playerSpawn
  for (const b of e.bots) for (const p of recorrido(b)) assert.ok(!lineaLimpia(cabeza(p), [x, OJO, z], solidos), `${b.callout} te ve`)
})
cadaZona('el que hace jiggle se esconde de verdad del sitio desde el que se le limpia', (site, e) => {
  const solidos = site.geometry.filter(esSolido)
  for (const b of e.bots) if (b.behavior?.type === 'jiggle') {
    const paso = e.clearingRoute!.steps.find((s) => s.linkedBotId === b.id)!
    assert.ok(!lineaLimpia([paso.position[0], OJO, paso.position[1]], cabeza(b.position), solidos), `${b.callout} se ve también escondido`)
  }
})
cadaZona('hay seis bots en Entry y cuatro o más en Retake, y no todos se quedan quietos', (_, e, modo) => {
  assert.ok(modo === 'entry' ? e.bots.length === 6 : e.bots.length >= 4, String(e.bots.length))
  assert.ok(e.bots.some((b) => b.behavior?.type !== 'static'))
  assert.ok(e.bots.every((b) => b.callout && b.callout.length <= 24))
})
cadaZona('en Retake la Spike está plantada en la zona de plantar y se llega a ella', (site, e, modo) => {
  if (modo === 'entry') { assert.equal(e.spikePosition, undefined); return }
  const [x, , z] = e.spikePosition!
  assert.ok(site.geometry.some((b) => b.kind === 'site-floor' && Math.abs(x - b.position[0]) <= b.size[0] / 2 && Math.abs(z - b.position[2]) <= b.size[2] / 2), 'fuera de la zona')
  assert.ok(!collidesXZ(x, z, 0.25, buildCollidersFromGeometry(site.geometry)), 'dentro de una caja')
  assert.ok(pisable(site, [e.playerSpawn[0], e.playerSpawn[2]]).some((p) => lejos(p, [x, z]) < DEFUSE_DISTANCIA / 2), 'no se llega')
})
test('la cabeza del bot está a la altura a la que apunta la guía', () => {
  assert.equal(PARTES[0].centro[1], OJOS_BOT)
})
