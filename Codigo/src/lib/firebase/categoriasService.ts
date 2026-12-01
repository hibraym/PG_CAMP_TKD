// Servicio Cloud Firestore para Configuración de Categorías Reglamentarias WT / ADTKDLP
// Colección en Firestore: /categorias/{categoriaId}

import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  getDocs,
} from 'firebase/firestore';
import { db, esFirebaseConfigurado } from './config';
import {
  CategoriaCompetencia,
  Genero,
  RangoEdad,
  CategoriaGrado,
} from '@/types';
import { obtenerDivisionesPeso } from '@/core/rules/classificationEngine';
import { CATEGORIAS_INICIALES } from '@/lib/mockData';

const COLECCION_CATEGORIAS = 'categorias';

/**
 * Normaliza un objeto CategoriaCompetencia para cumplir estrictamente el esquema de firestore.rules
 * (sin valores undefined que rechaza Cloud Firestore).
 */
function serializarCategoria(cat: CategoriaCompetencia) {
  return {
    id: cat.id,
    campeonatoId: cat.campeonatoId,
    modalidad: cat.modalidad,
    genero: cat.genero,
    rangoEdad: cat.rangoEdad,
    categoriaGrado: cat.categoriaGrado,
    nombreDivisionPeso: cat.nombreDivisionPeso ?? 'LIBRE',
    pesoMinKg: cat.pesoMinKg !== undefined && !Number.isNaN(cat.pesoMinKg) ? cat.pesoMinKg : null,
    pesoMaxKg: cat.pesoMaxKg !== undefined && !Number.isNaN(cat.pesoMaxKg) ? cat.pesoMaxKg : null,
    descripcion: cat.descripcion.trim(),
    activa: cat.activa !== false,
    actualizadoEn: new Date().toISOString(),
  };
}

/**
 * Convierte un documento de Cloud Firestore a CategoriaCompetencia
 */
function deserializarCategoria(docId: string, data: Record<string, any>): CategoriaCompetencia {
  return {
    id: data.id || docId,
    campeonatoId: data.campeonatoId || 'CAMP_LPZ_2026_01',
    modalidad: data.modalidad,
    genero: data.genero,
    rangoEdad: data.rangoEdad,
    categoriaGrado: data.categoriaGrado,
    nombreDivisionPeso: data.nombreDivisionPeso || undefined,
    pesoMinKg: typeof data.pesoMinKg === 'number' ? data.pesoMinKg : undefined,
    pesoMaxKg: typeof data.pesoMaxKg === 'number' ? data.pesoMaxKg : undefined,
    descripcion: data.descripcion || docId,
    activa: data.activa !== false,
    actualizadoEn: data.actualizadoEn,
  };
}

/**
 * Construye el catálogo oficial completo de categorías WT / ADTKDLP (Kyorugui + Poomsae)
 * a partir del motor de reglas para migración directa a Cloud Firestore.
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

  // 1. Incluir categorías base del campeonato actual
  for (const base of CATEGORIAS_INICIALES) {
    agregarSiNuevo({ ...base, campeonatoId, activa: true });
  }

  // 2. Generar divisiones oficiales WT de Kyorugui para Infantil, Cadete, Juvenil y Mayor
  const combinaciones: { rango: RangoEdad; genero: Genero; grado: CategoriaGrado; etiquetaEdad: string }[] = [
    { rango: 'INFANTIL', genero: 'MASCULINO', grado: 'INICIAL', etiquetaEdad: 'Infantil Masculino' },
    { rango: 'INFANTIL', genero: 'FEMENINO', grado: 'INICIAL', etiquetaEdad: 'Infantil Femenino' },
    { rango: 'CADETE', genero: 'MASCULINO', grado: 'INTERMEDIO', etiquetaEdad: 'Cadete Masculino' },
    { rango: 'CADETE', genero: 'FEMENINO', grado: 'INTERMEDIO', etiquetaEdad: 'Cadete Femenino' },
    { rango: 'JUVENIL', genero: 'MASCULINO', grado: 'INTERMEDIO', etiquetaEdad: 'Juvenil Masculino' },
    { rango: 'JUVENIL', genero: 'FEMENINO', grado: 'INTERMEDIO', etiquetaEdad: 'Juvenil Femenino' },
    { rango: 'MAYOR', genero: 'MASCULINO', grado: 'AVANZADO', etiquetaEdad: 'Mayor Masculino' },
    { rango: 'MAYOR', genero: 'FEMENINO', grado: 'AVANZADO', etiquetaEdad: 'Mayor Femenino' },
  ];

  for (const combo of combinaciones) {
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

  // 3. Categorías oficiales de Poomsae
  const poomsaeRangos: { rango: RangoEdad; texto: string; grado: CategoriaGrado }[] = [
    { rango: 'INFANTIL', texto: 'Infantil', grado: 'INICIAL' },
    { rango: 'CADETE', texto: 'Cadete', grado: 'INTERMEDIO' },
    { rango: 'JUVENIL', texto: 'Juvenil', grado: 'INTERMEDIO' },
    { rango: 'MAYOR', texto: 'Mayor', grado: 'AVANZADO' },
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

/**
 * Escucha en tiempo real todos los documentos de /categorias en Cloud Firestore
 */
export function suscribirCategoriasFirestore(
  onData: (categorias: CategoriaCompetencia[]) => void,
  onError?: (error: Error) => void
): () => void {
  if (!esFirebaseConfigurado() || !db) {
    return () => {};
  }

  const colRef = collection(db, COLECCION_CATEGORIAS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const lista = snapshot.docs
        .map((d) => deserializarCategoria(d.id, d.data()))
        .sort((a, b) => a.descripcion.localeCompare(b.descripcion));
      onData(lista);
    },
    (err) => {
      console.warn('Error al suscribirse a /categorias en Firestore:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Crea o sobrescribe una categoría en /categorias/{id}
 */
export async function guardarCategoriaFirestore(categoria: CategoriaCompetencia): Promise<void> {
  if (!esFirebaseConfigurado() || !db) {
    throw new Error('Firebase no está configurado.');
  }
  const ref = doc(db, COLECCION_CATEGORIAS, categoria.id);
  await setDoc(ref, serializarCategoria(categoria));
}

/**
 * Actualiza una categoría existente en /categorias/{id}
 */
export async function actualizarCategoriaFirestore(categoria: CategoriaCompetencia): Promise<void> {
  if (!esFirebaseConfigurado() || !db) {
    throw new Error('Firebase no está configurado.');
  }
  const ref = doc(db, COLECCION_CATEGORIAS, categoria.id);
  await updateDoc(ref, serializarCategoria(categoria));
}

/**
 * Elimina una categoría de /categorias/{id}
 */
export async function eliminarCategoriaFirestore(categoriaId: string): Promise<void> {
  if (!esFirebaseConfigurado() || !db) {
    throw new Error('Firebase no está configurado.');
  }
  const ref = doc(db, COLECCION_CATEGORIAS, categoriaId);
  await deleteDoc(ref);
}

/**
 * Migra en lote (WriteBatch) una lista de categorías a Cloud Firestore
 */
export async function migrarCategoriasAFirestore(
  categorias: CategoriaCompetencia[]
): Promise<{ totalMigradas: number }> {
  if (!esFirebaseConfigurado() || !db) {
    throw new Error('Firebase no está configurado.');
  }

  // Firestore permite hasta 500 operaciones por batch
  const TAMANO_LOTE = 400;
  let totalMigradas = 0;

  for (let i = 0; i < categorias.length; i += TAMANO_LOTE) {
    const segmento = categorias.slice(i, i + TAMANO_LOTE);
    const batch = writeBatch(db);
    for (const cat of segmento) {
      const ref = doc(db, COLECCION_CATEGORIAS, cat.id);
      batch.set(ref, serializarCategoria(cat));
    }
    await batch.commit();
    totalMigradas += segmento.length;
  }

  return { totalMigradas };
}

/**
 * Verifica si la colección /categorias ya tiene documentos en Firestore
 */
export async function contarCategoriasFirestore(): Promise<number> {
  if (!esFirebaseConfigurado() || !db) return 0;
  const snap = await getDocs(collection(db, COLECCION_CATEGORIAS));
  return snap.size;
}
