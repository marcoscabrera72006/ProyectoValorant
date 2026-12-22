import type { Categoria, DireccionMetrica, EjercicioRutina } from '../types'

export interface PlantillaRutina {
  id: string
  nombre: string
  categoria: Categoria
  pasos: string
  minutos: number | null
  tiene_marca: boolean
  unidad: string
  direccion: DireccionMetrica
  ejercicios?: EjercicioRutina[]
  esEquipo: boolean
  creado_por?: string | null
}

/** Catálogo base de rutinas en The Range y Deathmatch listas para registrar y competir. */
export const RUTINAS_BASE: readonly PlantillaRutina[] = [
  {
    id: 'base-bots-medio',
    nombre: '30 bots en Medio',
    categoria: 'Mecánica/Aim',
    pasos: 'En The Range con armadura. Busca precisión limpia antes que velocidad.',
    minutos: 10,
    tiene_marca: true,
    unidad: 'bots',
    direccion: 'mayor',
    esEquipo: false,
  },
  {
    id: 'base-bots-dificil',
    nombre: '30 bots en Difícil',
    categoria: 'Mecánica/Aim',
    pasos: 'Micro-ajustes y reflejos en The Range. Apunta tu mejor ronda de 30.',
    minutos: 10,
    tiene_marca: true,
    unidad: 'bots',
    direccion: 'mayor',
    esEquipo: false,
  },
  {
    id: 'base-50-bots-quietos',
    nombre: '50 bots sin strafe',
    categoria: 'Mecánica/Aim',
    pasos: 'Elimina 50 bots estáticos lo más limpio posible y apunta el tiempo en segundos.',
    minutos: 5,
    tiene_marca: true,
    unidad: 's',
    direccion: 'menor',
    esEquipo: false,
  },
  {
    id: 'base-50-bots-strafe',
    nombre: '50 bots con strafe',
    categoria: 'Mecánica/Aim',
    pasos: 'Elimina 50 bots en movimiento parando antes de disparar. Apunta el tiempo en segundos.',
    minutos: 6,
    tiene_marca: true,
    unidad: 's',
    direccion: 'menor',
    esEquipo: false,
  },
  {
    id: 'base-100-bots-quietos',
    nombre: '100 bots sin strafe',
    categoria: 'Mecánica/Aim',
    pasos: 'Elimina 100 bots estáticos manteniendo ritmo constante. Mide el tiempo en segundos.',
    minutos: 8,
    tiene_marca: true,
    unidad: 's',
    direccion: 'menor',
    esEquipo: false,
  },
  {
    id: 'base-100-bots',
    nombre: '100 bots con strafe',
    categoria: 'Mecánica/Aim',
    pasos: 'Elimina 100 bots en movimiento (A-D) parando antes de tirar. Mide el tiempo en segundos.',
    minutos: 10,
    tiene_marca: true,
    unidad: 's',
    direccion: 'menor',
    esEquipo: false,
  },
  {
    id: 'base-deathmatch',
    nombre: 'Deathmatch',
    categoria: 'Mecánica/Aim',
    pasos: 'Juega un Deathmatch normal para calentar duelos y apunta las bajas conseguidas.',
    minutos: 10,
    tiene_marca: true,
    unidad: 'bajas',
    direccion: 'mayor',
    esEquipo: false,
  },
]
