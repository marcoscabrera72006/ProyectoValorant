import * as THREE from 'three'
import { COLORES_3D as C, FOV_VERTICAL } from '../data/entreno3d'
import type { BlockGeometry, ClearingRoute, RampDirection, SiteKey, Vec2, Vec3 } from '../data/maps3d/types'
import { PARTES, type Bot } from './bots3d'
import { bordeZona, esSolido } from './mundo3d'
import { createSpikeVisual, type SpikeVisual } from './spikeVisual'

/**
 * Renderizador táctico 3D de mapas de Valorant.
 * Mantiene 60-240 FPS agrupando geometría y cacheando texturas procedurales Canvas por mapa.
 */

const ALTURA_GUIA = 0.05
const TRAZADORES = 14
const MARCAS = 70
const S_TRAZADOR = 0.085
const S_CAIDA = 0.28
const MANO: Vec3 = [0.28, -0.25, -0.68]
const ARRIBA = new THREE.Vector3(0, 1, 0)
const FRENTE = new THREE.Vector3(0, 0, 1)

interface TemaMapa {
  cieloArriba: string
  cieloMedio: string
  cieloHorizonte: string
  niebla: number
  sueloBase: string
  sueloJunta: string
  muroBase: string
  muroZocalo: string
  muroFranjaCabeza: string
  torreBase: string
  radianita: string
  cajaMetal: string
  luzSol: number
  intensidadSol: number
  luzCielo: number
  luzTierra: number
  dirSol: Vec3
  esAbismo?: boolean
}

const TEMAS_MAPA: Record<string, TemaMapa> = {
  abyss: {
    cieloArriba: '#04070d',
    cieloMedio: '#0b1624',
    cieloHorizonte: '#152b3d',
    niebla: 0x0a141f,
    sueloBase: '#1b232d',
    sueloJunta: '#10161d',
    muroBase: '#25303d',
    muroZocalo: '#141a22',
    muroFranjaCabeza: '#c89d46',
    torreBase: '#2e3c4d',
    radianita: '#2dd4bf',
    cajaMetal: '#1d2730',
    luzSol: 0xbde0fe,
    intensidadSol: 1.95,
    luzCielo: 0x7aa2c4,
    luzTierra: 0x16202a,
    dirSol: [-0.35, 0.9, 0.45],
    esAbismo: true,
  },
  sunset: {
    cieloArriba: '#1d1632',
    cieloMedio: '#7c364c',
    cieloHorizonte: '#e7824b',
    niebla: 0x452835,
    sueloBase: '#3c373d',
    sueloJunta: '#282429',
    muroBase: '#b8967c',
    muroZocalo: '#4d4144',
    muroFranjaCabeza: '#e07a48',
    torreBase: '#9b6b56',
    radianita: '#fb923c',
    cajaMetal: '#2d292e',
    luzSol: 0xffc692,
    intensidadSol: 2.35,
    luzCielo: 0xffb38a,
    luzTierra: 0x3b2c35,
    dirSol: [-0.65, 0.55, -0.45],
  },
  bind: {
    cieloArriba: '#1f4e78',
    cieloMedio: '#5b8fb9',
    cieloHorizonte: '#e6c396',
    niebla: 0x9b7e60,
    sueloBase: '#8c6f52',
    sueloJunta: '#6b533b',
    muroBase: '#c6a279',
    muroZocalo: '#7d5e42',
    muroFranjaCabeza: '#b55d3d',
    torreBase: '#b38960',
    radianita: '#2dd4bf',
    cajaMetal: '#2c3531',
    luzSol: 0xffe6c2,
    intensidadSol: 2.3,
    luzCielo: 0xdbeafe,
    luzTierra: 0x6b533b,
    dirSol: [0.5, 0.85, 0.35],
  },
  haven: {
    cieloArriba: '#1e3a5f',
    cieloMedio: '#4a769e',
    cieloHorizonte: '#bcd4e6',
    niebla: 0x455a6e,
    sueloBase: '#484d54',
    sueloJunta: '#32363c',
    muroBase: '#9c8b7a',
    muroZocalo: '#4f3b31',
    muroFranjaCabeza: '#8c3b32',
    torreBase: '#6b4c3e',
    radianita: '#34d399',
    cajaMetal: '#273036',
    luzSol: 0xfff1dc,
    intensidadSol: 2.15,
    luzCielo: 0xcbd5e1,
    luzTierra: 0x3f3a36,
    dirSol: [0.4, 0.9, 0.55],
  },
  lotus: {
    cieloArriba: '#163832',
    cieloMedio: '#396b5c',
    cieloHorizonte: '#d9be8b',
    niebla: 0x3b4d47,
    sueloBase: '#5c5346',
    sueloJunta: '#3f382f',
    muroBase: '#9e7b60',
    muroZocalo: '#475242',
    muroFranjaCabeza: '#d4a853',
    torreBase: '#87634a',
    radianita: '#2dd4bf',
    cajaMetal: '#26332e',
    luzSol: 0xffe3b3,
    intensidadSol: 2.25,
    luzCielo: 0xa7f3d0,
    luzTierra: 0x3f382f,
    dirSol: [0.55, 0.78, -0.35],
  },
  corrode: {
    cieloArriba: '#1e2832',
    cieloMedio: '#3f515f',
    cieloHorizonte: '#8fa1ab',
    niebla: 0x2e3b44,
    sueloBase: '#3d454c',
    sueloJunta: '#272d32',
    muroBase: '#6e777d',
    muroZocalo: '#3c322d',
    muroFranjaCabeza: '#b86b3d',
    torreBase: '#586269',
    radianita: '#38bdf8',
    cajaMetal: '#283036',
    luzSol: 0xe2e8f0,
    intensidadSol: 2.0,
    luzCielo: 0x94a3b8,
    luzTierra: 0x272d32,
    dirSol: [0.35, 0.85, 0.6],
  },
  summit: {
    cieloArriba: '#0f243d',
    cieloMedio: '#2b547e',
    cieloHorizonte: '#a8c5da',
    niebla: 0x293f54,
    sueloBase: '#4c5866',
    sueloJunta: '#323b45',
    muroBase: '#7d8c9c',
    muroZocalo: '#384452',
    muroFranjaCabeza: '#e08b3e',
    torreBase: '#5d6e80',
    radianita: '#38bdf8',
    cajaMetal: '#222c36',
    luzSol: 0xf0f9ff,
    intensidadSol: 2.15,
    luzCielo: 0xbae6fd,
    luzTierra: 0x2b3642,
    dirSol: [-0.4, 0.88, 0.5],
  },
}

function temaDe(mapaId: string): TemaMapa {
  return TEMAS_MAPA[mapaId] ?? TEMAS_MAPA.abyss
}

function soltar(raiz: THREE.Object3D) {
  raiz.removeFromParent()
  raiz.traverse((o) => {
    const { geometry, material } = o as Partial<THREE.Mesh>
    geometry?.dispose()
    for (const m of [material ?? []].flat()) {
      const mat = m as THREE.MeshStandardMaterial & { map?: THREE.Texture }
      if (mat.userData?.ownTexture && mat.map) mat.map.dispose()
      m.dispose()
    }
  })
}

// ---------------------------------------------------------------------------
// Texturas procedurales cacheadas por tema
// ---------------------------------------------------------------------------
interface PackTexturas {
  cielo: THREE.CanvasTexture
  suelo: THREE.CanvasTexture
  muro: THREE.CanvasTexture
  radianita: THREE.CanvasTexture
  rampa: THREE.CanvasTexture
  peligro: THREE.CanvasTexture
}

const cacheTexturas = new Map<string, PackTexturas>()

function ruidoSutil(ctx: CanvasRenderingContext2D, w: number, h: number, alfa: number) {
  ctx.save()
  for (let i = 0; i < 1400; i++) {
    const x = (i * 73) % w
    const y = (i * 137) % h
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alfa})` : `rgba(0,0,0,${alfa})`
    ctx.fillRect(x, y, 3, 3)
  }
  ctx.restore()
}

function obtenerTexturas(mapaId: string): PackTexturas {
  const existente = cacheTexturas.get(mapaId)
  if (existente) return existente
  const t = temaDe(mapaId)

  // 1. Cielo equirectangular
  const cCielo = document.createElement('canvas')
  cCielo.width = 64
  cCielo.height = 256
  const xCielo = cCielo.getContext('2d')!
  const gCielo = xCielo.createLinearGradient(0, 0, 0, 256)
  gCielo.addColorStop(0, t.cieloArriba)
  gCielo.addColorStop(0.36, t.cieloMedio)
  gCielo.addColorStop(0.52, t.cieloHorizonte)
  gCielo.addColorStop(0.62, t.sueloJunta)
  gCielo.addColorStop(1, '#040609')
  xCielo.fillStyle = gCielo
  xCielo.fillRect(0, 0, 64, 256)
  const cielo = new THREE.CanvasTexture(cCielo)
  cielo.colorSpace = THREE.SRGBColorSpace

  // 2. Suelo de losas tácticas
  const cSuelo = document.createElement('canvas')
  cSuelo.width = cSuelo.height = 256
  const xSuelo = cSuelo.getContext('2d')!
  xSuelo.fillStyle = t.sueloBase
  xSuelo.fillRect(0, 0, 256, 256)
  ruidoSutil(xSuelo, 256, 256, 0.035)
  xSuelo.strokeStyle = t.sueloJunta
  xSuelo.lineWidth = 4
  xSuelo.strokeRect(2, 2, 124, 124)
  xSuelo.strokeRect(130, 2, 124, 124)
  xSuelo.strokeRect(2, 130, 124, 124)
  xSuelo.strokeRect(130, 130, 124, 124)
  const suelo = new THREE.CanvasTexture(cSuelo)
  suelo.wrapS = suelo.wrapT = THREE.RepeatWrapping
  suelo.colorSpace = THREE.SRGBColorSpace
  suelo.anisotropy = 4

  // 3. Muro con zócalo inferior y franja arquitectónica a altura de cabeza (1,50 m sobre muro de 4 m = 37,5 % desde abajo)
  const cMuro = document.createElement('canvas')
  cMuro.width = cMuro.height = 256
  const xMuro = cMuro.getContext('2d')!
  xMuro.fillStyle = t.muroBase
  xMuro.fillRect(0, 0, 256, 256)
  ruidoSutil(xMuro, 256, 256, 0.04)
  // Paneles verticales sutiles
  xMuro.strokeStyle = 'rgba(0,0,0,0.16)'
  xMuro.lineWidth = 3
  for (const px of [64, 128, 192]) {
    xMuro.beginPath()
    xMuro.moveTo(px, 0)
    xMuro.lineTo(px, 256)
    xMuro.stroke()
  }
  // Cornisa superior
  xMuro.fillStyle = 'rgba(0,0,0,0.22)'
  xMuro.fillRect(0, 0, 256, 16)
  // Zócalo inferior oscuro
  xMuro.fillStyle = t.muroZocalo
  xMuro.fillRect(0, 224, 256, 32)
  // Franja de referencia Head-Level (1,50 m en muro de 4 m -> y = 256 * (1 - 1.5/4) = 160)
  xMuro.fillStyle = 'rgba(0,0,0,0.28)'
  xMuro.fillRect(0, 156, 256, 10)
  xMuro.fillStyle = t.muroFranjaCabeza
  xMuro.fillRect(0, 158, 256, 5)
  const muro = new THREE.CanvasTexture(cMuro)
  muro.wrapS = THREE.RepeatWrapping
  muro.wrapT = THREE.ClampToEdgeWrapping
  muro.colorSpace = THREE.SRGBColorSpace
  muro.anisotropy = 4

  // 4. Caja de Radianita estilo Valorant
  const cRad = document.createElement('canvas')
  cRad.width = cRad.height = 256
  const xRad = cRad.getContext('2d')!
  xRad.fillStyle = t.cajaMetal
  xRad.fillRect(0, 0, 256, 256)
  // Núcleo interior brillante de Radianita
  const gRad = xRad.createRadialGradient(128, 128, 16, 128, 128, 120)
  gRad.addColorStop(0, '#ffffff')
  gRad.addColorStop(0.25, t.radianita)
  gRad.addColorStop(1, t.cajaMetal)
  xRad.fillStyle = gRad
  xRad.fillRect(26, 26, 204, 204)
  // Rejilla interna
  xRad.strokeStyle = 'rgba(0,0,0,0.28)'
  xRad.lineWidth = 3
  for (let p = 52; p < 220; p += 32) {
    xRad.beginPath(); xRad.moveTo(p, 26); xRad.lineTo(p, 230); xRad.stroke()
    xRad.beginPath(); xRad.moveTo(26, p); xRad.lineTo(230, p); xRad.stroke()
  }
  // Armazón metálico en X y esquinas reforzadas
  xRad.strokeStyle = t.cajaMetal
  xRad.lineWidth = 18
  xRad.strokeRect(14, 14, 228, 228)
  xRad.beginPath()
  xRad.moveTo(22, 22); xRad.lineTo(234, 234)
  xRad.moveTo(234, 22); xRad.lineTo(22, 234)
  xRad.stroke()
  xRad.strokeStyle = 'rgba(255,255,255,0.16)'
  xRad.lineWidth = 2
  xRad.strokeRect(24, 24, 208, 208)
  const radianita = new THREE.CanvasTexture(cRad)
  radianita.colorSpace = THREE.SRGBColorSpace
  radianita.anisotropy = 4

  // 5. Textura de Rampa / Escalera táctica
  const cRampa = document.createElement('canvas')
  cRampa.width = cRampa.height = 256
  const xRampa = cRampa.getContext('2d')!
  xRampa.fillStyle = t.torreBase
  xRampa.fillRect(0, 0, 256, 256)
  for (let y = 0; y < 256; y += 24) {
    xRampa.fillStyle = 'rgba(0,0,0,0.28)'
    xRampa.fillRect(0, y, 256, 7)
    xRampa.fillStyle = t.muroFranjaCabeza
    xRampa.fillRect(8, y + 7, 240, 2)
  }
  const rampa = new THREE.CanvasTexture(cRampa)
  rampa.wrapS = rampa.wrapT = THREE.RepeatWrapping
  rampa.colorSpace = THREE.SRGBColorSpace

  // 6. Textura de bordillo de peligro (Abyss)
  const cPel = document.createElement('canvas')
  cPel.width = cPel.height = 128
  const xPel = cPel.getContext('2d')!
  xPel.fillStyle = '#141920'
  xPel.fillRect(0, 0, 128, 128)
  xPel.fillStyle = '#d4a853'
  for (let i = -128; i < 256; i += 32) {
    xPel.beginPath()
    xPel.moveTo(i, 0); xPel.lineTo(i + 14, 0); xPel.lineTo(i - 18, 128); xPel.lineTo(i - 32, 128)
    xPel.closePath()
    xPel.fill()
  }
  const peligro = new THREE.CanvasTexture(cPel)
  peligro.wrapS = peligro.wrapT = THREE.RepeatWrapping
  peligro.colorSpace = THREE.SRGBColorSpace

  const pack = { cielo, suelo, muro, radianita, rampa, peligro }
  cacheTexturas.set(mapaId, pack)
  return pack
}

function texturaRotuloSite(letra: SiteKey): THREE.CanvasTexture {
  const lienzo = document.createElement('canvas')
  lienzo.width = lienzo.height = 256
  const ctx = lienzo.getContext('2d')!
  ctx.strokeStyle = 'rgba(242, 193, 78, 0.55)'
  ctx.lineWidth = 8
  ctx.strokeRect(20, 20, 216, 216)
  ctx.fillStyle = 'rgba(242, 193, 78, 0.12)'
  ctx.fillRect(24, 24, 208, 208)
  ctx.fillStyle = 'rgba(242, 193, 78, 0.85)'
  ctx.font = '800 132px Teko, Inter, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(letra, 128, 122)
  ctx.font = '700 28px Inter, system-ui, sans-serif'
  ctx.fillText(`SITE ${letra}`, 128, 204)
  const tex = new THREE.CanvasTexture(lienzo)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const matrizDe = (b: BlockGeometry) => new THREE.Matrix4().compose(
  new THREE.Vector3(...b.position),
  new THREE.Quaternion().setFromAxisAngle(ARRIBA, b.rotationY ?? 0),
  new THREE.Vector3(...b.size),
)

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

/** Construye una cuña 3D real para rampas y escalinatas subibles. */
function crearMallaRampa(b: BlockGeometry, material: THREE.Material): THREE.Mesh {
  const [sx, sy, sz] = b.size
  const hx = sx / 2
  const hy = sy / 2
  const hz = sz / 2
  const dir: RampDirection = b.rampDir ?? '+z'

  const hAt = (xSign: number, zSign: number) => {
    if (dir === '+x') return xSign > 0 ? hy : -hy
    if (dir === '-x') return xSign < 0 ? hy : -hy
    if (dir === '+z') return zSign > 0 ? hy : -hy
    return zSign < 0 ? hy : -hy
  }

  const p00b = [-hx, -hy, -hz]
  const p10b = [hx, -hy, -hz]
  const p11b = [hx, -hy, hz]
  const p01b = [-hx, -hy, hz]

  const p00t = [-hx, hAt(-1, -1), -hz]
  const p10t = [hx, hAt(1, -1), -hz]
  const p11t = [hx, hAt(1, 1), hz]
  const p01t = [-hx, hAt(-1, 1), hz]

  const tris: number[] = []
  const quad = (a: number[], b2: number[], c: number[], d: number[]) => {
    tris.push(...a, ...b2, ...c, ...a, ...c, ...d)
  }
  // Rampa superior inclinada
  quad(p00t, p01t, p11t, p10t)
  // Base
  quad(p00b, p10b, p11b, p01b)
  // 4 caras laterales (las de altura 0 degeneran sin coste)
  quad(p00b, p00t, p10t, p10b)
  quad(p10b, p10t, p11t, p11b)
  quad(p11b, p11t, p01t, p01b)
  quad(p01b, p01t, p00t, p00b)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3))
  geo.computeVertexNormals()
  // UVs planares sencillas en XZ para ver los peldaños
  const pos = geo.getAttribute('position')
  const uvs: number[] = []
  for (let i = 0; i < pos.count; i++) {
    uvs.push((pos.getX(i) + hx) / 2, (pos.getZ(i) + hz) / 2)
  }
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))

  const mesh = new THREE.Mesh(geo, material)
  mesh.position.set(...b.position)
  mesh.rotation.y = b.rotationY ?? 0
  return mesh
}

function crearSite(geometria: BlockGeometry[], mapaId: string, siteLetra: SiteKey): THREE.Group {
  const grupo = new THREE.Group()
  const tema = temaDe(mapaId)
  const tex = obtenerTexturas(mapaId)

  const limites = new THREE.Box3()
  for (const b of geometria) {
    limites.union(new THREE.Box3(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5)).applyMatrix4(matrizDe(b)))
  }
  const centro = limites.getCenter(new THREE.Vector3())
  const medida = limites.getSize(new THREE.Vector3())

  // En Abyss recortamos la plataforma exactamente al borde de la estructura para que fuera se vea el abismo real.
  const anchoSuelo = tema.esAbismo ? medida.x + 0.4 : Math.ceil((Math.max(medida.x, medida.z) + 28) / 2) * 2
  const fondoSuelo = tema.esAbismo ? medida.z + 0.4 : anchoSuelo

  const texSueloClon = tex.suelo.clone()
  texSueloClon.needsUpdate = true
  texSueloClon.repeat.set(anchoSuelo / 4, fondoSuelo / 4)
  const matSuelo = new THREE.MeshLambertMaterial({ map: texSueloClon })
  matSuelo.userData.ownTexture = true

  if (tema.esAbismo) {
    // Bloque de losa suspendida sobre el abismo + pilares estructurales que bajan al vacío
    const losa = new THREE.Mesh(new THREE.BoxGeometry(anchoSuelo, 14, fondoSuelo), [
      new THREE.MeshLambertMaterial({ color: 0x111821 }),
      new THREE.MeshLambertMaterial({ color: 0x111821 }),
      matSuelo,
      new THREE.MeshLambertMaterial({ color: 0x080c12 }),
      new THREE.MeshLambertMaterial({ color: 0x111821 }),
      new THREE.MeshLambertMaterial({ color: 0x111821 }),
    ])
    losa.position.set(centro.x, -7, centro.z)
    const nieblaAbismo = new THREE.Mesh(
      new THREE.PlaneGeometry(anchoSuelo * 3.5, fondoSuelo * 3.5),
      new THREE.MeshBasicMaterial({ color: 0x0b1f2e, transparent: true, opacity: 0.55 }),
    )
    nieblaAbismo.rotation.x = -Math.PI / 2
    nieblaAbismo.position.set(centro.x, -18, centro.z)
    grupo.add(losa, nieblaAbismo)
  } else {
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(anchoSuelo, fondoSuelo), matSuelo)
    suelo.rotation.x = -Math.PI / 2
    suelo.position.set(centro.x, 0, centro.z)
    grupo.add(suelo)
  }

  const cantos = geometria.filter((b) => esSolido(b) && (b.id.startsWith('canto-') || b.material === 'curb'))
  const torres = geometria.filter((b) => esSolido(b) && b.kind !== 'box' && !b.id.startsWith('canto-') && b.material !== 'curb' && (b.id.includes('torre') || b.id.includes('puente') || b.id.includes('plat')))
  const paredes = geometria.filter((b) => esSolido(b) && b.kind !== 'box' && !cantos.includes(b) && !torres.includes(b))
  const cajas = geometria.filter((b) => b.kind === 'box')
  const rampas = geometria.filter((b) => b.kind === 'ramp')

  if (paredes.length) {
    grupo.add(
      instancias(paredes, new THREE.MeshLambertMaterial({ map: tex.muro }), 0xffffff),
      aristas(paredes, 0x0b0e13, 0.42),
    )
  }
  if (torres.length) {
    grupo.add(
      instancias(torres, new THREE.MeshLambertMaterial({ map: tex.muro }), new THREE.Color(tema.torreBase).getHex()),
      aristas(torres, 0xd4a853, 0.35),
    )
  }
  if (cantos.length) {
    grupo.add(
      instancias(cantos, new THREE.MeshLambertMaterial({ map: tex.peligro }), 0xffffff),
      aristas(cantos, 0xd4a853, 0.65),
    )
  }
  if (cajas.length) {
    grupo.add(
      instancias(cajas, new THREE.MeshLambertMaterial({ map: tex.radianita }), 0xffffff),
      aristas(cajas, 0x090c10, 0.75),
    )
  }
  if (rampas.length) {
    const matRampa = new THREE.MeshLambertMaterial({ map: tex.rampa })
    for (const r of rampas) grupo.add(crearMallaRampa(r, matRampa))
  }

  const acentos = geometria.filter((b) => b.kind === 'accent')
  if (acentos.length) {
    grupo.add(instancias(acentos, new THREE.MeshLambertMaterial(), new THREE.Color(tema.muroFranjaCabeza).getHex()))
  }

  const zonas = geometria.filter((b) => b.kind === 'site-floor')
  if (zonas.length) {
    grupo.add(
      instancias(
        zonas,
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.14, depthWrite: false }),
        0xf2c14e,
      ),
    )
    // Emblema SITE A / B / C pintado sobre la zona principal de plantado
    const principal = zonas[0]
    const matRotulo = new THREE.MeshBasicMaterial({
      map: texturaRotuloSite(siteLetra),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
    matRotulo.userData.ownTexture = true
    const tamRotulo = Math.min(3.4, Math.min(principal.size[0], principal.size[2]) * 0.72)
    const decalSite = new THREE.Mesh(new THREE.PlaneGeometry(tamRotulo, tamRotulo), matRotulo)
    decalSite.rotation.x = -Math.PI / 2
    decalSite.position.set(principal.position[0], principal.position[1] + 0.022, principal.position[2])
    grupo.add(decalSite)
  }

  const marco = new THREE.MeshBasicMaterial({ color: 0xf2c14e })
  const tramosBorde = bordeZona(zonas)
  for (const [x1, z1, x2, z2] of tramosBorde) {
    const tira = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1 || 0.09, z2 - z1 || 0.09), marco)
    tira.rotation.x = -Math.PI / 2
    tira.position.set((x1 + x2) / 2, 0.028, (z1 + z2) / 2)
    grupo.add(tira)
  }

  return grupo
}

// ---------------------------------------------------------------------------
// Bots tácticos (respetando estrictamente la silueta de impacto PARTES)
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
  const cuerpo = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
  const chaleco = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const oscuro = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const visor = new THREE.MeshBasicMaterial({ color: C.visor })

  PARTES.forEach((p, i) => {
    const geometria = p.forma === 'esfera'
      ? new THREE.SphereGeometry(p.tamano[0] / 2, 20, 14)
      : new THREE.BoxGeometry(...p.tamano)
    const mat = i === 0 ? cuerpo : i === 1 ? chaleco : oscuro
    const malla = new THREE.Mesh(geometria, mat)
    malla.position.set(...p.centro)
    grupo.add(malla)
  })

  // Adornos internos pegados a la silueta para lectura rápida de cabeza/pecho sin alterar hitbox
  const banda = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.04), visor)
  banda.position.set(0, 1.52, 0.145)
  const pecho = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.045, 0.012), visor)
  pecho.position.set(0, 1.22, 0.143)
  const aviso = new THREE.Sprite(new THREE.SpriteMaterial({ map: crearAviso(), color: C.alerta, depthWrite: false }))
  aviso.userData.ownTexture = true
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
  const linea = tinta(0.32)
  const flecha = tinta(0.72)
  const enSuelo = (geometria: THREE.BufferGeometry, material: THREE.Material, [x, z]: Vec2, hacia: Vec2, altura: number) => {
    const m = new THREE.Mesh(geometria, material)
    m.position.set(x, altura, z)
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
    disco.userData.ownTexture = true
    enSuelo(new THREE.PlaneGeometry(1.15, 1.15), disco, s.position, hacia, ALTURA_GUIA + 0.012)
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
// Modelos 3D detallados de Vandal y Phantom + fogonazo
// ---------------------------------------------------------------------------
interface ModeloArma {
  grupo: THREE.Group
  fogonazo: THREE.Mesh
}

function crearArma(silenciada: boolean): ModeloArma {
  const grupo = new THREE.Group()
  const cuerpoOscuro = new THREE.MeshLambertMaterial({ color: silenciada ? 0x1f2833 : 0x1b1c20 })
  const metal = new THREE.MeshLambertMaterial({ color: silenciada ? 0x475569 : 0x3f434a })
  const oro = new THREE.MeshLambertMaterial({ color: 0xd4a853 })
  const visorMat = new THREE.MeshBasicMaterial({ color: silenciada ? 0x38bdf8 : 0xf2c14e })

  const pieza = (material: THREE.Material, tamano: Vec3, sitio: Vec3, rotX = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...tamano), material)
    m.position.set(...sitio)
    if (rotX) m.rotation.x = rotX
    grupo.add(m)
    return m
  }

  // Cajón de mecanismos y riel superior
  pieza(cuerpoOscuro, [0.052, 0.072, 0.44], [0, 0, 0])
  pieza(metal, [0.036, 0.014, 0.36], [0, 0.042, -0.02])
  // Detalle dorado Er Melo en el lateral
  pieza(oro, [0.055, 0.012, 0.2], [0, 0.016, 0.03])
  // Empuñadura trasera inclinada
  pieza(cuerpoOscuro, [0.038, 0.115, 0.048], [0, -0.085, 0.14], -0.24)
  // Culata trasera
  pieza(cuerpoOscuro, [0.044, 0.085, 0.16], [0, -0.012, 0.28])

  if (silenciada) {
    // Phantom: cargador recto, visor holográfico y silenciador cilíndrico largo
    pieza(metal, [0.034, 0.135, 0.055], [0, -0.095, -0.02], 0.06)
    pieza(metal, [0.044, 0.036, 0.07], [0, 0.062, 0.04])
    pieza(visorMat, [0.026, 0.018, 0.01], [0, 0.064, 0.076])
    const silenciador = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.32, 14), metal)
    silenciador.rotation.x = Math.PI / 2
    silenciador.position.set(0, 0.005, -0.37)
    grupo.add(silenciador)
  } else {
    // Vandal: guardamanos robusto, cargador curvo hacia delante, cañón y bocacha
    pieza(metal, [0.056, 0.058, 0.18], [0, -0.004, -0.25])
    pieza(oro, [0.036, 0.145, 0.06], [0, -0.1, -0.05], 0.26)
    pieza(metal, [0.016, 0.028, 0.02], [0, 0.056, -0.31])
    const canon = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.22, 10), metal)
    canon.rotation.x = Math.PI / 2
    canon.position.set(0, 0.008, -0.38)
    const bocacha = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.015, 0.055, 10), oro)
    bocacha.rotation.x = Math.PI / 2
    bocacha.position.set(0, 0.008, -0.49)
    grupo.add(canon, bocacha)
  }

  const fogonazo = new THREE.Mesh(
    new THREE.SphereGeometry(silenciada ? 0.032 : 0.055, 8, 8),
    new THREE.MeshBasicMaterial({
      color: silenciada ? 0x7dd3fc : 0xffd166,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
  )
  fogonazo.scale.set(1, 1, 2.4)
  fogonazo.position.set(0, 0.008, -0.55)
  fogonazo.visible = false
  grupo.add(fogonazo)

  grupo.position.set(...MANO)
  grupo.rotation.y = 0.08
  return { grupo, fogonazo }
}

// ---------------------------------------------------------------------------
export class Escena3D {
  readonly camara = new THREE.PerspectiveCamera(FOV_VERTICAL, 16 / 9, 0.05, 260)
  spike: SpikeVisual | null = null
  private readonly gl: THREE.WebGLRenderer
  private readonly escena = new THREE.Scene()
  private readonly mano = new THREE.Scene()
  private readonly camaraMano = new THREE.PerspectiveCamera(55, 16 / 9, 0.01, 5)
  private readonly armas = { Vandal: crearArma(false), Phantom: crearArma(true) }
  private readonly luzHemi = new THREE.HemisphereLight(0xffffff, 0x222222, 1.55)
  private readonly luzSol = new THREE.DirectionalLight(0xffffff, 2.1)
  private readonly cieloMalla: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>
  private site: THREE.Group | null = null
  private guia: MallaGuia | null = null
  private bots = new Map<string, MallaBot>()
  private readonly trazadores: { malla: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; queda: number }[]
  private readonly marcas: THREE.InstancedMesh
  private marca = 0
  private patada = 0
  private bajada = 0
  private flashQueda = 0
  private fasePaso = 0
  private ritmoVista = 0
  private agacheVista = 0

  constructor(lienzo: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' })
    this.gl.autoClear = false
    this.camara.rotation.order = 'YXZ'

    this.cieloMalla = new THREE.Mesh(
      new THREE.SphereGeometry(190, 24, 16),
      new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }),
    )
    this.escena.add(this.cieloMalla, this.luzHemi, this.luzSol)

    const solMano = new THREE.DirectionalLight(0xffffff, 2.0)
    solMano.position.set(0.45, 1, 0.7)
    this.mano.add(new THREE.AmbientLight(0xffffff, 1.9), solMano, this.armas.Vandal.grupo, this.armas.Phantom.grupo)

    const barra = new THREE.CylinderGeometry(0.012, 0.012, 1, 5, 1, true).rotateX(Math.PI / 2)
    this.trazadores = Array.from({ length: TRAZADORES }, () => {
      const malla = new THREE.Mesh(barra, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }))
      malla.visible = false
      this.escena.add(malla)
      return { malla, queda: 0 }
    })
    this.marcas = new THREE.InstancedMesh(
      new THREE.CircleGeometry(0.045, 8),
      new THREE.MeshBasicMaterial({ color: C.impacto, polygonOffset: true, polygonOffsetFactor: -2 }),
      MARCAS,
    )
    this.marcas.frustumCulled = false
    this.escena.add(this.marcas)
    this.aplicarTema('abyss')
    this.limpiarMarcas()
  }

  private aplicarTema(mapaId: string) {
    const tema = temaDe(mapaId)
    const tex = obtenerTexturas(mapaId)
    this.cieloMalla.material.map = tex.cielo
    this.cieloMalla.material.needsUpdate = true
    this.escena.background = new THREE.Color(tema.niebla)
    this.escena.fog = new THREE.Fog(tema.niebla, 55, 145)
    this.luzHemi.color.setHex(tema.luzCielo)
    this.luzHemi.groundColor.setHex(tema.luzTierra)
    this.luzSol.color.setHex(tema.luzSol)
    this.luzSol.intensity = tema.intensidadSol
    this.luzSol.position.set(...tema.dirSol)
  }

  medir(ancho: number, alto: number) {
    if (!ancho || !alto) return
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.gl.setSize(ancho, alto, false)
    for (const c of [this.camara, this.camaraMano]) { c.aspect = ancho / alto; c.updateProjectionMatrix() }
  }

  ponerSite(geometria: BlockGeometry[], mapaId = 'abyss', siteLetra: SiteKey = 'A') {
    if (this.site) soltar(this.site)
    this.aplicarTema(mapaId)
    this.site = crearSite(geometria, mapaId, siteLetra)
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
    for (const [id, m] of Object.entries(this.armas)) m.grupo.visible = id === arma
    this.bajada = 1
  }
  bajarArma() { this.bajada = Math.max(this.bajada, 0.6) }

  /** Informa de la velocidad y postura del jugador para animar el balanceo natural del arma. */
  informarMovimiento(speedRatio: number, crouchT: number, grounded: boolean) {
    this.ritmoVista = grounded ? speedRatio : 0.15
    this.agacheVista = crouchT
  }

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
    if (!desde) {
      this.patada = Math.min(1, this.patada + 0.65)
      this.flashQueda = 0.036
    }
  }
  tumbar(id: string) {
    const m = this.bots.get(id)
    if (m) Object.assign(m, { caida: 0 }).aviso.visible = false
  }

  pintar(dt: number, bots: readonly Bot[]) {
    this.cieloMalla.position.copy(this.camara.position)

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
    this.patada = Math.max(0, this.patada - dt * 10)
    this.bajada = Math.max(0, this.bajada - dt * 4.2)
    this.flashQueda = Math.max(0, this.flashQueda - dt)
    if (this.ritmoVista > 0.05) this.fasePaso += dt * (6 + this.ritmoVista * 5.5)

    const bobX = Math.cos(this.fasePaso) * 0.008 * this.ritmoVista
    const bobY = Math.abs(Math.sin(this.fasePaso)) * -0.011 * this.ritmoVista

    for (const { grupo, fogonazo } of Object.values(this.armas)) {
      fogonazo.visible = grupo.visible && this.flashQueda > 0
      grupo.position.set(
        MANO[0] + bobX - this.agacheVista * 0.018,
        MANO[1] + bobY - this.bajada * 0.2 + this.agacheVista * 0.012,
        MANO[2] + this.patada * 0.055,
      )
      grupo.rotation.x = 0.02 + this.patada * 0.065 - this.bajada * 0.5
      grupo.rotation.z = -this.agacheVista * 0.14 + bobX * 1.4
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
