import {
  Campeonato,
  ClaveFaseCronograma,
  CronogramaFasesCampeonato,
  EstadoCampeonato,
  EstadoNodoLineaTiempo,
  FaseCampeonato,
  RangoFaseCronograma,
} from '@/types';

export interface DefinicionFaseCronograma {
  clave: ClaveFaseCronograma;
  idHito: string;
  titulo: string;
  tituloCorto: string;
  descripcion: string;
  etiquetaEstado: string;
  estadoAsociado: EstadoCampeonato;
  ordenBase: number;
  horaInicioDefault: string;
  horaFinDefault: string;
  colorAcento: string;
}

export const DEFINICIONES_FASES_CRONOGRAMA: DefinicionFaseCronograma[] = [
  {
    clave: 'inscripciones',
    idHito: 'inscripciones',
    titulo: 'Inscripciones',
    tituloCorto: 'Inscripciones',
    descripcion: 'Registro oficial de atletas por clubes e instructores',
    etiquetaEstado: 'Registro',
    estadoAsociado: 'INSCRIPCIONES_ABIERTAS',
    ordenBase: 0,
    horaInicioDefault: '08:00',
    horaFinDefault: '12:00',
    colorAcento: 'sky',
  },
  {
    clave: 'congresilloKyorugui',
    idHito: 'congresillo_kyorugui',
    titulo: 'Congresillo Kyorugui',
    tituloCorto: 'Cong. Kyorugui',
    descripcion: 'Revisión técnica de nóminas, pesos y categorías de Kyorugui',
    etiquetaEstado: 'Kyorugui',
    estadoAsociado: 'CONGRESILLO',
    ordenBase: 1,
    horaInicioDefault: '14:00',
    horaFinDefault: '14:00',
    colorAcento: 'indigo',
  },
  {
    clave: 'congresilloPoomsae',
    idHito: 'congresillo_poomsae',
    titulo: 'Congresillo de Poomsae',
    tituloCorto: 'Cong. Poomsae',
    descripcion: 'Revisión técnica de nóminas, grados, categorías y formas de Poomsae',
    etiquetaEstado: 'Poomsae',
    estadoAsociado: 'CONGRESILLO_POOMSAE',
    ordenBase: 2,
    horaInicioDefault: '16:00',
    horaFinDefault: '16:00',
    colorAcento: 'fuchsia',
  },
  {
    clave: 'pesaje',
    idHito: 'pesaje',
    titulo: 'Pesaje Oficial',
    tituloCorto: 'Pesaje',
    descripcion: 'Control oficial de báscula y acreditación documental',
    etiquetaEstado: 'Báscula',
    estadoAsociado: 'PESAJE',
    ordenBase: 3,
    horaInicioDefault: '18:00',
    horaFinDefault: '20:00',
    colorAcento: 'violet',
  },
  {
    clave: 'evento',
    idHito: 'evento',
    titulo: 'Desarrollo del Evento',
    tituloCorto: 'Evento',
    descripcion: 'Jornadas oficiales de competencia en tatamis y clausura',
    etiquetaEstado: 'Competencia',
    estadoAsociado: 'EN_CURSO',
    ordenBase: 4,
    horaInicioDefault: '20:00',
    horaFinDefault: '22:00',
    colorAcento: 'emerald',
  },
];

export const CLAVES_FASES_CRONOGRAMA: ClaveFaseCronograma[] = DEFINICIONES_FASES_CRONOGRAMA.map(
  (d) => d.clave
);

export const DEFINICION_POR_CLAVE: Record<ClaveFaseCronograma, DefinicionFaseCronograma> =
  DEFINICIONES_FASES_CRONOGRAMA.reduce(
    (acc, def) => {
      acc[def.clave] = def;
      return acc;
    },
    {} as Record<ClaveFaseCronograma, DefinicionFaseCronograma>
  );

export const ETIQUETA_ESTADO_CAMPEONATO_COMPLETA: Record<EstadoCampeonato, string> = {
  INSCRIPCIONES_ABIERTAS: 'INSCRIPCIONES ABIERTAS',
  CONGRESILLO: 'CONGRESILLO KYORUGUI',
  CONGRESILLO_POOMSAE: 'CONGRESILLO DE POOMSAE',
  PESAJE: 'PESAJE OFICIAL',
  EN_CURSO: 'EVENTO EN CURSO',
  FINALIZADO: 'FINALIZADO',
};

export const FASE_POR_ESTADO_CAMPEONATO: Record<EstadoCampeonato, FaseCampeonato> = {
  INSCRIPCIONES_ABIERTAS: 2,
  CONGRESILLO: 3,
  CONGRESILLO_POOMSAE: 4,
  PESAJE: 6,
  EN_CURSO: 8,
  FINALIZADO: 9,
};

export const ESTADO_POR_FASE_CAMPEONATO: Record<FaseCampeonato, EstadoCampeonato> = {
  1: 'INSCRIPCIONES_ABIERTAS',
  2: 'INSCRIPCIONES_ABIERTAS',
  3: 'CONGRESILLO',
  4: 'CONGRESILLO_POOMSAE',
  5: 'CONGRESILLO',
  6: 'PESAJE',
  7: 'PESAJE',
  8: 'EN_CURSO',
  9: 'FINALIZADO',
};

export function hoyIsoLocal(): string {
  const now = new Date();
  const y = String(now.getFullYear()).padStart(4, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function esFechaIsoValida(valor?: string): valor is string {
  if (!valor || !/^\d{4}-\d{2}-\d{2}$/.test(valor.trim())) return false;
  const [y, m, d] = valor.trim().split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function esHoraValida(valor?: string): valor is string {
  if (!valor || !/^\d{2}:\d{2}$/.test(valor.trim())) return false;
  const [h, m] = valor.trim().split(':').map(Number);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

export function normalizarFecha(valor?: string, fallback?: string): string {
  if (esFechaIsoValida(valor)) return valor.trim();
  if (esFechaIsoValida(fallback)) return fallback.trim();
  return hoyIsoLocal();
}

export function normalizarHora(valor?: string, fallback = '08:00'): string {
  if (esHoraValida(valor)) return valor.trim();
  if (esHoraValida(fallback)) return fallback.trim();
  return '08:00';
}

export function parseFechaHoraLocal(fecha?: string, hora?: string): Date | null {
  if (!esFechaIsoValida(fecha)) return null;
  const [y, m, d] = fecha.trim().split('-').map(Number);
  const horaNorm = esHoraValida(hora) ? hora.trim() : '00:00';
  const [hh, mm] = horaNorm.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

export function claveFechaHoraOrden(fecha?: string, hora?: string): string | null {
  if (!esFechaIsoValida(fecha)) return null;
  const horaNorm = esHoraValida(hora) ? hora.trim() : '00:00';
  return `${fecha.trim()}T${horaNorm}`;
}

export function crearCronogramaPorDefecto(fechaBaseIso?: string): CronogramaFasesCampeonato {
  const base = normalizarFecha(fechaBaseIso);
  const resultado = {} as CronogramaFasesCampeonato;
  for (const def of DEFINICIONES_FASES_CRONOGRAMA) {
    resultado[def.clave] = {
      fechaInicio: base,
      horaInicio: def.horaInicioDefault,
      fechaFin: base,
      horaFin: def.horaFinDefault,
    };
  }
  return resultado;
}

export interface FuentesCronogramaParcial {
  fecha?: string;
  fechaFinEvento?: string;
  fechaInicioInscripcion?: string;
  fechaFinInscripcion?: string;
  fechaCongresillo?: string;
  fechaCongresilloPoomsae?: string;
  fechaPesaje?: string;
  cronogramaFases?: Partial<Record<ClaveFaseCronograma, Partial<RangoFaseCronograma>>>;
}

/**
 * Construye un CronogramaFasesCampeonato completo y normalizado a partir de
 * `cronogramaFases` (si existe) con fallback total a los campos planos legados.
 */
export function obtenerCronogramaDesdeCampeonato(
  fuente: FuentesCronogramaParcial
): CronogramaFasesCampeonato {
  const fechaBase = normalizarFecha(fuente.fecha);
  const fechaFinEvento = normalizarFecha(fuente.fechaFinEvento, fechaBase);
  const fechaInicioInscripcion = normalizarFecha(fuente.fechaInicioInscripcion, fechaBase);
  const fechaFinInscripcion = normalizarFecha(
    fuente.fechaFinInscripcion,
    fechaInicioInscripcion
  );
  const fechaCongresillo = normalizarFecha(fuente.fechaCongresillo, fechaFinInscripcion);
  const fechaCongresilloPoomsae = normalizarFecha(
    fuente.fechaCongresilloPoomsae,
    fechaCongresillo
  );
  const fechaPesaje = normalizarFecha(fuente.fechaPesaje, fechaBase);

  const fallbacksPorClave: Record<ClaveFaseCronograma, { inicio: string; fin: string }> = {
    inscripciones: { inicio: fechaInicioInscripcion, fin: fechaFinInscripcion },
    congresilloKyorugui: { inicio: fechaCongresillo, fin: fechaCongresillo },
    congresilloPoomsae: { inicio: fechaCongresilloPoomsae, fin: fechaCongresilloPoomsae },
    pesaje: { inicio: fechaPesaje, fin: fechaPesaje },
    evento: { inicio: fechaBase, fin: fechaFinEvento },
  };

  const raw = fuente.cronogramaFases;
  const resultado = {} as CronogramaFasesCampeonato;

  for (const def of DEFINICIONES_FASES_CRONOGRAMA) {
    const r = raw?.[def.clave];
    const fb = fallbacksPorClave[def.clave];
    const fechaInicio = normalizarFecha(r?.fechaInicio, fb.inicio);
    const horaInicio = normalizarHora(r?.horaInicio, def.horaInicioDefault);

    const esCongresillo =
      def.clave === 'congresilloKyorugui' || def.clave === 'congresilloPoomsae';
    const esPesaje = def.clave === 'pesaje';

    let fechaFin =
      esCongresillo || esPesaje
        ? fechaInicio
        : normalizarFecha(r?.fechaFin, r?.fechaInicio || fb.fin);
    let horaFin = esCongresillo
      ? horaInicio
      : normalizarHora(r?.horaFin, def.horaFinDefault);

    // Garantizar fin >= inicio al deserializar datos legados
    if (fechaFin < fechaInicio) {
      fechaFin = fechaInicio;
    }
    if (fechaFin === fechaInicio && horaFin < horaInicio) {
      horaFin = horaInicio;
    }

    resultado[def.clave] = {
      fechaInicio,
      horaInicio,
      fechaFin,
      horaFin,
    };
  }

  return resultado;
}

export interface FaseCronogramaOrdenada extends DefinicionFaseCronograma {
  rango: RangoFaseCronograma;
  inicioMs: number | null;
  finMs: number | null;
}

/**
 * Ordena todas las fases estrictamente según su cronología:
 * 1) Fecha + hora de inicio ascendente
 * 2) Fecha + hora de fin ascendente (desempate)
 * 3) Orden reglamentario base (desempate final)
 */
export function ordenarFasesCronologicamente(
  cronograma: CronogramaFasesCampeonato
): FaseCronogramaOrdenada[] {
  const lista: FaseCronogramaOrdenada[] = DEFINICIONES_FASES_CRONOGRAMA.map((def) => {
    const rango = cronograma[def.clave];
    const inicioDt = parseFechaHoraLocal(rango?.fechaInicio, rango?.horaInicio);
    const finDt = parseFechaHoraLocal(rango?.fechaFin, rango?.horaFin);
    return {
      ...def,
      rango,
      inicioMs: inicioDt ? inicioDt.getTime() : null,
      finMs: finDt ? finDt.getTime() : null,
    };
  });

  return lista.sort((a, b) => {
    // Las fases con fecha/hora asignada van antes que las incompletas
    if (a.inicioMs !== null && b.inicioMs === null) return -1;
    if (a.inicioMs === null && b.inicioMs !== null) return 1;
    if (a.inicioMs !== null && b.inicioMs !== null && a.inicioMs !== b.inicioMs) {
      return a.inicioMs - b.inicioMs;
    }
    if (a.finMs !== null && b.finMs !== null && a.finMs !== b.finMs) {
      return a.finMs - b.finMs;
    }
    return a.ordenBase - b.ordenBase;
  });
}

export function sincronizarCamposPlanosDesdeCronograma(
  cronograma: CronogramaFasesCampeonato
): Pick<
  Campeonato,
  | 'fecha'
  | 'fechaFinEvento'
  | 'fechaInicioInscripcion'
  | 'fechaFinInscripcion'
  | 'fechaCongresillo'
  | 'fechaCongresilloPoomsae'
  | 'fechaPesaje'
> {
  return {
    fechaInicioInscripcion: cronograma.inscripciones.fechaInicio,
    fechaFinInscripcion: cronograma.inscripciones.fechaFin,
    fechaCongresillo: cronograma.congresilloKyorugui.fechaInicio,
    fechaCongresilloPoomsae: cronograma.congresilloPoomsae.fechaInicio,
    fechaPesaje: cronograma.pesaje.fechaInicio,
    fecha: cronograma.evento.fechaInicio,
    fechaFinEvento: cronograma.evento.fechaFin,
  };
}

export function validarCronogramaFases(
  cronograma: CronogramaFasesCampeonato
): { valido: boolean; titulo?: string; mensaje?: string } {
  for (const def of DEFINICIONES_FASES_CRONOGRAMA) {
    const r = cronograma[def.clave];
    const esCongresillo =
      def.clave === 'congresilloKyorugui' || def.clave === 'congresilloPoomsae';
    const esPesaje = def.clave === 'pesaje';

    if (!esFechaIsoValida(r.fechaInicio)) {
      return {
        valido: false,
        titulo: `Fecha incompleta en ${def.titulo}`,
        mensaje: `Asigna la fecha para la fase "${def.titulo}".`,
      };
    }
    if (!esHoraValida(r.horaInicio)) {
      return {
        valido: false,
        titulo: `Hora inválida en ${def.titulo}`,
        mensaje: `Asigna una hora de inicio válida (HH:mm) para la fase "${def.titulo}".`,
      };
    }

    if (esCongresillo) {
      continue;
    }

    if (!esHoraValida(r.horaFin)) {
      return {
        valido: false,
        titulo: `Hora de fin inválida en ${def.titulo}`,
        mensaje: `Asigna una hora de fin válida (HH:mm) para la fase "${def.titulo}".`,
      };
    }

    if (esPesaje) {
      if (r.horaFin < r.horaInicio) {
        return {
          valido: false,
          titulo: `Error en horario de ${def.titulo}`,
          mensaje: `En "${def.titulo}", la hora de fin (${r.horaFin}) no puede ser anterior a la hora de inicio (${r.horaInicio}).`,
        };
      }
      continue;
    }

    if (!esFechaIsoValida(r.fechaFin)) {
      return {
        valido: false,
        titulo: `Fechas incompletas en ${def.titulo}`,
        mensaje: `Asigna la fecha de inicio y la fecha de fin para la fase "${def.titulo}".`,
      };
    }
    const inicioKey = `${r.fechaInicio}T${r.horaInicio}`;
    const finKey = `${r.fechaFin}T${r.horaFin}`;
    if (finKey < inicioKey) {
      return {
        valido: false,
        titulo: `Error en rango de ${def.titulo}`,
        mensaje: `En "${def.titulo}", la fecha y hora de fin (${formatearFechaHoraEs(
          r.fechaFin,
          r.horaFin
        )}) no puede ser anterior al inicio (${formatearFechaHoraEs(
          r.fechaInicio,
          r.horaInicio
        )}).`,
      };
    }
  }
  return { valido: true };
}

export function calcularEstadoNodoCronologico(
  indiceHito: number,
  hitosOrdenados: Array<{ estadoAsociado: EstadoCampeonato }>,
  estadoActual: EstadoCampeonato
): EstadoNodoLineaTiempo {
  if (estadoActual === 'FINALIZADO') {
    return 'completado';
  }
  const idxActivo = hitosOrdenados.findIndex((h) => h.estadoAsociado === estadoActual);
  if (idxActivo < 0) return 'pendiente';
  if (indiceHito < idxActivo) return 'completado';
  if (indiceHito === idxActivo) return 'activo';
  return 'pendiente';
}

export function calcularPorcentajeCronologico(
  hitosOrdenados: Array<{ estadoAsociado: EstadoCampeonato }>,
  estadoActual: EstadoCampeonato
): number {
  if (estadoActual === 'FINALIZADO') return 100;
  const total = hitosOrdenados.length;
  if (total === 0) return 0;
  const idxActivo = hitosOrdenados.findIndex((h) => h.estadoAsociado === estadoActual);
  if (idxActivo < 0) return 0;
  return Math.round(((idxActivo + 1) / (total + 1)) * 100);
}

const MESES_CORTOS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

export function formatearFechaCortaEs(iso?: string): string {
  if (!esFechaIsoValida(iso)) return '--/--/----';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function formatearFechaLargaEs(iso?: string): string {
  if (!esFechaIsoValida(iso)) return 'Sin asignar';
  const [y, m, d] = iso.split('-').map(Number);
  return `${String(d).padStart(2, '0')} ${MESES_CORTOS[m - 1]}. ${y}`;
}

export function formatearFechaHoraEs(fecha?: string, hora?: string): string {
  const f = formatearFechaCortaEs(fecha);
  if (!esHoraValida(hora)) return f;
  return `${f} ${hora}`;
}

export function formatearRangoFaseResumen(rango?: RangoFaseCronograma): string {
  if (!rango || !esFechaIsoValida(rango.fechaInicio)) return 'Sin programar';
  const fIni = formatearFechaCortaEs(rango.fechaInicio);
  const fFin = formatearFechaCortaEs(rango.fechaFin);
  const hIni = esHoraValida(rango.horaInicio) ? rango.horaInicio : '00:00';
  const hFin = esHoraValida(rango.horaFin) ? rango.horaFin : hIni;
  if (rango.fechaInicio === rango.fechaFin) {
    if (hIni === hFin) {
      return `${fIni} • ${hIni}`;
    }
    return `${fIni} • ${hIni} – ${hFin}`;
  }
  return `${fIni} ${hIni} → ${fFin} ${hFin}`;
}

export type PlataformaReunion = 'MEET' | 'ZOOM' | 'OTRO';

export const URL_AGENDAR_ZOOM = 'https://zoom.us/meeting/schedule';
export const URL_CREAR_MEET_DIRECTO = 'https://meet.google.com/new';

/**
 * Normaliza un enlace de reunión virtual (agrega https:// si el usuario pegó
 * un dominio como meet.google.com/... o zoom.us/j/... sin esquema).
 */
export function normalizarUrlReunion(url?: string): string {
  const limpio = (url || '').trim();
  if (!limpio) return '';
  if (/^https?:\/\//i.test(limpio)) {
    return limpio;
  }
  return `https://${limpio}`;
}

/**
 * Valida un enlace opcional de reunión virtual (Google Meet, Zoom u otro enlace https).
 */
export function validarUrlReunion(
  url?: string,
  nombreFase = 'Congresillo'
): { valida: boolean; urlNormalizada: string; error?: string } {
  const limpio = (url || '').trim();
  if (!limpio) {
    return { valida: true, urlNormalizada: '' };
  }
  const normalizada = normalizarUrlReunion(limpio);
  if (normalizada.length > 500) {
    return {
      valida: false,
      urlNormalizada: normalizada,
      error: `El enlace de reunión de ${nombreFase} excede el límite de 500 caracteres.`,
    };
  }
  try {
    const parsed = new URL(normalizada);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valida: false,
        urlNormalizada: normalizada,
        error: `El enlace de reunión de ${nombreFase} debe iniciar con https:// o http://.`,
      };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return {
        valida: false,
        urlNormalizada: normalizada,
        error: `Ingresa una URL válida de Google Meet o Zoom para ${nombreFase}.`,
      };
    }
    return { valida: true, urlNormalizada: normalizada };
  } catch {
    return {
      valida: false,
      urlNormalizada: normalizada,
      error: `El enlace ingresado para ${nombreFase} no tiene un formato de URL válido.`,
    };
  }
}

export function detectarPlataformaReunion(url?: string): PlataformaReunion | null {
  const limpio = (url || '').trim().toLowerCase();
  if (!limpio) return null;
  if (limpio.includes('meet.google.com') || limpio.includes('calendar.google.com')) {
    return 'MEET';
  }
  if (limpio.includes('zoom.us') || limpio.includes('zoom.com') || limpio.includes('zoom.gov')) {
    return 'ZOOM';
  }
  return 'OTRO';
}

export function etiquetaPlataformaReunion(plataforma: PlataformaReunion | null): string {
  if (plataforma === 'MEET') return 'Google Meet';
  if (plataforma === 'ZOOM') return 'Zoom';
  if (plataforma === 'OTRO') return 'Reunión Virtual';
  return '';
}

function aFormatoGoogleCalendar(fecha?: string, hora?: string): string | null {
  if (!esFechaIsoValida(fecha)) return null;
  const h = esHoraValida(hora) ? hora : '09:00';
  return `${fecha.replace(/-/g, '')}T${h.replace(':', '')}00`;
}

function sumarUnaHora(hora?: string): string {
  const hNorm = esHoraValida(hora) ? hora : '09:00';
  const [hh, mm] = hNorm.split(':').map(Number);
  if (hh >= 23) return '23:59';
  return `${String(hh + 1).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Genera un enlace para agendar directamente el congresillo en Google Calendar
 * (con fecha, hora de inicio y duración por defecto de 1h prellenadas para añadir Google Meet en 1 clic).
 */
export function construirUrlAgendarGoogleMeet(params: {
  titulo: string;
  rango?: RangoFaseCronograma;
  descripcion?: string;
  ubicacion?: string;
}): string {
  const fechaIni = params.rango?.fechaInicio;
  const horaIni = params.rango?.horaInicio;
  const fechaFin = params.rango?.fechaFin || fechaIni;
  const horaFinRaw = params.rango?.horaFin;
  const horaFin =
    fechaIni === fechaFin && (!horaFinRaw || horaFinRaw <= (horaIni || ''))
      ? sumarUnaHora(horaIni)
      : horaFinRaw;

  const inicio = aFormatoGoogleCalendar(fechaIni, horaIni);
  const fin = aFormatoGoogleCalendar(fechaFin, horaFin);
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: params.titulo,
  });
  if (inicio && fin) {
    query.set('dates', `${inicio}/${fin}`);
  }
  if (params.descripcion) {
    query.set('details', params.descripcion);
  }
  if (params.ubicacion) {
    query.set('location', params.ubicacion);
  }
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}
