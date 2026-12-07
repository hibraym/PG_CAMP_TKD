// Servicio Cloud Firestore para Clubes, Municipios (Asociaciones), Usuarios, Competidores, Inscripciones, Combates y Pesajes
// Colecciones:
//   - /clubes/{clubId}
//   - /asociaciones/{asocId}
//   - /usuarios/{userId}
//   - /competidores/{competidorId}
//   - /inscripciones/{inscripcionId}
//   - /combates/{combateId}
//   - /pesajes/{pesajeId}

import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import { db, esFirebaseConfigurado } from './config';
import {
  normalizarNombreVisibleAdmin,
  normalizarRolUsuario,
} from './authService';
import { separarNombreUsuario } from '@/lib/usuarioNombre';
import {
  AcreditacionPesaje,
  AsociacionMunicipal,
  CategoriaGrado,
  Club,
  Combate,
  Competidor,
  EstadoCombate,
  EstadoInscripcion,
  EstadoPesoPesaje,
  Genero,
  Inscripcion,
  IntentoPesaje,
  Usuario,
} from '@/types';

const COLECCION_CLUBES = 'clubes';
const COLECCION_ASOCIACIONES = 'asociaciones';
const COLECCION_USUARIOS = 'usuarios';
const COLECCION_COMPETIDORES = 'competidores';
const COLECCION_INSCRIPCIONES = 'inscripciones';
const COLECCION_COMBATES = 'combates';
const COLECCION_PESAJES = 'pesajes';

// ============================================================================
// 1. CLUBES (/clubes/{clubId})
// ============================================================================

function serializarClub(club: Club) {
  return {
    id: club.id.trim().slice(0, 80),
    nombre: club.nombre.trim().slice(0, 160),
    municipioId: club.municipioId.trim().slice(0, 120),
    entrenadorNombre: club.entrenadorNombre.trim().slice(0, 120),
    email: club.email.trim().toLowerCase().slice(0, 120),
    telefonoContacto: (club.telefonoContacto || 'S/N').trim().slice(0, 40),
    activo: club.activo !== false,
    actualizadoEn: new Date().toISOString(),
  };
}

function deserializarClub(docId: string, data: Record<string, any>): Club {
  return {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    nombre: typeof data.nombre === 'string' ? data.nombre : 'Club sin nombre',
    municipioId: typeof data.municipioId === 'string' ? data.municipioId : 'Nuestra Señora de La Paz',
    entrenadorNombre: typeof data.entrenadorNombre === 'string' ? data.entrenadorNombre : '',
    email: typeof data.email === 'string' ? data.email.toLowerCase() : '',
    telefonoContacto: typeof data.telefonoContacto === 'string' ? data.telefonoContacto : 'S/N',
    activo: data.activo !== false,
  };
}

export function suscribirClubesFirestore(
  onData: (clubes: Club[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!esFirebaseConfigurado() || !db) return () => {};

  return onSnapshot(
    collection(db, COLECCION_CLUBES),
    (snapshot) => {
      const lista = snapshot.docs
        .map((d) => deserializarClub(d.id, d.data()))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      onData(lista);
    },
    (err) => {
      console.warn('Error al suscribirse a /clubes en Firestore:', err);
      if (onError) onError(err);
    }
  );
}

export async function guardarClubFirestore(club: Club): Promise<void> {
  if (!esFirebaseConfigurado() || !db) return;
  await setDoc(doc(db, COLECCION_CLUBES, club.id), serializarClub(club));
}

export async function eliminarClubFirestore(clubId: string): Promise<void> {
  if (!esFirebaseConfigurado() || !db) return;
  await deleteDoc(doc(db, COLECCION_CLUBES, clubId));
}

export async function migrarClubesAFirestore(clubes: Club[]): Promise<number> {
  if (!esFirebaseConfigurado() || !db) return 0;
  const batch = writeBatch(db);
  for (const club of clubes) {
    batch.set(doc(db, COLECCION_CLUBES, club.id), serializarClub(club));
  }
  await batch.commit();
  return clubes.length;
}

// ============================================================================
// 2. MUNICIPIOS / ASOCIACIONES MUNICIPALES (/asociaciones/{asocId})
// ============================================================================

function serializarMunicipio(asoc: AsociacionMunicipal) {
  return {
    id: asoc.id.trim().slice(0, 80),
    nombre: asoc.nombre.trim().slice(0, 160),
    municipio: asoc.municipio.trim().slice(0, 120),
    siglas: (asoc.siglas || '').trim().toUpperCase().slice(0, 20),
    correo: (asoc.correo || '').trim().toLowerCase().slice(0, 120),
    celular: (asoc.celular || '').trim().slice(0, 30),
    actualizadoEn: new Date().toISOString(),
  };
}

function deserializarMunicipio(docId: string, data: Record<string, any>): AsociacionMunicipal {
  return {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    nombre: typeof data.nombre === 'string' ? data.nombre : '',
    municipio: typeof data.municipio === 'string' ? data.municipio : '',
    siglas: typeof data.siglas === 'string' && data.siglas.trim() ? data.siglas.trim().toUpperCase() : undefined,
    correo: typeof data.correo === 'string' && data.correo.trim() ? data.correo.trim().toLowerCase() : undefined,
    celular: typeof data.celular === 'string' && data.celular.trim() ? data.celular.trim() : undefined,
  };
}

export function suscribirMunicipiosFirestore(
  onData: (municipios: AsociacionMunicipal[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!esFirebaseConfigurado() || !db) return () => {};

  return onSnapshot(
    collection(db, COLECCION_ASOCIACIONES),
    (snapshot) => {
      const lista = snapshot.docs
        .map((d) => deserializarMunicipio(d.id, d.data()))
        .sort((a, b) => a.municipio.localeCompare(b.municipio, 'es'));
      onData(lista);
    },
    (err) => {
      console.warn('Error al suscribirse a /asociaciones en Firestore:', err);
      if (onError) onError(err);
    }
  );
}

export async function guardarMunicipioFirestore(asoc: AsociacionMunicipal): Promise<void> {
  if (!esFirebaseConfigurado() || !db) return;
  await setDoc(doc(db, COLECCION_ASOCIACIONES, asoc.id), serializarMunicipio(asoc));
}

export async function eliminarMunicipioFirestore(asocId: string): Promise<void> {
  if (!esFirebaseConfigurado() || !db) return;
  await deleteDoc(doc(db, COLECCION_ASOCIACIONES, asocId));
}

export async function migrarMunicipiosAFirestore(
  municipios: AsociacionMunicipal[]
): Promise<number> {
  if (!esFirebaseConfigurado() || !db) return 0;
  const batch = writeBatch(db);
  for (const m of municipios) {
    batch.set(doc(db, COLECCION_ASOCIACIONES, m.id), serializarMunicipio(m));
  }
  await batch.commit();
  return municipios.length;
}

// ============================================================================
// 3. USUARIOS (/usuarios/{userId}) — Cumple estrictamente isValidUsuario en firestore.rules
// ============================================================================

function serializarUsuarioFirestore(u: Usuario) {
  const rol = normalizarRolUsuario(u.rol);
  const nombre = normalizarNombreVisibleAdmin(u.nombreVisible || u.correo).slice(0, 120);
  return {
    id: u.id.trim().slice(0, 128),
    nombreVisible: nombre || 'Usuario TKD',
    correo: u.correo.trim().toLowerCase().slice(0, 120),
    rol,
    clubId: u.clubId ? u.clubId.trim().slice(0, 80) : null,
    clubNombre: u.clubNombre ? u.clubNombre.trim().slice(0, 120) : null,
    activo: u.activo !== false,
    actualizadoEn: new Date().toISOString(),
  };
}

function deserializarUsuarioFirestore(docId: string, data: Record<string, any>): Usuario {
  const nombreVisible = normalizarNombreVisibleAdmin(
    typeof data.nombreVisible === 'string' && data.nombreVisible ? data.nombreVisible : 'Usuario TKD'
  );
  const partes = separarNombreUsuario({ nombreVisible });
  return {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    nombreVisible,
    primerNombre: partes.primerNombre || undefined,
    segundoNombre: partes.segundoNombre || undefined,
    apellidoPaterno: partes.apellidoPaterno || undefined,
    apellidoMaterno: partes.apellidoMaterno || undefined,
    correo: typeof data.correo === 'string' ? data.correo.toLowerCase() : '',
    rol: normalizarRolUsuario(data.rol),
    clubId: typeof data.clubId === 'string' && data.clubId ? data.clubId : undefined,
    clubNombre: typeof data.clubNombre === 'string' && data.clubNombre ? data.clubNombre : undefined,
    activo: data.activo !== false,
  };
}

export function suscribirUsuariosFirestore(
  onData: (usuarios: Usuario[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!esFirebaseConfigurado() || !db) return () => {};

  return onSnapshot(
    collection(db, COLECCION_USUARIOS),
    (snapshot) => {
      const lista = snapshot.docs
        .map((d) => deserializarUsuarioFirestore(d.id, d.data()))
        .sort((a, b) => a.nombreVisible.localeCompare(b.nombreVisible, 'es'));
      onData(lista);
    },
    (err) => {
      console.warn('Error al suscribirse a /usuarios en Firestore:', err);
      if (onError) onError(err);
    }
  );
}

export async function guardarUsuarioFirestore(usuario: Usuario): Promise<void> {
  if (!esFirebaseConfigurado() || !db) return;
  await setDoc(
    doc(db, COLECCION_USUARIOS, usuario.id),
    serializarUsuarioFirestore(usuario),
    { merge: true }
  );
}

export async function eliminarUsuarioFirestore(userId: string): Promise<void> {
  if (!esFirebaseConfigurado() || !db) return;
  await deleteDoc(doc(db, COLECCION_USUARIOS, userId));
}

// ============================================================================
// 4. COMPETIDORES (/competidores/{competidorId})
// ============================================================================

const CATEGORIAS_GRADO_VALIDAS: CategoriaGrado[] = [
  'FOMENTO',
  'INICIAL',
  'INTERMEDIO',
  'AVANZADO',
];

function serializarCompetidorFirestore(c: Competidor) {
  return {
    id: c.id.trim().slice(0, 120),
    clubId: c.clubId.trim().slice(0, 80),
    nombre: c.nombre.trim().slice(0, 120),
    primerNombre: c.primerNombre?.trim().slice(0, 60) || null,
    segundoNombre: c.segundoNombre?.trim().slice(0, 60) || null,
    apellidos: c.apellidos.trim().slice(0, 120),
    apellidoPaterno: c.apellidoPaterno?.trim().slice(0, 60) || null,
    apellidoMaterno: c.apellidoMaterno?.trim().slice(0, 60) || null,
    ci: (c.ci || 'S/N').trim().slice(0, 40),
    email: (c.email || '').trim().toLowerCase().slice(0, 120),
    fechaNacimiento: (c.fechaNacimiento || '').trim().slice(0, 20),
    edad: typeof c.edad === 'number' && Number.isFinite(c.edad) ? Math.round(c.edad) : null,
    genero: (c.genero === 'FEMENINO' ? 'FEMENINO' : 'MASCULINO') as Genero,
    gradoCinturon: (c.gradoCinturon || 'Blanco').trim().slice(0, 60),
    categoriaGrado: CATEGORIAS_GRADO_VALIDAS.includes(c.categoriaGrado)
      ? c.categoriaGrado
      : 'FOMENTO',
    pesoDeclaradoKg:
      typeof c.pesoDeclaradoKg === 'number' && Number.isFinite(c.pesoDeclaradoKg)
        ? Number(c.pesoDeclaradoKg.toFixed(2))
        : 0,
    actualizadoEn: new Date().toISOString(),
  };
}

function deserializarCompetidorFirestore(
  docId: string,
  data: Record<string, any>
): Competidor {
  const catGradoRaw = typeof data.categoriaGrado === 'string' ? data.categoriaGrado : 'FOMENTO';
  const categoriaGrado: CategoriaGrado = CATEGORIAS_GRADO_VALIDAS.includes(
    catGradoRaw as CategoriaGrado
  )
    ? (catGradoRaw as CategoriaGrado)
    : 'FOMENTO';

  return {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    clubId: typeof data.clubId === 'string' ? data.clubId : '',
    nombre: typeof data.nombre === 'string' ? data.nombre : '',
    primerNombre:
      typeof data.primerNombre === 'string' && data.primerNombre.trim()
        ? data.primerNombre.trim()
        : undefined,
    segundoNombre:
      typeof data.segundoNombre === 'string' && data.segundoNombre.trim()
        ? data.segundoNombre.trim()
        : undefined,
    apellidos: typeof data.apellidos === 'string' ? data.apellidos : '',
    apellidoPaterno:
      typeof data.apellidoPaterno === 'string' && data.apellidoPaterno.trim()
        ? data.apellidoPaterno.trim()
        : undefined,
    apellidoMaterno:
      typeof data.apellidoMaterno === 'string' && data.apellidoMaterno.trim()
        ? data.apellidoMaterno.trim()
        : undefined,
    ci: typeof data.ci === 'string' && data.ci.trim() ? data.ci.trim() : 'S/N',
    email: typeof data.email === 'string' ? data.email.toLowerCase() : '',
    fechaNacimiento: typeof data.fechaNacimiento === 'string' ? data.fechaNacimiento : '',
    edad: typeof data.edad === 'number' && Number.isFinite(data.edad) ? data.edad : undefined,
    genero: data.genero === 'FEMENINO' ? 'FEMENINO' : 'MASCULINO',
    gradoCinturon: typeof data.gradoCinturon === 'string' ? data.gradoCinturon : 'Blanco',
    categoriaGrado,
    pesoDeclaradoKg:
      typeof data.pesoDeclaradoKg === 'number' && Number.isFinite(data.pesoDeclaradoKg)
        ? data.pesoDeclaradoKg
        : 0,
  };
}

export function suscribirCompetidoresFirestore(
  onData: (competidores: Competidor[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!esFirebaseConfigurado() || !db) return () => {};

  return onSnapshot(
    collection(db, COLECCION_COMPETIDORES),
    (snapshot) => {
      const lista = snapshot.docs
        .map((d) => deserializarCompetidorFirestore(d.id, d.data()))
        .sort((a, b) =>
          `${a.apellidos} ${a.nombre}`.localeCompare(`${b.apellidos} ${b.nombre}`, 'es')
        );
      onData(lista);
    },
    (err) => {
      console.warn('Error al suscribirse a /competidores en Firestore:', err);
      if (onError) onError(err);
    }
  );
}

// ============================================================================
// 5. INSCRIPCIONES (/inscripciones/{inscripcionId})
// ============================================================================

const ESTADOS_INSCRIPCION_VALIDOS: EstadoInscripcion[] = [
  'PENDIENTE',
  'OBSERVADA',
  'APROBADA',
  'RECHAZADA',
];

function serializarInscripcionFirestore(insc: Inscripcion) {
  return {
    id: insc.id.trim().slice(0, 140),
    competidorId: insc.competidorId.trim().slice(0, 120),
    campeonatoId: insc.campeonatoId.trim().slice(0, 80),
    clubId: insc.clubId.trim().slice(0, 80),
    categoriaId: insc.categoriaId.trim().slice(0, 120),
    pesoDeclarado:
      typeof insc.pesoDeclarado === 'number' && Number.isFinite(insc.pesoDeclarado)
        ? Number(insc.pesoDeclarado.toFixed(2))
        : 0,
    estado: ESTADOS_INSCRIPCION_VALIDOS.includes(insc.estado) ? insc.estado : 'PENDIENTE',
    observaciones: insc.observaciones?.trim().slice(0, 300) || null,
    fechaRegistro: (insc.fechaRegistro || new Date().toISOString().split('T')[0])
      .trim()
      .slice(0, 20),
    actualizadoEn: new Date().toISOString(),
  };
}

function deserializarInscripcionFirestore(
  docId: string,
  data: Record<string, any>
): Inscripcion {
  const estadoRaw = typeof data.estado === 'string' ? data.estado : 'PENDIENTE';
  const estado: EstadoInscripcion = ESTADOS_INSCRIPCION_VALIDOS.includes(
    estadoRaw as EstadoInscripcion
  )
    ? (estadoRaw as EstadoInscripcion)
    : 'PENDIENTE';

  return {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    competidorId: typeof data.competidorId === 'string' ? data.competidorId : '',
    campeonatoId: typeof data.campeonatoId === 'string' ? data.campeonatoId : '',
    clubId: typeof data.clubId === 'string' ? data.clubId : '',
    categoriaId: typeof data.categoriaId === 'string' ? data.categoriaId : '',
    pesoDeclarado:
      typeof data.pesoDeclarado === 'number' && Number.isFinite(data.pesoDeclarado)
        ? data.pesoDeclarado
        : 0,
    estado,
    observaciones:
      typeof data.observaciones === 'string' && data.observaciones.trim()
        ? data.observaciones.trim()
        : undefined,
    fechaRegistro:
      typeof data.fechaRegistro === 'string' && data.fechaRegistro
        ? data.fechaRegistro
        : new Date().toISOString().split('T')[0],
  };
}

export function suscribirInscripcionesFirestore(
  onData: (inscripciones: Inscripcion[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!esFirebaseConfigurado() || !db) return () => {};

  return onSnapshot(
    collection(db, COLECCION_INSCRIPCIONES),
    (snapshot) => {
      const lista = snapshot.docs.map((d) => deserializarInscripcionFirestore(d.id, d.data()));
      onData(lista);
    },
    (err) => {
      console.warn('Error al suscribirse a /inscripciones en Firestore:', err);
      if (onError) onError(err);
    }
  );
}

export async function guardarInscripcionFirestore(inscripcion: Inscripcion): Promise<void> {
  if (!esFirebaseConfigurado() || !db) return;
  await setDoc(
    doc(db, COLECCION_INSCRIPCIONES, inscripcion.id),
    serializarInscripcionFirestore(inscripcion)
  );
}

/**
 * Guarda competidores e inscripciones en lotes atómicos de Firestore (hasta 400 ops por lote),
 * soportando tanto registro individual (Kyorugui, Poomsae o ambas) como carga masiva desde Excel.
 */
export async function guardarAtletasEInscripcionesFirestore(
  competidores: Competidor[],
  inscripciones: Inscripcion[]
): Promise<void> {
  if (!esFirebaseConfigurado() || !db) return;

  type OperacionBatch =
    | { tipo: 'competidor'; item: Competidor }
    | { tipo: 'inscripcion'; item: Inscripcion };

  const operaciones: OperacionBatch[] = [
    ...competidores.map((item) => ({ tipo: 'competidor' as const, item })),
    ...inscripciones.map((item) => ({ tipo: 'inscripcion' as const, item })),
  ];

  const TAMANO_LOTE = 400;
  for (let i = 0; i < operaciones.length; i += TAMANO_LOTE) {
    const chunk = operaciones.slice(i, i + TAMANO_LOTE);
    const batch = writeBatch(db);
    for (const op of chunk) {
      if (op.tipo === 'competidor') {
        batch.set(
          doc(db, COLECCION_COMPETIDORES, op.item.id),
          serializarCompetidorFirestore(op.item)
        );
      } else {
        batch.set(
          doc(db, COLECCION_INSCRIPCIONES, op.item.id),
          serializarInscripcionFirestore(op.item)
        );
      }
    }
    await batch.commit();
  }
}

export async function eliminarInscripcionYCompetidorFirestore(
  inscripcionId: string,
  eliminarCompetidorId?: string
): Promise<void> {
  if (!esFirebaseConfigurado() || !db) return;
  const batch = writeBatch(db);
  batch.delete(doc(db, COLECCION_INSCRIPCIONES, inscripcionId));
  if (eliminarCompetidorId) {
    batch.delete(doc(db, COLECCION_COMPETIDORES, eliminarCompetidorId));
  }
  await batch.commit();
}

export async function eliminarInscripcionesYCompetidoresFirestore(
  inscripcionIds: string[],
  competidorIds: string[]
): Promise<void> {
  if (!esFirebaseConfigurado() || !db) return;

  const operaciones: Array<{ coleccion: string; id: string }> = [
    ...inscripcionIds.map((id) => ({ coleccion: COLECCION_INSCRIPCIONES, id })),
    ...competidorIds.map((id) => ({ coleccion: COLECCION_COMPETIDORES, id })),
  ];

  const TAMANO_LOTE = 400;
  for (let i = 0; i < operaciones.length; i += TAMANO_LOTE) {
    const chunk = operaciones.slice(i, i + TAMANO_LOTE);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.delete(doc(db, op.coleccion, op.id));
    }
    await batch.commit();
  }
}

// ============================================================================
// 6. COMBATES Y RESULTADOS (/combates/{combateId}) — Aislados por campeonatoId
// ============================================================================

const ESTADOS_COMBATE_VALIDOS: EstadoCombate[] = [
  'PROGRAMADO',
  'LLAMADO',
  'EN_CURSO',
  'FINALIZADO',
  'SUSPENDIDO',
];

function serializarCombateFirestore(c: Combate) {
  return {
    id: c.id.trim().slice(0, 160),
    llaveId: c.llaveId.trim().slice(0, 160),
    campeonatoId: c.campeonatoId.trim().slice(0, 80),
    categoriaId: c.categoriaId.trim().slice(0, 120),
    areaId: Number.isFinite(c.areaId) ? Math.round(c.areaId) : 1,
    numeroCombate: Number.isFinite(c.numeroCombate) ? Math.round(c.numeroCombate) : 1,
    ronda: Number.isFinite(c.ronda) ? Math.round(c.ronda) : 1,
    posicionEnRonda: Number.isFinite(c.posicionEnRonda) ? Math.round(c.posicionEnRonda) : 0,
    competidorRojoId: c.competidorRojoId || null,
    nombreRojo: c.nombreRojo || null,
    clubRojoNombre: c.clubRojoNombre || null,
    competidorAzulId: c.competidorAzulId || null,
    nombreAzul: c.nombreAzul || null,
    clubAzulNombre: c.clubAzulNombre || null,
    puntajeRojo: Number.isFinite(c.puntajeRojo) ? Math.max(0, c.puntajeRojo) : 0,
    puntajeAzul: Number.isFinite(c.puntajeAzul) ? Math.max(0, c.puntajeAzul) : 0,
    rondasRojo: Number.isFinite(c.rondasRojo) ? Math.max(0, c.rondasRojo) : 0,
    rondasAzul: Number.isFinite(c.rondasAzul) ? Math.max(0, c.rondasAzul) : 0,
    ganadorId: c.ganadorId || null,
    colorGanador: c.colorGanador || null,
    tipoVictoria: c.tipoVictoria || null,
    estado: ESTADOS_COMBATE_VALIDOS.includes(c.estado) ? c.estado : 'PROGRAMADO',
    horaEstimada: (c.horaEstimada || '09:00').trim().slice(0, 20),
    horaInicioReal: c.horaInicioReal || null,
    horaFinReal: c.horaFinReal || null,
    siguienteCombateId: c.siguienteCombateId || null,
    actualizadoEn: new Date().toISOString(),
  };
}

function deserializarCombateFirestore(docId: string, data: Record<string, any>): Combate {
  const estadoRaw = typeof data.estado === 'string' ? data.estado : 'PROGRAMADO';
  const estado: EstadoCombate = ESTADOS_COMBATE_VALIDOS.includes(estadoRaw as EstadoCombate)
    ? (estadoRaw as EstadoCombate)
    : 'PROGRAMADO';

  return {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    llaveId: typeof data.llaveId === 'string' ? data.llaveId : '',
    campeonatoId: typeof data.campeonatoId === 'string' ? data.campeonatoId : '',
    categoriaId: typeof data.categoriaId === 'string' ? data.categoriaId : '',
    areaId: typeof data.areaId === 'number' ? data.areaId : 1,
    numeroCombate: typeof data.numeroCombate === 'number' ? data.numeroCombate : 1,
    ronda: typeof data.ronda === 'number' ? data.ronda : 1,
    posicionEnRonda: typeof data.posicionEnRonda === 'number' ? data.posicionEnRonda : 0,
    competidorRojoId: typeof data.competidorRojoId === 'string' ? data.competidorRojoId : undefined,
    nombreRojo: typeof data.nombreRojo === 'string' ? data.nombreRojo : undefined,
    clubRojoNombre: typeof data.clubRojoNombre === 'string' ? data.clubRojoNombre : undefined,
    competidorAzulId: typeof data.competidorAzulId === 'string' ? data.competidorAzulId : undefined,
    nombreAzul: typeof data.nombreAzul === 'string' ? data.nombreAzul : undefined,
    clubAzulNombre: typeof data.clubAzulNombre === 'string' ? data.clubAzulNombre : undefined,
    puntajeRojo: typeof data.puntajeRojo === 'number' ? data.puntajeRojo : 0,
    puntajeAzul: typeof data.puntajeAzul === 'number' ? data.puntajeAzul : 0,
    rondasRojo: typeof data.rondasRojo === 'number' ? data.rondasRojo : 0,
    rondasAzul: typeof data.rondasAzul === 'number' ? data.rondasAzul : 0,
    ganadorId: typeof data.ganadorId === 'string' ? data.ganadorId : undefined,
    colorGanador:
      data.colorGanador === 'ROJO' || data.colorGanador === 'AZUL'
        ? data.colorGanador
        : undefined,
    tipoVictoria: typeof data.tipoVictoria === 'string' ? (data.tipoVictoria as Combate['tipoVictoria']) : undefined,
    estado,
    horaEstimada: typeof data.horaEstimada === 'string' ? data.horaEstimada : '09:00',
    horaInicioReal: typeof data.horaInicioReal === 'string' ? data.horaInicioReal : undefined,
    horaFinReal: typeof data.horaFinReal === 'string' ? data.horaFinReal : undefined,
    siguienteCombateId:
      typeof data.siguienteCombateId === 'string' ? data.siguienteCombateId : undefined,
  };
}

export function suscribirCombatesFirestore(
  onData: (combates: Combate[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!esFirebaseConfigurado() || !db) return () => {};

  return onSnapshot(
    collection(db, COLECCION_COMBATES),
    (snapshot) => {
      const lista = snapshot.docs
        .map((d) => deserializarCombateFirestore(d.id, d.data()))
        .sort((a, b) => a.numeroCombate - b.numeroCombate);
      onData(lista);
    },
    (err) => {
      console.warn('Error al suscribirse a /combates en Firestore:', err);
      if (onError) onError(err);
    }
  );
}

export async function guardarCombatesFirestore(combates: Combate[]): Promise<void> {
  if (!esFirebaseConfigurado() || !db || combates.length === 0) return;
  const TAMANO_LOTE = 400;
  for (let i = 0; i < combates.length; i += TAMANO_LOTE) {
    const chunk = combates.slice(i, i + TAMANO_LOTE);
    const batch = writeBatch(db);
    for (const c of chunk) {
      batch.set(doc(db, COLECCION_COMBATES, c.id), serializarCombateFirestore(c));
    }
    await batch.commit();
  }
}

export async function reemplazarCombatesCategoriaFirestore(
  idsAEliminar: string[],
  combatesNuevos: Combate[]
): Promise<void> {
  if (!esFirebaseConfigurado() || !db) return;
  const batch = writeBatch(db);
  for (const id of idsAEliminar) {
    batch.delete(doc(db, COLECCION_COMBATES, id));
  }
  for (const c of combatesNuevos) {
    batch.set(doc(db, COLECCION_COMBATES, c.id), serializarCombateFirestore(c));
  }
  await batch.commit();
}

// ============================================================================
// 7. PESAJES OFICIALES (/pesajes/{pesajeId})
// ============================================================================

const ESTADOS_PESO_VALIDOS: EstadoPesoPesaje[] = ['CONFORME', 'FALTA_PESO', 'SOBRA_PESO'];

function serializarPesajeFirestore(p: AcreditacionPesaje) {
  const estadoPeso: EstadoPesoPesaje =
    p.estadoPeso && ESTADOS_PESO_VALIDOS.includes(p.estadoPeso)
      ? p.estadoPeso
      : p.pesajeAprobado
        ? 'CONFORME'
        : 'SOBRA_PESO';

  const historialIntentos = Array.isArray(p.historialIntentos)
    ? p.historialIntentos.map((intento, idx) => ({
        numero: Number.isFinite(intento.numero) ? Math.round(intento.numero) : idx + 1,
        pesoKg: Number.isFinite(intento.pesoKg) ? Number(intento.pesoKg.toFixed(2)) : 0,
        resultado: ESTADOS_PESO_VALIDOS.includes(intento.resultado)
          ? intento.resultado
          : 'CONFORME',
        diferenciaKg: Number.isFinite(intento.diferenciaKg)
          ? Number(intento.diferenciaKg.toFixed(2))
          : 0,
        fechaHora: (intento.fechaHora || '').trim().slice(0, 40),
        observaciones: intento.observaciones?.trim().slice(0, 200) || null,
      }))
    : [];

  return {
    id: (p.id || `PES_${p.inscripcionId}`).trim().slice(0, 160),
    inscripcionId: p.inscripcionId.trim().slice(0, 140),
    pesoOficialKg: Number.isFinite(p.pesoOficialKg) ? Number(p.pesoOficialKg.toFixed(2)) : 0,
    pesajeAprobado: Boolean(p.pesajeAprobado),
    carnetIdentidadVerificado: p.carnetIdentidadVerificado !== false,
    certificadoGradoVerificado: p.certificadoGradoVerificado !== false,
    cartaDeslindeFirmada: p.cartaDeslindeFirmada !== false,
    habilitado: Boolean(p.habilitado),
    observaciones: p.observaciones?.trim().slice(0, 300) || null,
    fechaPesaje: p.fechaPesaje?.trim().slice(0, 40) || null,
    intentosRealizados:
      typeof p.intentosRealizados === 'number' && Number.isFinite(p.intentosRealizados)
        ? Math.max(0, Math.round(p.intentosRealizados))
        : historialIntentos.length,
    historialIntentos,
    estadoPeso,
    diferenciaPesoKg:
      typeof p.diferenciaPesoKg === 'number' && Number.isFinite(p.diferenciaPesoKg)
        ? Number(p.diferenciaPesoKg.toFixed(2))
        : 0,
    descalificadoPorPesaje: Boolean(p.descalificadoPorPesaje),
    actualizadoEn: new Date().toISOString(),
  };
}

function deserializarPesajeFirestore(
  docId: string,
  data: Record<string, any>
): AcreditacionPesaje {
  const inscripcionId =
    typeof data.inscripcionId === 'string' && data.inscripcionId
      ? data.inscripcionId
      : docId.replace(/^PES_/, '');

  const estadoPesoRaw = typeof data.estadoPeso === 'string' ? data.estadoPeso : 'CONFORME';
  const estadoPeso: EstadoPesoPesaje = ESTADOS_PESO_VALIDOS.includes(
    estadoPesoRaw as EstadoPesoPesaje
  )
    ? (estadoPesoRaw as EstadoPesoPesaje)
    : data.pesajeAprobado
      ? 'CONFORME'
      : 'SOBRA_PESO';

  const historialIntentos: IntentoPesaje[] = Array.isArray(data.historialIntentos)
    ? data.historialIntentos.map((item: any, idx: number) => ({
        numero: typeof item?.numero === 'number' && Number.isFinite(item.numero) ? item.numero : idx + 1,
        pesoKg: typeof item?.pesoKg === 'number' && Number.isFinite(item.pesoKg) ? item.pesoKg : 0,
        resultado: ESTADOS_PESO_VALIDOS.includes(item?.resultado)
          ? (item.resultado as EstadoPesoPesaje)
          : 'CONFORME',
        diferenciaKg:
          typeof item?.diferenciaKg === 'number' && Number.isFinite(item.diferenciaKg)
            ? item.diferenciaKg
            : 0,
        fechaHora: typeof item?.fechaHora === 'string' ? item.fechaHora : '',
        observaciones:
          typeof item?.observaciones === 'string' && item.observaciones.trim()
            ? item.observaciones.trim()
            : undefined,
      }))
    : [];

  return {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    inscripcionId,
    pesoOficialKg:
      typeof data.pesoOficialKg === 'number' && Number.isFinite(data.pesoOficialKg)
        ? data.pesoOficialKg
        : 0,
    pesajeAprobado: Boolean(data.pesajeAprobado),
    carnetIdentidadVerificado: data.carnetIdentidadVerificado !== false,
    certificadoGradoVerificado: data.certificadoGradoVerificado !== false,
    cartaDeslindeFirmada: data.cartaDeslindeFirmada !== false,
    habilitado: Boolean(data.habilitado),
    observaciones:
      typeof data.observaciones === 'string' && data.observaciones.trim()
        ? data.observaciones.trim()
        : undefined,
    fechaPesaje:
      typeof data.fechaPesaje === 'string' && data.fechaPesaje.trim()
        ? data.fechaPesaje.trim()
        : undefined,
    intentosRealizados:
      typeof data.intentosRealizados === 'number' && Number.isFinite(data.intentosRealizados)
        ? data.intentosRealizados
        : historialIntentos.length,
    historialIntentos,
    estadoPeso,
    diferenciaPesoKg:
      typeof data.diferenciaPesoKg === 'number' && Number.isFinite(data.diferenciaPesoKg)
        ? data.diferenciaPesoKg
        : 0,
    descalificadoPorPesaje: Boolean(data.descalificadoPorPesaje),
  };
}

export function suscribirPesajesFirestore(
  onData: (pesajesMap: Record<string, AcreditacionPesaje>) => void,
  onError?: (err: Error) => void
): () => void {
  if (!esFirebaseConfigurado() || !db) return () => {};

  return onSnapshot(
    collection(db, COLECCION_PESAJES),
    (snapshot) => {
      const mapa: Record<string, AcreditacionPesaje> = {};
      snapshot.docs.forEach((d) => {
        const p = deserializarPesajeFirestore(d.id, d.data());
        if (p.inscripcionId) {
          mapa[p.inscripcionId] = p;
        }
      });
      onData(mapa);
    },
    (err) => {
      console.warn('Error al suscribirse a /pesajes en Firestore:', err);
      if (onError) onError(err);
    }
  );
}

export async function guardarPesajeFirestore(pesaje: AcreditacionPesaje): Promise<void> {
  if (!esFirebaseConfigurado() || !db) return;
  const docId = (pesaje.id || `PES_${pesaje.inscripcionId}`).trim().slice(0, 160);
  await setDoc(doc(db, COLECCION_PESAJES, docId), serializarPesajeFirestore({ ...pesaje, id: docId }));
}

export async function eliminarPesajeFirestore(inscripcionId: string): Promise<void> {
  if (!esFirebaseConfigurado() || !db) return;
  const docId = `PES_${inscripcionId}`.trim().slice(0, 160);
  await deleteDoc(doc(db, COLECCION_PESAJES, docId));
}

export async function migrarPesajesAFirestore(
  pesajes: AcreditacionPesaje[]
): Promise<number> {
  if (!esFirebaseConfigurado() || !db || pesajes.length === 0) return 0;
  const TAMANO_LOTE = 400;
  for (let i = 0; i < pesajes.length; i += TAMANO_LOTE) {
    const chunk = pesajes.slice(i, i + TAMANO_LOTE);
    const batch = writeBatch(db);
    for (const p of chunk) {
      const docId = (p.id || `PES_${p.inscripcionId}`).trim().slice(0, 160);
      batch.set(doc(db, COLECCION_PESAJES, docId), serializarPesajeFirestore({ ...p, id: docId }));
    }
    await batch.commit();
  }
  return pesajes.length;
}
