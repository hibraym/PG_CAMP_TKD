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
  fechaNacimiento?: string; // YYYY-MM-DD
  edad?: number; // Edad directa (opcional, alternativa a fechaNacimiento)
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
  etiquetaDivisionPeso?: string;
  descripcionCategoria: string;
  pesoMinKg?: number;
  pesoMaxKg?: number;
  observaciones: string[];
}

/**
 * Estima una fecha de nacimiento YYYY-MM-DD consistente con una edad dada respecto a la fecha de inicio del evento
 */
export function estimarFechaNacimientoPorEdad(edad: number, fechaEvento: string): string {
  const evento = parsearFechaLocal(fechaEvento);
  const anioBase = evento ? evento.anio : new Date().getFullYear();
  const anioNac = Math.max(1920, anioBase - Math.round(edad));
  return `${anioNac}-01-01`;
}

/**
 * Parsea una fecha YYYY-MM-DD en componentes locales sin desfase horario UTC
 */
function parsearFechaLocal(fechaISO: string): { anio: number; mes: number; dia: number } | null {
  const match = fechaISO.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) {
    return {
      anio: parseInt(match[1], 10),
      mes: parseInt(match[2], 10),
      dia: parseInt(match[3], 10),
    };
  }
  const d = new Date(fechaISO);
  if (Number.isNaN(d.getTime())) return null;
  return {
    anio: d.getUTCFullYear(),
    mes: d.getUTCMonth() + 1,
    dia: d.getUTCDate(),
  };
}

/**
 * Calcula la edad exacta del competidor a la fecha del evento deportivo a partir de su fecha de nacimiento
 */
export function calcularEdadAlEvento(fechaNacimiento: string, fechaEvento: string): number {
  const nac = parsearFechaLocal(fechaNacimiento);
  const evento = parsearFechaLocal(fechaEvento);
  if (!nac || !evento) return 0;

  let edad = evento.anio - nac.anio;
  if (evento.mes < nac.mes || (evento.mes === nac.mes && evento.dia < nac.dia)) {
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

export const TODOS_LOS_GRADOS_CINTURON: string[] = [
  ...GRADOS_CINTURON_POR_CATEGORIA.FOMENTO,
  ...GRADOS_CINTURON_POR_CATEGORIA.INICIAL,
  ...GRADOS_CINTURON_POR_CATEGORIA.INTERMEDIO,
  ...GRADOS_CINTURON_POR_CATEGORIA.AVANZADO,
];

/**
 * Normaliza un texto de grado de cinturón al valor oficial del catálogo (si coincide)
 */
export function normalizarGradoCinturon(valor: string): string | null {
  const limpio = valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

  if (!limpio) return null;

  for (const grado of TODOS_LOS_GRADOS_CINTURON) {
    const gradoNorm = grado
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    if (gradoNorm === limpio) {
      return grado;
    }
  }

  // Coincidencias flexibles comunes en planillas manuales
  if (limpio.includes('blanco') && limpio.includes('amarill')) return 'Blanco punta amarilla';
  if (limpio === 'blanco' || limpio.startsWith('blanco ')) return 'Blanco';
  if (limpio.includes('amarill') && limpio.includes('verde')) return 'Amarillo punta verde';
  if (limpio === 'amarillo' || limpio.startsWith('amarillo ')) return 'Amarillo';
  if (limpio.includes('verde') && limpio.includes('azul')) return 'Verde punta azul';
  if (limpio === 'verde' || limpio.startsWith('verde ')) return 'Verde';
  if (limpio.includes('azul') && limpio.includes('roj')) return 'Azul punta Roja';
  if (limpio === 'azul' || limpio.startsWith('azul ')) return 'Azul';
  if (limpio.includes('roj') && limpio.includes('negr')) return 'Rojo punta negra';
  if (limpio === 'rojo' || limpio.startsWith('rojo ')) return 'Rojo';

  // Grados Dan (1er a 9no Dan)
  const matchDan = limpio.match(/(\d)\s*(er|do|ro|to|mo|vo|no|o)?\s*dan/) || limpio.match(/dan\s*(\d)/);
  if (matchDan) {
    const num = parseInt(matchDan[1], 10);
    if (num >= 1 && num <= 9) {
      return GRADOS_CINTURON_POR_CATEGORIA.AVANZADO[num - 1];
    }
  }
  if (limpio === 'negro' || limpio.includes('poom')) {
    return 'Negro 1er Dan';
  }

  return null;
}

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
  // Pre-infantiles (6-9 años) e Infantiles (10-11 años)
  if (rangoEdad === 'PRE_INFANTIL_A' || rangoEdad === 'PRE_INFANTIL_B' || rangoEdad === 'INFANTIL') {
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
  const tieneFechaNac = Boolean(params.fechaNacimiento && params.fechaNacimiento.trim());
  const tieneEdadDirecta = typeof params.edad === 'number' && !Number.isNaN(params.edad) && params.edad > 0;
  
  if (!tieneFechaNac && !tieneEdadDirecta) {
    observaciones.push('Falta fecha de nacimiento (Regla RG-01)');
  }
  if (!params.gradoCinturon) {
    observaciones.push('Falta grado de cinturón (Regla RG-01)');
  }
  if (params.modalidad === 'KYORUGUI' && (!params.pesoKg || params.pesoKg <= 0)) {
    observaciones.push('El peso es obligatorio para la modalidad Kyorugui (Regla RG-01)');
  }

  const edad = tieneFechaNac
    ? calcularEdadAlEvento(params.fechaNacimiento!, params.fechaEvento)
    : tieneEdadDirecta
      ? Math.floor(params.edad!)
      : 0;
  const infoEdad = obtenerRangoEdad(edad);
  const catGrado = mapearCategoriaGrado(params.gradoCinturon);

  if (edad < 0) {
    observaciones.push('La fecha de nacimiento no puede ser posterior a la fecha de inicio del evento');
  } else if (edad < 6) {
    observaciones.push('El atleta tiene menos de 6 años; solo aplica para categoría exhibición');
  }

  let divisionPeso: DivisionPesoNombre | undefined;
  let etiquetaDivisionPeso: string | undefined;
  let pesoMin: number | undefined;
  let pesoMax: number | undefined;
  let descPeso = '';

  if (params.modalidad === 'KYORUGUI' && params.pesoKg > 0) {
    const divisiones = obtenerDivisionesPeso(infoEdad.rango, params.genero);
    const coincidencia = divisiones.find(d => params.pesoKg <= d.maxKg);
    
    if (coincidencia) {
      divisionPeso = coincidencia.nombre;
      etiquetaDivisionPeso = coincidencia.etiqueta;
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
    etiquetaDivisionPeso,
    pesoMinKg: pesoMin,
    pesoMaxKg: pesoMax,
    descripcionCategoria: descFinal,
    observaciones
  };
}

export interface RangoPesoInicial {
  tieneLimitePeso: boolean;
  pesoMinKg: number;
  pesoMaxKg: number;
  esHeavy: boolean;
  etiquetaDivision: string;
  rangoTexto: string;
}

export interface EvaluacionPesoContraRango {
  aprobado: boolean;
  estadoPeso: 'CONFORME' | 'FALTA_PESO' | 'SOBRA_PESO';
  diferenciaKg: number;
  rango: RangoPesoInicial;
}

function formatearRangoTexto(minKg: number, maxKg: number, esHeavy: boolean): string {
  if (minKg <= 0 && !esHeavy) {
    return `Hasta ${maxKg.toFixed(2)} kg`;
  }
  if (esHeavy) {
    return `Desde ${minKg.toFixed(2)} kg (sin límite superior)`;
  }
  return `${minKg.toFixed(2)} kg a ${maxKg.toFixed(2)} kg`;
}

/**
 * Resuelve el rango de peso reglamentario de la categoría en la que fue inscrito inicialmente un competidor.
 */
export function obtenerRangoPesoInicial(params: {
  categoriaId: string;
  pesoDeclaradoKg: number;
  fechaNacimiento?: string;
  edad?: number;
  genero: Genero;
  gradoCinturon: string;
  fechaEvento: string;
  categorias?: CategoriaCompetencia[];
}): RangoPesoInicial {
  const catIdUpper = (params.categoriaId || '').toUpperCase();

  // Poomsae o categoría libre no restringe peso
  if (catIdUpper.includes('POOMSAE') || catIdUpper.endsWith('_LIBRE')) {
    return {
      tieneLimitePeso: false,
      pesoMinKg: 0,
      pesoMaxKg: 999,
      esHeavy: true,
      etiquetaDivision: 'Sin límite de peso (Libre / Poomsae)',
      rangoTexto: 'Sin límite de peso',
    };
  }

  // 1. Determinar rango de edad del atleta
  const clasificacionInicial = clasificarCompetidor({
    fechaNacimiento: params.fechaNacimiento,
    edad: params.edad,
    pesoKg: params.pesoDeclaradoKg,
    gradoCinturon: params.gradoCinturon,
    genero: params.genero,
    modalidad: 'KYORUGUI',
    fechaEvento: params.fechaEvento,
  });

  const divisiones = obtenerDivisionesPeso(clasificacionInicial.rangoEdad, params.genero);

  // 2. Buscar la división exacta correspondiente a la categoría registrada inicialmente (categoriaId)
  // Ordenar por longitud de nombre descendente para evitar que 'LIGHT' capture prefijos como
  // 'LIGHT_MIDDLE', 'LIGHT_WELTER' o 'LIGHT_HEAVY'
  const prefijoRango = `${clasificacionInicial.rangoEdad}_`;
  const divisionesOrdenadas = [...divisiones].sort((a, b) => b.nombre.length - a.nombre.length);
  const divisionPorId =
    divisionesOrdenadas.find((d) => catIdUpper === `${prefijoRango}${d.nombre}`) ||
    divisionesOrdenadas.find((d) => catIdUpper.startsWith(`${prefijoRango}${d.nombre}_`));

  // 3. Si no coincide por prefijo de rango actual, intentar buscar por cualquier coincidencia en categorías personalizadas
  const categoriaCatalogo = params.categorias?.find(
    (c) => c.id.toUpperCase() === catIdUpper && c.genero === params.genero
  );

  if (divisionPorId) {
    const esHeavy = divisionPorId.nombre === 'HEAVY' || divisionPorId.maxKg >= 999;
    return {
      tieneLimitePeso: true,
      pesoMinKg: divisionPorId.minKg,
      pesoMaxKg: divisionPorId.maxKg,
      esHeavy,
      etiquetaDivision: divisionPorId.etiqueta,
      rangoTexto: formatearRangoTexto(divisionPorId.minKg, divisionPorId.maxKg, esHeavy),
    };
  }

  if (categoriaCatalogo) {
    if (categoriaCatalogo.modalidad === 'POOMSAE' || categoriaCatalogo.nombreDivisionPeso === 'LIBRE') {
      return {
        tieneLimitePeso: false,
        pesoMinKg: 0,
        pesoMaxKg: 999,
        esHeavy: true,
        etiquetaDivision: categoriaCatalogo.descripcion,
        rangoTexto: 'Sin límite de peso',
      };
    }
    const minKg = categoriaCatalogo.pesoMinKg ?? 0;
    const maxKg = categoriaCatalogo.pesoMaxKg ?? 999;
    const esHeavy = categoriaCatalogo.nombreDivisionPeso === 'HEAVY' || maxKg >= 999;
    return {
      tieneLimitePeso: true,
      pesoMinKg: minKg,
      pesoMaxKg: maxKg,
      esHeavy,
      etiquetaDivision: categoriaCatalogo.descripcion,
      rangoTexto: formatearRangoTexto(minKg, maxKg, esHeavy),
    };
  }

  // 4. Respaldo: división calculada a partir del peso declarado inicialmente
  if (
    clasificacionInicial.divisionPeso &&
    clasificacionInicial.pesoMinKg !== undefined &&
    clasificacionInicial.pesoMaxKg !== undefined
  ) {
    const esHeavy = clasificacionInicial.divisionPeso === 'HEAVY' || clasificacionInicial.pesoMaxKg >= 999;
    return {
      tieneLimitePeso: true,
      pesoMinKg: clasificacionInicial.pesoMinKg,
      pesoMaxKg: clasificacionInicial.pesoMaxKg,
      esHeavy,
      etiquetaDivision: clasificacionInicial.etiquetaDivisionPeso || clasificacionInicial.divisionPeso,
      rangoTexto: formatearRangoTexto(clasificacionInicial.pesoMinKg, clasificacionInicial.pesoMaxKg, esHeavy),
    };
  }

  return {
    tieneLimitePeso: false,
    pesoMinKg: 0,
    pesoMaxKg: 999,
    esHeavy: true,
    etiquetaDivision: params.categoriaId.replace(/_/g, ' '),
    rangoTexto: 'Sin rango definido',
  };
}

/**
 * Evalúa un peso medido en báscula frente al rango de peso de la categoría inicialmente registrada.
 * Indica si el atleta está conforme, si le falta peso o si le sobra peso, con la diferencia exacta en kg.
 */
export function evaluarPesoEnRangoInicial(
  pesoMedidoKg: number,
  rango: RangoPesoInicial
): EvaluacionPesoContraRango {
  if (!rango.tieneLimitePeso) {
    return {
      aprobado: true,
      estadoPeso: 'CONFORME',
      diferenciaKg: 0,
      rango,
    };
  }

  // Evitar imprecisiones de punto flotante (ej. 53.00000000000001)
  const pesoRedondeado = Math.round(pesoMedidoKg * 100) / 100;
  const minRedondeado = Math.round(rango.pesoMinKg * 100) / 100;
  const maxRedondeado = Math.round(rango.pesoMaxKg * 100) / 100;

  if (minRedondeado > 0 && pesoRedondeado < minRedondeado) {
    const falta = Math.round((minRedondeado - pesoRedondeado) * 100) / 100;
    return {
      aprobado: false,
      estadoPeso: 'FALTA_PESO',
      diferenciaKg: falta,
      rango,
    };
  }

  if (!rango.esHeavy && pesoRedondeado > maxRedondeado) {
    const sobra = Math.round((pesoRedondeado - maxRedondeado) * 100) / 100;
    return {
      aprobado: false,
      estadoPeso: 'SOBRA_PESO',
      diferenciaKg: sobra,
      rango,
    };
  }

  return {
    aprobado: true,
    estadoPeso: 'CONFORME',
    diferenciaKg: 0,
    rango,
  };
}

/**
 * Construye el catálogo oficial completo de categorías WT / FBT / ADTKDLP (Kyorugui + Poomsae)
 * directamente desde el motor de reglas (sin almacenamiento en Firestore).
 */
export function construirCatalogoOficialWT(campeonatoId: string): CategoriaCompetencia[] {
  const resultado: CategoriaCompetencia[] = [];
  const agregados = new Set<string>();

  const agregarSiNuevo = (cat: CategoriaCompetencia) => {
    if (!agregados.has(cat.id)) {
      agregados.add(cat.id);
      resultado.push(cat);
    }
  };

  // 1. Divisiones oficiales WT de Kyorugui por rango de edad y género
  const combinacionesKyorugui: {
    rango: RangoEdad;
    genero: Genero;
    grado: CategoriaGrado;
    etiquetaEdad: string;
  }[] = [
    { rango: 'PRE_INFANTIL_A', genero: 'MASCULINO', grado: 'FOMENTO', etiquetaEdad: 'Pre-infantil A Masculino' },
    { rango: 'PRE_INFANTIL_A', genero: 'FEMENINO', grado: 'FOMENTO', etiquetaEdad: 'Pre-infantil A Femenino' },
    { rango: 'PRE_INFANTIL_B', genero: 'MASCULINO', grado: 'FOMENTO', etiquetaEdad: 'Pre-infantil B Masculino' },
    { rango: 'PRE_INFANTIL_B', genero: 'FEMENINO', grado: 'FOMENTO', etiquetaEdad: 'Pre-infantil B Femenino' },
    { rango: 'INFANTIL', genero: 'MASCULINO', grado: 'INICIAL', etiquetaEdad: 'Infantil Masculino' },
    { rango: 'INFANTIL', genero: 'FEMENINO', grado: 'INICIAL', etiquetaEdad: 'Infantil Femenino' },
    { rango: 'CADETE', genero: 'MASCULINO', grado: 'INTERMEDIO', etiquetaEdad: 'Cadete Masculino' },
    { rango: 'CADETE', genero: 'FEMENINO', grado: 'INTERMEDIO', etiquetaEdad: 'Cadete Femenino' },
    { rango: 'JUVENIL', genero: 'MASCULINO', grado: 'INTERMEDIO', etiquetaEdad: 'Juvenil Masculino' },
    { rango: 'JUVENIL', genero: 'FEMENINO', grado: 'INTERMEDIO', etiquetaEdad: 'Juvenil Femenino' },
    { rango: 'MAYOR', genero: 'MASCULINO', grado: 'AVANZADO', etiquetaEdad: 'Mayor Masculino' },
    { rango: 'MAYOR', genero: 'FEMENINO', grado: 'AVANZADO', etiquetaEdad: 'Mayor Femenino' },
    { rango: 'MASTER_U45', genero: 'MASCULINO', grado: 'AVANZADO', etiquetaEdad: 'Master U-45 Masculino' },
    { rango: 'MASTER_U45', genero: 'FEMENINO', grado: 'AVANZADO', etiquetaEdad: 'Master U-45 Femenino' },
    { rango: 'MASTER_U55', genero: 'MASCULINO', grado: 'AVANZADO', etiquetaEdad: 'Master U-55 Masculino' },
    { rango: 'MASTER_U55', genero: 'FEMENINO', grado: 'AVANZADO', etiquetaEdad: 'Master U-55 Femenino' },
    { rango: 'MASTER_PLUS55', genero: 'MASCULINO', grado: 'AVANZADO', etiquetaEdad: 'Master +55 Masculino' },
    { rango: 'MASTER_PLUS55', genero: 'FEMENINO', grado: 'AVANZADO', etiquetaEdad: 'Master +55 Femenino' },
  ];

  for (const combo of combinacionesKyorugui) {
    const divisiones = obtenerDivisionesPeso(combo.rango, combo.genero);
    const sufijoGen = combo.genero === 'MASCULINO' ? 'M' : 'F';

    for (const div of divisiones) {
      const id = `${combo.rango}_${div.nombre}_${sufijoGen}`;
      agregarSiNuevo({
        id,
        campeonatoId,
        modalidad: 'KYORUGUI',
        genero: combo.genero,
        rangoEdad: combo.rango,
        categoriaGrado: combo.grado,
        nombreDivisionPeso: div.nombre,
        pesoMinKg: div.minKg,
        pesoMaxKg: div.maxKg,
        descripcion: `${combo.etiquetaEdad} ${div.etiqueta} • ${combo.grado}`,
        activa: true,
      });
    }
  }

  // 2. Categorías oficiales de Poomsae por rango de edad y género
  const poomsaeRangos: { rango: RangoEdad; texto: string; grado: CategoriaGrado }[] = [
    { rango: 'PRE_INFANTIL_A', texto: 'Pre-infantil A', grado: 'FOMENTO' },
    { rango: 'PRE_INFANTIL_B', texto: 'Pre-infantil B', grado: 'FOMENTO' },
    { rango: 'INFANTIL', texto: 'Infantil', grado: 'INICIAL' },
    { rango: 'CADETE', texto: 'Cadete', grado: 'INTERMEDIO' },
    { rango: 'JUVENIL', texto: 'Juvenil', grado: 'INTERMEDIO' },
    { rango: 'MAYOR', texto: 'Mayor', grado: 'AVANZADO' },
    { rango: 'MASTER_U45', texto: 'Master U-45', grado: 'AVANZADO' },
    { rango: 'MASTER_U55', texto: 'Master U-55', grado: 'AVANZADO' },
    { rango: 'MASTER_PLUS55', texto: 'Master +55', grado: 'AVANZADO' },
  ];

  for (const p of poomsaeRangos) {
    for (const gen of ['MASCULINO', 'FEMENINO'] as Genero[]) {
      const sufijoGen = gen === 'MASCULINO' ? 'M' : 'F';
      const id = `POOMSAE_${p.rango}_${sufijoGen}`;
      agregarSiNuevo({
        id,
        campeonatoId,
        modalidad: 'POOMSAE',
        genero: gen,
        rangoEdad: p.rango,
        categoriaGrado: p.grado,
        nombreDivisionPeso: 'LIBRE',
        descripcion: `Poomsae Individual ${p.texto} ${gen === 'MASCULINO' ? 'Masculino' : 'Femenino'} • ${p.grado}`,
        activa: true,
      });
    }
  }

  return resultado;
}
