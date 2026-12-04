// Servicio Cloud Firestore para Gestión de Campeonatos y Línea de Tiempo en Tiempo Real
// Colecciones en Firestore:
//   - /campeonatos/{campeonatoId}
//   - /configuracion/campeonato_activo

import {
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import { db, esFirebaseConfigurado } from './config';
import {
  Campeonato,
  ConfiguracionAsignaciones,
  EstadoNodoLineaTiempo,
  FaseCampeonato,
  HitoLineaTiempo,
  LineaTiempoCampeonato,
} from '@/types';

const COLECCION_CAMPEONATOS = 'campeonatos';
const COLECCION_CONFIGURACION = 'configuracion';
const DOC_CAMPEONATO_ACTIVO = 'campeonato_activo';

const ESTADOS_VALIDOS: Campeonato['estado'][] = [
  'CONVOCATORIA',
  'INSCRIPCIONES_ABIERTAS',
  'CONGRESILLO',
  'PESAJE',
  'EN_CURSO',
  'FINALIZADO',
];

const FASE_POR_ESTADO: Record<Campeonato['estado'], FaseCampeonato> = {
  CONVOCATORIA: 1,
  INSCRIPCIONES_ABIERTAS: 2,
  CONGRESILLO: 3,
  PESAJE: 5,
  EN_CURSO: 7,
  FINALIZADO: 8,
};

function calcularEstadoNodo(
  indiceHito: number,
  estadoCampeonato: Campeonato['estado']
): EstadoNodoLineaTiempo {
  switch (estadoCampeonato) {
    case 'CONVOCATORIA':
      return indiceHito === 0 ? 'activo' : 'pendiente';
    case 'INSCRIPCIONES_ABIERTAS':
      if (indiceHito === 0) return 'completado';
      if (indiceHito === 1 || indiceHito === 2) return 'activo';
      return 'pendiente';
    case 'CONGRESILLO':
      if (indiceHito <= 2) return 'completado';
      if (indiceHito === 3) return 'activo';
      return 'pendiente';
    case 'PESAJE':
      if (indiceHito <= 3) return 'completado';
      if (indiceHito === 4) return 'activo';
      return 'pendiente';
    case 'EN_CURSO':
      if (indiceHito <= 4) return 'completado';
      if (indiceHito === 5) return 'activo';
      return 'pendiente';
    case 'FINALIZADO':
      return 'completado';
    default:
      return 'pendiente';
  }
}

function calcularPorcentajeProgreso(estadoCampeonato: Campeonato['estado']): number {
  switch (estadoCampeonato) {
    case 'CONVOCATORIA':
      return 8;
    case 'INSCRIPCIONES_ABIERTAS':
      return 34;
    case 'CONGRESILLO':
      return 52;
    case 'PESAJE':
      return 68;
    case 'EN_CURSO':
      return 86;
    case 'FINALIZADO':
      return 100;
    default:
      return 0;
  }
}

function normalizarFechaIso(valor?: string, fallback?: string): string {
  if (valor && /^\d{4}-\d{2}-\d{2}$/.test(valor.trim())) {
    return valor.trim();
  }
  if (fallback && /^\d{4}-\d{2}-\d{2}$/.test(fallback.trim())) {
    return fallback.trim();
  }
  const now = new Date();
  const y = String(now.getFullYear()).padStart(4, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Construye el snapshot estructurado de la línea de tiempo del cronograma
 * para guardarlo sincronizado en Cloud Firestore junto al campeonato.
 */
export function construirLineaTiempo(camp: Campeonato, ahoraIso?: string): LineaTiempoCampeonato {
  const fechaBase = normalizarFechaIso(camp.fecha);
  const fechaFinEvento = normalizarFechaIso(camp.fechaFinEvento, fechaBase);
  const fechaConvocatoria = normalizarFechaIso(camp.fechaConvocatoria, fechaBase);
  const fechaInicioInscripcion = normalizarFechaIso(camp.fechaInicioInscripcion, fechaBase);
  const fechaFinInscripcion = normalizarFechaIso(camp.fechaFinInscripcion, fechaInicioInscripcion);
  const fechaCongresillo = normalizarFechaIso(camp.fechaCongresillo, fechaFinInscripcion);
  const fechaPesaje = normalizarFechaIso(camp.fechaPesaje, fechaBase);

  const estado = ESTADOS_VALIDOS.includes(camp.estado) ? camp.estado : 'CONVOCATORIA';
  const faseActual = camp.faseActual ?? FASE_POR_ESTADO[estado];
  const timestamp = ahoraIso || new Date().toISOString();

  const hitosDefinidos: Array<{
    id: string;
    titulo: string;
    fecha: string;
    estadoAsociado: Campeonato['estado'];
  }> = [
    {
      id: 'convocatoria',
      titulo: 'Convocatoria',
      fecha: fechaConvocatoria,
      estadoAsociado: 'CONVOCATORIA',
    },
    {
      id: 'inicio_inscripciones',
      titulo: 'Inicio Inscripciones',
      fecha: fechaInicioInscripcion,
      estadoAsociado: 'INSCRIPCIONES_ABIERTAS',
    },
    {
      id: 'fin_inscripciones',
      titulo: 'Fin Inscripciones',
      fecha: fechaFinInscripcion,
      estadoAsociado: 'INSCRIPCIONES_ABIERTAS',
    },
    {
      id: 'congresillo',
      titulo: 'Congresillo Técnico',
      fecha: fechaCongresillo,
      estadoAsociado: 'CONGRESILLO',
    },
    {
      id: 'pesaje',
      titulo: 'Pesaje Oficial',
      fecha: fechaPesaje,
      estadoAsociado: 'PESAJE',
    },
    {
      id: 'inicio_evento',
      titulo: 'Inicio del Evento',
      fecha: fechaBase,
      estadoAsociado: 'EN_CURSO',
    },
    {
      id: 'fin_evento',
      titulo: 'Fin del Evento',
      fecha: fechaFinEvento,
      estadoAsociado: 'FINALIZADO',
    },
  ];

  const hitos: HitoLineaTiempo[] = hitosDefinidos.map((h, idx) => ({
    ...h,
    estadoNodo: calcularEstadoNodo(idx, estado),
  }));

  return {
    estadoActual: estado,
    faseActual,
    porcentajeAvance: calcularPorcentajeProgreso(estado),
    hitos,
    actualizadoEn: timestamp,
  };
}

function serializarMapaArea(mapa?: Record<number, string>): Record<string, string> {
  const resultado: Record<string, string> = {};
  if (!mapa) return resultado;
  for (const [clave, valor] of Object.entries(mapa)) {
    if (clave && typeof valor === 'string') {
      resultado[String(clave)] = valor.slice(0, 128);
    }
  }
  return resultado;
}

function deserializarMapaArea(mapa: unknown): Record<number, string> {
  const resultado: Record<number, string> = {};
  if (!mapa || typeof mapa !== 'object') return resultado;
  for (const [clave, valor] of Object.entries(mapa as Record<string, unknown>)) {
    const num = Number(clave);
    if (Number.isFinite(num) && typeof valor === 'string') {
      resultado[num] = valor;
    }
  }
  return resultado;
}

function serializarAsignaciones(asignaciones?: ConfiguracionAsignaciones) {
  return {
    juezPorArea: serializarMapaArea(asignaciones?.juezPorArea),
    modoInspeccion: asignaciones?.modoInspeccion === 'POR_AREA' ? 'POR_AREA' : 'GLOBAL',
    inspectorGlobalId: (asignaciones?.inspectorGlobalId || '').slice(0, 128),
    inspectorPorArea: serializarMapaArea(asignaciones?.inspectorPorArea),
  };
}

/**
 * Normaliza un objeto Campeonato + Línea de Tiempo para cumplir estrictamente
 * el esquema de firestore.rules (sin valores undefined).
 */
export function serializarCampeonato(camp: Campeonato) {
  const ahoraIso = new Date().toISOString();
  const fecha = normalizarFechaIso(camp.fecha);
  const fechaFinEvento = normalizarFechaIso(camp.fechaFinEvento, fecha);
  const fechaConvocatoria = normalizarFechaIso(camp.fechaConvocatoria, fecha);
  const fechaInicioInscripcion = normalizarFechaIso(camp.fechaInicioInscripcion, fecha);
  const fechaFinInscripcion = normalizarFechaIso(camp.fechaFinInscripcion, fechaInicioInscripcion);
  const fechaCongresillo = normalizarFechaIso(camp.fechaCongresillo, fechaFinInscripcion);
  const fechaPesaje = normalizarFechaIso(camp.fechaPesaje, fecha);

  const estado = ESTADOS_VALIDOS.includes(camp.estado) ? camp.estado : 'CONVOCATORIA';
  const numeroTatamis = Math.max(1, Math.min(8, Math.round(Number(camp.numeroTatamis) || 3)));
  const intentosPesajeMax = Math.max(
    1,
    Math.min(10, Math.round(Number(camp.intentosPesajeMax) || 2))
  );
  const faseNum = Math.max(
    1,
    Math.min(8, Math.round(Number(camp.faseActual ?? FASE_POR_ESTADO[estado])))
  ) as FaseCampeonato;

  const normalizado: Campeonato = {
    ...camp,
    fecha,
    fechaFinEvento,
    fechaConvocatoria,
    fechaInicioInscripcion,
    fechaFinInscripcion,
    fechaCongresillo,
    fechaPesaje,
    estado,
    numeroTatamis,
    intentosPesajeMax,
    faseActual: faseNum,
  };

  return {
    id: camp.id.trim().slice(0, 80),
    nombre: camp.nombre.trim().slice(0, 160),
    lugar: camp.lugar.trim().slice(0, 200),
    estado,
    fecha,
    fechaFinEvento,
    fechaConvocatoria,
    fechaInicioInscripcion,
    fechaFinInscripcion,
    fechaCongresillo,
    fechaPesaje,
    numeroTatamis,
    intentosPesajeMax,
    faseActual: faseNum,
    asignaciones: serializarAsignaciones(camp.asignaciones),
    lineaTiempo: construirLineaTiempo(normalizado, ahoraIso),
    creadoEn: camp.creadoEn || ahoraIso,
    actualizadoEn: ahoraIso,
  };
}

/**
 * Convierte un documento de Cloud Firestore (/campeonatos/{docId}) a Campeonato
 */
function deserializarCampeonato(docId: string, data: Record<string, any>): Campeonato {
  const estado: Campeonato['estado'] = ESTADOS_VALIDOS.includes(data.estado)
    ? data.estado
    : 'CONVOCATORIA';
  const fecha = normalizarFechaIso(data.fecha);
  const faseRaw = Number(data.faseActual);
  const faseActual = (
    Number.isFinite(faseRaw) && faseRaw >= 1 && faseRaw <= 8
      ? Math.round(faseRaw)
      : FASE_POR_ESTADO[estado]
  ) as FaseCampeonato;

  const asignacionesRaw = data.asignaciones;
  const asignaciones: ConfiguracionAsignaciones = {
    juezPorArea: deserializarMapaArea(asignacionesRaw?.juezPorArea),
    modoInspeccion: asignacionesRaw?.modoInspeccion === 'POR_AREA' ? 'POR_AREA' : 'GLOBAL',
    inspectorGlobalId:
      typeof asignacionesRaw?.inspectorGlobalId === 'string'
        ? asignacionesRaw.inspectorGlobalId
        : '',
    inspectorPorArea: deserializarMapaArea(asignacionesRaw?.inspectorPorArea),
  };

  const camp: Campeonato = {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    nombre: typeof data.nombre === 'string' && data.nombre ? data.nombre : 'Campeonato sin nombre',
    lugar: typeof data.lugar === 'string' ? data.lugar : '',
    estado,
    fecha,
    fechaFinEvento: normalizarFechaIso(data.fechaFinEvento, fecha),
    fechaConvocatoria: normalizarFechaIso(data.fechaConvocatoria, fecha),
    fechaInicioInscripcion: normalizarFechaIso(data.fechaInicioInscripcion, fecha),
    fechaFinInscripcion: normalizarFechaIso(
      data.fechaFinInscripcion,
      data.fechaInicioInscripcion || fecha
    ),
    fechaCongresillo: normalizarFechaIso(data.fechaCongresillo, data.fechaFinInscripcion || fecha),
    fechaPesaje: normalizarFechaIso(data.fechaPesaje, fecha),
    numeroTatamis: Math.max(1, Math.min(8, Math.round(Number(data.numeroTatamis) || 3))),
    intentosPesajeMax: Math.max(1, Math.min(10, Math.round(Number(data.intentosPesajeMax) || 2))),
    faseActual,
    asignaciones,
    creadoEn: typeof data.creadoEn === 'string' ? data.creadoEn : undefined,
    actualizadoEn: typeof data.actualizadoEn === 'string' ? data.actualizadoEn : undefined,
  };

  camp.lineaTiempo =
    data.lineaTiempo && Array.isArray(data.lineaTiempo.hitos)
      ? (data.lineaTiempo as LineaTiempoCampeonato)
      : construirLineaTiempo(camp, camp.actualizadoEn);

  return camp;
}

/**
 * Escucha en tiempo real todos los documentos de /campeonatos en Cloud Firestore
 */
export function suscribirCampeonatosFirestore(
  onData: (campeonatos: Campeonato[]) => void,
  onError?: (error: Error) => void
): () => void {
  if (!esFirebaseConfigurado() || !db) {
    return () => {};
  }

  const colRef = collection(db, COLECCION_CAMPEONATOS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const lista = snapshot.docs
        .map((d) => deserializarCampeonato(d.id, d.data()))
        .sort((a, b) => (b.creadoEn || '').localeCompare(a.creadoEn || ''));
      onData(lista);
    },
    (err) => {
      console.warn('Error al suscribirse a /campeonatos en Firestore:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Escucha en tiempo real el puntero del campeonato activo en /configuracion/campeonato_activo
 */
export function suscribirCampeonatoActivoFirestore(
  onData: (campeonatoActivoId: string | null) => void,
  onError?: (error: Error) => void
): () => void {
  if (!esFirebaseConfigurado() || !db) {
    return () => {};
  }

  const ref = doc(db, COLECCION_CONFIGURACION, DOC_CAMPEONATO_ACTIVO);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const id = typeof data.campeonatoActivoId === 'string' ? data.campeonatoActivoId : null;
        onData(id);
      } else {
        onData(null);
      }
    },
    (err) => {
      console.warn('Error al suscribirse a /configuracion/campeonato_activo:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Crea o actualiza un campeonato (junto con su línea de tiempo) en /campeonatos/{id}.
 * Preserva automáticamente `creadoEn` si el documento ya existe en Firestore para cumplir la regla de inmutabilidad.
 */
export async function guardarCampeonatoFirestore(campeonato: Campeonato): Promise<Campeonato> {
  if (!esFirebaseConfigurado() || !db) {
    throw new Error('Firebase no está configurado.');
  }
  const ref = doc(db, COLECCION_CAMPEONATOS, campeonato.id);
  let creadoEnExistente = campeonato.creadoEn;
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const dataExistente = snap.data();
      if (typeof dataExistente?.creadoEn === 'string' && dataExistente.creadoEn.length > 0) {
        creadoEnExistente = dataExistente.creadoEn;
      }
    }
  } catch (err) {
    console.warn('No se pudo leer creadoEn previo; se continúa con el valor local:', err);
  }

  const payload = serializarCampeonato({
    ...campeonato,
    creadoEn: creadoEnExistente,
  });
  await setDoc(ref, payload);
  return deserializarCampeonato(campeonato.id, payload);
}

/**
 * Elimina un campeonato de /campeonatos/{id}
 */
export async function eliminarCampeonatoFirestore(campeonatoId: string): Promise<void> {
  if (!esFirebaseConfigurado() || !db) {
    throw new Error('Firebase no está configurado.');
  }
  const ref = doc(db, COLECCION_CAMPEONATOS, campeonatoId);
  await deleteDoc(ref);
}

/**
 * Guarda el campeonato activo global en /configuracion/campeonato_activo
 * para que todos los usuarios conectados visualicen el mismo evento y línea de tiempo.
 */
export async function guardarCampeonatoActivoFirestore(
  campeonatoActivoId: string,
  actualizadoPorUid?: string
): Promise<void> {
  if (!esFirebaseConfigurado() || !db) {
    throw new Error('Firebase no está configurado.');
  }
  const ref = doc(db, COLECCION_CONFIGURACION, DOC_CAMPEONATO_ACTIVO);
  await setDoc(ref, {
    campeonatoActivoId: campeonatoActivoId.trim().slice(0, 80),
    actualizadoEn: new Date().toISOString(),
    actualizadoPor: actualizadoPorUid ? actualizadoPorUid.slice(0, 120) : null,
  });
}

/**
 * Migra en lote (WriteBatch) los campeonatos y la configuración del campeonato activo a Firestore
 */
export async function migrarCampeonatosAFirestore(
  campeonatos: Campeonato[],
  campeonatoActivoId: string,
  actualizadoPorUid?: string
): Promise<{ totalMigrados: number; campeonatosGuardados: Campeonato[] }> {
  if (!esFirebaseConfigurado() || !db) {
    throw new Error('Firebase no está configurado.');
  }

  const batch = writeBatch(db);
  const campeonatosGuardados: Campeonato[] = [];

  for (const camp of campeonatos) {
    const ref = doc(db, COLECCION_CAMPEONATOS, camp.id);
    let creadoEnExistente = camp.creadoEn;
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const dataExistente = snap.data();
        if (typeof dataExistente?.creadoEn === 'string' && dataExistente.creadoEn.length > 0) {
          creadoEnExistente = dataExistente.creadoEn;
        }
      }
    } catch {
      // Si falla lectura previa, usamos el valor actual
    }
    const payload = serializarCampeonato({
      ...camp,
      creadoEn: creadoEnExistente,
    });
    batch.set(ref, payload);
    campeonatosGuardados.push(deserializarCampeonato(camp.id, payload));
  }

  if (campeonatoActivoId) {
    const activeRef = doc(db, COLECCION_CONFIGURACION, DOC_CAMPEONATO_ACTIVO);
    batch.set(activeRef, {
      campeonatoActivoId: campeonatoActivoId.trim().slice(0, 80),
      actualizadoEn: new Date().toISOString(),
      actualizadoPor: actualizadoPorUid ? actualizadoPorUid.slice(0, 120) : null,
    });
  }

  await batch.commit();
  return { totalMigrados: campeonatos.length, campeonatosGuardados };
}
