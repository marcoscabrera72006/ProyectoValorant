export type RarezaCarta = 'comun' | 'rara' | 'epica' | 'legendaria' | 'mitica' | 'reliquia'

export type ColeccionSobreId = 'agentes' | 'mapas' | 'vct'

export interface InfoRareza {
  id: RarezaCarta
  nombre: string
  probabilidad: number
  colorBorde: string
  colorTexto: string
  colorFondo: string
  brillo: string
}

export interface ArteCarta {
  tipo: 'agente' | 'mapa' | 'vct' | 'reliquia'
  agente?: string
  mapa?: string
  vctUrl?: string
  estiloOro?: boolean
}

export interface CartaColeccionable {
  id: string
  nombre: string
  subtitulo: string
  rareza: RarezaCarta
  coleccion: ColeccionSobreId | 'todas'
  valorVenta: number
  serie: string
  codigo: string
  icono: 'lince' | 'corona' | 'espada' | 'rayo' | 'llama' | 'escudo' | 'mira' | 'calavera'
  arte: ArteCarta
  frase: string
}

export interface TipoSobre {
  id: ColeccionSobreId
  nombre: string
  coleccionNombre: string
  descripcion: string
  precio: number
  multiplicadorSuerte: number
}

const vctArt = (uuid: string) => `https://media.valorant-api.com/playercards/${uuid}/largeart.png`

export const RAREZAS_CARTA: Record<RarezaCarta, InfoRareza> = {
  comun: {
    id: 'comun',
    nombre: 'Común',
    probabilidad: 0.54,
    colorBorde: 'border-gris/45',
    colorTexto: 'text-gris',
    colorFondo: 'from-alza via-carta to-fondo',
    brillo: 'shadow-none',
  },
  rara: {
    id: 'rara',
    nombre: 'Rara',
    probabilidad: 0.27,
    colorBorde: 'border-sky-400/60',
    colorTexto: 'text-sky-300',
    colorFondo: 'from-sky-950/75 via-carta to-fondo',
    brillo: 'shadow-[0_0_24px_-8px_rgba(56,189,248,0.45)]',
  },
  epica: {
    id: 'epica',
    nombre: 'Épica',
    probabilidad: 0.125,
    colorBorde: 'border-fuchsia-400/65',
    colorTexto: 'text-fuchsia-300',
    colorFondo: 'from-fuchsia-950/75 via-carta to-fondo',
    brillo: 'shadow-[0_0_28px_-6px_rgba(217,70,239,0.5)]',
  },
  legendaria: {
    id: 'legendaria',
    nombre: 'Legendaria',
    probabilidad: 0.0475,
    colorBorde: 'border-derrota/85',
    colorTexto: 'text-derrota',
    colorFondo: 'from-red-950/80 via-carta to-fondo',
    brillo: 'shadow-[0_0_32px_-4px_rgba(229,83,83,0.6)]',
  },
  mitica: {
    id: 'mitica',
    nombre: 'Mítica',
    probabilidad: 0.015,
    colorBorde: 'border-emerald-400/85',
    colorTexto: 'text-emerald-300',
    colorFondo: 'from-emerald-950/80 via-carta to-fondo',
    brillo: 'shadow-[0_0_36px_-4px_rgba(52,211,153,0.65)]',
  },
  reliquia: {
    id: 'reliquia',
    nombre: 'Reliquia ★',
    probabilidad: 0.0025,
    colorBorde: 'border-oro-brillo',
    colorTexto: 'text-oro-brillo',
    colorFondo: 'from-amber-900/70 via-carta to-fondo',
    brillo: 'shadow-[0_0_44px_-2px_rgba(246,209,106,0.85)]',
  },
}

export const SOBRES_CASINO: readonly TipoSobre[] = [
  {
    id: 'agentes',
    nombre: 'Sobre Agentes',
    coleccionNombre: 'Colección Agentes (18)',
    descripcion: 'Solo agentes oficiales de Valorant + opción al 0,25 % de Reliquia ★.',
    precio: 150,
    multiplicadorSuerte: 1,
  },
  {
    id: 'mapas',
    nombre: 'Sobre Mapas',
    coleccionNombre: 'Colección Mapas (11)',
    descripcion: 'Solo mapas competitivos con su splash art oficial + opción a Reliquia ★.',
    precio: 200,
    multiplicadorSuerte: 1.25,
  },
  {
    id: 'vct',
    nombre: 'Sobre VCT',
    coleccionNombre: 'Colección Tarjetas VCT (18)',
    descripcion: 'Solo tarjetas de visita oficiales de equipos VCT + x2 suerte en Míticas y Reliquias ★.',
    precio: 350,
    multiplicadorSuerte: 2,
  },
]

export const CARTAS_CASINO: readonly CartaColeccionable[] = [
  // ── COLECCIÓN 1: AGENTES (18 cartas) ────────────────────────────────────────
  { id: 'ag-brimstone', nombre: 'BRIMSTONE', subtitulo: 'Controlador', rareza: 'comun', coleccion: 'agentes', valorVenta: 20, serie: 'Agentes', codigo: 'AG-01', icono: 'escudo', arte: { tipo: 'agente', agente: 'Brimstone', mapa: 'Bind' }, frase: 'Controlador' },
  { id: 'ag-phoenix', nombre: 'PHOENIX', subtitulo: 'Duelista', rareza: 'comun', coleccion: 'agentes', valorVenta: 20, serie: 'Agentes', codigo: 'AG-02', icono: 'llama', arte: { tipo: 'agente', agente: 'Phoenix', mapa: 'Split' }, frase: 'Duelista' },
  { id: 'ag-sage', nombre: 'SAGE', subtitulo: 'Centinela', rareza: 'comun', coleccion: 'agentes', valorVenta: 22, serie: 'Agentes', codigo: 'AG-03', icono: 'escudo', arte: { tipo: 'agente', agente: 'Sage', mapa: 'Split' }, frase: 'Centinela' },
  { id: 'ag-harbor', nombre: 'HARBOR', subtitulo: 'Controlador', rareza: 'comun', coleccion: 'agentes', valorVenta: 22, serie: 'Agentes', codigo: 'AG-04', icono: 'escudo', arte: { tipo: 'agente', agente: 'Harbor', mapa: 'Pearl' }, frase: 'Controlador' },
  { id: 'ag-gekko', nombre: 'GEKKO', subtitulo: 'Iniciador', rareza: 'comun', coleccion: 'agentes', valorVenta: 25, serie: 'Agentes', codigo: 'AG-05', icono: 'rayo', arte: { tipo: 'agente', agente: 'Gekko', mapa: 'Sunset' }, frase: 'Iniciador' },
  { id: 'ag-breach', nombre: 'BREACH', subtitulo: 'Iniciador', rareza: 'comun', coleccion: 'agentes', valorVenta: 25, serie: 'Agentes', codigo: 'AG-06', icono: 'rayo', arte: { tipo: 'agente', agente: 'Breach', mapa: 'Haven' }, frase: 'Iniciador' },

  { id: 'ag-sova', nombre: 'SOVA', subtitulo: 'Iniciador', rareza: 'rara', coleccion: 'agentes', valorVenta: 65, serie: 'Agentes', codigo: 'AG-07', icono: 'mira', arte: { tipo: 'agente', agente: 'Sova', mapa: 'Ascent' }, frase: 'Iniciador' },
  { id: 'ag-cypher', nombre: 'CYPHER', subtitulo: 'Centinela', rareza: 'rara', coleccion: 'agentes', valorVenta: 70, serie: 'Agentes', codigo: 'AG-08', icono: 'mira', arte: { tipo: 'agente', agente: 'Cypher', mapa: 'Haven' }, frase: 'Centinela' },
  { id: 'ag-killjoy', nombre: 'KILLJOY', subtitulo: 'Centinela', rareza: 'rara', coleccion: 'agentes', valorVenta: 70, serie: 'Agentes', codigo: 'AG-09', icono: 'escudo', arte: { tipo: 'agente', agente: 'Killjoy', mapa: 'Ascent' }, frase: 'Centinela' },
  { id: 'ag-fade', nombre: 'FADE', subtitulo: 'Iniciador', rareza: 'rara', coleccion: 'agentes', valorVenta: 75, serie: 'Agentes', codigo: 'AG-10', icono: 'calavera', arte: { tipo: 'agente', agente: 'Fade', mapa: 'Lotus' }, frase: 'Iniciador' },
  { id: 'ag-viper', nombre: 'VIPER', subtitulo: 'Controlador', rareza: 'rara', coleccion: 'agentes', valorVenta: 80, serie: 'Agentes', codigo: 'AG-11', icono: 'llama', arte: { tipo: 'agente', agente: 'Viper', mapa: 'Icebox' }, frase: 'Controlador' },

  { id: 'ag-omen', nombre: 'OMEN', subtitulo: 'Controlador', rareza: 'epica', coleccion: 'agentes', valorVenta: 185, serie: 'Agentes', codigo: 'AG-12', icono: 'espada', arte: { tipo: 'agente', agente: 'Omen', mapa: 'Ascent' }, frase: 'Controlador' },
  { id: 'ag-reyna', nombre: 'REYNA', subtitulo: 'Duelista', rareza: 'epica', coleccion: 'agentes', valorVenta: 195, serie: 'Agentes', codigo: 'AG-13', icono: 'llama', arte: { tipo: 'agente', agente: 'Reyna', mapa: 'Sunset' }, frase: 'Duelista' },
  { id: 'ag-neon', nombre: 'NEON', subtitulo: 'Duelista', rareza: 'epica', coleccion: 'agentes', valorVenta: 205, serie: 'Agentes', codigo: 'AG-14', icono: 'rayo', arte: { tipo: 'agente', agente: 'Neon', mapa: 'Lotus' }, frase: 'Duelista' },
  { id: 'ag-iso', nombre: 'ISO', subtitulo: 'Duelista', rareza: 'epica', coleccion: 'agentes', valorVenta: 215, serie: 'Agentes', codigo: 'AG-15', icono: 'espada', arte: { tipo: 'agente', agente: 'Iso', mapa: 'Abyss' }, frase: 'Duelista' },

  { id: 'ag-chamber', nombre: 'CHAMBER', subtitulo: 'Centinela', rareza: 'legendaria', coleccion: 'agentes', valorVenta: 580, serie: 'Agentes', codigo: 'AG-16', icono: 'mira', arte: { tipo: 'agente', agente: 'Chamber', mapa: 'Pearl' }, frase: 'Centinela' },
  { id: 'ag-jett', nombre: 'JETT', subtitulo: 'Duelista', rareza: 'legendaria', coleccion: 'agentes', valorVenta: 650, serie: 'Agentes', codigo: 'AG-17', icono: 'espada', arte: { tipo: 'agente', agente: 'Jett', mapa: 'Icebox' }, frase: 'Duelista' },

  { id: 'ag-clove', nombre: 'CLOVE', subtitulo: 'Controlador', rareza: 'mitica', coleccion: 'agentes', valorVenta: 1700, serie: 'Agentes', codigo: 'AG-M1', icono: 'corona', arte: { tipo: 'agente', agente: 'Clove', mapa: 'Lotus' }, frase: 'Controlador' },

  // ── COLECCIÓN 2: MAPAS (11 cartas) ──────────────────────────────────────────
  { id: 'mp-breeze', nombre: 'BREEZE', subtitulo: 'Mapa', rareza: 'comun', coleccion: 'mapas', valorVenta: 25, serie: 'Mapas', codigo: 'MP-01', icono: 'escudo', arte: { tipo: 'mapa', mapa: 'Breeze' }, frase: 'Valorant' },
  { id: 'mp-fracture', nombre: 'FRACTURE', subtitulo: 'Mapa', rareza: 'comun', coleccion: 'mapas', valorVenta: 25, serie: 'Mapas', codigo: 'MP-02', icono: 'escudo', arte: { tipo: 'mapa', mapa: 'Fracture' }, frase: 'Valorant' },
  { id: 'mp-icebox', nombre: 'ICEBOX', subtitulo: 'Mapa', rareza: 'comun', coleccion: 'mapas', valorVenta: 28, serie: 'Mapas', codigo: 'MP-03', icono: 'escudo', arte: { tipo: 'mapa', mapa: 'Icebox' }, frase: 'Valorant' },
  { id: 'mp-pearl', nombre: 'PEARL', subtitulo: 'Mapa', rareza: 'rara', coleccion: 'mapas', valorVenta: 75, serie: 'Mapas', codigo: 'MP-04', icono: 'mira', arte: { tipo: 'mapa', mapa: 'Pearl' }, frase: 'Valorant' },
  { id: 'mp-sunset', nombre: 'SUNSET', subtitulo: 'Mapa', rareza: 'rara', coleccion: 'mapas', valorVenta: 80, serie: 'Mapas', codigo: 'MP-05', icono: 'mira', arte: { tipo: 'mapa', mapa: 'Sunset' }, frase: 'Valorant' },
  { id: 'mp-bind', nombre: 'BIND', subtitulo: 'Mapa', rareza: 'rara', coleccion: 'mapas', valorVenta: 85, serie: 'Mapas', codigo: 'MP-06', icono: 'mira', arte: { tipo: 'mapa', mapa: 'Bind' }, frase: 'Valorant' },
  { id: 'mp-split', nombre: 'SPLIT', subtitulo: 'Mapa', rareza: 'epica', coleccion: 'mapas', valorVenta: 200, serie: 'Mapas', codigo: 'MP-07', icono: 'llama', arte: { tipo: 'mapa', mapa: 'Split' }, frase: 'Valorant' },
  { id: 'mp-abyss', nombre: 'ABYSS', subtitulo: 'Mapa', rareza: 'epica', coleccion: 'mapas', valorVenta: 215, serie: 'Mapas', codigo: 'MP-08', icono: 'llama', arte: { tipo: 'mapa', mapa: 'Abyss' }, frase: 'Valorant' },
  { id: 'mp-haven', nombre: 'HAVEN', subtitulo: 'Mapa', rareza: 'legendaria', coleccion: 'mapas', valorVenta: 600, serie: 'Mapas', codigo: 'MP-09', icono: 'corona', arte: { tipo: 'mapa', mapa: 'Haven' }, frase: 'Valorant' },
  { id: 'mp-lotus', nombre: 'LOTUS', subtitulo: 'Mapa', rareza: 'legendaria', coleccion: 'mapas', valorVenta: 640, serie: 'Mapas', codigo: 'MP-10', icono: 'corona', arte: { tipo: 'mapa', mapa: 'Lotus' }, frase: 'Valorant' },
  { id: 'mp-ascent', nombre: 'ASCENT', subtitulo: 'Mapa', rareza: 'mitica', coleccion: 'mapas', valorVenta: 1750, serie: 'Mapas', codigo: 'MP-M1', icono: 'corona', arte: { tipo: 'mapa', mapa: 'Ascent' }, frase: 'Valorant' },

  // ── COLECCIÓN 3: TARJETAS VCT OFICIALES (19 cartas) ─────────────────────────
  { id: 'vct-bbl', nombre: 'VCT BBL', subtitulo: 'EMEA', rareza: 'comun', coleccion: 'vct', valorVenta: 30, serie: 'VCT', codigo: 'VCT-01', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('b9a4a3e7-4f0f-d0bc-5576-97a8eb6dc437') }, frase: 'VCT EMEA' },
  { id: 'vct-fut', nombre: 'VCT FUT', subtitulo: 'EMEA', rareza: 'comun', coleccion: 'vct', valorVenta: 30, serie: 'VCT', codigo: 'VCT-02', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('29d6aced-4f66-e000-15eb-71b1906a113a') }, frase: 'VCT EMEA' },
  { id: 'vct-c9', nombre: 'VCT C9', subtitulo: 'Americas', rareza: 'comun', coleccion: 'vct', valorVenta: 32, serie: 'VCT', codigo: 'VCT-03', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('354f26eb-4ce0-462c-8eb6-4f9bd7c86131') }, frase: 'VCT Americas' },
  { id: 'vct-100t', nombre: 'VCT 100T', subtitulo: 'Americas', rareza: 'comun', coleccion: 'vct', valorVenta: 32, serie: 'VCT', codigo: 'VCT-04', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('89605a51-4778-0f1d-067a-22acea6d19ff') }, frase: 'VCT Americas' },
  { id: 'vct-mibr', nombre: 'VCT MIBR', subtitulo: 'Americas', rareza: 'comun', coleccion: 'vct', valorVenta: 35, serie: 'VCT', codigo: 'VCT-05', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('c75868b2-4900-f8d0-9c9f-ca880d8c8979') }, frase: 'VCT Americas' },

  { id: 'vct-gx', nombre: 'VCT GIANTX', subtitulo: 'EMEA', rareza: 'rara', coleccion: 'vct', valorVenta: 85, serie: 'VCT', codigo: 'VCT-06', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('7905e3a2-4da2-df1b-760d-b68754a8d1db') }, frase: 'VCT EMEA' },
  { id: 'vct-kru', nombre: 'VCT KRÜ', subtitulo: 'Americas', rareza: 'rara', coleccion: 'vct', valorVenta: 85, serie: 'VCT', codigo: 'VCT-07', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('adb00c74-4505-4e29-e359-74adfc0ead87') }, frase: 'VCT Americas' },
  { id: 'vct-m8', nombre: 'VCT GENTLE MATES', subtitulo: 'EMEA', rareza: 'rara', coleccion: 'vct', valorVenta: 90, serie: 'VCT', codigo: 'VCT-08', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('1f413062-4824-817f-d0c1-839a41f72108') }, frase: 'VCT EMEA' },
  { id: 'vct-nrg', nombre: 'VCT NRG', subtitulo: 'Americas', rareza: 'rara', coleccion: 'vct', valorVenta: 90, serie: 'VCT', codigo: 'VCT-09', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('2b80254c-497d-462b-67f4-f281389defb5') }, frase: 'VCT Americas' },
  { id: 'vct-navi', nombre: 'VCT NAVI', subtitulo: 'EMEA', rareza: 'rara', coleccion: 'vct', valorVenta: 95, serie: 'VCT', codigo: 'VCT-10', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('0c33e65b-4937-7d17-af76-0cb1b010b161') }, frase: 'VCT EMEA' },

  { id: 'vct-koi', nombre: 'VCT KOI', subtitulo: 'EMEA', rareza: 'epica', coleccion: 'vct', valorVenta: 220, serie: 'VCT', codigo: 'VCT-11', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('6c0c5803-4ad4-e32c-c354-038eafd58755') }, frase: 'VCT EMEA' },
  { id: 'vct-kc', nombre: 'VCT KARMINE CORP', subtitulo: 'EMEA', rareza: 'epica', coleccion: 'vct', valorVenta: 230, serie: 'VCT', codigo: 'VCT-12', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('12fa17ef-4c6d-e1b6-3131-b1a7b7f0c376') }, frase: 'VCT EMEA' },
  { id: 'vct-lev', nombre: 'VCT LEVIATÁN', subtitulo: 'Americas', rareza: 'epica', coleccion: 'vct', valorVenta: 235, serie: 'VCT', codigo: 'VCT-13', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('c4c56dea-4e64-2e94-e360-63ac2a726e0f') }, frase: 'VCT Americas' },
  { id: 'vct-loud', nombre: 'VCT LOUD', subtitulo: 'Americas', rareza: 'epica', coleccion: 'vct', valorVenta: 245, serie: 'VCT', codigo: 'VCT-14', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('d15f7bf8-4eaa-1e64-3b7b-1ea507711dde') }, frase: 'VCT Americas' },

  { id: 'vct-g2', nombre: 'VCT G2', subtitulo: 'Americas', rareza: 'legendaria', coleccion: 'vct', valorVenta: 650, serie: 'VCT', codigo: 'VCT-15', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('24335ffe-4eea-7e77-0e17-959a1d132d31') }, frase: 'VCT Americas' },
  { id: 'vct-sen', nombre: 'VCT SENTINELS', subtitulo: 'Americas', rareza: 'legendaria', coleccion: 'vct', valorVenta: 680, serie: 'VCT', codigo: 'VCT-16', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('67d7faa4-4b40-e16a-1c54-0f9b41919849') }, frase: 'VCT Americas' },
  { id: 'vct-heretics', nombre: 'VCT HERETICS', subtitulo: 'EMEA', rareza: 'legendaria', coleccion: 'vct', valorVenta: 700, serie: 'VCT', codigo: 'VCT-17', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('40f33c2d-404b-a9ec-6832-a48011c9e804') }, frase: 'VCT EMEA' },

  { id: 'vct-fnatic', nombre: 'VCT FNATIC', subtitulo: 'EMEA', rareza: 'mitica', coleccion: 'vct', valorVenta: 1850, serie: 'VCT', codigo: 'VCT-M1', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('246d503f-42cd-a42e-1c03-c8972fcfc40e') }, frase: 'VCT EMEA' },
  { id: 'vct-prx', nombre: 'VCT PAPER REX', subtitulo: 'Pacific', rareza: 'mitica', coleccion: 'vct', valorVenta: 1950, serie: 'VCT', codigo: 'VCT-M2', icono: 'corona', arte: { tipo: 'vct', vctUrl: vctArt('8106e1dc-45ca-8160-75cf-d288a51bd891') }, frase: 'VCT Pacific' },

  // ── TIER EXCLUSIVO: RELIQUIA ★ (SOLO 3 CARTAS EN TODO EL JUEGO — 0.25 %) ───
  {
    id: 'reliquia-lince-oro',
    nombre: 'EL LINCE DE ORO',
    subtitulo: 'Reliquia 1 / 3',
    rareza: 'reliquia',
    coleccion: 'todas',
    valorVenta: 6500,
    serie: 'Reliquia',
    codigo: 'EM-★01',
    icono: 'lince',
    arte: { tipo: 'reliquia', mapa: 'Ascent', estiloOro: true },
    frase: 'Reliquia Er Melo',
  },
  {
    id: 'reliquia-corona-cadiz',
    nombre: 'CHAMBER ORO',
    subtitulo: 'Reliquia 2 / 3',
    rareza: 'reliquia',
    coleccion: 'todas',
    valorVenta: 7200,
    serie: 'Reliquia',
    codigo: 'EM-★02',
    icono: 'corona',
    arte: { tipo: 'reliquia', agente: 'Chamber', mapa: 'Haven', estiloOro: true },
    frase: 'Reliquia Er Melo',
  },
  {
    id: 'reliquia-jett-dorada',
    nombre: 'JETT RADIANTE',
    subtitulo: 'Reliquia 3 / 3',
    rareza: 'reliquia',
    coleccion: 'todas',
    valorVenta: 8000,
    serie: 'Reliquia',
    codigo: 'EM-★03',
    icono: 'espada',
    arte: { tipo: 'reliquia', agente: 'Jett', mapa: 'Abyss', estiloOro: true },
    frase: 'Reliquia Er Melo',
  },
]

export const ORDEN_RAREZAS: readonly RarezaCarta[] = [
  'reliquia',
  'mitica',
  'legendaria',
  'epica',
  'rara',
  'comun',
]
