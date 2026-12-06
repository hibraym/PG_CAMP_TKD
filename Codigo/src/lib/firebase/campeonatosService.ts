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
  EstadoCampeonato,
  FaseCampeonato,
  HitoLineaTiempo,
  LineaTiempoCampeonato,
  TOTAL_FASES_CAMPEONATO,
} from '@/types';
import {
  calcularEstadoNodoCronologico,
  calcularPorcentajeCronologico,
  FASE_POR_ESTADO_CAMPEONATO,
  normalizarUrlReunion,
  obtenerCronogramaDesdeCampeonato,
  ordenarFasesCronologicamente,
  sincronizarCamposPlanosDesdeCronograma,
} from '@/lib/cronogramaFases';

const COLECCION_CAMPEONATOS = 'campeonatos';
const COLECCION_CONFIGURACION = 'configuracion';
const DOC_CAMPEONATO_ACTIVO = 'campeonato_activo';

const ESTADOS_VALIDOS: EstadoCampeonato[] = [
  'INSCRIPCIONES_ABIERTAS',
  'CONGRESILLO',
  'CONGRESILLO_POOMSAE',
  'PESAJE',
  'EN_CURSO',
  'FINALIZADO',
];

const FASE_POR_ESTADO: Record<EstadoCampeonato, FaseCampeonato> = FASE_POR_ESTADO_CAMPEONATO;

/**
 * Construye el snapshot estructurado de la línea de tiempo del cronograma
 * ordenado cronológicamente por fecha y hora de inicio/fin para guardarlo
 * sincronizado en Cloud Firestore junto al campeonato.
 */
export function construirLineaTiempo(camp: Campeonato, ahoraIso?: string): LineaTiempoCampeonato {
  const cronograma = obtenerCronogramaDesdeCampeonato(camp);
  const fasesOrdenadas = ordenarFasesCronologicamente(cronograma);

  const estado: EstadoCampeonato = ESTADOS_VALIDOS.includes(camp.estado)
    ? camp.estado
    : 'INSCRIPCIONES_ABIERTAS';
  const faseActual = camp.faseActual ?? FASE_POR_ESTADO[estado];
  const timestamp = ahoraIso || new Date().toISOString();

  const linkKyorugui = normalizarUrlReunion(camp.linkCongresilloKyorugui).slice(0, 500);
  const linkPoomsae = normalizarUrlReunion(camp.linkCongresilloPoomsae).slice(0, 500);

  const hitos: HitoLineaTiempo[] = fasesOrdenadas.map((f, idx) => {
    const linkReunion =
      f.clave === 'congresilloKyorugui'
        ? linkKyorugui
        : f.clave === 'congresilloPoomsae'
          ? linkPoomsae
          : '';
    return {
      id: f.idHito,
      titulo: f.titulo,
      fecha: f.rango.fechaInicio,
      fechaInicio: f.rango.fechaInicio,
      horaInicio: f.rango.horaInicio,
      fechaFin: f.rango.fechaFin,
      horaFin: f.rango.horaFin,
      ...(linkReunion ? { linkReunion } : {}),
      estadoAsociado: f.estadoAsociado,
      estadoNodo: calcularEstadoNodoCronologico(idx, fasesOrdenadas, estado),
    };
  });

  return {
    estadoActual: estado,
    faseActual,
    porcentajeAvance: calcularPorcentajeCronologico(fasesOrdenadas, estado),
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
 * Normaliza un objeto Campeonato + Cronograma por Fases + Línea de Tiempo
 * para cumplir estrictamente el esquema de firestore.rules (sin valores undefined).
 */
export function serializarCampeonato(camp: Campeonato) {
  const ahoraIso = new Date().toISOString();
  const cronogramaFases = obtenerCronogramaDesdeCampeonato(camp);
  const camposPlanos = sincronizarCamposPlanosDesdeCronograma(cronogramaFases);

  const estado: EstadoCampeonato = ESTADOS_VALIDOS.includes(camp.estado)
    ? camp.estado
    : 'INSCRIPCIONES_ABIERTAS';
  const numeroTatamis = Math.max(1, Math.min(8, Math.round(Number(camp.numeroTatamis) || 3)));
  const intentosPesajeMax = Math.max(
    1,
    Math.min(10, Math.round(Number(camp.intentosPesajeMax) || 2))
  );
  const faseNum = Math.max(
    1,
    Math.min(
      TOTAL_FASES_CAMPEONATO,
      Math.round(Number(camp.faseActual ?? FASE_POR_ESTADO[estado]))
    )
  ) as FaseCampeonato;

  const linkCongresilloKyorugui = normalizarUrlReunion(camp.linkCongresilloKyorugui).slice(0, 500);
  const linkCongresilloPoomsae = normalizarUrlReunion(camp.linkCongresilloPoomsae).slice(0, 500);

  const normalizado: Campeonato = {
    ...camp,
    ...camposPlanos,
    linkCongresilloKyorugui,
    linkCongresilloPoomsae,
    cronogramaFases,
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
    fecha: camposPlanos.fecha,
    fechaFinEvento: camposPlanos.fechaFinEvento,
    fechaInicioInscripcion: camposPlanos.fechaInicioInscripcion,
    fechaFinInscripcion: camposPlanos.fechaFinInscripcion,
    fechaCongresillo: camposPlanos.fechaCongresillo,
    fechaCongresilloPoomsae: camposPlanos.fechaCongresilloPoomsae,
    linkCongresilloKyorugui,
    linkCongresilloPoomsae,
    fechaPesaje: camposPlanos.fechaPesaje,
    cronogramaFases,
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
  const estado: EstadoCampeonato = ESTADOS_VALIDOS.includes(data.estado)
    ? data.estado
    : 'INSCRIPCIONES_ABIERTAS';
  const faseRaw = Number(data.faseActual);
  const faseActual = (
    Number.isFinite(faseRaw) && faseRaw >= 1 && faseRaw <= TOTAL_FASES_CAMPEONATO
      ? Math.round(faseRaw)
      : FASE_POR_ESTADO[estado]
  ) as FaseCampeonato;

  const cronogramaFases = obtenerCronogramaDesdeCampeonato({
    fecha: data.fecha,
    fechaFinEvento: data.fechaFinEvento,
    fechaInicioInscripcion: data.fechaInicioInscripcion,
    fechaFinInscripcion: data.fechaFinInscripcion,
    fechaCongresillo: data.fechaCongresillo,
    fechaCongresilloPoomsae: data.fechaCongresilloPoomsae,
    fechaPesaje: data.fechaPesaje,
    cronogramaFases: data.cronogramaFases,
  });
  const camposPlanos = sincronizarCamposPlanosDesdeCronograma(cronogramaFases);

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
    ...camposPlanos,
    linkCongresilloKyorugui:
      typeof data.linkCongresilloKyorugui === 'string'
        ? normalizarUrlReunion(data.linkCongresilloKyorugui)
        : '',
    linkCongresilloPoomsae:
      typeof data.linkCongresilloPoomsae === 'string'
        ? normalizarUrlReunion(data.linkCongresilloPoomsae)
        : '',
    cronogramaFases,
    numeroTatamis: Math.max(1, Math.min(8, Math.round(Number(data.numeroTatamis) || 3))),
    intentosPesajeMax: Math.max(1, Math.min(10, Math.round(Number(data.intentosPesajeMax) || 2))),
    faseActual,
    asignaciones,
    creadoEn: typeof data.creadoEn === 'string' ? data.creadoEn : undefined,
    actualizadoEn: typeof data.actualizadoEn === 'string' ? data.actualizadoEn : undefined,
  };

  camp.lineaTiempo = construirLineaTiempo(camp, camp.actualizadoEn);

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
 * Diagnóstico detallado para identificar qué campo o condición de firestore.rules rechaza un campeonato
 */
export async function diagnosticarCampeonatoFirestore(campeonato: Campeonato): Promise<string> {
  const ref = doc(db, COLECCION_CAMPEONATOS, campeonato.id);
  let docInfo = 'docPrevio=NO_EXISTE';
  let creadoEnExistente = campeonato.creadoEn;
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data();
      docInfo = `docPrevio=EXISTE(id=${JSON.stringify(d?.id)}, creadoEnType=${typeof d?.creadoEn}, creadoEn=${JSON.stringify(d?.creadoEn)})`;
      if (typeof d?.creadoEn === 'string' && d.creadoEn.length > 0) {
        creadoEnExistente = d.creadoEn;
      }
    }
  } catch (e: any) {
    docInfo = `docPrevio=ERR(${e?.code || e?.message})`;
  }

  const payload = serializarCampeonato({
    ...campeonato,
    creadoEn: creadoEnExistente,
  });

  const isoRe = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
  const fallos: string[] = [];
  const allowed = new Set([
    'id','nombre','lugar','estado','fecha','fechaFinEvento','fechaConvocatoria',
    'fechaInicioInscripcion','fechaFinInscripcion','fechaCongresillo','fechaCongresilloPoomsae',
    'linkCongresilloKyorugui','linkCongresilloPoomsae',
    'fechaPesaje','cronogramaFases','numeroTatamis','intentosPesajeMax','faseActual',
    'asignaciones','lineaTiempo','creadoEn','actualizadoEn',
  ]);
  for (const k of Object.keys(payload)) {
    if (!allowed.has(k)) fallos.push(`extraKey:${k}`);
  }
  if (!payload.id || payload.id !== campeonato.id) fallos.push(`idMismatch:${payload.id}!=${campeonato.id}`);
  if (!payload.nombre) fallos.push('nombreVacio');
  for (const fk of ['fecha','fechaInicioInscripcion','fechaFinInscripcion','fechaFinEvento','fechaCongresillo','fechaCongresilloPoomsae','fechaPesaje'] as const) {
    const v = (payload as any)[fk];
    if (v != null && !isoRe.test(String(v))) fallos.push(`badDate:${fk}=${v}`);
  }
  if (payload.cronogramaFases) {
    for (const [clave, r] of Object.entries(payload.cronogramaFases)) {
      if (r.fechaInicio?.length !== 10 || r.fechaFin?.length !== 10 || r.horaInicio?.length !== 5 || r.horaFin?.length !== 5) {
        fallos.push(`badCrono:${clave}=${JSON.stringify(r)}`);
      }
    }
  }
  if (payload.lineaTiempo) {
    const lt = payload.lineaTiempo;
    if (!Array.isArray(lt.hitos) || lt.hitos.length < 1 || lt.hitos.length > 10) fallos.push(`badHitos:${lt.hitos?.length}`);
    if (typeof lt.porcentajeAvance !== 'number' || Number.isNaN(lt.porcentajeAvance) || lt.porcentajeAvance < 0 || lt.porcentajeAvance > 100) {
      fallos.push(`badPct:${lt.porcentajeAvance}`);
    }
  }

  return `${docInfo}, keys=${Object.keys(payload).length}, estado=${payload.estado}, fase=${payload.faseActual}, fallosPayload=${fallos.length ? fallos.join(';') : 'NINGUNO'}`;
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
