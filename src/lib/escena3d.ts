import * as THREE from 'three'
import { COLORES_3D as C, FOV_VERTICAL } from '../data/entreno3d'
import type { BlockGeometry, ClearingRoute, Vec2, Vec3 } from '../data/maps3d/types'
import { PARTES, type Bot } from './bots3d'
import { esSolido } from './mundo3d'
import { createSpikeVisual, type SpikeVisual } from './spikeVisual'

/**
 * Todo lo que se ve del entrenador 3D. El renderizador se crea una vez; al cambiar de site solo se cambian las piezas.
 * Aquí no hay reglas: qué se mueve, qué se rompe y qué cuenta lo decide partida3d.ts.
 */

const ALTURA_GUIA = 0.05
const TRAZADORES = 12
const MARCAS = 60
const S_TRAZADOR = 0.09
const S_CAIDA = 0.28
/** Dónde se ve el arma: abajo a la derecha, sin tapar el campo. */
const MANO: Vec3 = [0.3, -0.27, -0.72]
const ARRIBA = new THREE.Vector3(0, 1, 0)
const FRENTE = new THREE.Vector3(0, 0, 1)

function soltar(raiz: THREE.Object3D) {
  raiz.removeFromParent()
  raiz.traverse((o) => {
    const { geometry, material } = o as Partial<THREE.Mesh>
    geometry?.dispose()
    for (const m of [material ?? []].flat()) {
      const { map } = m as THREE.MeshBasicMaterial
      map?.dispose()
      m.dispose()
    }
  })
}

const matrizDe = (b: BlockGeometry) => new THREE.Matrix4().compose(
  new THREE.Vector3(...b.position), new THREE.Quaternion().setFromAxisAngle(ARRIBA, b.rotationY ?? 0), new THREE.Vector3(...b.size),
)

/** Las aristas de todas las cajas en un solo objeto: se leen las esquinas sin gastar una llamada de dibujo por caja. */
function aristas(bloques: BlockGeometry[], color: number, opacidad: number): THREE.LineSegments {
  const caja = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1))
  const base = caja.getAttribute('position')
  const puntos: number[] = []
  const p = new THREE.Vector3()
  for (const b of bloques) {
    const m = matrizDe(b)
    for (let i = 0; i < base.count; i++) puntos.push(...p.fromBufferAttribute(base, i).applyMatrix4(m).toArray())
  }
  caja.dispose()
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3))
  return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: opacidad }))
}

function instancias(bloques: BlockGeometry[], material: THREE.Material, color: number): THREE.InstancedMesh {
  const malla = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, bloques.length)
  bloques.forEach((b, i) => {
    malla.setMatrixAt(i, matrizDe(b))
    malla.setColorAt(i, new THREE.Color(b.color ?? color))
  })
  return malla
}

function crearSite(geometria: BlockGeometry[]): THREE.Group {
  const grupo = new THREE.Group()
  const limites = new THREE.Box3()
  for (const b of geometria) limites.union(new THREE.Box3(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5)).applyMatrix4(matrizDe(b)))
  const centro = limites.getCenter(new THREE.Vector3())
  const medida = limites.getSize(new THREE.Vector3())
  const lado = Math.ceil((Math.max(medida.x, medida.z) + 24) / 2) * 2

  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(lado, lado), new THREE.MeshLambertMaterial({ color: C.suelo }))
  suelo.rotation.x = -Math.PI / 2
  suelo.position.set(centro.x, 0, centro.z)
  // Sin una rejilla tenue, sobre un suelo liso no se nota a qué velocidad se va.
  const rejilla = new THREE.GridHelper(lado, lado / 2, C.borde, C.borde)
  rejilla.position.set(Math.round(centro.x), 0.012, Math.round(centro.z))
  rejilla.material.transparent = true
  rejilla.material.opacity = 0.26
  grupo.add(suelo, rejilla)

  const paredes = geometria.filter((b) => esSolido(b) && b.kind !== 'box')
  const cajas = geometria.filter((b) => b.kind === 'box')
  if (paredes.length) grupo.add(instancias(paredes, new THREE.MeshLambertMaterial(), C.pared), aristas(paredes, C.borde, 0.55))
  if (cajas.length) grupo.add(instancias(cajas, new THREE.MeshLambertMaterial(), C.caja), aristas(cajas, C.fondo, 0.7))
  for (const b of geometria.filter((g) => !esSolido(g))) {
    if (b.kind === 'accent') { grupo.add(instancias([b], new THREE.MeshBasicMaterial(), C.acento)); continue }
    const zona = instancias([b], new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.13, depthWrite: false }), C.acento)
    const [ancho, , fondo] = b.size
    const marco = new THREE.Group()
    marco.position.set(b.position[0], b.position[1] + b.size[1] / 2 + 0.006, b.position[2])
    marco.rotation.y = b.rotationY ?? 0
    for (const [x, z, w, d] of [[0, -fondo / 2, ancho, 0.09], [0, fondo / 2, ancho, 0.09], [-ancho / 2, 0, 0.09, fondo], [ancho / 2, 0, 0.09, fondo]]) {
      const tira = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: C.acento }))
      tira.rotation.x = -Math.PI / 2
      tira.position.set(x, 0, z)
      marco.add(tira)
    }
    grupo.add(zona, marco)
  }
  return grupo
}

// ---------------------------------------------------------------------------
// Bots
// ---------------------------------------------------------------------------
interface MallaBot { grupo: THREE.Group; visor: THREE.MeshBasicMaterial; aviso: THREE.Sprite; caida: number | null }

function crearAviso(): THREE.CanvasTexture {
  const lienzo = document.createElement('canvas')
  lienzo.width = lienzo.height = 64
  const ctx = lienzo.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(26, 6, 12, 34)
  ctx.fillRect(26, 46, 12, 12)
  return new THREE.CanvasTexture(lienzo)
}

function crearBot(): MallaBot {
  const grupo = new THREE.Group()
  const cuerpo = new THREE.MeshLambertMaterial({ color: C.bot })
  const oscuro = new THREE.MeshLambertMaterial({ color: C.botJuntas })
  const visor = new THREE.MeshBasicMaterial({ color: C.visor })
  PARTES.forEach((p, i) => {
    const geometria = p.forma === 'esfera' ? new THREE.SphereGeometry(p.tamano[0] / 2, 20, 14) : new THREE.BoxGeometry(...p.tamano)
    const malla = new THREE.Mesh(geometria, i === 0 || i === 1 ? cuerpo : oscuro)
    malla.position.set(...p.centro)
    grupo.add(malla)
  })
  // Los adornos van por dentro de la silueta o pegados a ella: no hay nada a lo que disparar que no cuente.
  const banda = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.04), visor)
  banda.position.set(0, 1.52, 0.145)
  const pecho = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.01), visor)
  pecho.position.set(0, 1.2, 0.143)
  const aviso = new THREE.Sprite(new THREE.SpriteMaterial({ map: crearAviso(), color: C.alerta, depthWrite: false }))
  aviso.position.set(0, 1.98, 0)
  aviso.scale.setScalar(0.42)
  aviso.visible = false
  grupo.add(banda, pecho, aviso)
  return { grupo, visor, aviso, caida: null }
}

// ---------------------------------------------------------------------------
// Guía de clearing
// ---------------------------------------------------------------------------
function texturaPaso(numero: number): THREE.CanvasTexture {
  const lienzo = document.createElement('canvas')
  lienzo.width = lienzo.height = 256
  const ctx = lienzo.getContext('2d')!
  ctx.fillStyle = ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 12
  ctx.beginPath()
  ctx.arc(128, 150, 74, 0, Math.PI * 2)
  ctx.globalAlpha = 0.28
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.stroke()
  // La punta mira a donde hay que apuntar.
  ctx.beginPath()
  ctx.moveTo(128, 8)
  ctx.lineTo(166, 62)
  ctx.lineTo(90, 62)
  ctx.fill()
  ctx.font = '700 104px Inter, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(numero), 128, 157)
  const t = new THREE.CanvasTexture(lienzo)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

interface MallaGuia { grupo: THREE.Group; pasos: Map<number, THREE.MeshBasicMaterial[]> }
function crearGuia({ path, steps }: ClearingRoute): MallaGuia {
  const grupo = new THREE.Group()
  const pasos = new Map<number, THREE.MeshBasicMaterial[]>()
  const tinta = (opacity: number) => new THREE.MeshBasicMaterial({ color: C.guia, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })
  const linea = tinta(0.3)
  const flecha = tinta(0.7)
  const enSuelo = (geometria: THREE.BufferGeometry, material: THREE.Material, [x, z]: Vec2, hacia: Vec2, altura: number) => {
    const m = new THREE.Mesh(geometria, material)
    m.position.set(x, altura, z)
    // Tumbado en el suelo y con su «arriba» hacia donde se va.
    m.rotation.set(-Math.PI / 2, Math.atan2(-hacia[0], -hacia[1]), 0, 'YXZ')
    m.renderOrder = Math.round(altura * 1000)
    grupo.add(m)
    return m
  }
  const punta = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.24, -0.18), new THREE.Vector2(0, 0.24), new THREE.Vector2(0.24, -0.18), new THREE.Vector2(0, -0.06)]))
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]]
    const hacia: Vec2 = [b[0] - a[0], b[1] - a[1]]
    const largo = Math.hypot(...hacia)
    if (!largo) continue
    enSuelo(new THREE.PlaneGeometry(0.16, largo), linea, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], hacia, ALTURA_GUIA)
    for (let d = 1; d < largo - 0.3; d += 1.8) enSuelo(punta, flecha, [a[0] + (hacia[0] * d) / largo, a[1] + (hacia[1] * d) / largo], hacia, ALTURA_GUIA + 0.004)
  }
  for (const s of steps) {
    const hacia: Vec2 = [s.aimTarget[0] - s.position[0], s.aimTarget[2] - s.position[1]]
    const disco = new THREE.MeshBasicMaterial({ map: texturaPaso(s.order), color: C.guia, transparent: true, opacity: 0.9, depthWrite: false })
    enSuelo(new THREE.PlaneGeometry(1.15, 1.15), disco, s.position, hacia, ALTURA_GUIA + 0.012)
    // Un aro pequeño en el sitio exacto al que hay que llevar la mirilla.
    const diana = tinta(0.65)
    const aro = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.12, 24), diana)
    aro.position.set(...s.aimTarget)
    aro.lookAt(s.position[0], 1.62, s.position[1])
    grupo.add(aro)
    pasos.set(s.order, [disco, diana])
  }
  return { grupo, pasos }
}

// ---------------------------------------------------------------------------
// El arma en la mano: un bloque sencillo y propio, para notar el retroceso y el cambio.
// ---------------------------------------------------------------------------
function crearArma(silenciada: boolean): THREE.Group {
  const grupo = new THREE.Group()
  const metal = new THREE.MeshLambertMaterial({ color: silenciada ? 0x3a4a5c : 0x46525f })
  const acento = new THREE.MeshLambertMaterial({ color: C.acento })
  const pieza = (material: THREE.Material, tamano: Vec3, sitio: Vec3) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...tamano), material)
    m.position.set(...sitio)
    grupo.add(m)
  }
  pieza(metal, [0.05, 0.075, 0.42], [0, 0, 0])
  pieza(metal, [0.04, 0.13, 0.06], [0, -0.09, silenciada ? 0.02 : -0.03])
  pieza(metal, [0.04, 0.1, 0.05], [0, -0.08, 0.17])
  pieza(acento, [0.052, 0.012, 0.16], [0, 0.03, 0.05])
  if (silenciada) pieza(metal, [0.045, 0.045, 0.26], [0, 0.005, -0.33])
  else pieza(metal, [0.022, 0.022, 0.2], [0, 0.01, -0.3])
  grupo.position.set(...MANO)
  grupo.rotation.y = 0.1
  return grupo
}

// ---------------------------------------------------------------------------
export class Escena3D {
  readonly camara = new THREE.PerspectiveCamera(FOV_VERTICAL, 16 / 9, 0.05, 200)
  spike: SpikeVisual | null = null
  private readonly gl: THREE.WebGLRenderer
  private readonly escena = new THREE.Scene()
  /** El arma va en una segunda pasada: así no se mete en las paredes. */
  private readonly mano = new THREE.Scene()
  private readonly camaraMano = new THREE.PerspectiveCamera(55, 16 / 9, 0.01, 5)
  private readonly armas = { Vandal: crearArma(false), Phantom: crearArma(true) }
  private site: THREE.Group | null = null
  private guia: MallaGuia | null = null
  private bots = new Map<string, MallaBot>()
  private readonly trazadores: { malla: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; queda: number }[]
  private readonly marcas: THREE.InstancedMesh
  private marca = 0
  private patada = 0
  private bajada = 0

  /** Lanza un error si el navegador no tiene WebGL. */
  constructor(lienzo: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' })
    this.gl.autoClear = false
    this.camara.rotation.order = 'YXZ'
    this.escena.background = new THREE.Color(C.fondo)
    this.escena.fog = new THREE.Fog(C.fondo, 45, 110)
    const luz = (escena: THREE.Scene) => {
      const sol = new THREE.DirectionalLight(0xffffff, 2.1)
      sol.position.set(0.45, 1, 0.7)
      escena.add(new THREE.AmbientLight(0xffffff, 2.2), sol)
    }
    luz(this.escena)
    luz(this.mano)
    this.mano.add(this.armas.Vandal, this.armas.Phantom)

    const barra = new THREE.CylinderGeometry(0.012, 0.012, 1, 5, 1, true).rotateX(Math.PI / 2)
    this.trazadores = Array.from({ length: TRAZADORES }, () => {
      const malla = new THREE.Mesh(barra, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }))
      malla.visible = false
      this.escena.add(malla)
      return { malla, queda: 0 }
    })
    this.marcas = new THREE.InstancedMesh(new THREE.CircleGeometry(0.045, 8), new THREE.MeshBasicMaterial({ color: C.impacto, polygonOffset: true, polygonOffsetFactor: -2 }), MARCAS)
    this.marcas.frustumCulled = false
    this.escena.add(this.marcas)
    this.limpiarMarcas()
  }

  medir(ancho: number, alto: number) {
    if (!ancho || !alto) return
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.gl.setSize(ancho, alto, false)
    for (const c of [this.camara, this.camaraMano]) { c.aspect = ancho / alto; c.updateProjectionMatrix() }
  }

  ponerSite(geometria: BlockGeometry[]) {
    if (this.site) soltar(this.site)
    this.site = crearSite(geometria)
    this.escena.add(this.site)
    this.limpiarMarcas()
  }
  ponerBots(bots: readonly Bot[]) {
    for (const { grupo } of this.bots.values()) soltar(grupo)
    this.bots = new Map(bots.map((b) => [b.id, crearBot()]))
    for (const { grupo } of this.bots.values()) this.escena.add(grupo)
  }
  ponerGuia(ruta: ClearingRoute | undefined) {
    if (this.guia) soltar(this.guia.grupo)
    this.guia = ruta ? crearGuia(ruta) : null
    if (this.guia) this.escena.add(this.guia.grupo)
  }
  verGuia(si: boolean) { if (this.guia) this.guia.grupo.visible = si }
  /** Los pasos limpios se ponen en verde y se apagan. */
  marcarPasos(hechos: ReadonlySet<number>) {
    this.guia?.pasos.forEach(([disco, diana], orden) => {
      const hecho = hechos.has(orden)
      for (const m of [disco, diana]) m.color.setHex(hecho ? C.hecho : C.guia)
      disco.opacity = hecho ? 0.45 : 0.9
      diana.opacity = hecho ? 0 : 0.65
    })
  }
  ponerSpike(sitio: Vec3 | null) {
    if (this.spike) soltar(this.spike.group)
    this.spike = sitio ? createSpikeVisual(sitio) : null
    if (this.spike) this.escena.add(this.spike.group)
  }
  ponerArma(arma: 'Vandal' | 'Phantom') {
    for (const [id, malla] of Object.entries(this.armas)) malla.visible = id === arma
    this.bajada = 1
  }
  /** Baja el arma mientras se recarga o se desactiva. */
  bajarArma() { this.bajada = Math.max(this.bajada, 0.6) }

  limpiarMarcas() {
    const fuera = new THREE.Matrix4().makeScale(0, 0, 0)
    for (let i = 0; i < MARCAS; i++) this.marcas.setMatrixAt(i, fuera)
    this.marcas.instanceMatrix.needsUpdate = true
  }
  dejarMarca(sitio: Vec3, normal: Vec3) {
    const giro = new THREE.Quaternion().setFromUnitVectors(FRENTE, new THREE.Vector3(...normal))
    const donde = new THREE.Vector3(...sitio).addScaledVector(new THREE.Vector3(...normal), 0.006)
    this.marcas.setMatrixAt(this.marca, new THREE.Matrix4().compose(donde, giro, new THREE.Vector3(1, 1, 1)))
    this.marcas.instanceMatrix.needsUpdate = true
    this.marca = (this.marca + 1) % MARCAS
  }
  /** `desde` es `null` cuando dispara el jugador: sale de la boca de su arma. */
  trazar(desde: Vec3 | null, hasta: Vec3) {
    const t = this.trazadores.reduce((a, b) => (b.queda < a.queda ? b : a))
    const a = desde ? new THREE.Vector3(...desde) : new THREE.Vector3(0.16, -0.13, -0.7).applyEuler(this.camara.rotation).add(this.camara.position)
    const b = new THREE.Vector3(...hasta)
    t.malla.position.lerpVectors(a, b, 0.5)
    t.malla.lookAt(b)
    t.malla.scale.set(1, 1, a.distanceTo(b))
    t.malla.material.color.setHex(desde ? C.acento : C.trazador)
    t.malla.visible = true
    t.queda = S_TRAZADOR
    if (!desde) this.patada = Math.min(1, this.patada + 0.6)
  }
  tumbar(id: string) {
    const m = this.bots.get(id)
    if (m) Object.assign(m, { caida: 0 }).aviso.visible = false
  }

  pintar(dt: number, bots: readonly Bot[]) {
    for (const b of bots) {
      const m = this.bots.get(b.id)
      if (!m) continue
      if (m.caida !== null) {
        m.caida += dt / S_CAIDA
        const falta = Math.max(0, 1 - m.caida)
        m.grupo.scale.set(1, falta, 1)
        m.grupo.visible = falta > 0
        continue
      }
      m.grupo.position.set(...b.posicion)
      m.grupo.rotation.y = b.giro
      const teVe = b.viendo !== null
      m.aviso.visible = teVe
      m.visor.color.setHex(teVe ? C.alerta : C.visor)
    }
    for (const t of this.trazadores) {
      if (!t.malla.visible) continue
      t.queda -= dt
      t.malla.visible = t.queda > 0
      t.malla.material.opacity = Math.max(0, t.queda / S_TRAZADOR) * 0.85
    }
    this.patada = Math.max(0, this.patada - dt * 9)
    this.bajada = Math.max(0, this.bajada - dt * 4)
    for (const a of Object.values(this.armas)) {
      a.position.set(MANO[0], MANO[1] - this.bajada * 0.2, MANO[2] + this.patada * 0.05)
      a.rotation.x = 0.02 + this.patada * 0.05 - this.bajada * 0.5
    }
    this.gl.clear()
    this.gl.render(this.escena, this.camara)
    this.gl.clearDepth()
    this.gl.render(this.mano, this.camaraMano)
  }

  destruir() {
    this.ponerSpike(null)
    soltar(this.escena)
    soltar(this.mano)
    this.gl.dispose()
  }
}
