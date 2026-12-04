'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  Campeonato, 
  Club, 
  Competidor, 
  Combate, 
  Inscripcion, 
  EstadoInscripcion,
  AcreditacionPesaje, 
  IntentoPesaje,
  ResultadoPesaje,
  InspeccionEquipo, 
  RankingClub, 
  Usuario,
  RolUsuario,
  AsociacionMunicipal,
  CategoriaCompetencia,
  Modalidad,
  Genero,
  RangoEdad,
  CategoriaGrado,
  DivisionPesoNombre,
  FaseCampeonato,
  ConfiguracionAsignaciones
} from '@/types';
import { 
  CAMPEONATO_ACTUAL, 
  CLUBES_INICIALES, 
  ATLETAS_INICIALES,
  ASOCIACIONES_INICIALES,
  CATEGORIAS_INICIALES,
  obtenerFechaActualIso,
} from '@/lib/mockData';
import {
  evaluarHabilitacionInscripciones,
  evaluarPermisoEdicionCongresillo,
} from '@/lib/inscripcionValidation';
import {
  clasificarCompetidor,
  estimarFechaNacimientoPorEdad,
  obtenerRangoPesoInicial,
  evaluarPesoEnRangoInicial,
} from '@/core/rules/classificationEngine';
import { 
  generarLlaveEliminacionDirecta 
} from '@/core/brackets/bracketGenerator';
import { calcularRankingClubes } from '@/core/ranking/rankingCalculator';
import { auth, esFirebaseConfigurado } from '@/lib/firebase/config';
import {
  suscribirCategoriasFirestore,
  guardarCategoriaFirestore,
  actualizarCategoriaFirestore,
  eliminarCategoriaFirestore,
  migrarCategoriasAFirestore,
  construirCatalogoOficialWT,
} from '@/lib/firebase/categoriasService';
import {
  suscribirCampeonatosFirestore,
  suscribirCampeonatoActivoFirestore,
  guardarCampeonatoFirestore,
  guardarCampeonatoActivoFirestore,
  migrarCampeonatosAFirestore,
  construirLineaTiempo,
} from '@/lib/firebase/campeonatosService';
import { 
  USUARIOS_DEMO, 
  ModuloSistema, 
  verificarPermisoModulo,
  autenticarConGoogleFirebase,
  iniciarSesionConEmailYPasswordFirebase,
  registrarUsuarioFirebase,
  recuperarContrasenaFirebase,
  escucharEstadoAuth,
  cerrarSesionFirebase,
  resolverActorPorEmail,
  traducirErrorFirebase
} from '@/lib/firebase/authService';

export interface DatosInscripcionCompetidor {
  nombre: string;
  primerNombre?: string;
  segundoNombre?: string;
  apellidos: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string;
  ci?: string;
  email?: string;
  fechaNacimiento?: string;
  edad?: number;
  genero: 'MASCULINO' | 'FEMENINO';
  gradoCinturon: string;
  pesoDeclaradoKg: number;
  clubId: string;
  modalidad?: Modalidad;
}

export interface DatosEdicionInscripcion {
  nombre: string;
  primerNombre?: string;
  segundoNombre?: string;
  apellidos: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string;
  ci?: string;
  email?: string;
  fechaNacimiento: string;
  genero: Genero;
  gradoCinturon: string;
  pesoDeclaradoKg: number;
  clubId: string;
  estado?: EstadoInscripcion;
  observaciones?: string;
}

interface ChampionshipContextType {
  campeonato: Campeonato;
  campeonatos: Campeonato[];
  usuarioActual: Usuario;
  sesionIniciada: boolean;
  cargandoAuth: boolean;
  firebaseConfigurado: boolean;
  firebaseAuthActivo: boolean;
  firebaseAuthEmail: string | null;
  errorSyncCampeonatos: string | null;
  iniciarSesionEmailPassword: (email: string, password: string) => Promise<{ exito: boolean; mensaje?: string }>;
  registrarNuevoUsuario: (email: string, password: string, nombre: string, rol: RolUsuario, clubId?: string) => Promise<{ exito: boolean; mensaje?: string }>;
  recuperarContrasena: (email: string) => Promise<{ exito: boolean; mensaje?: string }>;
  iniciarSesionConGoogle: (rol?: RolUsuario) => Promise<{ exito: boolean; mensaje?: string }>;
  iniciarSesionConUsuario: (usuarioId: string) => void;
  iniciarSesionConEmail: (email: string) => void;
  cerrarSesion: () => Promise<void>;
  puedeVerModulo: (modulo: ModuloSistema) => boolean;
  vistaActiva: string;
  setVistaActiva: (vista: string) => void;
  
  municipios: AsociacionMunicipal[];
  categorias: CategoriaCompetencia[];
  categoriasSincronizadasFirestore: boolean;
  cantidadCategoriasEnFirestore: number;
  campeonatosSincronizadosFirestore: boolean;
  cantidadCampeonatosEnFirestore: number;
  clubes: Club[];
  usuarios: Usuario[];
  competidores: Competidor[];
  inscripciones: Inscripcion[];
  pesajes: Record<string, AcreditacionPesaje>;
  inspecciones: Record<string, InspeccionEquipo>;
  combates: Combate[];
  
  // Acciones exclusivas del Administrador (Presidente ADTKDLP)
  actualizarCampeonato: (datos: Partial<Campeonato>) => Promise<{ exito: boolean; mensaje: string; guardadoEnFirestore?: boolean }>;
  agregarCampeonato: (datos: Omit<Campeonato, 'id'>) => Promise<{ exito: boolean; mensaje: string; guardadoEnFirestore?: boolean }>;
  seleccionarCampeonato: (campeonatoId: string) => Promise<void>;
  migrarCampeonatosFirestore: () => Promise<{ exito: boolean; mensaje: string }>;
  cambiarFaseCampeonato: (nuevaFase: FaseCampeonato) => Promise<{ exito: boolean; mensaje: string }>;
  actualizarAsignacionesAreas: (config: ConfiguracionAsignaciones) => Promise<{ exito: boolean; mensaje: string }>;
  corregirPesoInscripcion: (inscripcionId: string, nuevoPesoKg: number) => { exito: boolean; mensaje: string };
  editarInscripcionAtleta: (inscripcionId: string, datos: DatosEdicionInscripcion) => { exito: boolean; mensaje: string };
  eliminarInscripcionAtleta: (inscripcionId: string) => { exito: boolean; mensaje: string };

  agregarMunicipio: (datos: { nombre: string; municipio: string }) => { exito: boolean; mensaje: string };
  editarMunicipio: (municipioId: string, datos: { nombre: string; municipio: string }) => { exito: boolean; mensaje: string };
  eliminarMunicipio: (municipioId: string) => { exito: boolean; mensaje: string };

  agregarCategoria: (datos: {
    modalidad: Modalidad;
    genero: Genero;
    rangoEdad: RangoEdad;
    categoriaGrado: CategoriaGrado;
    nombreDivisionPeso?: DivisionPesoNombre;
    pesoMinKg?: number;
    pesoMaxKg?: number;
    descripcion: string;
  }) => Promise<{ exito: boolean; mensaje: string }>;
  actualizarCategoria: (categoria: CategoriaCompetencia) => Promise<{ exito: boolean; mensaje: string }>;
  eliminarCategoria: (categoriaId: string) => Promise<{ exito: boolean; mensaje: string }>;
  migrarCatalogoCategoriasFirestore: (incluirCatalogoCompletoWT?: boolean) => Promise<{ exito: boolean; mensaje: string }>;

  agregarClub: (datos: {
    nombre: string;
    municipioId: string;
    entrenadorNombre: string;
    email: string;
    telefonoContacto: string;
  }) => { exito: boolean; mensaje: string };
  editarClub: (
    clubId: string,
    datos: {
      nombre: string;
      municipioId: string;
      entrenadorNombre: string;
      email: string;
      telefonoContacto: string;
    }
  ) => { exito: boolean; mensaje: string };
  eliminarClub: (clubId: string) => { exito: boolean; mensaje: string };
  toggleEstadoClub: (clubId: string) => { exito: boolean; mensaje: string };

  registrarUsuarioDesdeAdmin: (datos: {
    nombre: string;
    email: string;
    rol: RolUsuario;
    clubId?: string;
    password?: string;
  }) => Promise<{ exito: boolean; mensaje: string }>;

  editarUsuario: (
    usuarioId: string,
    datos: {
      nombreVisible: string;
      correo: string;
      rol: RolUsuario;
      clubId?: string;
    }
  ) => { exito: boolean; mensaje: string };
  eliminarUsuario: (usuarioId: string) => { exito: boolean; mensaje: string };

  actualizarRolUsuario: (
    usuarioId: string,
    nuevoRol: RolUsuario,
    clubId?: string
  ) => Promise<{ exito: boolean; mensaje: string }>;
  toggleEstadoUsuario: (usuarioId: string) => { exito: boolean; mensaje: string };
  
  // Acciones protegidas por rol
  agregarCompetidorEInscribir: (datos: DatosInscripcionCompetidor) => { exito: boolean; mensaje: string };

  agregarCompetidoresMasivo: (lista: DatosInscripcionCompetidor[]) => {
    exito: boolean;
    registrados: number;
    omitidos: number;
    errores: string[];
    mensaje: string;
  };

  generarLlavesParaCategoria: (
    categoriaId: string,
    areaTatami: number,
    horaInicio?: string,
    duracionEstimadaMinutos?: number
  ) => boolean;
  
  registrarPesaje: (inscripcionId: string, pesoOficialKg: number, observaciones?: string) => ResultadoPesaje;
  reiniciarIntentosPesaje: (inscripcionId: string) => { exito: boolean; mensaje: string };
  
  registrarInspeccion: (combateId: string, inscripcionId: string, equipo: {
    casco: boolean;
    peto: boolean;
    bucal: boolean;
    guantes: boolean;
    espinilleras: boolean;
    empeineras: boolean;
  }) => boolean;

  actualizarPuntosCombate: (combateId: string, puntosRojo: number, puntosAzul: number) => void;
  
  cambiarEstadoCombate: (combateId: string, nuevoEstado: Combate['estado']) => void;

  declararGanadorCombate: (
    combateId: string, 
    colorGanador: 'ROJO' | 'AZUL', 
    tipoVictoria: Combate['tipoVictoria']
  ) => void;

  rankingClubes: RankingClub[];
}

const ChampionshipContext = createContext<ChampionshipContextType | undefined>(undefined);

export function ChampionshipProvider({ children }: { children: ReactNode }) {
  const [campeonatos, setCampeonatos] = useState<Campeonato[]>([CAMPEONATO_ACTUAL]);
  const [campeonatoActivoId, setCampeonatoActivoId] = useState<string>(CAMPEONATO_ACTUAL.id);
  const campeonato = campeonatos.find(c => c.id === campeonatoActivoId) || campeonatos[0];

  // Sincronizar las fechas por defecto del campeonato inicial con la fecha local del cliente
  useEffect(() => {
    const hoy = obtenerFechaActualIso();
    setCampeonatos((prev) =>
      prev.map((c) =>
        c.id === CAMPEONATO_ACTUAL.id &&
        c.fecha === CAMPEONATO_ACTUAL.fecha &&
        c.fechaInicioInscripcion === CAMPEONATO_ACTUAL.fechaInicioInscripcion
          ? {
              ...c,
              fecha: hoy,
              fechaFinEvento: hoy,
              fechaConvocatoria: hoy,
              fechaInicioInscripcion: hoy,
              fechaFinInscripcion: hoy,
              fechaCongresillo: hoy,
              fechaPesaje: hoy,
            }
          : c
      )
    );
  }, []);
  
  // Estado de sesión y usuario actual
  const [sesionIniciada, setSesionIniciada] = useState<boolean>(false);
  const [usuarioActual, setUsuarioActual] = useState<Usuario>(USUARIOS_DEMO[0]);
  const [cargandoAuth, setCargandoAuth] = useState<boolean>(false);
  const [vistaActiva, setVistaActiva] = useState<string>('reportes');
  const [firebaseAuthUid, setFirebaseAuthUid] = useState<string | null>(null);
  const [firebaseAuthEmail, setFirebaseAuthEmail] = useState<string | null>(null);
  const [errorSyncCampeonatos, setErrorSyncCampeonatos] = useState<string | null>(null);
  const firebaseConfigurado = esFirebaseConfigurado();
  const firebaseAuthActivo = Boolean(firebaseConfigurado && firebaseAuthUid);
  
  const [municipios, setMunicipios] = useState<AsociacionMunicipal[]>(ASOCIACIONES_INICIALES);
  const [categorias, setCategorias] = useState<CategoriaCompetencia[]>(CATEGORIAS_INICIALES);
  const [categoriasSincronizadasFirestore, setCategoriasSincronizadasFirestore] = useState<boolean>(false);
  const [cantidadCategoriasEnFirestore, setCantidadCategoriasEnFirestore] = useState<number>(0);
  const [campeonatosSincronizadosFirestore, setCampeonatosSincronizadosFirestore] = useState<boolean>(false);
  const [cantidadCampeonatosEnFirestore, setCantidadCampeonatosEnFirestore] = useState<number>(0);
  const [clubes, setClubes] = useState<Club[]>(CLUBES_INICIALES);
  const [usuarios, setUsuarios] = useState<Usuario[]>(USUARIOS_DEMO);
  const [competidores, setCompetidores] = useState<Competidor[]>(ATLETAS_INICIALES);
  const [inscripciones, setInscripciones] = useState<Inscripcion[]>([]);
  const [pesajes, setPesajes] = useState<Record<string, AcreditacionPesaje>>({});
  const [inspecciones, setInspecciones] = useState<Record<string, InspeccionEquipo>>({});
  const [combates, setCombates] = useState<Combate[]>([]);

  // Escuchar estado de sesión en tiempo real de Firebase Auth (persistencia)
  useEffect(() => {
    let activo = true;
    const fallbackTimer = setTimeout(() => {
      if (activo) setCargandoAuth(false);
    }, 1200);

    const desuscribir = escucharEstadoAuth(clubes, competidores, (usuario) => {
      if (!activo) return;
      clearTimeout(fallbackTimer);
      if (usuario) {
        setUsuarioActual(usuario);
        setSesionIniciada(true);
        setFirebaseAuthUid(auth?.currentUser?.uid || usuario.id);
        setFirebaseAuthEmail(auth?.currentUser?.email || usuario.correo || null);
      } else {
        setFirebaseAuthUid(null);
        setFirebaseAuthEmail(null);
      }
      setCargandoAuth(false);
    });

    return () => {
      activo = false;
      clearTimeout(fallbackTimer);
      desuscribir();
    };
  }, [clubes, competidores]);

  // Suscripción en tiempo real a /categorias en Cloud Firestore cuando hay usuario autenticado en Firebase Auth
  useEffect(() => {
    if (!sesionIniciada || !firebaseConfigurado || !firebaseAuthUid || !auth?.currentUser) {
      setCategoriasSincronizadasFirestore(false);
      return;
    }

    const desuscribirCategorias = suscribirCategoriasFirestore(
      (listaFirestore) => {
        setCategoriasSincronizadasFirestore(true);
        setCantidadCategoriasEnFirestore(listaFirestore.length);
        if (listaFirestore.length > 0) {
          setCategorias(listaFirestore);
        }
      },
      () => {
        setCategoriasSincronizadasFirestore(false);
      }
    );

    return () => desuscribirCategorias();
  }, [sesionIniciada, firebaseConfigurado, firebaseAuthUid, usuarioActual.id]);

  // Suscripción en tiempo real a /campeonatos y /configuracion/campeonato_activo en Cloud Firestore
  useEffect(() => {
    if (!sesionIniciada || !firebaseConfigurado || !firebaseAuthUid || !auth?.currentUser) {
      setCampeonatosSincronizadosFirestore(false);
      setErrorSyncCampeonatos(null);
      return;
    }

    const desuscribirCampeonatos = suscribirCampeonatosFirestore(
      (listaFirestore) => {
        setCampeonatosSincronizadosFirestore(true);
        setErrorSyncCampeonatos(null);
        setCantidadCampeonatosEnFirestore(listaFirestore.length);
        if (listaFirestore.length > 0) {
          setCampeonatos(listaFirestore);
          setCampeonatoActivoId((actualId) =>
            listaFirestore.some((c) => c.id === actualId) ? actualId : listaFirestore[0].id
          );
        }
      },
      (err) => {
        setCampeonatosSincronizadosFirestore(false);
        setErrorSyncCampeonatos(err?.message || 'Error al sincronizar /campeonatos en Firestore');
      }
    );

    const desuscribirActivo = suscribirCampeonatoActivoFirestore((activoId) => {
      if (activoId) {
        setCampeonatoActivoId(activoId);
      }
    });

    return () => {
      desuscribirCampeonatos();
      desuscribirActivo();
    };
  }, [sesionIniciada, firebaseConfigurado, firebaseAuthUid, usuarioActual.id]);

  // Iniciar sesión con Correo y Contraseña en Firebase Authentication
  const iniciarSesionEmailPassword = async (email: string, password: string) => {
    try {
      const usuario = await iniciarSesionConEmailYPasswordFirebase(email, password, clubes, competidores);
      setUsuarioActual(usuario);
      setSesionIniciada(true);
      setFirebaseAuthUid(auth?.currentUser?.uid || usuario.id);
      setFirebaseAuthEmail(auth?.currentUser?.email || usuario.correo || null);
      return { exito: true };
    } catch (error: any) {
      const mensaje = traducirErrorFirebase(error?.code || '');
      return { exito: false, mensaje };
    }
  };

  // Registro de nuevo usuario en Firebase Authentication y Firestore
  const registrarNuevoUsuario = async (
    email: string, 
    password: string, 
    nombre: string, 
    rol: RolUsuario, 
    clubId?: string
  ) => {
    try {
      const club = clubes.find(c => c.id === clubId);
      const usuario = await registrarUsuarioFirebase(
        email, 
        password, 
        nombre, 
        rol, 
        clubId, 
        club?.nombre, 
        clubes, 
        competidores
      );
      setUsuarioActual(usuario);
      setSesionIniciada(true);
      setFirebaseAuthUid(auth?.currentUser?.uid || usuario.id);
      setFirebaseAuthEmail(auth?.currentUser?.email || usuario.correo || null);
      return { exito: true };
    } catch (error: any) {
      const mensaje = traducirErrorFirebase(error?.code || '');
      return { exito: false, mensaje };
    }
  };

  // Restablecer contraseña con Firebase
  const recuperarContrasena = async (email: string) => {
    try {
      await recuperarContrasenaFirebase(email);
      return { exito: true, mensaje: 'Se ha enviado un enlace de recuperación a tu correo electrónico.' };
    } catch (error: any) {
      return { exito: false, mensaje: traducirErrorFirebase(error?.code || '') };
    }
  };

  // Iniciar sesión con Google de Firebase resolviendo el rol por email o perfil
  const iniciarSesionConGoogle = async (rol?: RolUsuario) => {
    try {
      const usuarioGoogle = await autenticarConGoogleFirebase(clubes, competidores, rol);
      setUsuarioActual(usuarioGoogle);
      setSesionIniciada(true);
      setFirebaseAuthUid(auth?.currentUser?.uid || null);
      setFirebaseAuthEmail(auth?.currentUser?.email || usuarioGoogle.correo || null);
      return { exito: true };
    } catch (error: any) {
      return { exito: false, mensaje: traducirErrorFirebase(error?.code || '') };
    }
  };

  // Iniciar sesión rápida resolviendo rol automáticamente a través del campo email (Modo Demo)
  const iniciarSesionConEmail = (email: string) => {
    const usuarioResuelto = resolverActorPorEmail(email, clubes, competidores);
    setUsuarioActual(usuarioResuelto);
    setSesionIniciada(true);
  };

  // Iniciar sesión con un usuario o rol preconfigurado (Modo Evaluación)
  const iniciarSesionConUsuario = (usuarioId: string) => {
    const usuarioEncontrado = USUARIOS_DEMO.find(u => u.id === usuarioId);
    if (usuarioEncontrado) {
      setUsuarioActual(usuarioEncontrado);
      setSesionIniciada(true);
    }
  };

  const cerrarSesion = async () => {
    await cerrarSesionFirebase();
    setFirebaseAuthUid(null);
    setFirebaseAuthEmail(null);
    setErrorSyncCampeonatos(null);
    setUsuarioActual(USUARIOS_DEMO[4]);
    setSesionIniciada(false);
  };

  const puedeVerModulo = (modulo: ModuloSistema): boolean => {
    return verificarPermisoModulo(usuarioActual.rol, modulo);
  };

  // Gestión de Campeonatos y Línea de Tiempo (Exclusivo Administrador / Presidente) — Persistido en Cloud Firestore
  const actualizarCampeonato = async (datos: Partial<Campeonato>) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede modificar el campeonato.' };
    }
    const fasePorEstado: Record<Campeonato['estado'], FaseCampeonato> = {
      CONVOCATORIA: 1,
      INSCRIPCIONES_ABIERTAS: 2,
      CONGRESILLO: 3,
      PESAJE: 5,
      EN_CURSO: 7,
      FINALIZADO: 8,
    };
    const datosNormalizados: Partial<Campeonato> = {
      ...datos,
      ...(datos.intentosPesajeMax !== undefined
        ? { intentosPesajeMax: Math.max(1, Math.min(10, Math.round(Number(datos.intentosPesajeMax) || 1))) }
        : {}),
    };

    const estadoCambio = datosNormalizados.estado !== undefined && datosNormalizados.estado !== campeonato.estado;
    const ahoraIso = new Date().toISOString();
    const campeonatoActualizado: Campeonato = {
      ...campeonato,
      ...datosNormalizados,
      ...(estadoCambio && datosNormalizados.estado && datosNormalizados.faseActual === undefined
        ? { faseActual: fasePorEstado[datosNormalizados.estado] }
        : {}),
      actualizadoEn: ahoraIso,
    };
    campeonatoActualizado.lineaTiempo = construirLineaTiempo(campeonatoActualizado, ahoraIso);

    if (firebaseConfigurado && auth?.currentUser) {
      try {
        const guardado = await guardarCampeonatoFirestore(campeonatoActualizado);
        await guardarCampeonatoActivoFirestore(guardado.id, auth.currentUser.uid);
        setCampeonatos(prev => prev.map(c => (c.id === guardado.id ? guardado : c)));
        setErrorSyncCampeonatos(null);
        return {
          exito: true,
          guardadoEnFirestore: true,
          mensaje: `¡Actualizado correctamente! Fechas, configuración y línea de tiempo guardadas en Cloud Firestore (${guardado.nombre}).`,
        };
      } catch (err: any) {
        console.error('Error guardando campeonato en Firestore:', err);
        const detalle = err?.code ? `[${err.code}] ${err.message}` : (err?.message || 'Permiso denegado');
        setErrorSyncCampeonatos(detalle);
        return {
          exito: false,
          guardadoEnFirestore: false,
          mensaje: `No se pudo actualizar en Firestore (${auth.currentUser.email || auth.currentUser.uid}): ${detalle}`,
        };
      }
    }

    setCampeonatos(prev => prev.map(c => (c.id === campeonatoActualizado.id ? campeonatoActualizado : c)));
    return {
      exito: true,
      guardadoEnFirestore: false,
      mensaje: 'Guardado SOLO en modo local (no en Firestore) porque ingresaste sin sesión de Firebase Auth. Cierra sesión e ingresa por "Ingreso Oficial" con tu cuenta Administrador para guardar en Firestore.',
    };
  };

  const agregarCampeonato = async (datos: Omit<Campeonato, 'id'>) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, guardadoEnFirestore: false, mensaje: 'Acceso Denegado: Solo el Administrador puede crear campeonatos.' };
    }
    const ahoraIso = new Date().toISOString();
    const nuevoCamp: Campeonato = {
      ...datos,
      id: `CAMP_${Date.now()}`,
      estado: 'CONVOCATORIA',
      intentosPesajeMax: Math.max(1, Math.min(10, Math.round(Number(datos.intentosPesajeMax) || 2))),
      faseActual: 1,
      asignaciones: datos.asignaciones ?? {
        juezPorArea: {},
        modoInspeccion: 'GLOBAL',
        inspectorGlobalId: '',
        inspectorPorArea: {},
      },
      creadoEn: ahoraIso,
      actualizadoEn: ahoraIso,
    };
    nuevoCamp.lineaTiempo = construirLineaTiempo(nuevoCamp, ahoraIso);

    if (firebaseConfigurado && auth?.currentUser) {
      try {
        const guardado = await guardarCampeonatoFirestore(nuevoCamp);
        await guardarCampeonatoActivoFirestore(guardado.id, auth.currentUser.uid);
        setCampeonatos(prev => [guardado, ...prev.filter(c => c.id !== guardado.id)]);
        setCampeonatoActivoId(guardado.id);
        setErrorSyncCampeonatos(null);
        return {
          exito: true,
          guardadoEnFirestore: true,
          mensaje: `¡Campeonato "${guardado.nombre}" grabado correctamente en Cloud Firestore con su línea de tiempo!`,
        };
      } catch (err: any) {
        console.error('Error creando campeonato en Firestore:', err);
        const detalle = err?.code ? `[${err.code}] ${err.message}` : (err?.message || 'Permiso denegado');
        setErrorSyncCampeonatos(detalle);
        return {
          exito: false,
          guardadoEnFirestore: false,
          mensaje: `No se pudo crear el campeonato en Firestore (${auth.currentUser.email || auth.currentUser.uid}): ${detalle}`,
        };
      }
    }

    setCampeonatos(prev => [...prev, nuevoCamp]);
    setCampeonatoActivoId(nuevoCamp.id);
    return {
      exito: true,
      guardadoEnFirestore: false,
      mensaje: `Campeonato "${nuevoCamp.nombre}" creado SOLO localmente (NO se guardó en Firestore) porque ingresaste en "Acceso Rápido". Para guardar en Firestore, inicia sesión por "Ingreso Oficial" con tu cuenta Administrador.`,
    };
  };

  const seleccionarCampeonato = async (campeonatoId: string) => {
    const seleccionado = campeonatos.find(c => c.id === campeonatoId);
    if (!seleccionado) return;
    setCampeonatoActivoId(campeonatoId);

    if (usuarioActual.rol === 'PRESIDENTE' && firebaseConfigurado && auth?.currentUser) {
      try {
        await guardarCampeonatoFirestore(seleccionado);
        await guardarCampeonatoActivoFirestore(campeonatoId, auth.currentUser.uid);
      } catch (err) {
        console.warn('No se pudo actualizar el campeonato activo en Firestore:', err);
      }
    }
  };

  const migrarCampeonatosFirestore = async () => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede sincronizar campeonatos con Firestore.',
      };
    }
    if (!firebaseConfigurado || !auth?.currentUser) {
      return {
        exito: false,
        mensaje: 'Debes iniciar sesión con tu cuenta de Google Administrador (hibraym.udabol@gmail.com) para guardar en Cloud Firestore.',
      };
    }

    try {
      const { totalMigrados, campeonatosGuardados } = await migrarCampeonatosAFirestore(
        campeonatos,
        campeonato.id,
        auth.currentUser.uid
      );
      setCampeonatos(campeonatosGuardados);
      setCampeonatosSincronizadosFirestore(true);
      setCantidadCampeonatosEnFirestore(totalMigrados);
      return {
        exito: true,
        mensaje: `¡Sincronización completada! Se guardaron ${totalMigrados} campeonato(s) y su línea de tiempo en Cloud Firestore (/campeonatos).`,
      };
    } catch (err: any) {
      console.error('Error al migrar campeonatos a Firestore:', err);
      return {
        exito: false,
        mensaje: `Error al guardar en Firestore: ${err?.message || 'Verifique las reglas de seguridad y sesión.'}`,
      };
    }
  };

  // Control de Fases de Desarrollo del Campeonato (Fases 1 a 8) — Sincronizado con Cloud Firestore
  const cambiarFaseCampeonato = async (nuevaFase: FaseCampeonato) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador (Presidente ADTKDLP) puede cambiar la fase del campeonato.',
      };
    }

    const estadoPorFase: Record<FaseCampeonato, Campeonato['estado']> = {
      1: 'CONVOCATORIA',
      2: 'INSCRIPCIONES_ABIERTAS',
      3: 'CONGRESILLO',
      4: 'CONGRESILLO',
      5: 'PESAJE',
      6: 'PESAJE',
      7: 'EN_CURSO',
      8: 'FINALIZADO',
    };

    const ahoraIso = new Date().toISOString();
    const campeonatoActualizado: Campeonato = {
      ...campeonato,
      faseActual: nuevaFase,
      estado: estadoPorFase[nuevaFase],
      actualizadoEn: ahoraIso,
    };
    campeonatoActualizado.lineaTiempo = construirLineaTiempo(campeonatoActualizado, ahoraIso);

    if (firebaseConfigurado && auth?.currentUser) {
      try {
        await guardarCampeonatoFirestore(campeonatoActualizado);
        await guardarCampeonatoActivoFirestore(campeonatoActualizado.id, auth.currentUser.uid);
        setCampeonatos(prev =>
          prev.map(c => (c.id === campeonatoActualizado.id ? campeonatoActualizado : c))
        );
        return {
          exito: true,
          mensaje: `El campeonato pasó oficialmente a la Fase ${nuevaFase} de 8 y la línea de tiempo se actualizó en línea en Firestore.`,
        };
      } catch (err: any) {
        console.error('Error actualizando fase en Firestore:', err);
        return {
          exito: false,
          mensaje: `Error al actualizar fase en Firestore: ${err?.message || 'Permiso denegado.'}`,
        };
      }
    }

    setCampeonatos(prev =>
      prev.map(c => (c.id === campeonatoActualizado.id ? campeonatoActualizado : c))
    );

    return {
      exito: true,
      mensaje: `El campeonato pasó oficialmente a la Fase ${nuevaFase} de 8.`,
    };
  };

  // Fase 6: Asignación de jueces por área e inspección (global o por área) — Sincronizado con Cloud Firestore
  const actualizarAsignacionesAreas = async (config: ConfiguracionAsignaciones) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede asignar asistentes técnicos y de inspección.',
      };
    }

    const ahoraIso = new Date().toISOString();
    const campeonatoActualizado: Campeonato = {
      ...campeonato,
      asignaciones: config,
      actualizadoEn: ahoraIso,
    };
    campeonatoActualizado.lineaTiempo = construirLineaTiempo(campeonatoActualizado, ahoraIso);

    if (firebaseConfigurado && auth?.currentUser) {
      try {
        await guardarCampeonatoFirestore(campeonatoActualizado);
        setCampeonatos(prev =>
          prev.map(c => (c.id === campeonatoActualizado.id ? campeonatoActualizado : c))
        );
        return {
          exito: true,
          mensaje: `Asignación de áreas y personal técnico guardada en Cloud Firestore (Inspección: ${
            config.modoInspeccion === 'GLOBAL' ? 'Global' : 'Por Área'
          }).`,
        };
      } catch (err: any) {
        console.error('Error guardando asignaciones en Firestore:', err);
        return {
          exito: false,
          mensaje: `Error al guardar asignaciones en Firestore: ${err?.message || 'Permiso denegado.'}`,
        };
      }
    }

    setCampeonatos(prev =>
      prev.map(c => (c.id === campeonatoActualizado.id ? campeonatoActualizado : c))
    );

    return {
      exito: true,
      mensaje: `Asignación de áreas y personal técnico guardada (Inspección: ${
        config.modoInspeccion === 'GLOBAL' ? 'Global' : 'Por Área'
      }).`,
    };
  };

  // Fase 3 (Congresillo Técnico): Corregir peso declarado y recalcular categoría automáticamente (Exclusivo Administrador)
  const corregirPesoInscripcion = (inscripcionId: string, nuevoPesoKg: number) => {
    const permiso = evaluarPermisoEdicionCongresillo(campeonato, usuarioActual.rol);
    if (!permiso.puedeEditar) {
      return {
        exito: false,
        mensaje: permiso.motivo,
      };
    }
    if (!nuevoPesoKg || nuevoPesoKg <= 0) {
      return { exito: false, mensaje: 'Ingrese un peso válido mayor a 0 kg.' };
    }

    const insc = inscripciones.find(i => i.id === inscripcionId);
    if (!insc) return { exito: false, mensaje: 'Inscripción no encontrada.' };

    const atleta = competidores.find(c => c.id === insc.competidorId);
    if (!atleta) return { exito: false, mensaje: 'Competidor no encontrado.' };

    const modalidad: Modalidad = insc.categoriaId.toUpperCase().startsWith('POOMSAE_')
      ? 'POOMSAE'
      : 'KYORUGUI';

    const clasificacion = clasificarCompetidor({
      fechaNacimiento: atleta.fechaNacimiento,
      pesoKg: nuevoPesoKg,
      gradoCinturon: atleta.gradoCinturon,
      genero: atleta.genero,
      modalidad,
      fechaEvento: campeonato.fecha,
    });

    if (!clasificacion.valido) {
      return {
        exito: false,
        mensaje: `Observación: ${clasificacion.observaciones.join(', ')}`,
      };
    }

    const nuevaCatId =
      modalidad === 'POOMSAE'
        ? `POOMSAE_${clasificacion.rangoEdad}`
        : `${clasificacion.rangoEdad}_${clasificacion.divisionPeso || 'LIBRE'}`;

    setCompetidores(prev =>
      prev.map(c => (c.id === atleta.id ? { ...c, pesoDeclaradoKg: nuevoPesoKg } : c))
    );
    setInscripciones(prev =>
      prev.map(i =>
        i.id === inscripcionId
          ? {
              ...i,
              pesoDeclarado: nuevoPesoKg,
              categoriaId: nuevaCatId,
              observaciones: `Ajustado en Congresillo: ${clasificacion.descripcionCategoria}`,
            }
          : i
      )
    );

    return {
      exito: true,
      mensaje: `Peso de ${atleta.nombre} ${atleta.apellidos} corregido a ${nuevoPesoKg} kg → ${clasificacion.descripcionCategoria}.`,
    };
  };

  // Fase 3 (Congresillo Técnico): Edición completa de inscripción de atleta (Exclusivo Administrador)
  const editarInscripcionAtleta = (inscripcionId: string, datos: DatosEdicionInscripcion) => {
    const permiso = evaluarPermisoEdicionCongresillo(campeonato, usuarioActual.rol);
    if (!permiso.puedeEditar) {
      return {
        exito: false,
        mensaje: permiso.motivo,
      };
    }

    const insc = inscripciones.find(i => i.id === inscripcionId);
    if (!insc) return { exito: false, mensaje: 'Inscripción no encontrada.' };

    const atleta = competidores.find(c => c.id === insc.competidorId);
    if (!atleta) return { exito: false, mensaje: 'Competidor no encontrado.' };

    const nombreLimpio = datos.nombre.trim();
    const apellidosLimpios = datos.apellidos.trim();
    if (!nombreLimpio || !apellidosLimpios) {
      return { exito: false, mensaje: 'El nombre y los apellidos del atleta son obligatorios.' };
    }
    if (!datos.fechaNacimiento) {
      return { exito: false, mensaje: 'La fecha de nacimiento es obligatoria.' };
    }
    if (!Number.isFinite(datos.pesoDeclaradoKg) || datos.pesoDeclaradoKg <= 0) {
      return { exito: false, mensaje: 'Ingrese un peso válido mayor a 0 kg.' };
    }

    const modalidad: Modalidad = insc.categoriaId.toUpperCase().startsWith('POOMSAE_')
      ? 'POOMSAE'
      : 'KYORUGUI';

    const clasificacion = clasificarCompetidor({
      fechaNacimiento: datos.fechaNacimiento,
      pesoKg: datos.pesoDeclaradoKg,
      gradoCinturon: datos.gradoCinturon,
      genero: datos.genero,
      modalidad,
      fechaEvento: campeonato.fecha,
    });

    if (!clasificacion.valido) {
      return {
        exito: false,
        mensaje: `Observación de clasificación: ${clasificacion.observaciones.join(', ')}`,
      };
    }

    const nuevaCatId =
      modalidad === 'POOMSAE'
        ? `POOMSAE_${clasificacion.rangoEdad}`
        : `${clasificacion.rangoEdad}_${clasificacion.divisionPeso || 'LIBRE'}`;

    const clubFinal = datos.clubId || atleta.clubId;
    const emailFinal = (datos.email || '').trim().toLowerCase() || atleta.email;
    const ciFinal = (datos.ci || '').trim() || 'S/N';

    setCompetidores(prev =>
      prev.map(c =>
        c.id === atleta.id
          ? {
              ...c,
              clubId: clubFinal,
              nombre: nombreLimpio,
              primerNombre: datos.primerNombre?.trim() || undefined,
              segundoNombre: datos.segundoNombre?.trim() || undefined,
              apellidos: apellidosLimpios,
              apellidoPaterno: datos.apellidoPaterno?.trim() || undefined,
              apellidoMaterno: datos.apellidoMaterno?.trim() || undefined,
              ci: ciFinal,
              email: emailFinal,
              fechaNacimiento: datos.fechaNacimiento,
              edad: clasificacion.edadCalculada,
              genero: datos.genero,
              gradoCinturon: datos.gradoCinturon,
              categoriaGrado: clasificacion.categoriaGrado,
              pesoDeclaradoKg: datos.pesoDeclaradoKg,
            }
          : c
      )
    );

    setInscripciones(prev =>
      prev.map(i =>
        i.id === inscripcionId
          ? {
              ...i,
              clubId: clubFinal,
              categoriaId: nuevaCatId,
              pesoDeclarado: datos.pesoDeclaradoKg,
              estado: datos.estado || i.estado,
              observaciones:
                datos.observaciones?.trim() ||
                `Editado en Congresillo: ${clasificacion.descripcionCategoria}`,
            }
          : i
      )
    );

    return {
      exito: true,
      mensaje: `Inscripción de ${nombreLimpio} ${apellidosLimpios} actualizada en Congresillo → ${clasificacion.descripcionCategoria}.`,
    };
  };

  // Fase 3 (Congresillo Técnico): Eliminar atleta/inscripción (Exclusivo Administrador)
  const eliminarInscripcionAtleta = (inscripcionId: string) => {
    const permiso = evaluarPermisoEdicionCongresillo(campeonato, usuarioActual.rol);
    if (!permiso.puedeEditar) {
      return {
        exito: false,
        mensaje: permiso.motivo,
      };
    }

    const insc = inscripciones.find(i => i.id === inscripcionId);
    if (!insc) {
      return { exito: false, mensaje: 'Inscripción no encontrada.' };
    }

    const atleta = competidores.find(c => c.id === insc.competidorId);
    const nombreAtleta = atleta ? `${atleta.nombre} ${atleta.apellidos}` : inscripcionId;

    const otrasInscripcionesDelAtleta = inscripciones.some(
      i => i.id !== inscripcionId && i.competidorId === insc.competidorId
    );

    setInscripciones(prev => prev.filter(i => i.id !== inscripcionId));
    if (!otrasInscripcionesDelAtleta) {
      setCompetidores(prev => prev.filter(c => c.id !== insc.competidorId));
    }
    setPesajes(prev => {
      if (!prev[inscripcionId]) return prev;
      const copia = { ...prev };
      delete copia[inscripcionId];
      return copia;
    });

    return {
      exito: true,
      mensaje: `Atleta "${nombreAtleta}" eliminado de las inscripciones en Congresillo.`,
    };
  };

  // Gestión de Municipios / Asociaciones Municipales (Exclusivo Administrador)
  const agregarMunicipio = (datos: { nombre: string; municipio: string }) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede registrar municipios.' };
    }
    const nombreLimpio = datos.nombre.trim();
    const municipioLimpio = datos.municipio.trim();
    if (!nombreLimpio || !municipioLimpio) {
      return { exito: false, mensaje: 'Debe completar el nombre de la asociación y el municipio.' };
    }
    const existe = municipios.some(m => m.municipio.toLowerCase() === municipioLimpio.toLowerCase());
    if (existe) {
      return { exito: false, mensaje: `El municipio "${municipioLimpio}" ya se encuentra registrado.` };
    }
    const nuevo: AsociacionMunicipal = {
      id: `ASOC_${Date.now()}`,
      nombre: nombreLimpio,
      municipio: municipioLimpio,
    };
    setMunicipios(prev => [...prev, nuevo]);
    return { exito: true, mensaje: `Municipio "${municipioLimpio}" registrado exitosamente.` };
  };

  const editarMunicipio = (municipioId: string, datos: { nombre: string; municipio: string }) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede editar municipios.' };
    }
    const nombreLimpio = datos.nombre.trim();
    const municipioLimpio = datos.municipio.trim();
    if (!nombreLimpio || !municipioLimpio) {
      return { exito: false, mensaje: 'Debe completar el nombre de la asociación y el municipio.' };
    }
    const actual = municipios.find(m => m.id === municipioId);
    if (!actual) {
      return { exito: false, mensaje: 'Municipio no encontrado.' };
    }
    const duplicado = municipios.some(
      m => m.id !== municipioId && m.municipio.toLowerCase() === municipioLimpio.toLowerCase()
    );
    if (duplicado) {
      return { exito: false, mensaje: `Ya existe otro municipio registrado con el nombre "${municipioLimpio}".` };
    }

    setMunicipios(prev =>
      prev.map(m =>
        m.id === municipioId ? { ...m, nombre: nombreLimpio, municipio: municipioLimpio } : m
      )
    );

    // Mantener consistencia en clubes afiliados si cambió el nombre del municipio
    if (actual.municipio.toLowerCase() !== municipioLimpio.toLowerCase()) {
      setClubes(prev =>
        prev.map(c =>
          c.municipioId.toLowerCase() === actual.municipio.toLowerCase()
            ? { ...c, municipioId: municipioLimpio }
            : c
        )
      );
    }

    return { exito: true, mensaje: `Municipio "${municipioLimpio}" actualizado correctamente.` };
  };

  const eliminarMunicipio = (municipioId: string) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede eliminar municipios.' };
    }
    const actual = municipios.find(m => m.id === municipioId);
    if (!actual) {
      return { exito: false, mensaje: 'Municipio no encontrado.' };
    }
    const clubesVinculados = clubes.filter(
      c => c.municipioId.toLowerCase() === actual.municipio.toLowerCase()
    ).length;
    if (clubesVinculados > 0) {
      return {
        exito: false,
        mensaje: `No se puede eliminar "${actual.municipio}" porque tiene ${clubesVinculados} club(es) afiliado(s). Reasigna o elimina esos clubes primero.`,
      };
    }
    setMunicipios(prev => prev.filter(m => m.id !== municipioId));
    return { exito: true, mensaje: `Municipio "${actual.municipio}" eliminado correctamente.` };
  };

  // Gestión de Categorías de Competencia (Exclusivo Administrador) — Persistido en Cloud Firestore (/categorias)
  const agregarCategoria = async (datos: {
    modalidad: Modalidad;
    genero: Genero;
    rangoEdad: RangoEdad;
    categoriaGrado: CategoriaGrado;
    nombreDivisionPeso?: DivisionPesoNombre;
    pesoMinKg?: number;
    pesoMaxKg?: number;
    descripcion: string;
  }) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede crear categorías.' };
    }
    const division = datos.nombreDivisionPeso || 'LIBRE';
    const catId = `${datos.rangoEdad}_${division}_${datos.genero === 'FEMENINO' ? 'F' : 'M'}_${Date.now().toString().slice(-4)}`;
    const nuevaCat: CategoriaCompetencia = {
      id: catId,
      campeonatoId: campeonato.id,
      modalidad: datos.modalidad,
      genero: datos.genero,
      rangoEdad: datos.rangoEdad,
      categoriaGrado: datos.categoriaGrado,
      nombreDivisionPeso: division,
      pesoMinKg: datos.pesoMinKg,
      pesoMaxKg: datos.pesoMaxKg,
      descripcion: datos.descripcion.trim() || `${datos.rangoEdad} ${datos.genero} ${division}`,
      activa: true,
      actualizadoEn: new Date().toISOString(),
    };

    if (firebaseConfigurado && auth?.currentUser) {
      try {
        await guardarCategoriaFirestore(nuevaCat);
        setCategorias(prev => {
          const existe = prev.some(c => c.id === nuevaCat.id);
          return existe ? prev.map(c => (c.id === nuevaCat.id ? nuevaCat : c)) : [...prev, nuevaCat];
        });
        return {
          exito: true,
          mensaje: `Categoría "${nuevaCat.descripcion}" guardada en Cloud Firestore (/categorias/${nuevaCat.id}).`,
        };
      } catch (err: any) {
        console.error('Error guardando categoría en Firestore:', err);
        return {
          exito: false,
          mensaje: `No se pudo guardar en Firestore: ${err?.message || 'Verifique permisos de Administrador en Firebase Auth.'}`,
        };
      }
    }

    setCategorias(prev => [...prev, nuevaCat]);
    return {
      exito: true,
      mensaje: `Categoría "${nuevaCat.descripcion}" agregada localmente (inicia sesión con Google como Administrador para sincronizar con Firestore).`,
    };
  };

  const actualizarCategoria = async (categoria: CategoriaCompetencia) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede editar categorías.' };
    }

    const catActualizada: CategoriaCompetencia = {
      ...categoria,
      actualizadoEn: new Date().toISOString(),
    };

    if (firebaseConfigurado && auth?.currentUser) {
      try {
        await actualizarCategoriaFirestore(catActualizada);
        setCategorias(prev => prev.map(c => (c.id === catActualizada.id ? catActualizada : c)));
        return {
          exito: true,
          mensaje: `Categoría "${catActualizada.descripcion}" actualizada en Cloud Firestore.`,
        };
      } catch (err: any) {
        console.error('Error actualizando categoría en Firestore:', err);
        return {
          exito: false,
          mensaje: `Error al actualizar en Firestore: ${err?.message || 'Permiso denegado.'}`,
        };
      }
    }

    setCategorias(prev => prev.map(c => (c.id === catActualizada.id ? catActualizada : c)));
    return {
      exito: true,
      mensaje: `Categoría "${catActualizada.descripcion}" actualizada localmente.`,
    };
  };

  const eliminarCategoria = async (categoriaId: string) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede eliminar categorías.' };
    }

    if (firebaseConfigurado && auth?.currentUser) {
      try {
        await eliminarCategoriaFirestore(categoriaId);
        setCategorias(prev => prev.filter(c => c.id !== categoriaId));
        return { exito: true, mensaje: 'Categoría eliminada de Cloud Firestore correctamente.' };
      } catch (err: any) {
        console.error('Error eliminando categoría en Firestore:', err);
        return {
          exito: false,
          mensaje: `Error al eliminar en Firestore: ${err?.message || 'Permiso denegado.'}`,
        };
      }
    }

    setCategorias(prev => prev.filter(c => c.id !== categoriaId));
    return { exito: true, mensaje: 'Categoría eliminada localmente.' };
  };

  const migrarCatalogoCategoriasFirestore = async (incluirCatalogoCompletoWT: boolean = true) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede migrar categorías a Firestore.' };
    }
    if (!firebaseConfigurado || !auth?.currentUser) {
      return {
        exito: false,
        mensaje: 'Debes iniciar sesión con tu cuenta de Google Administrador (hibraym.udabol@gmail.com) para ejecutar la migración a Cloud Firestore.',
      };
    }

    try {
      const listaAMigrar = incluirCatalogoCompletoWT
        ? construirCatalogoOficialWT(campeonato.id)
        : categorias;
      const { totalMigradas } = await migrarCategoriasAFirestore(listaAMigrar);
      setCategorias(listaAMigrar);
      setCantidadCategoriasEnFirestore(totalMigradas);
      setCategoriasSincronizadasFirestore(true);
      return {
        exito: true,
        mensaje: `¡Migración completada! Se guardaron ${totalMigradas} categorías oficiales en Cloud Firestore (/categorias).`,
      };
    } catch (err: any) {
      console.error('Error en migración de categorías a Firestore:', err);
      return {
        exito: false,
        mensaje: `Error al migrar a Firestore: ${err?.message || 'Verifique las reglas de seguridad y sesión.'}`,
      };
    }
  };

  const toggleEstadoClub = (clubId: string) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede cambiar el estado de clubes.' };
    }
    setClubes(prev => prev.map(c => (c.id === clubId ? { ...c, activo: !c.activo } : c)));
    return { exito: true, mensaje: 'Estado del club actualizado.' };
  };

  const toggleEstadoUsuario = (usuarioId: string) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede cambiar el estado de usuarios.' };
    }
    setUsuarios(prev => prev.map(u => (u.id === usuarioId ? { ...u, activo: !u.activo } : u)));
    return { exito: true, mensaje: 'Estado del usuario actualizado.' };
  };

  // 1. Registrar Nuevo Club (Exclusivo Administrador / Presidente)
  const agregarClub = (datos: {
    nombre: string;
    municipioId: string;
    entrenadorNombre: string;
    email: string;
    telefonoContacto: string;
  }) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador (Presidente ADTKDLP) puede registrar clubes.'
      };
    }

    const emailLimpio = datos.email.trim().toLowerCase();
    const existe = clubes.some(
      c => c.email.toLowerCase() === emailLimpio || c.nombre.toLowerCase() === datos.nombre.trim().toLowerCase()
    );

    if (existe) {
      return {
        exito: false,
        mensaje: 'Ya existe un club registrado con ese nombre o con ese correo de entrenador.'
      };
    }

    const nuevoClub: Club = {
      id: `CLUB_${Date.now()}`,
      nombre: datos.nombre.trim(),
      municipioId: datos.municipioId.trim(),
      entrenadorNombre: datos.entrenadorNombre.trim(),
      email: emailLimpio,
      telefonoContacto: datos.telefonoContacto.trim(),
      activo: true
    };

    setClubes(prev => [...prev, nuevoClub]);

    // Registrar o actualizar al entrenador en la nómina de usuarios con rol INSTRUCTOR
    const usuarioEntrenador: Usuario = {
      id: `USR_INST_${nuevoClub.id}`,
      nombreVisible: `${nuevoClub.entrenadorNombre} (${nuevoClub.nombre})`,
      correo: emailLimpio,
      rol: 'INSTRUCTOR',
      clubId: nuevoClub.id,
      clubNombre: nuevoClub.nombre,
      activo: true
    };

    setUsuarios(prev => {
      const sinDuplicados = prev.filter(u => u.correo.toLowerCase() !== emailLimpio);
      return [...sinDuplicados, usuarioEntrenador];
    });

    return {
      exito: true,
      mensaje: `Club "${nuevoClub.nombre}" registrado exitosamente. El entrenador podrá ingresar con su cuenta Google (${emailLimpio}).`
    };
  };

  // 1b. Editar Club existente (Exclusivo Administrador / Presidente)
  const editarClub = (
    clubId: string,
    datos: {
      nombre: string;
      municipioId: string;
      entrenadorNombre: string;
      email: string;
      telefonoContacto: string;
    }
  ) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador (Presidente ADTKDLP) puede editar clubes.',
      };
    }

    const clubActual = clubes.find(c => c.id === clubId);
    if (!clubActual) {
      return { exito: false, mensaje: 'Club no encontrado.' };
    }

    const nombreLimpio = datos.nombre.trim();
    const municipioLimpio = datos.municipioId.trim();
    const entrenadorLimpio = datos.entrenadorNombre.trim();
    const emailLimpio = datos.email.trim().toLowerCase();
    const telefonoLimpio = datos.telefonoContacto.trim() || 'S/N';

    if (!nombreLimpio || !entrenadorLimpio || !emailLimpio) {
      return {
        exito: false,
        mensaje: 'Debe completar el nombre del club, entrenador y correo electrónico.',
      };
    }

    const duplicado = clubes.some(
      c =>
        c.id !== clubId &&
        (c.nombre.toLowerCase() === nombreLimpio.toLowerCase() ||
          c.email.toLowerCase() === emailLimpio)
    );
    if (duplicado) {
      return {
        exito: false,
        mensaje: 'Ya existe otro club registrado con ese nombre o correo de entrenador.',
      };
    }

    setClubes(prev =>
      prev.map(c =>
        c.id === clubId
          ? {
              ...c,
              nombre: nombreLimpio,
              municipioId: municipioLimpio,
              entrenadorNombre: entrenadorLimpio,
              email: emailLimpio,
              telefonoContacto: telefonoLimpio,
            }
          : c
      )
    );

    // Sincronizar usuario entrenador vinculado a este club
    setUsuarios(prev =>
      prev.map(u => {
        const esEntrenadorDelClub =
          u.clubId === clubId || u.correo.toLowerCase() === clubActual.email.toLowerCase();
        if (!esEntrenadorDelClub) return u;
        return {
          ...u,
          nombreVisible: `${entrenadorLimpio} (${nombreLimpio})`,
          correo: u.correo.toLowerCase() === clubActual.email.toLowerCase() ? emailLimpio : u.correo,
          clubId,
          clubNombre: nombreLimpio,
        };
      })
    );

    return {
      exito: true,
      mensaje: `Club "${nombreLimpio}" actualizado correctamente.`,
    };
  };

  // 1c. Eliminar Club (Exclusivo Administrador / Presidente)
  const eliminarClub = (clubId: string) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador (Presidente ADTKDLP) puede eliminar clubes.',
      };
    }

    const clubActual = clubes.find(c => c.id === clubId);
    if (!clubActual) {
      return { exito: false, mensaje: 'Club no encontrado.' };
    }

    setClubes(prev => prev.filter(c => c.id !== clubId));
    setUsuarios(prev =>
      prev.map(u =>
        u.clubId === clubId ? { ...u, clubId: undefined, clubNombre: undefined } : u
      )
    );

    return {
      exito: true,
      mensaje: `Club "${clubActual.nombre}" eliminado correctamente.`,
    };
  };

  // 2. Registrar Nuevo Usuario y Asignar Rol (Exclusivo Administrador / Presidente)
  const registrarUsuarioDesdeAdmin = async (datos: {
    nombre: string;
    email: string;
    rol: RolUsuario;
    clubId?: string;
    password?: string;
  }) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador (Presidente ADTKDLP) puede registrar usuarios y roles.'
      };
    }

    const emailLimpio = datos.email.trim().toLowerCase();
    const club = clubes.find(c => c.id === datos.clubId);

    // Si se proporciona contraseña y Firebase está configurado, crear cuenta en Firebase Auth
    if (datos.password && datos.password.length >= 6 && firebaseConfigurado) {
      try {
        await registrarUsuarioFirebase(
          emailLimpio,
          datos.password,
          datos.nombre.trim(),
          datos.rol,
          datos.clubId,
          club?.nombre,
          clubes,
          competidores
        );
      } catch (err: any) {
        console.warn('Registro en Firebase Auth secundario:', err);
      }
    }

    const nuevoUsuario: Usuario = {
      id: `USR_${Date.now()}`,
      nombreVisible: datos.nombre.trim(),
      correo: emailLimpio,
      rol: datos.rol,
      clubId: datos.clubId,
      clubNombre: club?.nombre,
      activo: true
    };

    setUsuarios(prev => {
      const sinDuplicados = prev.filter(u => u.correo.toLowerCase() !== emailLimpio);
      return [...sinDuplicados, nuevoUsuario];
    });

    return {
      exito: true,
      mensaje: `Usuario "${nuevoUsuario.nombreVisible}" registrado con rol [${nuevoUsuario.rol}]. Podrá ingresar al sistema con su correo o Google.`
    };
  };

  // 3. Modificar Rol de Usuario (Exclusivo Administrador / Presidente)
  const actualizarRolUsuario = async (usuarioId: string, nuevoRol: RolUsuario, clubId?: string) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador (Presidente ADTKDLP) puede modificar roles.'
      };
    }

    const club = clubes.find(c => c.id === clubId);

    setUsuarios(prev => prev.map(u => {
      if (u.id === usuarioId) {
        return {
          ...u,
          rol: nuevoRol,
          clubId: clubId || u.clubId,
          clubNombre: club ? club.nombre : u.clubNombre
        };
      }
      return u;
    }));

    return {
      exito: true,
      mensaje: 'Rol y permisos actualizados correctamente.'
    };
  };

  // 3b. Editar Usuario (Entrenador, Asistente Técnico o Administrador)
  const editarUsuario = (
    usuarioId: string,
    datos: {
      nombreVisible: string;
      correo: string;
      rol: RolUsuario;
      clubId?: string;
    }
  ) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador (Presidente ADTKDLP) puede editar usuarios.',
      };
    }

    const actual = usuarios.find(u => u.id === usuarioId);
    if (!actual) {
      return { exito: false, mensaje: 'Usuario no encontrado.' };
    }

    const nombreLimpio = datos.nombreVisible.trim();
    const emailLimpio = datos.correo.trim().toLowerCase();
    if (!nombreLimpio || !emailLimpio) {
      return { exito: false, mensaje: 'El nombre completo y el correo electrónico son obligatorios.' };
    }

    const duplicado = usuarios.some(
      u => u.id !== usuarioId && u.correo.toLowerCase() === emailLimpio
    );
    if (duplicado) {
      return { exito: false, mensaje: `Ya existe otro usuario registrado con el correo "${emailLimpio}".` };
    }

    const esMismoUsuarioActivo =
      actual.id === usuarioActual.id ||
      actual.correo.toLowerCase() === usuarioActual.correo.toLowerCase();
    if (esMismoUsuarioActivo && datos.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'No puedes quitarte el rol de Administrador a tu propia cuenta activa.',
      };
    }

    const clubAsignado =
      datos.rol === 'INSTRUCTOR' && datos.clubId
        ? clubes.find(c => c.id === datos.clubId)
        : undefined;

    setUsuarios(prev =>
      prev.map(u =>
        u.id === usuarioId
          ? {
              ...u,
              nombreVisible: nombreLimpio,
              correo: emailLimpio,
              rol: datos.rol,
              clubId: datos.rol === 'INSTRUCTOR' ? clubAsignado?.id : undefined,
              clubNombre: datos.rol === 'INSTRUCTOR' ? clubAsignado?.nombre : undefined,
            }
          : u
      )
    );

    // Si es entrenador titular de un club, mantener correo sincronizado
    if (datos.rol === 'INSTRUCTOR' && clubAsignado && actual.correo.toLowerCase() === clubAsignado.email.toLowerCase()) {
      setClubes(prev =>
        prev.map(c =>
          c.id === clubAsignado.id
            ? { ...c, email: emailLimpio }
            : c
        )
      );
    }

    return {
      exito: true,
      mensaje: `Usuario "${nombreLimpio}" actualizado correctamente.`,
    };
  };

  // 3c. Eliminar Usuario (Entrenador, Asistente Técnico o Usuario)
  const eliminarUsuario = (usuarioId: string) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador (Presidente ADTKDLP) puede eliminar usuarios.',
      };
    }

    const actual = usuarios.find(u => u.id === usuarioId);
    if (!actual) {
      return { exito: false, mensaje: 'Usuario no encontrado.' };
    }

    const esMismoUsuarioActivo =
      actual.id === usuarioActual.id ||
      actual.correo.toLowerCase() === usuarioActual.correo.toLowerCase();
    if (esMismoUsuarioActivo) {
      return {
        exito: false,
        mensaje: 'No puedes eliminar tu propia cuenta de Administrador mientras tienes sesión iniciada.',
      };
    }

    setUsuarios(prev => prev.filter(u => u.id !== usuarioId));

    // Limpiar asignaciones en áreas si era juez o inspector
    setCampeonatos(prev =>
      prev.map(camp => {
        if (!camp.asignaciones) return camp;
        const nuevoJuezPorArea: Record<number, string> = {};
        Object.entries(camp.asignaciones.juezPorArea).forEach(([area, uid]) => {
          nuevoJuezPorArea[Number(area)] = uid === usuarioId ? '' : uid;
        });
        const nuevoInspectorPorArea: Record<number, string> = {};
        Object.entries(camp.asignaciones.inspectorPorArea).forEach(([area, uid]) => {
          nuevoInspectorPorArea[Number(area)] = uid === usuarioId ? '' : uid;
        });
        return {
          ...camp,
          asignaciones: {
            ...camp.asignaciones,
            juezPorArea: nuevoJuezPorArea,
            inspectorGlobalId:
              camp.asignaciones.inspectorGlobalId === usuarioId
                ? ''
                : camp.asignaciones.inspectorGlobalId,
            inspectorPorArea: nuevoInspectorPorArea,
          },
        };
      })
    );

    return {
      exito: true,
      mensaje: `Usuario "${actual.nombreVisible}" eliminado correctamente.`,
    };
  };

  // Inicialización de inscripciones y llaves al cargar
  useEffect(() => {
    const nuevasInscripciones: Inscripcion[] = [];
    const nuevosPesajes: Record<string, AcreditacionPesaje> = {};

    ATLETAS_INICIALES.forEach((atleta) => {
      const clasificacion = clasificarCompetidor({
        fechaNacimiento: atleta.fechaNacimiento,
        pesoKg: atleta.pesoDeclaradoKg,
        gradoCinturon: atleta.gradoCinturon,
        genero: atleta.genero,
        modalidad: 'KYORUGUI',
        fechaEvento: CAMPEONATO_ACTUAL.fecha,
      });

      const inscId = `INSC_${atleta.id}`;
      nuevasInscripciones.push({
        id: inscId,
        competidorId: atleta.id,
        campeonatoId: CAMPEONATO_ACTUAL.id,
        clubId: atleta.clubId,
        categoriaId: clasificacion.rangoEdad + '_' + (clasificacion.divisionPeso || 'LIBRE'),
        pesoDeclarado: atleta.pesoDeclaradoKg,
        estado: 'APROBADA',
        fechaRegistro: '2026-08-01',
      });

      nuevosPesajes[inscId] = {
        id: `PES_${inscId}`,
        inscripcionId: inscId,
        pesoOficialKg: atleta.pesoDeclaradoKg,
        pesajeAprobado: true,
        carnetIdentidadVerificado: true,
        certificadoGradoVerificado: true,
        cartaDeslindeFirmada: true,
        habilitado: true,
        fechaPesaje: '2026-08-14 17:00',
        intentosRealizados: 0,
        historialIntentos: [],
        estadoPeso: 'CONFORME',
        diferenciaPesoKg: 0,
        descalificadoPorPesaje: false,
      };
    });

    setInscripciones(nuevasInscripciones);
    setPesajes(nuevosPesajes);

    // Llaves iniciales Cadetes Welter
    const atletasCadetes = ATLETAS_INICIALES.slice(0, 5).map(atleta => ({
      competidor: atleta,
      club: CLUBES_INICIALES.find(c => c.id === atleta.clubId)!,
    }));

    const resultadoLlave = generarLlaveEliminacionDirecta({
      categoriaId: 'CADETE_WELTER',
      campeonatoId: CAMPEONATO_ACTUAL.id,
      atletas: atletasCadetes,
      areaInicioId: 1,
      horaInicio: '09:00',
      duracionEstimadaMinutos: 10,
      combateNumeroInicio: 101,
    });

    // Categoria Mayores Fly (-58kg)
    const atletasMayores = ATLETAS_INICIALES.slice(9, 13).map(atleta => ({
      competidor: atleta,
      club: CLUBES_INICIALES.find(c => c.id === atleta.clubId)!,
    }));

    const resultadoMayores = generarLlaveEliminacionDirecta({
      categoriaId: 'MAYOR_FLY',
      campeonatoId: CAMPEONATO_ACTUAL.id,
      atletas: atletasMayores,
      areaInicioId: 2,
      horaInicio: '09:30',
      duracionEstimadaMinutos: 12,
      combateNumeroInicio: 201,
    });

    setCombates([...resultadoLlave.combates, ...resultadoMayores.combates]);
  }, []);

  // Helper para construir correo por defecto si el instructor no ingresó email en carga masiva
  const generarEmailAutomatico = (nombre: string, apellidos: string, sufijo: string) => {
    const limpiar = (txt: string) =>
      txt
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '.')
        .replace(/^\.+|\.+$/g, '');
    const p1 = limpiar(nombre.split(' ')[0] || 'atleta');
    const p2 = limpiar(apellidos.split(' ')[0] || sufijo);
    return `${p1}.${p2}@tkdlapaz.bo`;
  };

  // Validación de permiso: Solo INSTRUCTOR o PRESIDENTE pueden registrar competidores
  const agregarCompetidorEInscribir = (datos: DatosInscripcionCompetidor) => {
    if (usuarioActual.rol !== 'PRESIDENTE' && usuarioActual.rol !== 'INSTRUCTOR') {
      return { 
        exito: false, 
        mensaje: 'Acceso Denegado: Solo el Instructor del club o el Presidente pueden inscribir atletas.' 
      };
    }

    const estadoInscripcion = evaluarHabilitacionInscripciones(campeonato);
    const permisoCongresillo = evaluarPermisoEdicionCongresillo(campeonato, usuarioActual.rol);
    if (!estadoInscripcion.habilitado && !permisoCongresillo.puedeEditar) {
      return {
        exito: false,
        mensaje: permisoCongresillo.enCongresillo
          ? `${permisoCongresillo.titulo}: ${permisoCongresillo.motivo}`
          : `${estadoInscripcion.titulo}: ${estadoInscripcion.motivo}`,
      };
    }

    const clubIdEfectivo =
      usuarioActual.rol === 'INSTRUCTOR' && usuarioActual.clubId
        ? usuarioActual.clubId
        : datos.clubId;

    const modalidad: Modalidad = datos.modalidad || 'KYORUGUI';
    const fechaNacimientoEfectiva =
      datos.fechaNacimiento ||
      (typeof datos.edad === 'number' && datos.edad > 0
        ? estimarFechaNacimientoPorEdad(datos.edad, campeonato.fecha)
        : '');

    const clasificacion = clasificarCompetidor({
      fechaNacimiento: fechaNacimientoEfectiva,
      edad: datos.edad,
      pesoKg: datos.pesoDeclaradoKg,
      gradoCinturon: datos.gradoCinturon,
      genero: datos.genero,
      modalidad,
      fechaEvento: campeonato.fecha,
    });

    if (!clasificacion.valido) {
      return { 
        exito: false, 
        mensaje: `Observación de clasificación: ${clasificacion.observaciones.join(', ')}` 
      };
    }

    const nuevoId = `ATL_${Date.now()}`;
    const nombreCompleto = datos.nombre.trim();
    const apellidosCompletos = datos.apellidos.trim();
    const emailFinal = (datos.email || '').trim().toLowerCase() || generarEmailAutomatico(nombreCompleto, apellidosCompletos, nuevoId);

    const nuevoCompetidor: Competidor = {
      id: nuevoId,
      clubId: clubIdEfectivo,
      nombre: nombreCompleto,
      primerNombre: datos.primerNombre?.trim() || undefined,
      segundoNombre: datos.segundoNombre?.trim() || undefined,
      apellidos: apellidosCompletos,
      apellidoPaterno: datos.apellidoPaterno?.trim() || undefined,
      apellidoMaterno: datos.apellidoMaterno?.trim() || undefined,
      ci: (datos.ci || '').trim() || 'S/N',
      email: emailFinal,
      fechaNacimiento: fechaNacimientoEfectiva,
      edad: clasificacion.edadCalculada,
      genero: datos.genero,
      gradoCinturon: datos.gradoCinturon,
      categoriaGrado: clasificacion.categoriaGrado,
      pesoDeclaradoKg: datos.pesoDeclaradoKg,
    };

    const nuevaInscripcion: Inscripcion = {
      id: `INSC_${nuevoId}`,
      competidorId: nuevoId,
      campeonatoId: campeonato.id,
      clubId: clubIdEfectivo,
      categoriaId:
        modalidad === 'POOMSAE'
          ? `POOMSAE_${clasificacion.rangoEdad}`
          : `${clasificacion.rangoEdad}_${clasificacion.divisionPeso || 'LIBRE'}`,
      pesoDeclarado: datos.pesoDeclaradoKg,
      estado: 'PENDIENTE',
      fechaRegistro: new Date().toISOString().split('T')[0],
      observaciones: `Asignado a: ${clasificacion.descripcionCategoria}`,
    };

    setCompetidores(prev => [...prev, nuevoCompetidor]);
    setInscripciones(prev => [...prev, nuevaInscripcion]);

    return { 
      exito: true, 
      mensaje: `Competidor clasificado con éxito en: ${clasificacion.descripcionCategoria}` 
    };
  };

  // Registro masivo desde Excel para Entrenadores / Presidente
  const agregarCompetidoresMasivo = (lista: DatosInscripcionCompetidor[]) => {
    if (usuarioActual.rol !== 'PRESIDENTE' && usuarioActual.rol !== 'INSTRUCTOR') {
      return {
        exito: false,
        registrados: 0,
        omitidos: lista.length,
        errores: ['Acceso Denegado: Solo el Instructor del club o el Presidente pueden inscribir atletas.'],
        mensaje: 'Acceso Denegado: Solo el Instructor del club o el Presidente pueden inscribir atletas.',
      };
    }

    const estadoInscripcion = evaluarHabilitacionInscripciones(campeonato);
    const permisoCongresillo = evaluarPermisoEdicionCongresillo(campeonato, usuarioActual.rol);
    if (!estadoInscripcion.habilitado && !permisoCongresillo.puedeEditar) {
      const msg = permisoCongresillo.enCongresillo
        ? `${permisoCongresillo.titulo}: ${permisoCongresillo.motivo}`
        : `${estadoInscripcion.titulo}: ${estadoInscripcion.motivo}`;
      return {
        exito: false,
        registrados: 0,
        omitidos: lista.length,
        errores: [msg],
        mensaje: msg,
      };
    }

    if (!lista.length) {
      return {
        exito: false,
        registrados: 0,
        omitidos: 0,
        errores: ['No hay atletas válidos seleccionados para importar.'],
        mensaje: 'No hay atletas válidos seleccionados para importar.',
      };
    }

    const baseTs = Date.now();
    const hoy = new Date().toISOString().split('T')[0];
    const nuevosCompetidores: Competidor[] = [];
    const nuevasInscripciones: Inscripcion[] = [];
    const errores: string[] = [];

    lista.forEach((datos, idx) => {
      const clubIdEfectivo =
        usuarioActual.rol === 'INSTRUCTOR' && usuarioActual.clubId
          ? usuarioActual.clubId
          : datos.clubId;

      const modalidad: Modalidad = datos.modalidad || 'KYORUGUI';
      const fechaNacimientoEfectiva =
        datos.fechaNacimiento ||
        (typeof datos.edad === 'number' && datos.edad > 0
          ? estimarFechaNacimientoPorEdad(datos.edad, campeonato.fecha)
          : '');

      const clasificacion = clasificarCompetidor({
        fechaNacimiento: fechaNacimientoEfectiva,
        edad: datos.edad,
        pesoKg: datos.pesoDeclaradoKg,
        gradoCinturon: datos.gradoCinturon,
        genero: datos.genero,
        modalidad,
        fechaEvento: campeonato.fecha,
      });

      if (!clasificacion.valido) {
        errores.push(
          `${datos.nombre} ${datos.apellidos}: ${clasificacion.observaciones.join(', ')}`
        );
        return;
      }

      const nuevoId = `ATL_${baseTs}_${idx + 1}`;
      const nombreCompleto = datos.nombre.trim();
      const apellidosCompletos = datos.apellidos.trim();
      const emailFinal =
        (datos.email || '').trim().toLowerCase() ||
        generarEmailAutomatico(nombreCompleto, apellidosCompletos, `${idx + 1}`);

      nuevosCompetidores.push({
        id: nuevoId,
        clubId: clubIdEfectivo,
        nombre: nombreCompleto,
        primerNombre: datos.primerNombre?.trim() || undefined,
        segundoNombre: datos.segundoNombre?.trim() || undefined,
        apellidos: apellidosCompletos,
        apellidoPaterno: datos.apellidoPaterno?.trim() || undefined,
        apellidoMaterno: datos.apellidoMaterno?.trim() || undefined,
        ci: (datos.ci || '').trim() || 'S/N',
        email: emailFinal,
        fechaNacimiento: fechaNacimientoEfectiva,
        edad: clasificacion.edadCalculada,
        genero: datos.genero,
        gradoCinturon: datos.gradoCinturon,
        categoriaGrado: clasificacion.categoriaGrado,
        pesoDeclaradoKg: datos.pesoDeclaradoKg,
      });

      nuevasInscripciones.push({
        id: `INSC_${nuevoId}`,
        competidorId: nuevoId,
        campeonatoId: campeonato.id,
        clubId: clubIdEfectivo,
        categoriaId:
          modalidad === 'POOMSAE'
            ? `POOMSAE_${clasificacion.rangoEdad}`
            : `${clasificacion.rangoEdad}_${clasificacion.divisionPeso || 'LIBRE'}`,
        pesoDeclarado: datos.pesoDeclaradoKg,
        estado: 'PENDIENTE',
        fechaRegistro: hoy,
        observaciones: `Carga masiva Excel • ${clasificacion.descripcionCategoria}`,
      });
    });

    if (nuevosCompetidores.length > 0) {
      setCompetidores(prev => [...prev, ...nuevosCompetidores]);
      setInscripciones(prev => [...prev, ...nuevasInscripciones]);
    }

    const registrados = nuevosCompetidores.length;
    const omitidos = errores.length;

    return {
      exito: registrados > 0,
      registrados,
      omitidos,
      errores,
      mensaje:
        registrados > 0
          ? `Se registraron ${registrados} competidor${registrados === 1 ? '' : 'es'} con asignación automática de categoría${omitidos > 0 ? ` (${omitidos} omitidos por validación)` : ''}.`
          : `No se pudo registrar ningún competidor. ${errores[0] || ''}`,
    };
  };

  // Solo PRESIDENTE puede generar llaves
  const generarLlavesParaCategoria = (
    categoriaId: string,
    areaTatami: number,
    horaInicio: string = '10:00',
    duracionEstimadaMinutos: number = 10
  ) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      alert('Acceso Denegado: Solo el Presidente/Organizador puede generar o modificar las llaves oficiales.');
      return false;
    }

    const inscripcionesCat = inscripciones.filter(
      i => i.categoriaId === categoriaId && (i.estado === 'APROBADA' || i.estado === 'PENDIENTE')
    );

    const atletasConClub = inscripcionesCat.map(insc => {
      const competidor = competidores.find(c => c.id === insc.competidorId)!;
      const club = clubes.find(c => c.id === insc.clubId)!;
      return { competidor, club };
    }).filter(item => item.competidor && item.club);

    if (atletasConClub.length < 2) return false;

    const resultado = generarLlaveEliminacionDirecta({
      categoriaId,
      campeonatoId: campeonato.id,
      atletas: atletasConClub,
      areaInicioId: areaTatami,
      horaInicio,
      duracionEstimadaMinutos,
      combateNumeroInicio: combates.length + 100,
    });

    setCombates(prev => [
      ...prev.filter(c => c.categoriaId !== categoriaId),
      ...resultado.combates
    ]);

    return true;
  };

  // Solo ASISTENTE_TECNICO_INSPECCION o PRESIDENTE pueden registrar pesaje
  const registrarPesaje = (
    inscripcionId: string,
    pesoOficialKg: number,
    observaciones?: string
  ): ResultadoPesaje => {
    const intentosMax = Math.max(1, campeonato.intentosPesajeMax ?? 2);
    const resultadoErrorBase = (mensaje: string): ResultadoPesaje => ({
      exito: false,
      aprobado: false,
      estadoPeso: 'CONFORME',
      diferenciaKg: 0,
      pesoMinKg: 0,
      pesoMaxKg: 0,
      tieneLimitePeso: false,
      esHeavy: false,
      etiquetaDivision: '',
      rangoTexto: '',
      intentosUsados: 0,
      intentosMax,
      intentosRestantes: intentosMax,
      descalificado: false,
      mensaje,
    });

    if (usuarioActual.rol !== 'ASISTENTE_TECNICO_INSPECCION' && usuarioActual.rol !== 'PRESIDENTE') {
      const msg = 'Acceso Denegado: Solo el Asistente Técnico de Inspección/Pesaje puede validar pesos en báscula.';
      alert(msg);
      return resultadoErrorBase(msg);
    }

    const inscripcion = inscripciones.find(i => i.id === inscripcionId);
    if (!inscripcion) return resultadoErrorBase('Inscripción no encontrada.');

    const atleta = competidores.find(c => c.id === inscripcion.competidorId);
    if (!atleta) return resultadoErrorBase('Competidor no encontrado.');

    if (!Number.isFinite(pesoOficialKg) || pesoOficialKg <= 0) {
      return resultadoErrorBase('Ingrese un peso válido mayor a 0 kg.');
    }

    const rangoInicial = obtenerRangoPesoInicial({
      categoriaId: inscripcion.categoriaId,
      pesoDeclaradoKg: inscripcion.pesoDeclarado || atleta.pesoDeclaradoKg,
      fechaNacimiento: atleta.fechaNacimiento,
      edad: atleta.edad,
      genero: atleta.genero,
      gradoCinturon: atleta.gradoCinturon,
      fechaEvento: campeonato.fecha,
      categorias,
    });

    const pesajePrevio = pesajes[inscripcionId];
    const intentosPrevios = pesajePrevio?.intentosRealizados ?? 0;
    const historialPrevio = pesajePrevio?.historialIntentos ?? [];

    // Verificar si ya agotó todos los intentos permitidos sin aprobar
    if (!pesajePrevio?.pesajeAprobado && intentosPrevios >= intentosMax) {
      const estadoPrevio = pesajePrevio?.estadoPeso ?? 'SOBRA_PESO';
      const difPrevia = pesajePrevio?.diferenciaPesoKg ?? 0;
      return {
        exito: false,
        aprobado: false,
        estadoPeso: estadoPrevio,
        diferenciaKg: difPrevia,
        pesoMinKg: rangoInicial.pesoMinKg,
        pesoMaxKg: rangoInicial.pesoMaxKg,
        tieneLimitePeso: rangoInicial.tieneLimitePeso,
        esHeavy: rangoInicial.esHeavy,
        etiquetaDivision: rangoInicial.etiquetaDivision,
        rangoTexto: rangoInicial.rangoTexto,
        intentosUsados: intentosPrevios,
        intentosMax,
        intentosRestantes: 0,
        descalificado: true,
        mensaje: `Intentos agotados (${intentosPrevios}/${intentosMax}): el competidor ya alcanzó el límite de intentos de pesaje configurado para este campeonato.`,
      };
    }

    const evaluacion = evaluarPesoEnRangoInicial(pesoOficialKg, rangoInicial);
    const aprobado = evaluacion.aprobado;
    const intentosUsados = intentosPrevios + 1;
    const intentosRestantes = Math.max(0, intentosMax - intentosUsados);
    const descalificado = !aprobado && intentosRestantes === 0;
    const horaActual = new Date().toLocaleTimeString();

    const nuevoIntento: IntentoPesaje = {
      numero: intentosUsados,
      pesoKg: Math.round(pesoOficialKg * 100) / 100,
      resultado: evaluacion.estadoPeso,
      diferenciaKg: evaluacion.diferenciaKg,
      fechaHora: horaActual,
      observaciones: observaciones?.trim() || undefined,
    };

    const obsAuto = aprobado
      ? `Pesaje conforme (Intento ${intentosUsados}/${intentosMax})`
      : evaluacion.estadoPeso === 'FALTA_PESO'
        ? `Le falta ${evaluacion.diferenciaKg.toFixed(2)} kg (Intento ${intentosUsados}/${intentosMax})`
        : `Le sobra ${evaluacion.diferenciaKg.toFixed(2)} kg (Intento ${intentosUsados}/${intentosMax})`;

    const obsFinal = observaciones?.trim() ? `${obsAuto} — ${observaciones.trim()}` : obsAuto;

    setPesajes(prev => ({
      ...prev,
      [inscripcionId]: {
        id: `PES_${inscripcionId}`,
        inscripcionId,
        pesoOficialKg: Math.round(pesoOficialKg * 100) / 100,
        pesajeAprobado: aprobado,
        carnetIdentidadVerificado: true,
        certificadoGradoVerificado: true,
        cartaDeslindeFirmada: true,
        habilitado: aprobado,
        observaciones: obsFinal,
        fechaPesaje: horaActual,
        intentosRealizados: intentosUsados,
        historialIntentos: [...historialPrevio, nuevoIntento],
        estadoPeso: evaluacion.estadoPeso,
        diferenciaPesoKg: evaluacion.diferenciaKg,
        descalificadoPorPesaje: descalificado,
      }
    }));

    if (aprobado) {
      setInscripciones(prev => prev.map(i => i.id === inscripcionId ? { ...i, estado: 'APROBADA' } : i));
    } else if (descalificado) {
      setInscripciones(prev => prev.map(i => i.id === inscripcionId ? { ...i, estado: 'RECHAZADA' } : i));
    } else {
      setInscripciones(prev => prev.map(i => i.id === inscripcionId ? { ...i, estado: 'OBSERVADA' } : i));
    }

    let mensaje = '';
    if (aprobado) {
      mensaje = `¡Pesaje validado (Intento ${intentosUsados}/${intentosMax})! Peso oficial ${pesoOficialKg.toFixed(2)} kg dentro del rango inicial (${rangoInicial.rangoTexto}). Atleta habilitado oficialmente para la competencia.`;
    } else if (evaluacion.estadoPeso === 'FALTA_PESO') {
      const sufijo =
        intentosRestantes > 0
          ? `Intento ${intentosUsados} de ${intentosMax} (${intentosRestantes} intento${intentosRestantes === 1 ? '' : 's'} restante${intentosRestantes === 1 ? '' : 's'}).`
          : `Intentos agotados (${intentosUsados}/${intentosMax}): atleta no habilitado en esta división.`;
      mensaje = `Peso por debajo del rango inicial (${rangoInicial.rangoTexto}): le falta ${evaluacion.diferenciaKg.toFixed(2)} kg para alcanzar el mínimo de ${rangoInicial.pesoMinKg.toFixed(2)} kg. ${sufijo}`;
    } else {
      const sufijo =
        intentosRestantes > 0
          ? `Intento ${intentosUsados} de ${intentosMax} (${intentosRestantes} intento${intentosRestantes === 1 ? '' : 's'} restante${intentosRestantes === 1 ? '' : 's'}).`
          : `Intentos agotados (${intentosUsados}/${intentosMax}): atleta no habilitado en esta división.`;
      mensaje = `Peso por encima del rango inicial (${rangoInicial.rangoTexto}): le sobra ${evaluacion.diferenciaKg.toFixed(2)} kg respecto al máximo de ${rangoInicial.pesoMaxKg.toFixed(2)} kg. ${sufijo}`;
    }

    return {
      exito: true,
      aprobado,
      estadoPeso: evaluacion.estadoPeso,
      diferenciaKg: evaluacion.diferenciaKg,
      pesoMinKg: rangoInicial.pesoMinKg,
      pesoMaxKg: rangoInicial.pesoMaxKg,
      tieneLimitePeso: rangoInicial.tieneLimitePeso,
      esHeavy: rangoInicial.esHeavy,
      etiquetaDivision: rangoInicial.etiquetaDivision,
      rangoTexto: rangoInicial.rangoTexto,
      intentosUsados,
      intentosMax,
      intentosRestantes,
      descalificado,
      mensaje,
    };
  };

  // Reiniciar contador de intentos de pesaje (solo Administrador / Presidente)
  const reiniciarIntentosPesaje = (inscripcionId: string) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador (Presidente ADTKDLP) puede reiniciar los intentos de pesaje.',
      };
    }

    const inscripcion = inscripciones.find(i => i.id === inscripcionId);
    if (!inscripcion) {
      return { exito: false, mensaje: 'Inscripción no encontrada.' };
    }

    setPesajes(prev => {
      const copia = { ...prev };
      delete copia[inscripcionId];
      return copia;
    });
    setInscripciones(prev =>
      prev.map(i => (i.id === inscripcionId ? { ...i, estado: 'PENDIENTE' } : i))
    );

    return {
      exito: true,
      mensaje: 'Intentos de pesaje reiniciados. El competidor puede realizar un nuevo pesaje en báscula.',
    };
  };

  // Solo ASISTENTE_TECNICO_INSPECCION o PRESIDENTE pueden registrar inspección
  const registrarInspeccion = (
    combateId: string, 
    inscripcionId: string, 
    equipo: {
      casco: boolean;
      peto: boolean;
      bucal: boolean;
      guantes: boolean;
      espinilleras: boolean;
      empeineras: boolean;
    }
  ) => {
    if (usuarioActual.rol !== 'ASISTENTE_TECNICO_INSPECCION' && usuarioActual.rol !== 'PRESIDENTE') {
      alert('Acceso Denegado: Solo el Asistente Técnico de Inspección puede registrar el chequeo de equipo.');
      return false;
    }

    const conforme = equipo.casco && equipo.peto && equipo.bucal && equipo.guantes && equipo.espinilleras && equipo.empeineras;
    const key = `${combateId}_${inscripcionId}`;

    setInspecciones(prev => ({
      ...prev,
      [key]: {
        id: `INSP_${key}`,
        combateId,
        inscripcionId,
        cascoOk: equipo.casco,
        petoOk: equipo.peto,
        bucalOk: equipo.bucal,
        guantesOk: equipo.guantes,
        espinillerasOk: equipo.espinilleras,
        empeinerasOk: equipo.empeineras,
        conforme,
        observaciones: conforme ? 'Equipo reglamentario verificado' : 'Faltan elementos de protección reglamentarios',
      }
    }));

    return conforme;
  };

  // Solo ASISTENTE_TECNICO_JUEZ o PRESIDENTE pueden modificar puntos
  const actualizarPuntosCombate = (combateId: string, puntosRojo: number, puntosAzul: number) => {
    if (usuarioActual.rol !== 'ASISTENTE_TECNICO_JUEZ' && usuarioActual.rol !== 'PRESIDENTE') {
      alert('Acceso Denegado: Solo el Juez / Asistente Técnico de Tatami puede registrar o modificar puntajes.');
      return;
    }

    setCombates(prev => prev.map(c => {
      if (c.id === combateId) {
        return {
          ...c,
          puntajeRojo: Math.max(0, puntosRojo),
          puntajeAzul: Math.max(0, puntosAzul),
          estado: 'EN_CURSO',
        };
      }
      return c;
    }));
  };

  const cambiarEstadoCombate = (combateId: string, nuevoEstado: Combate['estado']) => {
    if (usuarioActual.rol !== 'ASISTENTE_TECNICO_JUEZ' && usuarioActual.rol !== 'PRESIDENTE') {
      alert('Acceso Denegado: Solo el Juez o Presidente pueden cambiar el estado del combate.');
      return;
    }

    setCombates(prev => prev.map(c => {
      if (c.id === combateId) {
        return { ...c, estado: nuevoEstado };
      }
      return c;
    }));
  };

  const declararGanadorCombate = (
    combateId: string, 
    colorGanador: 'ROJO' | 'AZUL', 
    tipoVictoria: Combate['tipoVictoria'] = 'PUNTOS'
  ) => {
    if (usuarioActual.rol !== 'ASISTENTE_TECNICO_JUEZ' && usuarioActual.rol !== 'PRESIDENTE') {
      alert('Acceso Denegado: Solo el Asistente Técnico / Juez de Mesa puede oficializar el resultado.');
      return;
    }

    setCombates(prev => {
      const copia = [...prev];
      const index = copia.findIndex(c => c.id === combateId);
      if (index === -1) return prev;

      const c = { ...copia[index] };
      const ganadorId = colorGanador === 'ROJO' ? c.competidorRojoId : c.competidorAzulId;
      
      c.ganadorId = ganadorId;
      c.colorGanador = colorGanador;
      c.tipoVictoria = tipoVictoria;
      c.estado = 'FINALIZADO';
      copia[index] = c;

      if (c.siguienteCombateId) {
        const nextIndex = copia.findIndex(nc => nc.id === c.siguienteCombateId);
        if (nextIndex !== -1) {
          const nextCombate = { ...copia[nextIndex] };
          const esEsquinaRoja = c.posicionEnRonda % 2 === 0;
          const nombreGanador = colorGanador === 'ROJO' ? c.nombreRojo : c.nombreAzul;
          const clubGanador = colorGanador === 'ROJO' ? c.clubRojoNombre : c.clubAzulNombre;

          if (esEsquinaRoja) {
            nextCombate.competidorRojoId = ganadorId;
            nextCombate.nombreRojo = nombreGanador;
            nextCombate.clubRojoNombre = clubGanador;
          } else {
            nextCombate.competidorAzulId = ganadorId;
            nextCombate.nombreAzul = nombreGanador;
            nextCombate.clubAzulNombre = clubGanador;
          }
          copia[nextIndex] = nextCombate;
        }
      }

      return copia;
    });
  };

  const rankingClubes = calcularRankingClubes(combates, clubes);

  return (
    <ChampionshipContext.Provider value={{
      campeonato,
      campeonatos,
      usuarioActual,
      sesionIniciada,
      cargandoAuth,
      firebaseConfigurado,
      firebaseAuthActivo,
      firebaseAuthEmail,
      errorSyncCampeonatos,
      iniciarSesionEmailPassword,
      registrarNuevoUsuario,
      recuperarContrasena,
      iniciarSesionConGoogle,
      iniciarSesionConUsuario,
      iniciarSesionConEmail,
      cerrarSesion,
      puedeVerModulo,
      vistaActiva,
      setVistaActiva,
      municipios,
      categorias,
      categoriasSincronizadasFirestore,
      cantidadCategoriasEnFirestore,
      campeonatosSincronizadosFirestore,
      cantidadCampeonatosEnFirestore,
      clubes,
      usuarios,
      competidores,
      inscripciones,
      pesajes,
      inspecciones,
      combates,
      actualizarCampeonato,
      agregarCampeonato,
      seleccionarCampeonato,
      migrarCampeonatosFirestore,
      cambiarFaseCampeonato,
      actualizarAsignacionesAreas,
      corregirPesoInscripcion,
      editarInscripcionAtleta,
      eliminarInscripcionAtleta,
      agregarMunicipio,
      editarMunicipio,
      eliminarMunicipio,
      agregarCategoria,
      actualizarCategoria,
      eliminarCategoria,
      migrarCatalogoCategoriasFirestore,
      agregarClub,
      editarClub,
      eliminarClub,
      toggleEstadoClub,
      registrarUsuarioDesdeAdmin,
      editarUsuario,
      eliminarUsuario,
      actualizarRolUsuario,
      toggleEstadoUsuario,
      agregarCompetidorEInscribir,
      agregarCompetidoresMasivo,
      generarLlavesParaCategoria,
      registrarPesaje,
      reiniciarIntentosPesaje,
      registrarInspeccion,
      actualizarPuntosCombate,
      cambiarEstadoCombate,
      declararGanadorCombate,
      rankingClubes,
    }}>
      {children}
    </ChampionshipContext.Provider>
  );
}

export function useChampionship() {
  const context = useContext(ChampionshipContext);
  if (!context) {
    throw new Error('useChampionship debe ser usado dentro de ChampionshipProvider');
  }
  return context;
}
