'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useRef, ReactNode } from 'react';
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
  FaseCampeonato,
  TOTAL_FASES_CAMPEONATO,
  ConfiguracionAsignaciones,
  SorteoFormasCategoria
} from '@/types';
import {
  obtenerFormasObligatoriasPorCategoria,
  sortearFormasAleatorias,
} from '@/core/rules/poomsaeEngine';
import {
  crearCronogramaPorDefecto,
  ESTADO_POR_FASE_CAMPEONATO,
  FASE_POR_ESTADO_CAMPEONATO,
  obtenerCronogramaDesdeCampeonato,
  sincronizarCamposPlanosDesdeCronograma,
} from '@/lib/cronogramaFases';
import { 
  CAMPEONATO_ACTUAL, 
  CLUBES_INICIALES, 
  ATLETAS_INICIALES,
  ASOCIACIONES_INICIALES,
  obtenerFechaActualIso,
} from '@/lib/mockData';
import {
  evaluarHabilitacionInscripciones,
  evaluarPermisoEdicionCongresillo,
} from '@/lib/inscripcionValidation';
import {
  calcularEdadAlEvento,
  clasificarCompetidor,
  construirCatalogoOficialWT,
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
  suscribirCampeonatosFirestore,
  suscribirCampeonatoActivoFirestore,
  guardarCampeonatoFirestore,
  guardarCampeonatoActivoFirestore,
  migrarCampeonatosAFirestore,
  construirLineaTiempo,
  diagnosticarCampeonatoFirestore,
} from '@/lib/firebase/campeonatosService';
import {
  suscribirClubesFirestore,
  guardarClubFirestore,
  eliminarClubFirestore,
  suscribirMunicipiosFirestore,
  guardarMunicipioFirestore,
  eliminarMunicipioFirestore,
  migrarMunicipiosAFirestore,
  suscribirUsuariosFirestore,
  guardarUsuarioFirestore,
  eliminarUsuarioFirestore,
  suscribirCompetidoresFirestore,
  suscribirInscripcionesFirestore,
  guardarInscripcionFirestore,
  guardarAtletasEInscripcionesFirestore,
  eliminarInscripcionYCompetidorFirestore,
  eliminarInscripcionesYCompetidoresFirestore,
  suscribirCombatesFirestore,
  guardarCombatesFirestore,
  reemplazarCombatesCategoriaFirestore,
  suscribirPesajesFirestore,
  guardarPesajeFirestore,
  eliminarPesajeFirestore,
  migrarPesajesAFirestore,
} from '@/lib/firebase/entidadesService';
import {
  componerNombreUsuario,
} from '@/lib/usuarioNombre';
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
  traducirErrorFirebase,
  diagnosticarPermisoUsuarioFirestore,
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
  modalidades?: Modalidad[];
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
  modalidad?: Modalidad;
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
  atletasSincronizadosFirestore: boolean;
  errorSyncAtletas: string | null;
  pesajesSincronizadosFirestore: boolean;
  errorSyncPesajes: string | null;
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
  municipiosSincronizadosFirestore: boolean;
  categorias: CategoriaCompetencia[];
  campeonatosSincronizadosFirestore: boolean;
  cantidadCampeonatosEnFirestore: number;
  clubes: Club[];
  usuarios: Usuario[];
  competidores: Competidor[];
  inscripciones: Inscripcion[];
  pesajes: Record<string, AcreditacionPesaje>;
  inspecciones: Record<string, InspeccionEquipo>;
  combates: Combate[];
  sorteosFormas: Record<string, SorteoFormasCategoria>;
  
  // Acciones exclusivas del Administrador
  actualizarCampeonato: (datos: Partial<Campeonato>) => Promise<{ exito: boolean; mensaje: string; guardadoEnFirestore?: boolean }>;
  agregarCampeonato: (datos: Omit<Campeonato, 'id'>) => Promise<{ exito: boolean; mensaje: string; guardadoEnFirestore?: boolean }>;
  seleccionarCampeonato: (campeonatoId: string) => Promise<void>;
  migrarCampeonatosFirestore: () => Promise<{ exito: boolean; mensaje: string }>;
  cambiarFaseCampeonato: (nuevaFase: FaseCampeonato) => Promise<{ exito: boolean; mensaje: string }>;
  actualizarAsignacionesAreas: (config: ConfiguracionAsignaciones) => Promise<{ exito: boolean; mensaje: string }>;
  corregirPesoInscripcion: (inscripcionId: string, nuevoPesoKg: number) => { exito: boolean; mensaje: string };
  editarInscripcionAtleta: (inscripcionId: string, datos: DatosEdicionInscripcion) => { exito: boolean; mensaje: string };
  eliminarInscripcionAtleta: (inscripcionId: string) => { exito: boolean; mensaje: string };
  eliminarInscripcionesMasivo: (inscripcionIds: string[]) => { exito: boolean; eliminados: number; mensaje: string };
  ajustarDatosAtletaAdmin: (inscripcionId: string, datos: DatosEdicionInscripcion) => { exito: boolean; mensaje: string };
  eliminarInscripcionAdmin: (inscripcionId: string) => { exito: boolean; mensaje: string };
  sortearFormasCategoria: (params: {
    categoriaClave: string;
    categoriaTitulo: string;
    modalidad: Modalidad;
    rangoEdad: RangoEdad;
    rangoEdadTexto: string;
    genero: Genero;
    categoriaGrado: CategoriaGrado;
    cantidadFormas?: 1 | 2;
    formasPersonalizadas?: string[];
  }) => { exito: boolean; mensaje: string; sorteo?: SorteoFormasCategoria };
  limpiarSorteoFormasCategoria: (categoriaClave: string) => { exito: boolean; mensaje: string };

  agregarMunicipio: (datos: { nombre: string; municipio: string; siglas?: string; correo?: string; celular?: string }) => { exito: boolean; mensaje: string };
  editarMunicipio: (municipioId: string, datos: { nombre: string; municipio: string; siglas?: string; correo?: string; celular?: string }) => { exito: boolean; mensaje: string };
  eliminarMunicipio: (municipioId: string) => { exito: boolean; mensaje: string };
  migrarMunicipiosFirestore: () => Promise<{ exito: boolean; mensaje: string }>;

  agregarClub: (datos: {
    nombre: string;
    municipioId: string;
    entrenadorNombre: string;
    email: string;
    telefonoContacto: string;
    entrenadorUsuarioId?: string;
  }) => { exito: boolean; mensaje: string };
  editarClub: (
    clubId: string,
    datos: {
      nombre: string;
      municipioId: string;
      entrenadorNombre: string;
      email: string;
      telefonoContacto: string;
      entrenadorUsuarioId?: string;
    }
  ) => { exito: boolean; mensaje: string };
  eliminarClub: (clubId: string) => { exito: boolean; mensaje: string };
  toggleEstadoClub: (clubId: string) => { exito: boolean; mensaje: string };

  registrarUsuarioDesdeAdmin: (datos: {
    nombre?: string;
    primerNombre?: string;
    segundoNombre?: string;
    apellidoPaterno?: string;
    apellidoMaterno?: string;
    email: string;
    rol: RolUsuario;
    clubId?: string;
    password?: string;
  }) => Promise<{ exito: boolean; mensaje: string }>;

  editarUsuario: (
    usuarioId: string,
    datos: {
      nombreVisible?: string;
      primerNombre?: string;
      segundoNombre?: string;
      apellidoPaterno?: string;
      apellidoMaterno?: string;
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
  sincronizarPesajesFirestore: () => Promise<{ exito: boolean; mensaje: string }>;
  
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
  rankingClubesKyorugui: RankingClub[];
  rankingClubesPoomsae: RankingClub[];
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
              fechaInicioInscripcion: hoy,
              fechaFinInscripcion: hoy,
              fechaCongresillo: hoy,
              fechaCongresilloPoomsae: hoy,
              fechaPesaje: hoy,
              cronogramaFases: crearCronogramaPorDefecto(hoy),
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
  const [atletasSincronizadosFirestore, setAtletasSincronizadosFirestore] = useState<boolean>(false);
  const [errorSyncAtletas, setErrorSyncAtletas] = useState<string | null>(null);
  const firebaseConfigurado = esFirebaseConfigurado();
  const firebaseAuthActivo = Boolean(firebaseConfigurado && firebaseAuthUid);
  
  const [municipios, setMunicipios] = useState<AsociacionMunicipal[]>(ASOCIACIONES_INICIALES);
  const [municipiosSincronizadosFirestore, setMunicipiosSincronizadosFirestore] = useState<boolean>(false);
  // Categorías reglamentarias oficiales WT / FBT derivadas directamente del motor de reglas (sin Firestore)
  const categorias = useMemo<CategoriaCompetencia[]>(
    () => construirCatalogoOficialWT(campeonato.id),
    [campeonato.id]
  );
  const [campeonatosSincronizadosFirestore, setCampeonatosSincronizadosFirestore] = useState<boolean>(false);
  const [cantidadCampeonatosEnFirestore, setCantidadCampeonatosEnFirestore] = useState<number>(0);
  const [clubes, setClubes] = useState<Club[]>(CLUBES_INICIALES);
  const [usuarios, setUsuarios] = useState<Usuario[]>(USUARIOS_DEMO);
  const [competidores, setCompetidores] = useState<Competidor[]>(ATLETAS_INICIALES);
  const clubesRef = useRef<Club[]>(clubes);
  const competidoresRef = useRef<Competidor[]>(competidores);
  clubesRef.current = clubes;
  competidoresRef.current = competidores;
  const [inscripciones, setInscripciones] = useState<Inscripcion[]>([]);
  const [pesajes, setPesajes] = useState<Record<string, AcreditacionPesaje>>({});
  const [pesajesSincronizadosFirestore, setPesajesSincronizadosFirestore] = useState<boolean>(false);
  const [errorSyncPesajes, setErrorSyncPesajes] = useState<string | null>(null);
  const [inspecciones, setInspecciones] = useState<Record<string, InspeccionEquipo>>({});
  const [combates, setCombates] = useState<Combate[]>([]);
  const [sorteosFormasPorCampeonato, setSorteosFormasPorCampeonato] = useState<
    Record<string, Record<string, SorteoFormasCategoria>>
  >({});

  // Vistas estrictamente aisladas al campeonato activo: nunca mezcla competidores, inscripciones ni resultados entre campeonatos
  const inscripcionesDelCampeonato = useMemo(
    () => inscripciones.filter((i) => i.campeonatoId === campeonato.id),
    [inscripciones, campeonato.id]
  );

  const idsInscripcionesDelCampeonato = useMemo(
    () => new Set(inscripcionesDelCampeonato.map((i) => i.id)),
    [inscripcionesDelCampeonato]
  );

  const idsCompetidoresDelCampeonato = useMemo(
    () => new Set(inscripcionesDelCampeonato.map((i) => i.competidorId)),
    [inscripcionesDelCampeonato]
  );

  const competidoresDelCampeonato = useMemo(
    () => competidores.filter((c) => idsCompetidoresDelCampeonato.has(c.id)),
    [competidores, idsCompetidoresDelCampeonato]
  );

  const combatesDelCampeonato = useMemo(
    () => combates.filter((c) => c.campeonatoId === campeonato.id),
    [combates, campeonato.id]
  );

  const idsCombatesDelCampeonato = useMemo(
    () => new Set(combatesDelCampeonato.map((c) => c.id)),
    [combatesDelCampeonato]
  );

  const pesajesDelCampeonato = useMemo(() => {
    const filtrado: Record<string, AcreditacionPesaje> = {};
    Object.entries(pesajes).forEach(([inscId, val]) => {
      if (idsInscripcionesDelCampeonato.has(inscId)) {
        filtrado[inscId] = val;
      }
    });
    return filtrado;
  }, [pesajes, idsInscripcionesDelCampeonato]);

  const inspeccionesDelCampeonato = useMemo(() => {
    const filtrado: Record<string, InspeccionEquipo> = {};
    Object.entries(inspecciones).forEach(([key, val]) => {
      if (
        idsInscripcionesDelCampeonato.has(val.inscripcionId) ||
        idsCombatesDelCampeonato.has(val.combateId)
      ) {
        filtrado[key] = val;
      }
    });
    return filtrado;
  }, [inspecciones, idsInscripcionesDelCampeonato, idsCombatesDelCampeonato]);

  // Cargar sorteos de formas guardados en localStorage para el campeonato activo
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const claveStorage = `tkd_sorteos_formas_${campeonato.id}`;
      const raw = window.localStorage.getItem(claveStorage);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, SorteoFormasCategoria>;
        if (parsed && typeof parsed === 'object') {
          setSorteosFormasPorCampeonato(prev => ({ ...prev, [campeonato.id]: parsed }));
        }
      }
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [campeonato.id]);

  const sorteosFormas = sorteosFormasPorCampeonato[campeonato.id] || {};

  // Escuchar estado de sesión en tiempo real de Firebase Auth (persistencia)
  useEffect(() => {
    let activo = true;
    const fallbackTimer = setTimeout(() => {
      if (activo) setCargandoAuth(false);
    }, 1200);

    const desuscribir = escucharEstadoAuth(clubesRef.current, competidoresRef.current, (usuario) => {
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
  }, []);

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

  // Suscripción en tiempo real a /clubes, /asociaciones, /usuarios, /competidores e /inscripciones en Cloud Firestore
  useEffect(() => {
    if (!sesionIniciada || !firebaseConfigurado || !firebaseAuthUid || !auth?.currentUser) {
      setMunicipiosSincronizadosFirestore(false);
      setAtletasSincronizadosFirestore(false);
      setErrorSyncAtletas(null);
      setPesajesSincronizadosFirestore(false);
      setErrorSyncPesajes(null);
      return;
    }

    // /clubes: la fuente de verdad es siempre Firestore (si se elimina un club, no vuelve a aparecer)
    const desuscribirClubes = suscribirClubesFirestore((listaFirestore) => {
      setClubes(listaFirestore);
    });

    // /asociaciones (municipios): la fuente de verdad es siempre Firestore (eliminaciones permanentes)
    const desuscribirMunicipios = suscribirMunicipiosFirestore(
      (listaFirestore) => {
        setMunicipiosSincronizadosFirestore(true);
        setMunicipios(listaFirestore);
      },
      () => {
        setMunicipiosSincronizadosFirestore(false);
      }
    );

    // /competidores e /inscripciones: fuente de verdad en Cloud Firestore en tiempo real
    const desuscribirCompetidores = suscribirCompetidoresFirestore(
      (listaFirestore) => {
        setAtletasSincronizadosFirestore(true);
        setErrorSyncAtletas(null);
        setCompetidores(listaFirestore);
      },
      (err) => {
        setAtletasSincronizadosFirestore(false);
        setErrorSyncAtletas(err?.message || 'Error al sincronizar /competidores en Firestore');
      }
    );

    const desuscribirInscripciones = suscribirInscripcionesFirestore(
      (listaFirestore) => {
        setInscripciones(listaFirestore);
      },
      (err) => {
        setErrorSyncAtletas(err?.message || 'Error al sincronizar /inscripciones en Firestore');
      }
    );

    // /combates: llaves y resultados persistidos por campeonatoId en Firestore
    const desuscribirCombates = suscribirCombatesFirestore((listaFirestore) => {
      setCombates(listaFirestore);
    });

    // /pesajes: acreditaciones e intentos en báscula sincronizados en tiempo real en Firestore
    const desuscribirPesajes = suscribirPesajesFirestore(
      (mapaFirestore) => {
        setPesajesSincronizadosFirestore(true);
        setErrorSyncPesajes(null);
        setPesajes(mapaFirestore);
      },
      (err) => {
        setPesajesSincronizadosFirestore(false);
        setErrorSyncPesajes(err?.message || 'Error al sincronizar /pesajes en Firestore');
      }
    );

    // /usuarios: solo el Administrador tiene permiso de listar todos los documentos en firestore.rules
    let desuscribirUsuarios: () => void = () => {};
    if (usuarioActual.rol === 'ADMINISTRADOR') {
      desuscribirUsuarios = suscribirUsuariosFirestore((listaFirestore) => {
        if (listaFirestore.length > 0) {
          setUsuarios(listaFirestore);
        }
      });
    }

    return () => {
      desuscribirClubes();
      desuscribirMunicipios();
      desuscribirCompetidores();
      desuscribirInscripciones();
      desuscribirCombates();
      desuscribirPesajes();
      desuscribirUsuarios();
    };
  }, [sesionIniciada, firebaseConfigurado, firebaseAuthUid, usuarioActual.id, usuarioActual.rol]);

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
    setErrorSyncAtletas(null);
    setAtletasSincronizadosFirestore(false);
    setUsuarioActual(USUARIOS_DEMO[4]);
    setSesionIniciada(false);
  };

  const puedeVerModulo = (modulo: ModuloSistema): boolean => {
    return verificarPermisoModulo(usuarioActual.rol, modulo);
  };

  // Gestión de Campeonatos y Línea de Tiempo (Exclusivo Administrador) — Persistido en Cloud Firestore
  const actualizarCampeonato = async (datos: Partial<Campeonato>) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede modificar el campeonato.' };
    }
    const fasePorEstado = FASE_POR_ESTADO_CAMPEONATO;
    const cronogramaActualizado = datos.cronogramaFases
      ? obtenerCronogramaDesdeCampeonato({
          ...campeonato,
          ...datos,
          cronogramaFases: datos.cronogramaFases,
        })
      : obtenerCronogramaDesdeCampeonato({
          ...campeonato,
          ...datos,
        });
    const camposPlanos = sincronizarCamposPlanosDesdeCronograma(cronogramaActualizado);

    const datosNormalizados: Partial<Campeonato> = {
      ...datos,
      ...camposPlanos,
      cronogramaFases: cronogramaActualizado,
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
      let paso = 'campeonatos/' + campeonatoActualizado.id;
      try {
        const guardado = await guardarCampeonatoFirestore(campeonatoActualizado);
        paso = 'configuracion/campeonato_activo';
        await guardarCampeonatoActivoFirestore(guardado.id, auth.currentUser.uid);
        setCampeonatos(prev => prev.map(c => (c.id === guardado.id ? guardado : c)));
        setErrorSyncCampeonatos(null);
        return {
          exito: true,
          guardadoEnFirestore: true,
          mensaje: `¡Actualizado correctamente! Fechas, configuración y línea de tiempo guardadas en Cloud Firestore (${guardado.nombre}).`,
        };
      } catch (err: any) {
        const diag = await diagnosticarPermisoUsuarioFirestore(auth.currentUser);
        const diagCamp = await diagnosticarCampeonatoFirestore(campeonatoActualizado);
        console.error('Error guardando campeonato en Firestore:', {
          paso,
          diag,
          diagCamp,
          campeonatoId: campeonatoActualizado.id,
          err,
        });
        const detalle = err?.code ? `[${err.code}] ${err.message}` : (err?.message || 'Permiso denegado');
        setErrorSyncCampeonatos(`${paso}: ${detalle} (${diag} | ${diagCamp})`);
        return {
          exito: false,
          guardadoEnFirestore: false,
          mensaje: `No se pudo actualizar en Firestore (${auth.currentUser.email || auth.currentUser.uid} • ${paso}): ${detalle} | Diagnóstico: ${diag} | ${diagCamp}`,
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
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return { exito: false, guardadoEnFirestore: false, mensaje: 'Acceso Denegado: Solo el Administrador puede crear campeonatos.' };
    }
    const ahoraIso = new Date().toISOString();
    const cronogramaNuevo = obtenerCronogramaDesdeCampeonato(datos);
    const camposPlanosNuevo = sincronizarCamposPlanosDesdeCronograma(cronogramaNuevo);
    const nuevoCamp: Campeonato = {
      ...datos,
      ...camposPlanosNuevo,
      cronogramaFases: cronogramaNuevo,
      id: `CAMP_${Date.now()}`,
      estado: 'INSCRIPCIONES_ABIERTAS',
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
      let paso = 'campeonatos/' + nuevoCamp.id;
      try {
        const guardado = await guardarCampeonatoFirestore(nuevoCamp);
        paso = 'configuracion/campeonato_activo';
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
        const diag = await diagnosticarPermisoUsuarioFirestore(auth.currentUser);
        const diagCamp = await diagnosticarCampeonatoFirestore(nuevoCamp);
        console.error('Error creando campeonato en Firestore:', { paso, diag, diagCamp, err });
        const detalle = err?.code ? `[${err.code}] ${err.message}` : (err?.message || 'Permiso denegado');
        setErrorSyncCampeonatos(`${paso}: ${detalle} (${diag} | ${diagCamp})`);
        return {
          exito: false,
          guardadoEnFirestore: false,
          mensaje: `No se pudo crear el campeonato en Firestore (${auth.currentUser.email || auth.currentUser.uid} • ${paso}): ${detalle} | Diagnóstico: ${diag} | ${diagCamp}`,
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

    if (usuarioActual.rol === 'ADMINISTRADOR' && firebaseConfigurado && auth?.currentUser) {
      try {
        await guardarCampeonatoFirestore(seleccionado);
        await guardarCampeonatoActivoFirestore(campeonatoId, auth.currentUser.uid);
      } catch (err) {
        console.warn('No se pudo actualizar el campeonato activo en Firestore:', err);
      }
    }
  };

  const migrarCampeonatosFirestore = async () => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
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

  // Control de Fases de Desarrollo del Campeonato (Fases 1 a 9) — Sincronizado con Cloud Firestore
  const cambiarFaseCampeonato = async (nuevaFase: FaseCampeonato) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede cambiar la fase del campeonato.',
      };
    }

    const estadoPorFase = ESTADO_POR_FASE_CAMPEONATO;

    const ahoraIso = new Date().toISOString();
    const campeonatoActualizado: Campeonato = {
      ...campeonato,
      faseActual: nuevaFase,
      estado: estadoPorFase[nuevaFase],
      actualizadoEn: ahoraIso,
    };
    campeonatoActualizado.lineaTiempo = construirLineaTiempo(campeonatoActualizado, ahoraIso);

    if (firebaseConfigurado && auth?.currentUser) {
      let paso = 'campeonatos/' + campeonatoActualizado.id;
      try {
        await guardarCampeonatoFirestore(campeonatoActualizado);
        paso = 'configuracion/campeonato_activo';
        await guardarCampeonatoActivoFirestore(campeonatoActualizado.id, auth.currentUser.uid);
        setCampeonatos(prev =>
          prev.map(c => (c.id === campeonatoActualizado.id ? campeonatoActualizado : c))
        );
        return {
          exito: true,
          mensaje: `El campeonato pasó oficialmente a la Fase ${nuevaFase} de ${TOTAL_FASES_CAMPEONATO} y la línea de tiempo se actualizó en línea en Firestore.`,
        };
      } catch (err: any) {
        const diag = await diagnosticarPermisoUsuarioFirestore(auth.currentUser);
        const diagCamp = await diagnosticarCampeonatoFirestore(campeonatoActualizado);
        console.error('Error actualizando fase en Firestore:', {
          paso,
          diag,
          diagCamp,
          campeonatoId: campeonatoActualizado.id,
          err,
        });
        return {
          exito: false,
          mensaje: `Error al actualizar fase en Firestore (${paso}): ${err?.message || 'Permiso denegado.'} | Diagnóstico: ${diag} | ${diagCamp}`,
        };
      }
    }

    setCampeonatos(prev =>
      prev.map(c => (c.id === campeonatoActualizado.id ? campeonatoActualizado : c))
    );

    return {
      exito: true,
      mensaje: `El campeonato pasó oficialmente a la Fase ${nuevaFase} de ${TOTAL_FASES_CAMPEONATO}.`,
    };
  };

  // Fase 6: Asignación de jueces por área e inspección (global o por área) — Sincronizado con Cloud Firestore
  const actualizarAsignacionesAreas = async (config: ConfiguracionAsignaciones) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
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

    const insc = inscripciones.find(
      i => i.id === inscripcionId && i.campeonatoId === campeonato.id
    );
    if (!insc) return { exito: false, mensaje: 'Inscripción no encontrada en el campeonato activo.' };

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

    const atletaActualizado: Competidor = {
      ...atleta,
      pesoDeclaradoKg: nuevoPesoKg,
      edad: clasificacion.edadCalculada,
    };
    const inscActualizada: Inscripcion = {
      ...insc,
      pesoDeclarado: nuevoPesoKg,
      categoriaId: nuevaCatId,
      observaciones: `Ajustado en Congresillo: ${clasificacion.descripcionCategoria}`,
    };

    setCompetidores(prev =>
      prev.map(c => (c.id === atleta.id ? atletaActualizado : c))
    );
    setInscripciones(prev =>
      prev.map(i => (i.id === inscripcionId ? inscActualizada : i))
    );

    if (firebaseConfigurado && auth?.currentUser) {
      void guardarAtletasEInscripcionesFirestore([atletaActualizado], [inscActualizada])
        .then(() => setErrorSyncAtletas(null))
        .catch((err) => {
          console.error('Error actualizando peso en Firestore:', err);
          setErrorSyncAtletas(err?.message || 'No se pudo guardar el ajuste de peso en Firestore');
        });
    }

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

    const insc = inscripciones.find(
      i => i.id === inscripcionId && i.campeonatoId === campeonato.id
    );
    if (!insc) return { exito: false, mensaje: 'Inscripción no encontrada en el campeonato activo.' };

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

    const modalidad: Modalidad =
      datos.modalidad ||
      (insc.categoriaId.toUpperCase().includes('POOMSAE') ? 'POOMSAE' : 'KYORUGUI');

    const pesoEfectivo = Number.isFinite(datos.pesoDeclaradoKg) ? datos.pesoDeclaradoKg : 0;
    if (modalidad === 'KYORUGUI' && pesoEfectivo <= 0) {
      return { exito: false, mensaje: 'Ingrese un peso válido mayor a 0 kg para Kyorugui.' };
    }

    const clasificacion = clasificarCompetidor({
      fechaNacimiento: datos.fechaNacimiento,
      pesoKg: pesoEfectivo,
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

    const atletaActualizado: Competidor = {
      ...atleta,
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
      pesoDeclaradoKg: pesoEfectivo,
    };

    const inscActualizada: Inscripcion = {
      ...insc,
      clubId: clubFinal,
      categoriaId: nuevaCatId,
      pesoDeclarado: pesoEfectivo,
      estado: datos.estado || insc.estado,
      observaciones:
        datos.observaciones?.trim() ||
        `Editado en Congresillo: ${clasificacion.descripcionCategoria}`,
    };

    setCompetidores(prev =>
      prev.map(c => (c.id === atleta.id ? atletaActualizado : c))
    );

    setInscripciones(prev =>
      prev.map(i => (i.id === inscripcionId ? inscActualizada : i))
    );

    if (firebaseConfigurado && auth?.currentUser) {
      void guardarAtletasEInscripcionesFirestore([atletaActualizado], [inscActualizada])
        .then(() => setErrorSyncAtletas(null))
        .catch((err) => {
          console.error('Error guardando edición de inscripción en Firestore:', err);
          setErrorSyncAtletas(err?.message || 'No se pudo guardar la edición del atleta en Firestore');
        });
    }

    return {
      exito: true,
      mensaje: `Inscripción de ${nombreLimpio} ${apellidosLimpios} actualizada → ${clasificacion.descripcionCategoria}.`,
    };
  };

  // Ajuste directo de datos de atleta por el Administrador desde el módulo de Competidores por Categorías
  const ajustarDatosAtletaAdmin = (inscripcionId: string, datos: DatosEdicionInscripcion) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede ajustar los datos de los competidores.',
      };
    }

    const insc = inscripciones.find(
      i => i.id === inscripcionId && i.campeonatoId === campeonato.id
    );
    if (!insc) return { exito: false, mensaje: 'Inscripción no encontrada en el campeonato activo.' };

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

    const modalidad: Modalidad =
      datos.modalidad ||
      (insc.categoriaId.toUpperCase().includes('POOMSAE') ? 'POOMSAE' : 'KYORUGUI');

    const pesoEfectivo = Number.isFinite(datos.pesoDeclaradoKg) ? datos.pesoDeclaradoKg : 0;
    if (modalidad === 'KYORUGUI' && pesoEfectivo <= 0) {
      return { exito: false, mensaje: 'Ingrese un peso válido mayor a 0 kg para Kyorugui.' };
    }

    const clasificacion = clasificarCompetidor({
      fechaNacimiento: datos.fechaNacimiento,
      pesoKg: pesoEfectivo,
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

    const atletaActualizado: Competidor = {
      ...atleta,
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
      pesoDeclaradoKg: pesoEfectivo,
    };

    const inscActualizada: Inscripcion = {
      ...insc,
      clubId: clubFinal,
      categoriaId: nuevaCatId,
      pesoDeclarado: pesoEfectivo,
      estado: datos.estado || insc.estado,
      observaciones:
        datos.observaciones?.trim() ||
        `Ajustado por Administrador: ${clasificacion.descripcionCategoria}`,
    };

    setCompetidores(prev =>
      prev.map(c => (c.id === atleta.id ? atletaActualizado : c))
    );

    setInscripciones(prev =>
      prev.map(i => (i.id === inscripcionId ? inscActualizada : i))
    );

    if (firebaseConfigurado && auth?.currentUser) {
      void guardarAtletasEInscripcionesFirestore([atletaActualizado], [inscActualizada])
        .then(() => setErrorSyncAtletas(null))
        .catch((err) => {
          console.error('Error guardando ajuste de atleta en Firestore:', err);
          setErrorSyncAtletas(err?.message || 'No se pudo guardar el ajuste del atleta en Firestore');
        });
    }

    return {
      exito: true,
      mensaje: `Datos de ${nombreLimpio} ${apellidosLimpios} actualizados correctamente → ${clasificacion.descripcionCategoria}.`,
    };
  };

  // Eliminación directa de inscripción por el Administrador desde Competidores por Categorías
  const eliminarInscripcionAdmin = (inscripcionId: string) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede eliminar inscripciones.',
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
    const teniaPesaje = Boolean(pesajes[inscripcionId]);
    setPesajes(prev => {
      if (!prev[inscripcionId]) return prev;
      const copia = { ...prev };
      delete copia[inscripcionId];
      return copia;
    });

    if (firebaseConfigurado && auth?.currentUser) {
      void eliminarInscripcionYCompetidorFirestore(
        inscripcionId,
        otrasInscripcionesDelAtleta ? undefined : insc.competidorId
      )
        .then(() => setErrorSyncAtletas(null))
        .catch((err) => {
          console.error('Error eliminando inscripción en Firestore:', err);
          setErrorSyncAtletas(err?.message || 'No se pudo eliminar la inscripción en Firestore');
        });
      if (teniaPesaje) {
        void eliminarPesajeFirestore(inscripcionId).catch((err) => {
          console.warn('Aviso al eliminar pesaje asociado en Firestore:', err);
        });
      }
    }

    return {
      exito: true,
      mensaje: `Competidor "${nombreAtleta}" eliminado del listado de inscripciones.`,
    };
  };

  // Sorteo de Formas (Poomsae) por Categoría — Exclusivo Administrador
  const sortearFormasCategoria = (params: {
    categoriaClave: string;
    categoriaTitulo: string;
    modalidad: Modalidad;
    rangoEdad: RangoEdad;
    rangoEdadTexto: string;
    genero: Genero;
    categoriaGrado: CategoriaGrado;
    cantidadFormas?: 1 | 2;
    formasPersonalizadas?: string[];
  }) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede sortear formas de Poomsae.',
      };
    }

    const cantidad: 1 | 2 = params.cantidadFormas === 1 ? 1 : 2;
    const pool =
      params.formasPersonalizadas && params.formasPersonalizadas.length > 0
        ? params.formasPersonalizadas
        : obtenerFormasObligatoriasPorCategoria(params.categoriaGrado, params.rangoEdad);

    if (pool.length === 0) {
      return {
        exito: false,
        mensaje: 'Selecciona al menos una forma obligatoria para ejecutar el sorteo.',
      };
    }

    const formasSorteadas = sortearFormasAleatorias(pool, cantidad);
    const nuevoSorteo: SorteoFormasCategoria = {
      categoriaClave: params.categoriaClave,
      categoriaTitulo: params.categoriaTitulo,
      modalidad: params.modalidad,
      rangoEdad: params.rangoEdad,
      rangoEdadTexto: params.rangoEdadTexto,
      genero: params.genero,
      categoriaGrado: params.categoriaGrado,
      formasDisponibles: pool,
      formasSorteadas,
      cantidadFormas: cantidad,
      fechaHoraSorteo: new Date().toISOString(),
      sorteadoPor: usuarioActual.nombreVisible,
    };

    setSorteosFormasPorCampeonato(prev => {
      const mapaCamp = {
        ...(prev[campeonato.id] || {}),
        [params.categoriaClave]: nuevoSorteo,
      };
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(
            `tkd_sorteos_formas_${campeonato.id}`,
            JSON.stringify(mapaCamp)
          );
        } catch {
          // Ignorar error de cuota de almacenamiento
        }
      }
      return { ...prev, [campeonato.id]: mapaCamp };
    });

    return {
      exito: true,
      sorteo: nuevoSorteo,
      mensaje: `Sorteo realizado para "${params.categoriaTitulo}": ${formasSorteadas.join(' + ')}.`,
    };
  };

  const limpiarSorteoFormasCategoria = (categoriaClave: string) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede reiniciar el sorteo de formas.',
      };
    }

    setSorteosFormasPorCampeonato(prev => {
      const mapaCamp = { ...(prev[campeonato.id] || {}) };
      delete mapaCamp[categoriaClave];
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(
            `tkd_sorteos_formas_${campeonato.id}`,
            JSON.stringify(mapaCamp)
          );
        } catch {
          // Ignorar
        }
      }
      return { ...prev, [campeonato.id]: mapaCamp };
    });

    return {
      exito: true,
      mensaje: 'Sorteo de formas reiniciado para la categoría.',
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
    const teniaPesaje = Boolean(pesajes[inscripcionId]);
    setPesajes(prev => {
      if (!prev[inscripcionId]) return prev;
      const copia = { ...prev };
      delete copia[inscripcionId];
      return copia;
    });

    if (firebaseConfigurado && auth?.currentUser) {
      void eliminarInscripcionYCompetidorFirestore(
        inscripcionId,
        otrasInscripcionesDelAtleta ? undefined : insc.competidorId
      )
        .then(() => setErrorSyncAtletas(null))
        .catch((err) => {
          console.error('Error eliminando inscripción en Congresillo en Firestore:', err);
          setErrorSyncAtletas(err?.message || 'No se pudo eliminar el atleta en Firestore');
        });
      if (teniaPesaje) {
        void eliminarPesajeFirestore(inscripcionId).catch((err) => {
          console.warn('Aviso al eliminar pesaje asociado en Firestore:', err);
        });
      }
    }

    return {
      exito: true,
      mensaje: `Atleta "${nombreAtleta}" eliminado de las inscripciones en Congresillo.`,
    };
  };

  // Eliminación masiva de inscripciones marcadas durante registro (Instructor de su club o Admin) o Congresillo (Admin)
  const eliminarInscripcionesMasivo = (inscripcionIds: string[]) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR' && usuarioActual.rol !== 'INSTRUCTOR') {
      return {
        exito: false,
        eliminados: 0,
        mensaje: 'Acceso Denegado: Solo el Instructor del club o el Administrador pueden eliminar atletas.',
      };
    }

    const estadoInscripcion = evaluarHabilitacionInscripciones(campeonato);
    const permisoCongresillo = evaluarPermisoEdicionCongresillo(campeonato, usuarioActual.rol);
    if (!estadoInscripcion.habilitado && !permisoCongresillo.puedeEditar) {
      return {
        exito: false,
        eliminados: 0,
        mensaje: permisoCongresillo.enCongresillo
          ? `${permisoCongresillo.titulo}: ${permisoCongresillo.motivo}`
          : `${estadoInscripcion.titulo}: ${estadoInscripcion.motivo}`,
      };
    }

    const idsUnicos = Array.from(new Set(inscripcionIds));
    if (idsUnicos.length === 0) {
      return {
        exito: false,
        eliminados: 0,
        mensaje: 'No hay atletas marcados para eliminar.',
      };
    }

    const idsSetSolicitados = new Set(idsUnicos);
    const inscripcionesAEliminar = inscripciones.filter((insc) => {
      if (!idsSetSolicitados.has(insc.id)) return false;
      if (insc.campeonatoId !== campeonato.id) return false;
      if (usuarioActual.rol === 'INSTRUCTOR' && usuarioActual.clubId) {
        return insc.clubId === usuarioActual.clubId;
      }
      return true;
    });

    if (inscripcionesAEliminar.length === 0) {
      return {
        exito: false,
        eliminados: 0,
        mensaje: 'No se encontraron inscripciones válidas para eliminar.',
      };
    }

    const idsValidosSet = new Set(inscripcionesAEliminar.map((i) => i.id));
    const idsValidos = Array.from(idsValidosSet);
    const inscripcionesRestantes = inscripciones.filter((i) => !idsValidosSet.has(i.id));
    const competidoresConOtrasInscripciones = new Set(
      inscripcionesRestantes.map((i) => i.competidorId)
    );
    const competidoresAEliminar = Array.from(
      new Set(
        inscripcionesAEliminar
          .map((i) => i.competidorId)
          .filter((compId) => !competidoresConOtrasInscripciones.has(compId))
      )
    );
    const competidoresAEliminarSet = new Set(competidoresAEliminar);

    setInscripciones(inscripcionesRestantes);
    if (competidoresAEliminar.length > 0) {
      setCompetidores((prev) => prev.filter((c) => !competidoresAEliminarSet.has(c.id)));
    }
    const pesajesAEliminarIds = idsValidos.filter((id) => Boolean(pesajes[id]));
    setPesajes((prev) => {
      let huboCambio = false;
      const copia = { ...prev };
      for (const id of idsValidos) {
        if (copia[id]) {
          delete copia[id];
          huboCambio = true;
        }
      }
      return huboCambio ? copia : prev;
    });

    if (firebaseConfigurado && auth?.currentUser) {
      void eliminarInscripcionesYCompetidoresFirestore(idsValidos, competidoresAEliminar)
        .then(() => setErrorSyncAtletas(null))
        .catch((err) => {
          console.error('Error eliminando inscripciones marcadas en Firestore:', err);
          setErrorSyncAtletas(err?.message || 'No se pudieron eliminar los atletas en Firestore');
        });
      if (usuarioActual.rol === 'ADMINISTRADOR' && pesajesAEliminarIds.length > 0) {
        pesajesAEliminarIds.forEach((id) => {
          void eliminarPesajeFirestore(id).catch((err) => {
            console.warn('Aviso al eliminar pesaje asociado en Firestore:', err);
          });
        });
      }
    }

    return {
      exito: true,
      eliminados: idsValidos.length,
      mensaje:
        idsValidos.length === 1
          ? 'Se eliminó 1 atleta marcado de la nómina.'
          : `Se eliminaron ${idsValidos.length} atletas marcados de la nómina.`,
    };
  };

  // Gestión de Municipios / Asociaciones Municipales (Exclusivo Administrador)
  const agregarMunicipio = (datos: { nombre: string; municipio: string; siglas?: string; correo?: string; celular?: string }) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede registrar municipios.' };
    }
    const nombreLimpio = datos.nombre.trim();
    const municipioLimpio = datos.municipio.trim();
    const siglasLimpias = datos.siglas?.trim().toUpperCase().slice(0, 20) || undefined;
    const correoLimpio = datos.correo?.trim().toLowerCase().slice(0, 120) || undefined;
    const celularLimpio = datos.celular?.trim().slice(0, 30) || undefined;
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
      siglas: siglasLimpias,
      correo: correoLimpio,
      celular: celularLimpio,
    };
    setMunicipios(prev => [...prev, nuevo]);
    if (firebaseConfigurado && auth?.currentUser) {
      guardarMunicipioFirestore(nuevo).catch(err =>
        console.error('Error guardando municipio en Firestore:', err)
      );
    }
    return { exito: true, mensaje: `Municipio "${municipioLimpio}" registrado exitosamente.` };
  };

  const editarMunicipio = (municipioId: string, datos: { nombre: string; municipio: string; siglas?: string; correo?: string; celular?: string }) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede editar municipios.' };
    }
    const nombreLimpio = datos.nombre.trim();
    const municipioLimpio = datos.municipio.trim();
    const siglasLimpias = datos.siglas?.trim().toUpperCase().slice(0, 20) || undefined;
    const correoLimpio = datos.correo?.trim().toLowerCase().slice(0, 120) || undefined;
    const celularLimpio = datos.celular?.trim().slice(0, 30) || undefined;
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

    const actualizado: AsociacionMunicipal = {
      ...actual,
      nombre: nombreLimpio,
      municipio: municipioLimpio,
      siglas: siglasLimpias,
      correo: correoLimpio,
      celular: celularLimpio,
    };
    setMunicipios(prev => prev.map(m => (m.id === municipioId ? actualizado : m)));
    if (firebaseConfigurado && auth?.currentUser) {
      guardarMunicipioFirestore(actualizado).catch(err =>
        console.error('Error actualizando municipio en Firestore:', err)
      );
    }

    // Mantener consistencia en clubes afiliados si cambió el nombre del municipio
    if (actual.municipio.toLowerCase() !== municipioLimpio.toLowerCase()) {
      const clubesAfectados = clubes
        .filter(c => c.municipioId.toLowerCase() === actual.municipio.toLowerCase())
        .map(c => ({ ...c, municipioId: municipioLimpio }));
      setClubes(prev =>
        prev.map(c =>
          c.municipioId.toLowerCase() === actual.municipio.toLowerCase()
            ? { ...c, municipioId: municipioLimpio }
            : c
        )
      );
      if (firebaseConfigurado && auth?.currentUser) {
        clubesAfectados.forEach(c => {
          guardarClubFirestore(c).catch(err =>
            console.error('Error actualizando municipio de club en Firestore:', err)
          );
        });
      }
    }

    return { exito: true, mensaje: `Municipio "${municipioLimpio}" actualizado correctamente.` };
  };

  const eliminarMunicipio = (municipioId: string) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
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
    if (firebaseConfigurado && auth?.currentUser) {
      eliminarMunicipioFirestore(municipioId).catch(err =>
        console.error('Error eliminando municipio en Firestore:', err)
      );
    }
    return { exito: true, mensaje: `Municipio "${actual.municipio}" eliminado correctamente.` };
  };

  const migrarMunicipiosFirestore = async () => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede subir municipios a Firestore.' };
    }
    if (!firebaseConfigurado || !auth?.currentUser) {
      return {
        exito: false,
        mensaje: 'Debes iniciar sesión con tu cuenta oficial de Administrador para sincronizar con Firestore.',
      };
    }
    try {
      const base = municipios.length > 0 ? municipios : ASOCIACIONES_INICIALES;
      const total = await migrarMunicipiosAFirestore(base);
      return {
        exito: true,
        mensaje: `Se subieron ${total} municipio(s) correctamente a Cloud Firestore (/asociaciones).`,
      };
    } catch (err: any) {
      console.error('Error subiendo municipios a Firestore:', err);
      return {
        exito: false,
        mensaje: `No se pudieron subir los municipios a Firestore: ${err?.message || 'Error de permisos.'}`,
      };
    }
  };

  const toggleEstadoClub = (clubId: string) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede cambiar el estado de clubes.' };
    }
    const actual = clubes.find(c => c.id === clubId);
    if (actual) {
      const actualizado: Club = { ...actual, activo: !actual.activo };
      setClubes(prev => prev.map(c => (c.id === clubId ? actualizado : c)));
      if (firebaseConfigurado && auth?.currentUser) {
        guardarClubFirestore(actualizado).catch(err =>
          console.error('Error actualizando estado del club en Firestore:', err)
        );
      }
    }
    return { exito: true, mensaje: 'Estado del club actualizado.' };
  };

  const toggleEstadoUsuario = (usuarioId: string) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede cambiar el estado de usuarios.' };
    }
    const actual = usuarios.find(u => u.id === usuarioId);
    if (actual) {
      const actualizado: Usuario = { ...actual, activo: !actual.activo };
      setUsuarios(prev => prev.map(u => (u.id === usuarioId ? actualizado : u)));
      if (firebaseConfigurado && auth?.currentUser) {
        guardarUsuarioFirestore(actualizado).catch(err =>
          console.error('Error actualizando estado del usuario en Firestore:', err)
        );
      }
    }
    return { exito: true, mensaje: 'Estado del usuario actualizado.' };
  };

  // 1. Registrar Nuevo Club (Exclusivo Administrador)
  const agregarClub = (datos: {
    nombre: string;
    municipioId: string;
    entrenadorNombre: string;
    email: string;
    telefonoContacto: string;
    entrenadorUsuarioId?: string;
  }) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede registrar clubes.'
      };
    }

    const emailLimpio = (datos.email || '').trim().toLowerCase();
    const nombreLimpio = datos.nombre.trim();
    const existe = clubes.some(
      c =>
        c.nombre.toLowerCase() === nombreLimpio.toLowerCase() ||
        (emailLimpio !== '' && c.email.toLowerCase() === emailLimpio)
    );

    if (existe) {
      return {
        exito: false,
        mensaje: 'Ya existe un club registrado con ese nombre o con ese correo de entrenador.'
      };
    }

    const nuevoClub: Club = {
      id: `CLUB_${Date.now()}`,
      nombre: nombreLimpio,
      municipioId: datos.municipioId.trim(),
      entrenadorNombre: (datos.entrenadorNombre || '').trim(),
      email: emailLimpio,
      telefonoContacto: (datos.telefonoContacto || 'S/N').trim(),
      activo: true
    };

    setClubes(prev => [...prev, nuevoClub]);

    // Vincular usuario entrenador existente (si se seleccionó uno)
    const existenteEntrenador =
      datos.entrenadorUsuarioId || emailLimpio
        ? usuarios.find(
            u =>
              (datos.entrenadorUsuarioId && u.id === datos.entrenadorUsuarioId) ||
              (emailLimpio !== '' && u.correo.toLowerCase() === emailLimpio)
          )
        : undefined;

    let usuarioEntrenadorActualizado: Usuario | null = null;
    if (existenteEntrenador) {
      usuarioEntrenadorActualizado = {
        ...existenteEntrenador,
        nombreVisible: nuevoClub.entrenadorNombre
          ? `${nuevoClub.entrenadorNombre} (${nuevoClub.nombre})`
          : existenteEntrenador.nombreVisible,
        correo: emailLimpio || existenteEntrenador.correo,
        rol: 'INSTRUCTOR',
        clubId: nuevoClub.id,
        clubNombre: nuevoClub.nombre,
        activo: true,
      };
      setUsuarios(prev =>
        prev.map(u => (u.id === existenteEntrenador.id ? usuarioEntrenadorActualizado! : u))
      );
    }

    if (firebaseConfigurado && auth?.currentUser) {
      guardarClubFirestore(nuevoClub).catch(err =>
        console.error('Error guardando club en Firestore:', err)
      );
      if (usuarioEntrenadorActualizado) {
        guardarUsuarioFirestore(usuarioEntrenadorActualizado).catch(err =>
          console.error('Error guardando entrenador del club en Firestore:', err)
        );
      }
    }

    return {
      exito: true,
      mensaje: usuarioEntrenadorActualizado
        ? `Club "${nuevoClub.nombre}" registrado exitosamente y vinculado al entrenador (${usuarioEntrenadorActualizado.correo}).`
        : `Club "${nuevoClub.nombre}" registrado exitosamente.`,
    };
  };

  // 1b. Editar Club existente (Exclusivo Administrador)
  const editarClub = (
    clubId: string,
    datos: {
      nombre: string;
      municipioId: string;
      entrenadorNombre: string;
      email: string;
      telefonoContacto: string;
      entrenadorUsuarioId?: string;
    }
  ) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede editar clubes.',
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

    if (!nombreLimpio) {
      return {
        exito: false,
        mensaje: 'Debe completar el nombre del club.',
      };
    }

    const duplicado = clubes.some(
      c =>
        c.id !== clubId &&
        (c.nombre.toLowerCase() === nombreLimpio.toLowerCase() ||
          (emailLimpio !== '' && c.email.toLowerCase() === emailLimpio))
    );
    if (duplicado) {
      return {
        exito: false,
        mensaje: 'Ya existe otro club registrado con ese nombre o correo de entrenador.',
      };
    }

    const clubActualizado: Club = {
      ...clubActual,
      nombre: nombreLimpio,
      municipioId: municipioLimpio,
      entrenadorNombre: entrenadorLimpio,
      email: emailLimpio,
      telefonoContacto: telefonoLimpio,
    };

    setClubes(prev => prev.map(c => (c.id === clubId ? clubActualizado : c)));

    // Sincronizar usuario entrenador vinculado a este club (desvincula anterior si cambió de entrenador)
    const nuevoEntrenadorUsuario = usuarios.find(
      u =>
        (datos.entrenadorUsuarioId && u.id === datos.entrenadorUsuarioId) ||
        u.correo.toLowerCase() === emailLimpio
    );
    const usuariosASincronizar: Usuario[] = [];
    const usuariosActualizados = usuarios.map(u => {
      const esNuevo = nuevoEntrenadorUsuario ? u.id === nuevoEntrenadorUsuario.id : false;
      const eraAnterior =
        u.clubId === clubId || u.correo.toLowerCase() === clubActual.email.toLowerCase();

      if (esNuevo) {
        const uAct: Usuario = {
          ...u,
          nombreVisible: `${entrenadorLimpio} (${nombreLimpio})`,
          correo: emailLimpio,
          rol: 'INSTRUCTOR',
          clubId,
          clubNombre: nombreLimpio,
        };
        usuariosASincronizar.push(uAct);
        return uAct;
      }

      if (eraAnterior && nuevoEntrenadorUsuario) {
        const uDesv: Usuario = {
          ...u,
          clubId: undefined,
          clubNombre: undefined,
        };
        usuariosASincronizar.push(uDesv);
        return uDesv;
      }

      if (eraAnterior) {
        const uAct: Usuario = {
          ...u,
          nombreVisible: `${entrenadorLimpio} (${nombreLimpio})`,
          correo: u.correo.toLowerCase() === clubActual.email.toLowerCase() ? emailLimpio : u.correo,
          clubId,
          clubNombre: nombreLimpio,
        };
        usuariosASincronizar.push(uAct);
        return uAct;
      }

      return u;
    });
    setUsuarios(usuariosActualizados);

    if (firebaseConfigurado && auth?.currentUser) {
      guardarClubFirestore(clubActualizado).catch(err =>
        console.error('Error actualizando club en Firestore:', err)
      );
      usuariosASincronizar.forEach(u => {
        guardarUsuarioFirestore(u).catch(err =>
          console.error('Error sincronizando usuario de club en Firestore:', err)
        );
      });
    }

    return {
      exito: true,
      mensaje: `Club "${nombreLimpio}" actualizado correctamente.`,
    };
  };

  // 1c. Eliminar Club (Exclusivo Administrador)
  const eliminarClub = (clubId: string) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede eliminar clubes.',
      };
    }

    const clubActual = clubes.find(c => c.id === clubId);
    if (!clubActual) {
      return { exito: false, mensaje: 'Club no encontrado.' };
    }

    setClubes(prev => prev.filter(c => c.id !== clubId));
    const usuariosDesvinculados = usuarios
      .filter(u => u.clubId === clubId)
      .map(u => ({ ...u, clubId: undefined, clubNombre: undefined }));

    setUsuarios(prev =>
      prev.map(u =>
        u.clubId === clubId ? { ...u, clubId: undefined, clubNombre: undefined } : u
      )
    );

    if (firebaseConfigurado && auth?.currentUser) {
      eliminarClubFirestore(clubId).catch(err =>
        console.error('Error eliminando club en Firestore:', err)
      );
      usuariosDesvinculados.forEach(u => {
        guardarUsuarioFirestore(u).catch(err =>
          console.error('Error desvinculando usuario de club eliminado en Firestore:', err)
        );
      });
    }

    return {
      exito: true,
      mensaje: `Club "${clubActual.nombre}" eliminado correctamente.`,
    };
  };

  // 2. Registrar Nuevo Usuario y Asignar Rol (Exclusivo Administrador)
  const registrarUsuarioDesdeAdmin = async (datos: {
    nombre?: string;
    primerNombre?: string;
    segundoNombre?: string;
    apellidoPaterno?: string;
    apellidoMaterno?: string;
    email: string;
    rol: RolUsuario;
    clubId?: string;
    password?: string;
  }) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede registrar usuarios y roles.'
      };
    }

    const primerNombreLimpio = datos.primerNombre?.trim() || undefined;
    const segundoNombreLimpio = datos.segundoNombre?.trim() || undefined;
    const apellidoPaternoLimpio = datos.apellidoPaterno?.trim() || undefined;
    const apellidoMaternoLimpio = datos.apellidoMaterno?.trim() || undefined;

    const nombreCompuesto =
      componerNombreUsuario({
        primerNombre: primerNombreLimpio,
        segundoNombre: segundoNombreLimpio,
        apellidoPaterno: apellidoPaternoLimpio,
        apellidoMaterno: apellidoMaternoLimpio,
      }) || (datos.nombre?.trim() ?? '');

    const emailLimpio = datos.email.trim().toLowerCase();
    if (!nombreCompuesto || !emailLimpio) {
      return {
        exito: false,
        mensaje: 'Nombre 1, Apellido Paterno y correo electrónico son obligatorios.',
      };
    }

    const club = clubes.find(c => c.id === datos.clubId);

    // Si se proporciona contraseña y Firebase está configurado, crear cuenta en Firebase Auth (sin cerrar sesión del Admin)
    let uidCreado: string | null = null;
    if (datos.password && datos.password.length >= 6 && firebaseConfigurado) {
      try {
        const creadoFirebase = await registrarUsuarioFirebase(
          emailLimpio,
          datos.password,
          nombreCompuesto,
          datos.rol,
          datos.clubId,
          club?.nombre,
          clubes,
          competidores
        );
        uidCreado = creadoFirebase.id;
      } catch (err: any) {
        console.error('Error registrando usuario en Firebase:', err);
        const msg = err?.code ? traducirErrorFirebase(err.code) : (err?.message || 'No se pudo registrar en Firebase.');
        return {
          exito: false,
          mensaje: `Error al crear usuario en Firebase: ${msg}`,
        };
      }
    }

    const nuevoUsuario: Usuario = {
      id: uidCreado || `USR_${Date.now()}`,
      nombreVisible: nombreCompuesto,
      primerNombre: primerNombreLimpio,
      segundoNombre: segundoNombreLimpio,
      apellidoPaterno: apellidoPaternoLimpio,
      apellidoMaterno: apellidoMaternoLimpio,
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

    // Si se creó sin contraseña (solo acceso Google), persistir igualmente el perfil en /usuarios/{id}
    if (!uidCreado && firebaseConfigurado && auth?.currentUser) {
      guardarUsuarioFirestore(nuevoUsuario).catch(err =>
        console.error('Error guardando usuario en Firestore:', err)
      );
    }

    return {
      exito: true,
      mensaje: `Usuario "${nuevoUsuario.nombreVisible}" registrado con rol [${nuevoUsuario.rol}]. Podrá ingresar al sistema con su correo o Google.`
    };
  };

  // 3. Modificar Rol de Usuario (Exclusivo Administrador)
  const actualizarRolUsuario = async (usuarioId: string, nuevoRol: RolUsuario, clubId?: string) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede modificar roles.'
      };
    }

    const club = clubes.find(c => c.id === clubId);
    const actual = usuarios.find(u => u.id === usuarioId);
    const actualizado: Usuario | null = actual
      ? {
          ...actual,
          rol: nuevoRol,
          clubId: clubId || actual.clubId,
          clubNombre: club ? club.nombre : actual.clubNombre,
        }
      : null;

    if (actualizado) {
      setUsuarios(prev => prev.map(u => (u.id === usuarioId ? actualizado : u)));
      if (firebaseConfigurado && auth?.currentUser) {
        try {
          await guardarUsuarioFirestore(actualizado);
        } catch (err) {
          console.error('Error actualizando rol de usuario en Firestore:', err);
        }
      }
    }

    return {
      exito: true,
      mensaje: 'Rol y permisos actualizados correctamente.'
    };
  };

  // 3b. Editar Usuario (Entrenador, Asistente Técnico o Administrador)
  const editarUsuario = (
    usuarioId: string,
    datos: {
      nombreVisible?: string;
      primerNombre?: string;
      segundoNombre?: string;
      apellidoPaterno?: string;
      apellidoMaterno?: string;
      correo: string;
      rol: RolUsuario;
      clubId?: string;
    }
  ) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede editar usuarios.',
      };
    }

    const actual = usuarios.find(u => u.id === usuarioId);
    if (!actual) {
      return { exito: false, mensaje: 'Usuario no encontrado.' };
    }

    const primerNombreLimpio = datos.primerNombre?.trim() || undefined;
    const segundoNombreLimpio = datos.segundoNombre?.trim() || undefined;
    const apellidoPaternoLimpio = datos.apellidoPaterno?.trim() || undefined;
    const apellidoMaternoLimpio = datos.apellidoMaterno?.trim() || undefined;

    const nombreLimpio =
      componerNombreUsuario({
        primerNombre: primerNombreLimpio,
        segundoNombre: segundoNombreLimpio,
        apellidoPaterno: apellidoPaternoLimpio,
        apellidoMaterno: apellidoMaternoLimpio,
      }) || (datos.nombreVisible?.trim() ?? '');

    const emailLimpio = datos.correo.trim().toLowerCase();
    if (!nombreLimpio || !emailLimpio) {
      return { exito: false, mensaje: 'Nombre 1, Apellido Paterno y correo electrónico son obligatorios.' };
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
    if (esMismoUsuarioActivo && datos.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'No puedes quitarte el rol de Administrador a tu propia cuenta activa.',
      };
    }

    const clubAsignado =
      datos.rol === 'INSTRUCTOR' && datos.clubId
        ? clubes.find(c => c.id === datos.clubId)
        : undefined;

    const usuarioEditado: Usuario = {
      ...actual,
      nombreVisible: nombreLimpio,
      primerNombre: primerNombreLimpio,
      segundoNombre: segundoNombreLimpio,
      apellidoPaterno: apellidoPaternoLimpio,
      apellidoMaterno: apellidoMaternoLimpio,
      correo: emailLimpio,
      rol: datos.rol,
      clubId: datos.rol === 'INSTRUCTOR' ? clubAsignado?.id : undefined,
      clubNombre: datos.rol === 'INSTRUCTOR' ? clubAsignado?.nombre : undefined,
    };

    setUsuarios(prev => prev.map(u => (u.id === usuarioId ? usuarioEditado : u)));

    if (firebaseConfigurado && auth?.currentUser) {
      guardarUsuarioFirestore(usuarioEditado).catch(err =>
        console.error('Error actualizando usuario en Firestore:', err)
      );
    }

    // Si es entrenador titular de un club, mantener correo sincronizado
    if (datos.rol === 'INSTRUCTOR' && clubAsignado && actual.correo.toLowerCase() === clubAsignado.email.toLowerCase()) {
      const clubSinc: Club = { ...clubAsignado, email: emailLimpio };
      setClubes(prev => prev.map(c => (c.id === clubAsignado.id ? clubSinc : c)));
      if (firebaseConfigurado && auth?.currentUser) {
        guardarClubFirestore(clubSinc).catch(err =>
          console.error('Error sincronizando correo de club en Firestore:', err)
        );
      }
    }

    return {
      exito: true,
      mensaje: `Usuario "${nombreLimpio}" actualizado correctamente.`,
    };
  };

  // 3c. Eliminar Usuario (Entrenador, Asistente Técnico o Usuario)
  const eliminarUsuario = (usuarioId: string) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede eliminar usuarios.',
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
    if (firebaseConfigurado && auth?.currentUser) {
      eliminarUsuarioFirestore(usuarioId).catch(err =>
        console.error('Error eliminando usuario en Firestore:', err)
      );
    }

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

  // Recalcular automáticamente la edad de todos los competidores y sus categorías
  // cuando cambia la fecha de inicio del evento (campeonato.fecha) o el campeonato activo
  useEffect(() => {
    const fechaInicioEvento = campeonato.fecha;
    if (!fechaInicioEvento) return;

    setCompetidores((prev) => {
      let huboCambio = false;
      const actualizados = prev.map((c) => {
        if (!idsCompetidoresDelCampeonato.has(c.id)) return c;
        if (!c.fechaNacimiento) return c;
        const edadAlInicio = calcularEdadAlEvento(c.fechaNacimiento, fechaInicioEvento);
        if (c.edad === edadAlInicio) return c;
        huboCambio = true;
        return { ...c, edad: edadAlInicio };
      });
      return huboCambio ? actualizados : prev;
    });

    setInscripciones((prev) => {
      let huboCambio = false;
      const actualizadas = prev.map((insc) => {
        if (insc.campeonatoId !== campeonato.id) return insc;
        const atleta = competidores.find((c) => c.id === insc.competidorId);
        if (!atleta || !atleta.fechaNacimiento) return insc;

        const modalidad: Modalidad = insc.categoriaId.toUpperCase().startsWith('POOMSAE_')
          ? 'POOMSAE'
          : 'KYORUGUI';

        const clasificacion = clasificarCompetidor({
          fechaNacimiento: atleta.fechaNacimiento,
          pesoKg: insc.pesoDeclarado || atleta.pesoDeclaradoKg,
          gradoCinturon: atleta.gradoCinturon,
          genero: atleta.genero,
          modalidad,
          fechaEvento: fechaInicioEvento,
        });

        const nuevaCatId =
          modalidad === 'POOMSAE'
            ? `POOMSAE_${clasificacion.rangoEdad}`
            : `${clasificacion.rangoEdad}_${clasificacion.divisionPeso || 'LIBRE'}`;

        if (insc.categoriaId === nuevaCatId) return insc;
        huboCambio = true;
        return { ...insc, categoriaId: nuevaCatId };
      });
      return huboCambio ? actualizadas : prev;
    });
  }, [campeonato.fecha, campeonato.id, competidores]);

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

  // Validación de permiso: Solo INSTRUCTOR o ADMINISTRADOR pueden registrar competidores
  const agregarCompetidorEInscribir = (datos: DatosInscripcionCompetidor) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR' && usuarioActual.rol !== 'INSTRUCTOR') {
      return { 
        exito: false, 
        mensaje: 'Acceso Denegado: Solo el Instructor del club o el Administrador pueden inscribir atletas.' 
      };
    }

    if (!campeonato?.id) {
      return {
        exito: false,
        mensaje: 'No hay un campeonato activo seleccionado para registrar la inscripción.',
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

    const modalidadesEfectivas: Modalidad[] = Array.isArray(datos.modalidades)
      ? Array.from(
          new Set(
            datos.modalidades.filter(
              (m): m is Modalidad => m === 'KYORUGUI' || m === 'POOMSAE'
            )
          )
        )
      : [datos.modalidad || 'KYORUGUI'];

    if (modalidadesEfectivas.length === 0) {
      return {
        exito: false,
        mensaje: 'Debe seleccionar al menos una modalidad (Kyorugui y/o Poomsae).',
      };
    }

    const fechaNacimientoEfectiva =
      datos.fechaNacimiento ||
      (typeof datos.edad === 'number' && datos.edad > 0
        ? estimarFechaNacimientoPorEdad(datos.edad, campeonato.fecha)
        : '');

    const pesoEfectivo =
      Number.isFinite(datos.pesoDeclaradoKg) && datos.pesoDeclaradoKg > 0
        ? datos.pesoDeclaradoKg
        : 0;

    const clasificacionesPorModalidad = modalidadesEfectivas.map((mod) => ({
      modalidad: mod,
      clasificacion: clasificarCompetidor({
        fechaNacimiento: fechaNacimientoEfectiva,
        edad: datos.edad,
        pesoKg: pesoEfectivo,
        gradoCinturon: datos.gradoCinturon,
        genero: datos.genero,
        modalidad: mod,
        fechaEvento: campeonato.fecha,
      }),
    }));

    const clasificacionInvalida = clasificacionesPorModalidad.find(
      (item) => !item.clasificacion.valido
    );

    if (clasificacionInvalida) {
      return {
        exito: false,
        mensaje: `Observación de clasificación (${clasificacionInvalida.modalidad}): ${clasificacionInvalida.clasificacion.observaciones.join(', ')}`,
      };
    }

    const clasificacionBase = clasificacionesPorModalidad[0].clasificacion;
    const nuevoId = `ATL_${Date.now()}`;
    const nombreCompleto = datos.nombre.trim();
    const apellidosCompletos = datos.apellidos.trim();
    const emailFinal = (datos.email || '').trim().toLowerCase() || generarEmailAutomatico(nombreCompleto, apellidosCompletos, nuevoId);
    const fechaHoy = new Date().toISOString().split('T')[0];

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
      edad: clasificacionBase.edadCalculada,
      genero: datos.genero,
      gradoCinturon: datos.gradoCinturon,
      categoriaGrado: clasificacionBase.categoriaGrado,
      pesoDeclaradoKg: pesoEfectivo,
    };

    const nuevasInscripciones: Inscripcion[] = clasificacionesPorModalidad.map(
      ({ modalidad: mod, clasificacion }) => ({
        id: `INSC_${campeonato.id}_${nuevoId}_${mod}`,
        competidorId: nuevoId,
        campeonatoId: campeonato.id,
        clubId: clubIdEfectivo,
        categoriaId:
          mod === 'POOMSAE'
            ? `POOMSAE_${clasificacion.rangoEdad}`
            : `${clasificacion.rangoEdad}_${clasificacion.divisionPeso || 'LIBRE'}`,
        pesoDeclarado: pesoEfectivo,
        estado: 'PENDIENTE',
        fechaRegistro: fechaHoy,
        observaciones: `Asignado a: ${clasificacion.descripcionCategoria}`,
      })
    );

    setCompetidores(prev => [...prev, nuevoCompetidor]);
    setInscripciones(prev => [...prev, ...nuevasInscripciones]);

    if (firebaseConfigurado && auth?.currentUser) {
      void guardarAtletasEInscripcionesFirestore([nuevoCompetidor], nuevasInscripciones)
        .then(() => setErrorSyncAtletas(null))
        .catch((err) => {
          console.error('Error guardando competidor e inscripción en Firestore:', err);
          setErrorSyncAtletas(err?.message || 'No se pudo guardar el competidor en Firestore');
        });
    }

    const resumenCategorias = clasificacionesPorModalidad
      .map(({ modalidad: mod, clasificacion }) =>
        mod === 'POOMSAE'
          ? `Poomsae (${clasificacion.descripcionCategoria})`
          : `Kyorugui (${clasificacion.descripcionCategoria})`
      )
      .join(' y ');

    const sufijoFirestore = firebaseConfigurado && auth?.currentUser ? ' (guardado en Cloud Firestore)' : '';

    return {
      exito: true,
      mensaje:
        clasificacionesPorModalidad.length > 1
          ? `Competidor inscrito en ambas modalidades: ${resumenCategorias}${sufijoFirestore}`
          : `Competidor clasificado con éxito en: ${resumenCategorias}${sufijoFirestore}`,
    };
  };

  // Registro masivo desde Excel para Entrenadores / Administrador
  const agregarCompetidoresMasivo = (lista: DatosInscripcionCompetidor[]) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR' && usuarioActual.rol !== 'INSTRUCTOR') {
      return {
        exito: false,
        registrados: 0,
        omitidos: lista.length,
        errores: ['Acceso Denegado: Solo el Instructor del club o el Administrador pueden inscribir atletas.'],
        mensaje: 'Acceso Denegado: Solo el Instructor del club o el Administrador pueden inscribir atletas.',
      };
    }

    if (!campeonato?.id) {
      const msg = 'No hay un campeonato activo seleccionado para registrar las inscripciones.';
      return {
        exito: false,
        registrados: 0,
        omitidos: lista.length,
        errores: [msg],
        mensaje: msg,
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

      const modalidadesEfectivas: Modalidad[] = Array.isArray(datos.modalidades)
        ? Array.from(
            new Set(
              datos.modalidades.filter(
                (m): m is Modalidad => m === 'KYORUGUI' || m === 'POOMSAE'
              )
            )
          )
        : [datos.modalidad || 'KYORUGUI'];

      if (modalidadesEfectivas.length === 0) {
        errores.push(
          `${datos.nombre} ${datos.apellidos}: Debe seleccionar al menos una modalidad (Kyorugui y/o Poomsae).`
        );
        return;
      }

      const fechaNacimientoEfectiva =
        datos.fechaNacimiento ||
        (typeof datos.edad === 'number' && datos.edad > 0
          ? estimarFechaNacimientoPorEdad(datos.edad, campeonato.fecha)
          : '');

      const pesoEfectivo =
        Number.isFinite(datos.pesoDeclaradoKg) && datos.pesoDeclaradoKg > 0
          ? datos.pesoDeclaradoKg
          : 0;

      const clasificacionesPorModalidad = modalidadesEfectivas.map((mod) => ({
        modalidad: mod,
        clasificacion: clasificarCompetidor({
          fechaNacimiento: fechaNacimientoEfectiva,
          edad: datos.edad,
          pesoKg: pesoEfectivo,
          gradoCinturon: datos.gradoCinturon,
          genero: datos.genero,
          modalidad: mod,
          fechaEvento: campeonato.fecha,
        }),
      }));

      const clasificacionInvalida = clasificacionesPorModalidad.find(
        (item) => !item.clasificacion.valido
      );

      if (clasificacionInvalida) {
        errores.push(
          `${datos.nombre} ${datos.apellidos} (${clasificacionInvalida.modalidad}): ${clasificacionInvalida.clasificacion.observaciones.join(', ')}`
        );
        return;
      }

      const clasificacionBase = clasificacionesPorModalidad[0].clasificacion;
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
        edad: clasificacionBase.edadCalculada,
        genero: datos.genero,
        gradoCinturon: datos.gradoCinturon,
        categoriaGrado: clasificacionBase.categoriaGrado,
        pesoDeclaradoKg: pesoEfectivo,
      });

      clasificacionesPorModalidad.forEach(({ modalidad: mod, clasificacion }) => {
        nuevasInscripciones.push({
          id: `INSC_${campeonato.id}_${nuevoId}_${mod}`,
          competidorId: nuevoId,
          campeonatoId: campeonato.id,
          clubId: clubIdEfectivo,
          categoriaId:
            mod === 'POOMSAE'
              ? `POOMSAE_${clasificacion.rangoEdad}`
              : `${clasificacion.rangoEdad}_${clasificacion.divisionPeso || 'LIBRE'}`,
          pesoDeclarado: pesoEfectivo,
          estado: 'PENDIENTE',
          fechaRegistro: hoy,
          observaciones: `Carga masiva Excel (${mod === 'POOMSAE' ? 'Poomsae' : 'Kyorugui'}) • ${clasificacion.descripcionCategoria}`,
        });
      });
    });

    if (nuevosCompetidores.length > 0) {
      setCompetidores(prev => [...prev, ...nuevosCompetidores]);
      setInscripciones(prev => [...prev, ...nuevasInscripciones]);

      if (firebaseConfigurado && auth?.currentUser) {
        void guardarAtletasEInscripcionesFirestore(nuevosCompetidores, nuevasInscripciones)
          .then(() => setErrorSyncAtletas(null))
          .catch((err) => {
            console.error('Error guardando carga masiva de atletas en Firestore:', err);
            setErrorSyncAtletas(err?.message || 'No se pudo guardar la carga masiva en Firestore');
          });
      }
    }

    const registrados = nuevosCompetidores.length;
    const totalInscripciones = nuevasInscripciones.length;
    const omitidos = errores.length;
    const sufijoFirestore = firebaseConfigurado && auth?.currentUser ? ' en Cloud Firestore' : '';

    return {
      exito: registrados > 0,
      registrados,
      omitidos,
      errores,
      mensaje:
        registrados > 0
          ? `Se registraron ${registrados} competidor${registrados === 1 ? '' : 'es'} (${totalInscripciones} inscripci${totalInscripciones === 1 ? 'ón' : 'ones'} en Kyorugui/Poomsae)${sufijoFirestore}${omitidos > 0 ? ` (${omitidos} omitidos por validación)` : ''}.`
          : `No se pudo registrar ningún competidor. ${errores[0] || ''}`,
    };
  };

  // Solo ADMINISTRADOR puede generar llaves
  const generarLlavesParaCategoria = (
    categoriaId: string,
    areaTatami: number,
    horaInicio: string = '10:00',
    duracionEstimadaMinutos: number = 10
  ) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      alert('Acceso Denegado: Solo el Administrador puede generar o modificar las llaves oficiales.');
      return false;
    }

    const esCatPoomsae = categoriaId.toUpperCase().includes('POOMSAE');
    const inscripcionesCat = inscripcionesDelCampeonato.filter(
      i => i.categoriaId === categoriaId && (esCatPoomsae || i.estado === 'APROBADA' || i.estado === 'PENDIENTE')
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
      combateNumeroInicio: combatesDelCampeonato.length + 100,
    });

    const idsCombatesAnteriores = combates
      .filter(c => c.campeonatoId === campeonato.id && c.categoriaId === categoriaId)
      .map(c => c.id);

    setCombates(prev => [
      ...prev.filter(c => !(c.campeonatoId === campeonato.id && c.categoriaId === categoriaId)),
      ...resultado.combates
    ]);

    if (firebaseConfigurado && auth?.currentUser) {
      void reemplazarCombatesCategoriaFirestore(idsCombatesAnteriores, resultado.combates).catch((err) => {
        console.error('Error guardando llaves en Firestore:', err);
      });
    }

    return true;
  };

  // Solo ASISTENTE_TECNICO_INSPECCION o ADMINISTRADOR pueden registrar pesaje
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

    if (usuarioActual.rol !== 'ASISTENTE_TECNICO_INSPECCION' && usuarioActual.rol !== 'ADMINISTRADOR') {
      const msg = 'Acceso Denegado: Solo el Asistente Técnico de Inspección/Pesaje puede validar pesos en báscula.';
      alert(msg);
      return resultadoErrorBase(msg);
    }

    const inscripcion = inscripciones.find(
      i => i.id === inscripcionId && i.campeonatoId === campeonato.id
    );
    if (!inscripcion) return resultadoErrorBase('Inscripción no encontrada en el campeonato activo.');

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

    const nuevoPesaje: AcreditacionPesaje = {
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
    };

    setPesajes(prev => ({
      ...prev,
      [inscripcionId]: nuevoPesaje,
    }));

    const nuevoEstadoInsc = aprobado ? 'APROBADA' : descalificado ? 'RECHAZADA' : 'OBSERVADA';
    setInscripciones(prev =>
      prev.map(i => (i.id === inscripcionId ? { ...i, estado: nuevoEstadoInsc } : i))
    );
    if (firebaseConfigurado && auth?.currentUser) {
      void guardarPesajeFirestore(nuevoPesaje)
        .then(() => setErrorSyncPesajes(null))
        .catch((err) => {
          console.error('Error guardando pesaje en Firestore:', err);
          setErrorSyncPesajes(err?.message || 'No se pudo guardar el pesaje en Cloud Firestore');
        });
      void guardarInscripcionFirestore({ ...inscripcion, estado: nuevoEstadoInsc }).catch((err) => {
        console.error('Error actualizando estado de inscripción tras pesaje en Firestore:', err);
      });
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

  // Reiniciar contador de intentos de pesaje (solo Administrador)
  const reiniciarIntentosPesaje = (inscripcionId: string) => {
    if (usuarioActual.rol !== 'ADMINISTRADOR') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede reiniciar los intentos de pesaje.',
      };
    }

    const inscripcion = inscripciones.find(
      i => i.id === inscripcionId && i.campeonatoId === campeonato.id
    );
    if (!inscripcion) {
      return { exito: false, mensaje: 'Inscripción no encontrada en el campeonato activo.' };
    }

    setPesajes(prev => {
      const copia = { ...prev };
      delete copia[inscripcionId];
      return copia;
    });
    setInscripciones(prev =>
      prev.map(i => (i.id === inscripcionId ? { ...i, estado: 'PENDIENTE' } : i))
    );
    if (firebaseConfigurado && auth?.currentUser) {
      void eliminarPesajeFirestore(inscripcionId)
        .then(() => setErrorSyncPesajes(null))
        .catch((err) => {
          console.error('Error eliminando registro de pesaje en Firestore:', err);
          setErrorSyncPesajes(err?.message || 'No se pudo reiniciar el pesaje en Cloud Firestore');
        });
      void guardarInscripcionFirestore({ ...inscripcion, estado: 'PENDIENTE' }).catch((err) => {
        console.error('Error reiniciando estado de inscripción en Firestore:', err);
      });
    }

    return {
      exito: true,
      mensaje: 'Intentos de pesaje reiniciados. El competidor puede realizar un nuevo pesaje en báscula.',
    };
  };

  // Subir / sincronizar todos los registros de pesaje del campeonato activo a Cloud Firestore (/pesajes)
  const sincronizarPesajesFirestore = async () => {
    if (usuarioActual.rol !== 'ADMINISTRADOR' && usuarioActual.rol !== 'ASISTENTE_TECNICO_INSPECCION') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador o Asistente de Inspección/Pesaje puede subir los pesajes a Firestore.',
      };
    }
    if (!firebaseConfigurado || !auth?.currentUser) {
      return {
        exito: false,
        mensaje: 'Debes iniciar sesión por "Ingreso Oficial" (Firebase Auth) para subir los pesajes a Cloud Firestore.',
      };
    }

    const listaPesajesCampeonato = Object.values(pesajesDelCampeonato);
    if (listaPesajesCampeonato.length === 0) {
      return {
        exito: false,
        mensaje: 'No existen registros de pesaje en este campeonato para subir a Firestore.',
      };
    }

    try {
      const totalSubidos = await migrarPesajesAFirestore(listaPesajesCampeonato);
      setPesajesSincronizadosFirestore(true);
      setErrorSyncPesajes(null);
      return {
        exito: true,
        mensaje: `Se subieron ${totalSubidos} registro${totalSubidos === 1 ? '' : 's'} de pesaje a Cloud Firestore (/pesajes).`,
      };
    } catch (err: any) {
      const detalle = err?.message || 'Verifique los permisos de Firestore.';
      console.error('Error subiendo pesajes a Firestore:', err);
      setErrorSyncPesajes(detalle);
      return {
        exito: false,
        mensaje: `No se pudo subir la base de pesaje a Firestore: ${detalle}`,
      };
    }
  };

  // Solo ASISTENTE_TECNICO_INSPECCION o ADMINISTRADOR pueden registrar inspección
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
    if (usuarioActual.rol !== 'ASISTENTE_TECNICO_INSPECCION' && usuarioActual.rol !== 'ADMINISTRADOR') {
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

  // Solo ASISTENTE_TECNICO_JUEZ o ADMINISTRADOR pueden modificar puntos
  const actualizarPuntosCombate = (combateId: string, puntosRojo: number, puntosAzul: number) => {
    if (usuarioActual.rol !== 'ASISTENTE_TECNICO_JUEZ' && usuarioActual.rol !== 'ADMINISTRADOR') {
      alert('Acceso Denegado: Solo el Juez / Asistente Técnico de Tatami puede registrar o modificar puntajes.');
      return;
    }

    const actual = combates.find(c => c.id === combateId && c.campeonatoId === campeonato.id);
    if (!actual) return;

    const combateActualizado: Combate = {
      ...actual,
      puntajeRojo: Math.max(0, puntosRojo),
      puntajeAzul: Math.max(0, puntosAzul),
      estado: 'EN_CURSO',
    };

    setCombates(prev => prev.map(c => (c.id === combateId ? combateActualizado : c)));

    if (firebaseConfigurado && auth?.currentUser) {
      void guardarCombatesFirestore([combateActualizado]).catch((err) => {
        console.error('Error guardando puntaje de combate en Firestore:', err);
      });
    }
  };

  const cambiarEstadoCombate = (combateId: string, nuevoEstado: Combate['estado']) => {
    if (usuarioActual.rol !== 'ASISTENTE_TECNICO_JUEZ' && usuarioActual.rol !== 'ADMINISTRADOR') {
      alert('Acceso Denegado: Solo el Juez o Administrador pueden cambiar el estado del combate.');
      return;
    }

    const actual = combates.find(c => c.id === combateId && c.campeonatoId === campeonato.id);
    if (!actual) return;

    const combateActualizado: Combate = { ...actual, estado: nuevoEstado };

    setCombates(prev => prev.map(c => (c.id === combateId ? combateActualizado : c)));

    if (firebaseConfigurado && auth?.currentUser) {
      void guardarCombatesFirestore([combateActualizado]).catch((err) => {
        console.error('Error guardando estado de combate en Firestore:', err);
      });
    }
  };

  const declararGanadorCombate = (
    combateId: string, 
    colorGanador: 'ROJO' | 'AZUL', 
    tipoVictoria: Combate['tipoVictoria'] = 'PUNTOS'
  ) => {
    if (usuarioActual.rol !== 'ASISTENTE_TECNICO_JUEZ' && usuarioActual.rol !== 'ADMINISTRADOR') {
      alert('Acceso Denegado: Solo el Asistente Técnico / Juez de Mesa puede oficializar el resultado.');
      return;
    }

    const actual = combates.find(c => c.id === combateId && c.campeonatoId === campeonato.id);
    if (!actual) return;

    const ganadorId = colorGanador === 'ROJO' ? actual.competidorRojoId : actual.competidorAzulId;
    const combateActualizado: Combate = {
      ...actual,
      ganadorId,
      colorGanador,
      tipoVictoria,
      estado: 'FINALIZADO',
    };

    const combatesModificados: Combate[] = [combateActualizado];
    let nextCombateActualizado: Combate | null = null;

    if (actual.siguienteCombateId) {
      const siguiente = combates.find(
        nc => nc.id === actual.siguienteCombateId && nc.campeonatoId === campeonato.id
      );
      if (siguiente) {
        const esEsquinaRoja = actual.posicionEnRonda % 2 === 0;
        const nombreGanador = colorGanador === 'ROJO' ? actual.nombreRojo : actual.nombreAzul;
        const clubGanador = colorGanador === 'ROJO' ? actual.clubRojoNombre : actual.clubAzulNombre;
        nextCombateActualizado = {
          ...siguiente,
          ...(esEsquinaRoja
            ? {
                competidorRojoId: ganadorId,
                nombreRojo: nombreGanador,
                clubRojoNombre: clubGanador,
              }
            : {
                competidorAzulId: ganadorId,
                nombreAzul: nombreGanador,
                clubAzulNombre: clubGanador,
              }),
        };
        combatesModificados.push(nextCombateActualizado);
      }
    }

    setCombates(prev =>
      prev.map(c => {
        if (c.id === combateActualizado.id) return combateActualizado;
        if (nextCombateActualizado && c.id === nextCombateActualizado.id) {
          return nextCombateActualizado;
        }
        return c;
      })
    );

    if (firebaseConfigurado && auth?.currentUser) {
      void guardarCombatesFirestore(combatesModificados).catch((err) => {
        console.error('Error guardando resultado oficial de combate en Firestore:', err);
      });
    }
  };

  const rankingClubes = useMemo(
    () => calcularRankingClubes(combatesDelCampeonato, clubes),
    [combatesDelCampeonato, clubes]
  );

  const rankingClubesKyorugui = useMemo(
    () => calcularRankingClubes(combatesDelCampeonato, clubes, 'KYORUGUI'),
    [combatesDelCampeonato, clubes]
  );

  const rankingClubesPoomsae = useMemo(
    () => calcularRankingClubes(combatesDelCampeonato, clubes, 'POOMSAE'),
    [combatesDelCampeonato, clubes]
  );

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
      atletasSincronizadosFirestore,
      errorSyncAtletas,
      pesajesSincronizadosFirestore,
      errorSyncPesajes,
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
      municipiosSincronizadosFirestore,
      categorias,
      campeonatosSincronizadosFirestore,
      cantidadCampeonatosEnFirestore,
      clubes,
      usuarios,
      competidores: competidoresDelCampeonato,
      inscripciones: inscripcionesDelCampeonato,
      pesajes: pesajesDelCampeonato,
      inspecciones: inspeccionesDelCampeonato,
      combates: combatesDelCampeonato,
      sorteosFormas,
      actualizarCampeonato,
      agregarCampeonato,
      seleccionarCampeonato,
      migrarCampeonatosFirestore,
      cambiarFaseCampeonato,
      actualizarAsignacionesAreas,
      corregirPesoInscripcion,
      editarInscripcionAtleta,
      eliminarInscripcionAtleta,
      eliminarInscripcionesMasivo,
      ajustarDatosAtletaAdmin,
      eliminarInscripcionAdmin,
      sortearFormasCategoria,
      limpiarSorteoFormasCategoria,
      agregarMunicipio,
      editarMunicipio,
      eliminarMunicipio,
      migrarMunicipiosFirestore,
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
      sincronizarPesajesFirestore,
      registrarInspeccion,
      actualizarPuntosCombate,
      cambiarEstadoCombate,
      declararGanadorCombate,
      rankingClubes,
      rankingClubesKyorugui,
      rankingClubesPoomsae,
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
