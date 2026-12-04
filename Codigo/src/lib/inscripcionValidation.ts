import { Campeonato, RolUsuario } from '@/types';
import { obtenerFechaActualIso } from '@/lib/mockData';

export interface EstadoHabilitacionInscripcion {
  habilitado: boolean;
  enRangoFechas: boolean;
  antesDeCongresillo: boolean;
  fechaHoy: string;
  titulo: string;
  motivo: string;
}

export interface PermisoEdicionCongresillo {
  puedeEditar: boolean;
  enCongresillo: boolean;
  esAdmin: boolean;
  titulo: string;
  motivo: string;
}

const ETIQUETA_ESTADO_CAMPEONATO: Record<Campeonato['estado'], string> = {
  CONVOCATORIA: 'Convocatoria',
  INSCRIPCIONES_ABIERTAS: 'Inscripciones Abiertas',
  CONGRESILLO: 'Congresillo Técnico',
  PESAJE: 'Pesaje Oficial',
  EN_CURSO: 'Evento en Curso',
  FINALIZADO: 'Finalizado',
};

function formatearFechaEs(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '--/--/----';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function esIsoValida(iso?: string): iso is string {
  return Boolean(iso && /^\d{4}-\d{2}-\d{2}$/.test(iso));
}

/**
 * Evalúa si el módulo de inscripción de atletas está habilitado:
 * 1) El campeonato debe estar ANTES del estado de Congresillo (CONVOCATORIA o INSCRIPCIONES_ABIERTAS, fase < 3).
 * 2) La fecha actual debe estar DENTRO del rango [fechaInicioInscripcion, fechaFinInscripcion].
 */
export function evaluarHabilitacionInscripciones(
  campeonato: Campeonato,
  fechaReferenciaIso?: string
): EstadoHabilitacionInscripcion {
  const fechaHoy = fechaReferenciaIso || obtenerFechaActualIso();
  const inicio = campeonato.fechaInicioInscripcion;
  const fin = campeonato.fechaFinInscripcion;

  const estadoPermitido =
    campeonato.estado === 'CONVOCATORIA' || campeonato.estado === 'INSCRIPCIONES_ABIERTAS';
  const fasePermitida = campeonato.faseActual === undefined || campeonato.faseActual < 3;
  const antesDeCongresillo = estadoPermitido && fasePermitida;

  const rangoConfigurado = esIsoValida(inicio) && esIsoValida(fin);
  const enRangoFechas = rangoConfigurado && fechaHoy >= inicio && fechaHoy <= fin;

  if (!antesDeCongresillo) {
    const estadoTexto = ETIQUETA_ESTADO_CAMPEONATO[campeonato.estado] || campeonato.estado;
    const enCongresillo = esFaseCongresillo(campeonato);
    return {
      habilitado: false,
      enRangoFechas,
      antesDeCongresillo: false,
      fechaHoy,
      titulo: enCongresillo
        ? 'Fase de Congresillo Técnico (Nuevas Inscripciones Cerradas)'
        : 'Inscripciones Cerradas (Etapa Posterior al Congresillo)',
      motivo: enCongresillo
        ? 'El campeonato se encuentra en fase de Congresillo Técnico. Únicamente el Administrador puede adicionar, editar, eliminar atletas o cargar plantillas Excel en esta fase.'
        : `El campeonato se encuentra en estado "${estadoTexto}". Las inscripciones solo están habilitadas antes del Congresillo Técnico.`,
    };
  }

  if (!rangoConfigurado) {
    return {
      habilitado: false,
      enRangoFechas: false,
      antesDeCongresillo: true,
      fechaHoy,
      titulo: 'Rango de Inscripciones No Configurado',
      motivo:
        'Aún no se han definido las fechas de inicio y fin de inscripciones en la configuración del campeonato.',
    };
  }

  if (fechaHoy < inicio) {
    return {
      habilitado: false,
      enRangoFechas: false,
      antesDeCongresillo: true,
      fechaHoy,
      titulo: 'Periodo de Inscripciones Aún No Iniciado',
      motivo: `La fecha actual (${formatearFechaEs(fechaHoy)}) es anterior al rango habilitado (${formatearFechaEs(inicio)} al ${formatearFechaEs(fin)}).`,
    };
  }

  if (fechaHoy > fin) {
    return {
      habilitado: false,
      enRangoFechas: false,
      antesDeCongresillo: true,
      fechaHoy,
      titulo: 'Plazo de Inscripciones Vencido',
      motivo: `El periodo oficial de inscripciones concluyó el ${formatearFechaEs(fin)} (rango: ${formatearFechaEs(inicio)} al ${formatearFechaEs(fin)}).`,
    };
  }

  return {
    habilitado: true,
    enRangoFechas: true,
    antesDeCongresillo: true,
    fechaHoy,
    titulo: 'Inscripciones Habilitadas',
    motivo: `Periodo activo del ${formatearFechaEs(inicio)} al ${formatearFechaEs(fin)} (previo al Congresillo Técnico).`,
  };
}

/**
 * Determina si el campeonato está exactamente en la fase de Congresillo Técnico (Fase 3 / estado CONGRESILLO).
 * Nota: La Fase 4 (Cierre y Sorteo) comparte estado CONGRESILLO, pero ya tiene las inscripciones cerradas.
 */
export function esFaseCongresillo(campeonato: Campeonato): boolean {
  return (
    campeonato.estado === 'CONGRESILLO' &&
    (campeonato.faseActual === undefined || campeonato.faseActual === 3)
  );
}

/**
 * Regla de negocio: Únicamente el Administrador (PRESIDENTE) puede editar inscripciones de atletas
 * y exclusivamente durante la fase de Congresillo Técnico (Fase 3).
 */
export function evaluarPermisoEdicionCongresillo(
  campeonato: Campeonato,
  rol: RolUsuario
): PermisoEdicionCongresillo {
  const enCongresillo = esFaseCongresillo(campeonato);
  const esAdmin = rol === 'PRESIDENTE';
  const estadoTexto = ETIQUETA_ESTADO_CAMPEONATO[campeonato.estado] || campeonato.estado;

  if (!enCongresillo) {
    return {
      puedeEditar: false,
      enCongresillo: false,
      esAdmin,
      titulo: 'Gestión de Congresillo Disponible Solo en Fase 3',
      motivo: `El campeonato se encuentra en "${estadoTexto}"${
        campeonato.faseActual ? ` (Fase ${campeonato.faseActual})` : ''
      }. Adicionar, editar, eliminar atletas o cargar plantillas en Congresillo solo está permitido durante la Fase 3 (Congresillo Técnico) y únicamente para el Administrador.`,
    };
  }

  if (!esAdmin) {
    return {
      puedeEditar: false,
      enCongresillo: true,
      esAdmin: false,
      titulo: 'Gestión en Congresillo Restringida al Administrador',
      motivo:
        'Durante la fase de Congresillo Técnico, únicamente el Administrador (Presidente ADTKDLP) puede adicionar, editar, eliminar atletas o subir plantillas Excel. Tu acceso es de solo lectura.',
    };
  }

  return {
    puedeEditar: true,
    enCongresillo: true,
    esAdmin: true,
    titulo: 'Modo Congresillo Técnico Habilitado (Exclusivo Administrador)',
    motivo:
      'Como Administrador en fase de Congresillo Técnico, puedes adicionar atletas, subir plantilla Excel seleccionando el club, editar datos/pesos o eliminar inscripciones.',
  };
}
