// Motor de Reglas y Clasificación de Taekwondo WT / FBT (ADTKDLP)
// Basado en el Reglamento de Competición e Interpretación WT y convocatorias oficiales de La Paz 2026

import { 
  CategoriaGrado, 
  Genero, 
  Modalidad, 
  RangoEdad, 
  DivisionPesoNombre, 
  CategoriaCompetencia 
} from '@/types';

export interface ParametrosClasificacion {
  fechaNacimiento: string; // YYYY-MM-DD
  pesoKg: number;
  gradoCinturon: string;
  genero: Genero;
  modalidad: Modalidad;
  fechaEvento: string; // YYYY-MM-DD
}

export interface ResultadoClasificacion {
  valido: boolean;
  edadCalculada: number;
  rangoEdad: RangoEdad;
  rangoEdadTexto: string;
  categoriaGrado: CategoriaGrado;
  divisionPeso?: DivisionPesoNombre;
  descripcionCategoria: string;
  pesoMinKg?: number;
  pesoMaxKg?: number;
  observaciones: string[];
}

/**
 * Calcula la edad del competidor con base en la fecha del evento deportivo
 */
export function calcularEdadAlEvento(fechaNacimiento: string, fechaEvento: string): number {
  const nac = new Date(fechaNacimiento);
  const evento = new Date(fechaEvento);
  let edad = evento.getFullYear() - nac.getFullYear();
  const m = evento.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && evento.getDate() < nac.getDate())) {
    edad--;
  }
  return edad;
}

/**
 * Determina el rango de edad oficial de la WT / FBT
 */
export function obtenerRangoEdad(edad: number): { rango: RangoEdad; texto: string } {
  if (edad >= 6 && edad <= 7) return { rango: 'PRE_INFANTIL_A', texto: 'Pre-infantiles A (6 a 7 años)' };
  if (edad >= 8 && edad <= 9) return { rango: 'PRE_INFANTIL_B', texto: 'Pre-infantiles B (8 a 9 años)' };
  if (edad >= 10 && edad <= 11) return { rango: 'INFANTIL', texto: 'Infantiles (10 a 11 años)' };
  if (edad >= 12 && edad <= 14) return { rango: 'CADETE', texto: 'Cadetes (12 a 14 años)' };
  if (edad >= 15 && edad <= 17) return { rango: 'JUVENIL', texto: 'Juveniles (15 a 17 años)' };
  if (edad >= 18 && edad <= 34) return { rango: 'MAYOR', texto: 'Mayores (18 a 34 años)' };
  if (edad >= 35 && edad <= 44) return { rango: 'MASTER_U45', texto: 'Master U-45 (35 a 44 años)' };
  if (edad >= 45 && edad <= 54) return { rango: 'MASTER_U55', texto: 'Master U-55 (45 a 54 años)' };
  if (edad >= 55) return { rango: 'MASTER_PLUS55', texto: 'Master +55 (55+ años)' };
  return { rango: 'PRE_INFANTIL_A', texto: 'Menor de 6 años (Exhibición)' };
}

/**
 * Catálogo oficial de Grados de Cinturón agrupados por Categoría (ADTKDLP / FBT)
 */
export const GRADOS_CINTURON_POR_CATEGORIA: Record<CategoriaGrado, string[]> = {
  FOMENTO: [
    'Blanco',
    'Blanco punta amarilla',
    'Amarillo',
  ],
  INICIAL: [
    'Amarillo punta verde',
    'Verde',
    'Verde punta azul',
  ],
  INTERMEDIO: [
    'Azul',
    'Azul punta Roja',
    'Rojo',
    'Rojo punta negra',
  ],
  AVANZADO: [
    'Negro 1er Dan',
    'Negro 2do Dan',
    'Negro 3er Dan',
    'Negro 4to Dan',
    'Negro 5to Dan',
    'Negro 6to Dan',
    'Negro 7mo Dan',
    'Negro 8vo Dan',
    'Negro 9no Dan',
  ],
};

export const ETIQUETA_CATEGORIA_GRADO: Record<CategoriaGrado, string> = {
  FOMENTO: 'Categoría Fomento (Blanco, Blanco punta amarilla, Amarillo)',
  INICIAL: 'Categoría Inicial (Amarillo punta verde, Verde, Verde punta azul)',
  INTERMEDIO: 'Categoría Intermedio (Azul, Azul punta Roja, Rojo, Rojo punta negra)',
  AVANZADO: 'Categoría Avanzado (Negro 1er Dan a Negro 9no Dan)',
};

/**
 * Determina la categoría de grado según los estatutos de la FBT / ADTKDLP
 */
export function mapearCategoriaGrado(gradoCinturon: string): CategoriaGrado {
  const g = gradoCinturon.toLowerCase().trim();

  // 1. Coincidencia exacta con el catálogo oficial
  for (const cat of ['FOMENTO', 'INICIAL', 'INTERMEDIO', 'AVANZADO'] as CategoriaGrado[]) {
    if (GRADOS_CINTURON_POR_CATEGORIA[cat].some((grado) => grado.toLowerCase() === g)) {
      return cat;
    }
  }

  // 2. Reglas de respaldo sin ambigüedad para puntas compuestas
  if (g.includes('rojo punta negr')) {
    return 'INTERMEDIO';
  }
  if (g.includes('verde punta azul') || g.includes('amarillo punta verde') || g.includes('amarillo verde')) {
    return 'INICIAL';
  }
  if (g.includes('blanco punta amarill')) {
    return 'FOMENTO';
  }
  if (g.includes('dan') || g.includes('poom') || g.startsWith('negro')) {
    return 'AVANZADO';
  }
  if (g.includes('azul') || g.includes('rojo')) {
    return 'INTERMEDIO';
  }
  if (g.includes('verde')) {
    return 'INICIAL';
  }
  return 'FOMENTO';
}

/**
 * Tablas de divisiones oficiales de peso WT para Kyorugui
 */
export interface DivisionReglamentaria {
  nombre: DivisionPesoNombre;
  etiqueta: string;
  minKg: number;
  maxKg: number;
}

export function obtenerDivisionesPeso(rangoEdad: RangoEdad, genero: Genero): DivisionReglamentaria[] {
  // Infantiles (10-11 años)
  if (rangoEdad === 'INFANTIL') {
    return [
      { nombre: 'FIN', etiqueta: 'Fin (hasta 27 kg)', minKg: 0, maxKg: 27 },
      { nombre: 'FLY', etiqueta: 'Fly (27.1 a 30 kg)', minKg: 27.1, maxKg: 30 },
      { nombre: 'BANTAM', etiqueta: 'Bantam (30.1 a 33 kg)', minKg: 30.1, maxKg: 33 },
      { nombre: 'FEATHER', etiqueta: 'Feather (33.1 a 36 kg)', minKg: 33.1, maxKg: 36 },
      { nombre: 'LIGHT', etiqueta: 'Light (36.1 a 39 kg)', minKg: 36.1, maxKg: 39 },
      { nombre: 'LIGHT_WELTER', etiqueta: 'Light Welter (39.1 a 42 kg)', minKg: 39.1, maxKg: 42 },
      { nombre: 'WELTER', etiqueta: 'Welter (42.1 a 45 kg)', minKg: 42.1, maxKg: 45 },
      { nombre: 'LIGHT_MIDDLE', etiqueta: 'Light Middle (45.1 a 48 kg)', minKg: 45.1, maxKg: 48 },
      { nombre: 'MIDDLE', etiqueta: 'Middle (48.1 a 51 kg)', minKg: 48.1, maxKg: 51 },
      { nombre: 'HEAVY', etiqueta: 'Heavy (más de 51 kg)', minKg: 51.1, maxKg: 999 },
    ];
  }

  // Cadetes (12-14 años)
  if (rangoEdad === 'CADETE') {
    if (genero === 'MASCULINO') {
      return [
        { nombre: 'FIN', etiqueta: 'Fin (-33 kg)', minKg: 0, maxKg: 33 },
        { nombre: 'FLY', etiqueta: 'Fly (-37 kg)', minKg: 33.1, maxKg: 37 },
        { nombre: 'BANTAM', etiqueta: 'Bantam (-41 kg)', minKg: 37.1, maxKg: 41 },
        { nombre: 'FEATHER', etiqueta: 'Feather (-45 kg)', minKg: 41.1, maxKg: 45 },
        { nombre: 'LIGHT', etiqueta: 'Light (-49 kg)', minKg: 45.1, maxKg: 49 },
        { nombre: 'WELTER', etiqueta: 'Welter (-53 kg)', minKg: 49.1, maxKg: 53 },
        { nombre: 'LIGHT_MIDDLE', etiqueta: 'Light Middle (-57 kg)', minKg: 53.1, maxKg: 57 },
        { nombre: 'MIDDLE', etiqueta: 'Middle (-61 kg)', minKg: 57.1, maxKg: 61 },
        { nombre: 'LIGHT_HEAVY', etiqueta: 'Light Heavy (-65 kg)', minKg: 61.1, maxKg: 65 } as any,
        { nombre: 'HEAVY', etiqueta: 'Heavy (+65 kg)', minKg: 65.1, maxKg: 999 },
      ];
    } else {
      return [
        { nombre: 'FIN', etiqueta: 'Fin (-29 kg)', minKg: 0, maxKg: 29 },
        { nombre: 'FLY', etiqueta: 'Fly (-33 kg)', minKg: 29.1, maxKg: 33 },
        { nombre: 'BANTAM', etiqueta: 'Bantam (-37 kg)', minKg: 33.1, maxKg: 37 },
        { nombre: 'FEATHER', etiqueta: 'Feather (-41 kg)', minKg: 37.1, maxKg: 41 },
        { nombre: 'LIGHT', etiqueta: 'Light (-44 kg)', minKg: 41.1, maxKg: 44 },
        { nombre: 'WELTER', etiqueta: 'Welter (-47 kg)', minKg: 44.1, maxKg: 47 },
        { nombre: 'LIGHT_MIDDLE', etiqueta: 'Light Middle (-51 kg)', minKg: 47.1, maxKg: 51 },
        { nombre: 'MIDDLE', etiqueta: 'Middle (-55 kg)', minKg: 51.1, maxKg: 55 },
        { nombre: 'LIGHT_HEAVY', etiqueta: 'Light Heavy (-59 kg)', minKg: 55.1, maxKg: 59 } as any,
        { nombre: 'HEAVY', etiqueta: 'Heavy (+59 kg)', minKg: 59.1, maxKg: 999 },
      ];
    }
  }

  // Juveniles (15-17 años)
  if (rangoEdad === 'JUVENIL') {
    if (genero === 'MASCULINO') {
      return [
        { nombre: 'FIN', etiqueta: 'Fin (-45 kg)', minKg: 0, maxKg: 45 },
        { nombre: 'FLY', etiqueta: 'Fly (-48 kg)', minKg: 45.1, maxKg: 48 },
        { nombre: 'BANTAM', etiqueta: 'Bantam (-51 kg)', minKg: 48.1, maxKg: 51 },
        { nombre: 'FEATHER', etiqueta: 'Feather (-55 kg)', minKg: 51.1, maxKg: 55 },
        { nombre: 'LIGHT', etiqueta: 'Light (-59 kg)', minKg: 55.1, maxKg: 59 },
        { nombre: 'WELTER', etiqueta: 'Welter (-63 kg)', minKg: 59.1, maxKg: 63 },
        { nombre: 'LIGHT_MIDDLE', etiqueta: 'Light Middle (-68 kg)', minKg: 63.1, maxKg: 68 },
        { nombre: 'MIDDLE', etiqueta: 'Middle (-73 kg)', minKg: 68.1, maxKg: 73 },
        { nombre: 'LIGHT_HEAVY', etiqueta: 'Light Heavy (-78 kg)', minKg: 73.1, maxKg: 78 } as any,
        { nombre: 'HEAVY', etiqueta: 'Heavy (+78 kg)', minKg: 78.1, maxKg: 999 },
      ];
    } else {
      return [
        { nombre: 'FIN', etiqueta: 'Fin (-42 kg)', minKg: 0, maxKg: 42 },
        { nombre: 'FLY', etiqueta: 'Fly (-44 kg)', minKg: 42.1, maxKg: 44 },
        { nombre: 'BANTAM', etiqueta: 'Bantam (-46 kg)', minKg: 44.1, maxKg: 46 },
        { nombre: 'FEATHER', etiqueta: 'Feather (-49 kg)', minKg: 46.1, maxKg: 49 },
        { nombre: 'LIGHT', etiqueta: 'Light (-52 kg)', minKg: 49.1, maxKg: 52 },
        { nombre: 'WELTER', etiqueta: 'Welter (-55 kg)', minKg: 52.1, maxKg: 55 },
        { nombre: 'LIGHT_MIDDLE', etiqueta: 'Light Middle (-59 kg)', minKg: 55.1, maxKg: 59 },
        { nombre: 'MIDDLE', etiqueta: 'Middle (-63 kg)', minKg: 59.1, maxKg: 63 },
        { nombre: 'LIGHT_HEAVY', etiqueta: 'Light Heavy (-68 kg)', minKg: 63.1, maxKg: 68 } as any,
        { nombre: 'HEAVY', etiqueta: 'Heavy (+68 kg)', minKg: 68.1, maxKg: 999 },
      ];
    }
  }

  // Mayores y Masters (División Olímpica / WT Senior)
  if (genero === 'MASCULINO') {
    return [
      { nombre: 'FIN', etiqueta: 'Fin (-54 kg)', minKg: 0, maxKg: 54 },
      { nombre: 'FLY', etiqueta: 'Fly (-58 kg)', minKg: 54.1, maxKg: 58 },
      { nombre: 'BANTAM', etiqueta: 'Bantam (-63 kg)', minKg: 58.1, maxKg: 63 },
      { nombre: 'FEATHER', etiqueta: 'Feather (-68 kg)', minKg: 63.1, maxKg: 68 },
      { nombre: 'LIGHT', etiqueta: 'Light (-74 kg)', minKg: 68.1, maxKg: 74 },
      { nombre: 'WELTER', etiqueta: 'Welter (-80 kg)', minKg: 74.1, maxKg: 80 },
      { nombre: 'MIDDLE', etiqueta: 'Middle (-87 kg)', minKg: 80.1, maxKg: 87 },
      { nombre: 'HEAVY', etiqueta: 'Heavy (+87 kg)', minKg: 87.1, maxKg: 999 },
    ];
  } else {
    return [
      { nombre: 'FIN', etiqueta: 'Fin (-46 kg)', minKg: 0, maxKg: 46 },
      { nombre: 'FLY', etiqueta: 'Fly (-49 kg)', minKg: 46.1, maxKg: 49 },
      { nombre: 'BANTAM', etiqueta: 'Bantam (-53 kg)', minKg: 49.1, maxKg: 53 },
      { nombre: 'FEATHER', etiqueta: 'Feather (-57 kg)', minKg: 53.1, maxKg: 57 },
      { nombre: 'LIGHT', etiqueta: 'Light (-62 kg)', minKg: 57.1, maxKg: 62 },
      { nombre: 'WELTER', etiqueta: 'Welter (-67 kg)', minKg: 62.1, maxKg: 67 },
      { nombre: 'MIDDLE', etiqueta: 'Middle (-73 kg)', minKg: 67.1, maxKg: 73 },
      { nombre: 'HEAVY', etiqueta: 'Heavy (+73 kg)', minKg: 73.1, maxKg: 999 },
    ];
  }
}

/**
 * Clasifica automáticamente a un competidor con las reglas oficiales
 */
export function clasificarCompetidor(params: ParametrosClasificacion): ResultadoClasificacion {
  const observaciones: string[] = [];
  
  if (!params.fechaNacimiento) {
    observaciones.push('Falta fecha de nacimiento (Regla RG-01)');
  }
  if (!params.gradoCinturon) {
    observaciones.push('Falta grado de cinturón (Regla RG-01)');
  }
  if (params.modalidad === 'KYORUGUI' && (!params.pesoKg || params.pesoKg <= 0)) {
    observaciones.push('El peso es obligatorio para la modalidad Kyorugui (Regla RG-01)');
  }

  const edad = calcularEdadAlEvento(params.fechaNacimiento, params.fechaEvento);
  const infoEdad = obtenerRangoEdad(edad);
  const catGrado = mapearCategoriaGrado(params.gradoCinturon);

  if (edad < 6) {
    observaciones.push('El atleta tiene menos de 6 años; solo aplica para categoría exhibición');
  }

  let divisionPeso: DivisionPesoNombre | undefined;
  let pesoMin: number | undefined;
  let pesoMax: number | undefined;
  let descPeso = '';

  if (params.modalidad === 'KYORUGUI' && params.pesoKg > 0) {
    const divisiones = obtenerDivisionesPeso(infoEdad.rango, params.genero);
    const coincidencia = divisiones.find(d => params.pesoKg >= d.minKg && params.pesoKg <= d.maxKg);
    
    if (coincidencia) {
      divisionPeso = coincidencia.nombre;
      pesoMin = coincidencia.minKg;
      pesoMax = coincidencia.maxKg;
      descPeso = ` [${coincidencia.etiqueta}]`;
    } else {
      observaciones.push(`Peso fuera de divisiones reglamentarias: ${params.pesoKg} kg`);
    }
  }

  const descFinal = `${params.modalidad} | ${infoEdad.texto} | ${params.genero} | ${catGrado}${descPeso}`;

  return {
    valido: observaciones.length === 0,
    edadCalculada: edad,
    rangoEdad: infoEdad.rango,
    rangoEdadTexto: infoEdad.texto,
    categoriaGrado: catGrado,
    divisionPeso,
    pesoMinKg: pesoMin,
    pesoMaxKg: pesoMax,
    descripcionCategoria: descFinal,
    observaciones
  };
}
