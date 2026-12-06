// Motor Oficial de Formas (Poomsae Reconocido WT / FBT / ADTKDLP) y Sorteo Aleatorio por Categoría

import { CategoriaGrado, RangoEdad } from '@/types';

export interface FormaPoomsaeInfo {
  id: string;
  nombre: string;
  nombreCorto: string;
  nivel: 'TAEGEUK' | 'DAN';
  orden: number;
}

export const CATALOGO_FORMAS_POOMSAE: FormaPoomsaeInfo[] = [
  { id: 'TAEGEUK_1', nombre: 'Taegeuk 1 Jang (Il Jang)', nombreCorto: 'Taegeuk 1', nivel: 'TAEGEUK', orden: 1 },
  { id: 'TAEGEUK_2', nombre: 'Taegeuk 2 Jang (I Jang)', nombreCorto: 'Taegeuk 2', nivel: 'TAEGEUK', orden: 2 },
  { id: 'TAEGEUK_3', nombre: 'Taegeuk 3 Jang (Sam Jang)', nombreCorto: 'Taegeuk 3', nivel: 'TAEGEUK', orden: 3 },
  { id: 'TAEGEUK_4', nombre: 'Taegeuk 4 Jang (Sa Jang)', nombreCorto: 'Taegeuk 4', nivel: 'TAEGEUK', orden: 4 },
  { id: 'TAEGEUK_5', nombre: 'Taegeuk 5 Jang (Oh Jang)', nombreCorto: 'Taegeuk 5', nivel: 'TAEGEUK', orden: 5 },
  { id: 'TAEGEUK_6', nombre: 'Taegeuk 6 Jang (Yuk Jang)', nombreCorto: 'Taegeuk 6', nivel: 'TAEGEUK', orden: 6 },
  { id: 'TAEGEUK_7', nombre: 'Taegeuk 7 Jang (Chil Jang)', nombreCorto: 'Taegeuk 7', nivel: 'TAEGEUK', orden: 7 },
  { id: 'TAEGEUK_8', nombre: 'Taegeuk 8 Jang (Pal Jang)', nombreCorto: 'Taegeuk 8', nivel: 'TAEGEUK', orden: 8 },
  { id: 'KORYO', nombre: 'Koryo', nombreCorto: 'Koryo', nivel: 'DAN', orden: 9 },
  { id: 'KEUMGANG', nombre: 'Keumgang', nombreCorto: 'Keumgang', nivel: 'DAN', orden: 10 },
  { id: 'TAEBAEK', nombre: 'Taebaek', nombreCorto: 'Taebaek', nivel: 'DAN', orden: 11 },
  { id: 'PYONGWON', nombre: 'Pyongwon', nombreCorto: 'Pyongwon', nivel: 'DAN', orden: 12 },
  { id: 'SIPJIN', nombre: 'Sipjin', nombreCorto: 'Sipjin', nivel: 'DAN', orden: 13 },
  { id: 'JITAE', nombre: 'Jitae', nombreCorto: 'Jitae', nivel: 'DAN', orden: 14 },
  { id: 'CHONKWON', nombre: 'Chonkwon', nombreCorto: 'Chonkwon', nivel: 'DAN', orden: 15 },
  { id: 'HANSU', nombre: 'Hansu', nombreCorto: 'Hansu', nivel: 'DAN', orden: 16 },
];

export const TODOS_LOS_NOMBRES_FORMAS: string[] = CATALOGO_FORMAS_POOMSAE.map((f) => f.nombre);

/**
 * Devuelve las formas obligatorias oficiales WT / FBT / ADTKDLP
 * según la categoría de grado (cinturón) y el rango de edad del competidor.
 */
export function obtenerFormasObligatoriasPorCategoria(
  categoriaGrado: CategoriaGrado,
  rangoEdad: RangoEdad
): string[] {
  if (categoriaGrado === 'FOMENTO') {
    return [
      'Taegeuk 1 Jang (Il Jang)',
      'Taegeuk 2 Jang (I Jang)',
      'Taegeuk 3 Jang (Sam Jang)',
    ];
  }

  if (categoriaGrado === 'INICIAL') {
    return [
      'Taegeuk 3 Jang (Sam Jang)',
      'Taegeuk 4 Jang (Sa Jang)',
      'Taegeuk 5 Jang (Oh Jang)',
    ];
  }

  if (categoriaGrado === 'INTERMEDIO') {
    return [
      'Taegeuk 5 Jang (Oh Jang)',
      'Taegeuk 6 Jang (Yuk Jang)',
      'Taegeuk 7 Jang (Chil Jang)',
      'Taegeuk 8 Jang (Pal Jang)',
    ];
  }

  // AVANZADO (Cinturón Negro / Poom / Dan) — Reglamento Oficial WT de Poomsae Reconocido
  switch (rangoEdad) {
    case 'PRE_INFANTIL_A':
    case 'PRE_INFANTIL_B':
    case 'INFANTIL':
    case 'CADETE':
      return [
        'Taegeuk 4 Jang (Sa Jang)',
        'Taegeuk 5 Jang (Oh Jang)',
        'Taegeuk 6 Jang (Yuk Jang)',
        'Taegeuk 7 Jang (Chil Jang)',
        'Taegeuk 8 Jang (Pal Jang)',
        'Koryo',
        'Keumgang',
      ];
    case 'JUVENIL':
      return [
        'Taegeuk 4 Jang (Sa Jang)',
        'Taegeuk 5 Jang (Oh Jang)',
        'Taegeuk 6 Jang (Yuk Jang)',
        'Taegeuk 7 Jang (Chil Jang)',
        'Taegeuk 8 Jang (Pal Jang)',
        'Koryo',
        'Keumgang',
        'Taebaek',
      ];
    case 'MAYOR':
      return [
        'Taegeuk 6 Jang (Yuk Jang)',
        'Taegeuk 7 Jang (Chil Jang)',
        'Taegeuk 8 Jang (Pal Jang)',
        'Koryo',
        'Keumgang',
        'Taebaek',
        'Pyongwon',
        'Sipjin',
      ];
    case 'MASTER_U45':
      return [
        'Taegeuk 7 Jang (Chil Jang)',
        'Taegeuk 8 Jang (Pal Jang)',
        'Koryo',
        'Keumgang',
        'Taebaek',
        'Pyongwon',
        'Sipjin',
        'Jitae',
      ];
    case 'MASTER_U55':
      return [
        'Taegeuk 8 Jang (Pal Jang)',
        'Koryo',
        'Keumgang',
        'Taebaek',
        'Pyongwon',
        'Sipjin',
        'Jitae',
        'Chonkwon',
      ];
    case 'MASTER_PLUS55':
      return [
        'Koryo',
        'Keumgang',
        'Taebaek',
        'Pyongwon',
        'Sipjin',
        'Jitae',
        'Chonkwon',
        'Hansu',
      ];
    default:
      return [
        'Taegeuk 6 Jang (Yuk Jang)',
        'Taegeuk 7 Jang (Chil Jang)',
        'Taegeuk 8 Jang (Pal Jang)',
        'Koryo',
        'Keumgang',
        'Taebaek',
      ];
  }
}

/**
 * Ejecuta un sorteo aleatorio uniforme (Fisher-Yates) de 1 o 2 formas sin repetición
 * a partir del pool oficial (o personalizado) de la categoría.
 */
export function sortearFormasAleatorias(
  poolFormas: string[],
  cantidad: 1 | 2 = 2
): string[] {
  const unicas = Array.from(
    new Set(poolFormas.map((f) => f.trim()).filter(Boolean))
  );
  if (unicas.length === 0) return [];

  const copia = [...unicas];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }

  return copia.slice(0, Math.min(cantidad, copia.length));
}
