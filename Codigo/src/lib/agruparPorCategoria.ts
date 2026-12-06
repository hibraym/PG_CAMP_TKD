import {
  CategoriaGrado,
  Competidor,
  Genero,
  Inscripcion,
  Modalidad,
  RangoEdad,
} from '@/types';
import {
  clasificarCompetidor,
  ResultadoClasificacion,
} from '@/core/rules/classificationEngine';

export interface GrupoCategoria<T> {
  clave: string;
  titulo: string;
  modalidad: Modalidad;
  rangoEdad: RangoEdad;
  rangoEdadTexto: string;
  divisionTexto: string;
  genero: Genero;
  categoriaGrado: CategoriaGrado;
  items: Array<{
    item: T;
    competidor: Competidor;
    clasificacion: ResultadoClasificacion;
  }>;
}

const ORDEN_EDAD: Record<RangoEdad, number> = {
  PRE_INFANTIL_A: 1,
  PRE_INFANTIL_B: 2,
  INFANTIL: 3,
  CADETE: 4,
  JUVENIL: 5,
  MAYOR: 6,
  MASTER_U45: 7,
  MASTER_U55: 8,
  MASTER_PLUS55: 9,
};

const ORDEN_GRADO: Record<CategoriaGrado, number> = {
  FOMENTO: 1,
  INICIAL: 2,
  INTERMEDIO: 3,
  AVANZADO: 4,
};

export function detectarModalidadInscripcion(categoriaId?: string): Modalidad {
  if (!categoriaId) return 'KYORUGUI';
  return categoriaId.toUpperCase().includes('POOMSAE') ? 'POOMSAE' : 'KYORUGUI';
}

export function agruparAtletasPorCategoria<T>(
  registros: T[],
  obtenerCompetidor: (item: T) => Competidor | undefined,
  fechaEvento: string,
  obtenerInscripcion?: (item: T) => Inscripcion | undefined
): GrupoCategoria<T>[] {
  const mapa = new Map<string, GrupoCategoria<T>>();

  for (const registro of registros) {
    const competidor = obtenerCompetidor(registro);
    if (!competidor) continue;

    const insc = obtenerInscripcion ? obtenerInscripcion(registro) : undefined;
    const modalidad: Modalidad = detectarModalidadInscripcion(insc?.categoriaId);

    const clasificacion = clasificarCompetidor({
      fechaNacimiento: competidor.fechaNacimiento,
      edad: competidor.edad,
      pesoKg: competidor.pesoDeclaradoKg,
      gradoCinturon: competidor.gradoCinturon,
      genero: competidor.genero,
      modalidad,
      fechaEvento,
    });

    const divisionTexto =
      modalidad === 'POOMSAE'
        ? 'Poomsae Individual'
        : clasificacion.etiquetaDivisionPeso ||
          (insc?.categoriaId ? insc.categoriaId.replace(/_/g, ' ') : 'Libre');
    const divisionClave =
      modalidad === 'POOMSAE'
        ? 'POOMSAE'
        : clasificacion.divisionPeso || insc?.categoriaId || 'LIBRE';
    const gradoEfectivo = clasificacion.categoriaGrado || competidor.categoriaGrado;

    const clave = `${modalidad}__${clasificacion.rangoEdad}__${competidor.genero}__${gradoEfectivo}__${divisionClave}`;
    const titulo = `${clasificacion.rangoEdadTexto} • ${divisionTexto}`;

    let grupo = mapa.get(clave);
    if (!grupo) {
      grupo = {
        clave,
        titulo,
        modalidad,
        rangoEdad: clasificacion.rangoEdad,
        rangoEdadTexto: clasificacion.rangoEdadTexto,
        divisionTexto,
        genero: competidor.genero,
        categoriaGrado: gradoEfectivo,
        items: [],
      };
      mapa.set(clave, grupo);
    }

    grupo.items.push({
      item: registro,
      competidor,
      clasificacion,
    });
  }

  return Array.from(mapa.values()).sort((a, b) => {
    if (a.modalidad !== b.modalidad) {
      return a.modalidad === 'POOMSAE' ? -1 : 1;
    }

    const diffEdad = (ORDEN_EDAD[a.rangoEdad] ?? 99) - (ORDEN_EDAD[b.rangoEdad] ?? 99);
    if (diffEdad !== 0) return diffEdad;

    if (a.genero !== b.genero) return a.genero.localeCompare(b.genero);

    const diffGrado =
      (ORDEN_GRADO[a.categoriaGrado] ?? 99) - (ORDEN_GRADO[b.categoriaGrado] ?? 99);
    if (diffGrado !== 0) return diffGrado;

    return a.divisionTexto.localeCompare(b.divisionTexto);
  });
}

export const BADGE_GRADO_ESTILO: Record<CategoriaGrado, string> = {
  FOMENTO: 'bg-sky-950/80 text-sky-300 border-sky-700/60',
  INICIAL: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60',
  INTERMEDIO: 'bg-amber-950/80 text-amber-300 border-amber-700/60',
  AVANZADO: 'bg-rose-950/80 text-rose-300 border-rose-700/60',
};
