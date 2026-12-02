'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  Campeonato, 
  Club, 
  Competidor, 
  Combate, 
  Inscripcion, 
  AcreditacionPesaje, 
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
  CATEGORIAS_INICIALES
} from '@/lib/mockData';
import { clasificarCompetidor } from '@/core/rules/classificationEngine';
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

interface ChampionshipContextType {
  campeonato: Campeonato;
  campeonatos: Campeonato[];
  usuarioActual: Usuario;
  sesionIniciada: boolean;
  cargandoAuth: boolean;
  firebaseConfigurado: boolean;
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
  clubes: Club[];
  usuarios: Usuario[];
  competidores: Competidor[];
  inscripciones: Inscripcion[];
  pesajes: Record<string, AcreditacionPesaje>;
  inspecciones: Record<string, InspeccionEquipo>;
  combates: Combate[];
  
  // Acciones exclusivas del Administrador (Presidente ADTKDLP)
  actualizarCampeonato: (datos: Partial<Campeonato>) => { exito: boolean; mensaje: string };
  agregarCampeonato: (datos: Omit<Campeonato, 'id'>) => { exito: boolean; mensaje: string };
  seleccionarCampeonato: (campeonatoId: string) => void;
  cambiarFaseCampeonato: (nuevaFase: FaseCampeonato) => { exito: boolean; mensaje: string };
  actualizarAsignacionesAreas: (config: ConfiguracionAsignaciones) => { exito: boolean; mensaje: string };
  corregirPesoInscripcion: (inscripcionId: string, nuevoPesoKg: number) => { exito: boolean; mensaje: string };

  agregarMunicipio: (datos: { nombre: string; municipio: string }) => { exito: boolean; mensaje: string };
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
  toggleEstadoClub: (clubId: string) => { exito: boolean; mensaje: string };

  registrarUsuarioDesdeAdmin: (datos: {
    nombre: string;
    email: string;
    rol: RolUsuario;
    clubId?: string;
    password?: string;
  }) => Promise<{ exito: boolean; mensaje: string }>;

  actualizarRolUsuario: (
    usuarioId: string,
    nuevoRol: RolUsuario,
    clubId?: string
  ) => Promise<{ exito: boolean; mensaje: string }>;
  toggleEstadoUsuario: (usuarioId: string) => { exito: boolean; mensaje: string };
  
  // Acciones protegidas por rol
  agregarCompetidorEInscribir: (datos: {
    nombre: string;
    apellidos: string;
    ci: string;
    email: string; // Nuevo campo de email para el competidor
    fechaNacimiento: string;
    genero: 'MASCULINO' | 'FEMENINO';
    gradoCinturon: string;
    pesoDeclaradoKg: number;
    clubId: string;
  }) => { exito: boolean; mensaje: string };

  generarLlavesParaCategoria: (
    categoriaId: string,
    areaTatami: number,
    horaInicio?: string,
    duracionEstimadaMinutos?: number
  ) => boolean;
  
  registrarPesaje: (inscripcionId: string, pesoOficialKg: number, observaciones?: string) => boolean;
  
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
  
  // Estado de sesión y usuario actual
  const [sesionIniciada, setSesionIniciada] = useState<boolean>(false);
  const [usuarioActual, setUsuarioActual] = useState<Usuario>(USUARIOS_DEMO[0]);
  const [cargandoAuth, setCargandoAuth] = useState<boolean>(false);
  const [vistaActiva, setVistaActiva] = useState<string>('reportes');
  const firebaseConfigurado = esFirebaseConfigurado();
  
  const [municipios, setMunicipios] = useState<AsociacionMunicipal[]>(ASOCIACIONES_INICIALES);
  const [categorias, setCategorias] = useState<CategoriaCompetencia[]>(CATEGORIAS_INICIALES);
  const [categoriasSincronizadasFirestore, setCategoriasSincronizadasFirestore] = useState<boolean>(false);
  const [cantidadCategoriasEnFirestore, setCantidadCategoriasEnFirestore] = useState<number>(0);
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
    if (!sesionIniciada || !firebaseConfigurado || !auth?.currentUser) {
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
  }, [sesionIniciada, firebaseConfigurado, usuarioActual.id]);

  // Iniciar sesión con Correo y Contraseña en Firebase Authentication
  const iniciarSesionEmailPassword = async (email: string, password: string) => {
    try {
      const usuario = await iniciarSesionConEmailYPasswordFirebase(email, password, clubes, competidores);
      setUsuarioActual(usuario);
      setSesionIniciada(true);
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
    setUsuarioActual(USUARIOS_DEMO[4]);
    setSesionIniciada(false);
  };

  const puedeVerModulo = (modulo: ModuloSistema): boolean => {
    return verificarPermisoModulo(usuarioActual.rol, modulo);
  };

  // Gestión de Campeonatos (Exclusivo Administrador / Presidente)
  const actualizarCampeonato = (datos: Partial<Campeonato>) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede modificar el campeonato.' };
    }
    setCampeonatos(prev => prev.map(c => (c.id === campeonato.id ? { ...c, ...datos } : c)));
    return { exito: true, mensaje: 'Datos del campeonato actualizados correctamente.' };
  };

  const agregarCampeonato = (datos: Omit<Campeonato, 'id'>) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede crear campeonatos.' };
    }
    const nuevoCamp: Campeonato = {
      ...datos,
      id: `CAMP_${Date.now()}`,
      faseActual: datos.faseActual ?? 1,
      asignaciones: datos.asignaciones ?? {
        juezPorArea: {},
        modoInspeccion: 'GLOBAL',
        inspectorGlobalId: '',
        inspectorPorArea: {},
      },
    };
    setCampeonatos(prev => [...prev, nuevoCamp]);
    setCampeonatoActivoId(nuevoCamp.id);
    return { exito: true, mensaje: `Campeonato "${nuevoCamp.nombre}" registrado y activado correctamente.` };
  };

  const seleccionarCampeonato = (campeonatoId: string) => {
    if (campeonatos.some(c => c.id === campeonatoId)) {
      setCampeonatoActivoId(campeonatoId);
    }
  };

  // Control de Fases de Desarrollo del Campeonato (Fases 1 a 8)
  const cambiarFaseCampeonato = (nuevaFase: FaseCampeonato) => {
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
      5: 'CONGRESILLO',
      6: 'CONGRESILLO',
      7: 'EN_CURSO',
      8: 'FINALIZADO',
    };

    setCampeonatos(prev =>
      prev.map(c =>
        c.id === campeonato.id
          ? { ...c, faseActual: nuevaFase, estado: estadoPorFase[nuevaFase] }
          : c
      )
    );

    return {
      exito: true,
      mensaje: `El campeonato pasó oficialmente a la Fase ${nuevaFase} de 8.`,
    };
  };

  // Fase 6: Asignación de jueces por área e inspección (global o por área)
  const actualizarAsignacionesAreas = (config: ConfiguracionAsignaciones) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede asignar asistentes técnicos y de inspección.',
      };
    }

    setCampeonatos(prev =>
      prev.map(c =>
        c.id === campeonato.id ? { ...c, asignaciones: config } : c
      )
    );

    return {
      exito: true,
      mensaje: `Asignación de áreas y personal técnico guardada (Inspección: ${
        config.modoInspeccion === 'GLOBAL' ? 'Global' : 'Por Área'
      }).`,
    };
  };

  // Fase 3 (Congresillo Técnico): Corregir peso declarado y recalcular categoría automáticamente
  const corregirPesoInscripcion = (inscripcionId: string, nuevoPesoKg: number) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return {
        exito: false,
        mensaje: 'Acceso Denegado: Solo el Administrador puede ajustar pesos en Congresillo Técnico.',
      };
    }
    if (!nuevoPesoKg || nuevoPesoKg <= 0) {
      return { exito: false, mensaje: 'Ingrese un peso válido mayor a 0 kg.' };
    }

    const insc = inscripciones.find(i => i.id === inscripcionId);
    if (!insc) return { exito: false, mensaje: 'Inscripción no encontrada.' };

    const atleta = competidores.find(c => c.id === insc.competidorId);
    if (!atleta) return { exito: false, mensaje: 'Competidor no encontrado.' };

    const clasificacion = clasificarCompetidor({
      fechaNacimiento: atleta.fechaNacimiento,
      pesoKg: nuevoPesoKg,
      gradoCinturon: atleta.gradoCinturon,
      genero: atleta.genero,
      modalidad: 'KYORUGUI',
      fechaEvento: campeonato.fecha,
    });

    if (!clasificacion.valido) {
      return {
        exito: false,
        mensaje: `Observación: ${clasificacion.observaciones.join(', ')}`,
      };
    }

    const nuevaCatId = clasificacion.rangoEdad + '_' + (clasificacion.divisionPeso || 'LIBRE');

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

  const eliminarMunicipio = (municipioId: string) => {
    if (usuarioActual.rol !== 'PRESIDENTE') {
      return { exito: false, mensaje: 'Acceso Denegado: Solo el Administrador puede eliminar municipios.' };
    }
    setMunicipios(prev => prev.filter(m => m.id !== municipioId));
    return { exito: true, mensaje: 'Municipio eliminado correctamente.' };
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

  // Validación de permiso: Solo INSTRUCTOR o PRESIDENTE pueden registrar competidores
  const agregarCompetidorEInscribir = (datos: {
    nombre: string;
    apellidos: string;
    ci: string;
    email: string;
    fechaNacimiento: string;
    genero: 'MASCULINO' | 'FEMENINO';
    gradoCinturon: string;
    pesoDeclaradoKg: number;
    clubId: string;
  }) => {
    if (usuarioActual.rol !== 'PRESIDENTE' && usuarioActual.rol !== 'INSTRUCTOR') {
      return { 
        exito: false, 
        mensaje: 'Acceso Denegado: Solo el Instructor del club o el Presidente pueden inscribir atletas.' 
      };
    }

    const clasificacion = clasificarCompetidor({
      fechaNacimiento: datos.fechaNacimiento,
      pesoKg: datos.pesoDeclaradoKg,
      gradoCinturon: datos.gradoCinturon,
      genero: datos.genero,
      modalidad: 'KYORUGUI',
      fechaEvento: campeonato.fecha,
    });

    if (!clasificacion.valido) {
      return { 
        exito: false, 
        mensaje: `Observación de clasificación: ${clasificacion.observaciones.join(', ')}` 
      };
    }

    const nuevoId = `ATL_${Date.now()}`;
    const nuevoCompetidor: Competidor = {
      id: nuevoId,
      clubId: datos.clubId,
      nombre: datos.nombre,
      apellidos: datos.apellidos,
      ci: datos.ci,
      email: datos.email.trim().toLowerCase(),
      fechaNacimiento: datos.fechaNacimiento,
      genero: datos.genero,
      gradoCinturon: datos.gradoCinturon,
      categoriaGrado: clasificacion.categoriaGrado,
      pesoDeclaradoKg: datos.pesoDeclaradoKg,
    };

    const nuevaInscripcion: Inscripcion = {
      id: `INSC_${nuevoId}`,
      competidorId: nuevoId,
      campeonatoId: campeonato.id,
      clubId: datos.clubId,
      categoriaId: clasificacion.rangoEdad + '_' + (clasificacion.divisionPeso || 'LIBRE'),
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
  const registrarPesaje = (inscripcionId: string, pesoOficialKg: number, observaciones?: string) => {
    if (usuarioActual.rol !== 'ASISTENTE_TECNICO_INSPECCION' && usuarioActual.rol !== 'PRESIDENTE') {
      alert('Acceso Denegado: Solo el Asistente Técnico de Inspección/Pesaje puede validar pesos en báscula.');
      return false;
    }

    const inscripcion = inscripciones.find(i => i.id === inscripcionId);
    if (!inscripcion) return false;

    const atleta = competidores.find(c => c.id === inscripcion.competidorId);
    if (!atleta) return false;

    const clasificacion = clasificarCompetidor({
      fechaNacimiento: atleta.fechaNacimiento,
      pesoKg: pesoOficialKg,
      gradoCinturon: atleta.gradoCinturon,
      genero: atleta.genero,
      modalidad: 'KYORUGUI',
      fechaEvento: campeonato.fecha,
    });

    const aprobado = clasificacion.valido;

    setPesajes(prev => ({
      ...prev,
      [inscripcionId]: {
        id: `PES_${inscripcionId}`,
        inscripcionId,
        pesoOficialKg,
        pesajeAprobado: aprobado,
        carnetIdentidadVerificado: true,
        certificadoGradoVerificado: true,
        cartaDeslindeFirmada: true,
        habilitado: aprobado,
        observaciones: aprobado ? 'Pesaje conforme' : `Exceso de peso (${observaciones || ''})`,
        fechaPesaje: new Date().toLocaleTimeString(),
      }
    }));

    if (aprobado) {
      setInscripciones(prev => prev.map(i => i.id === inscripcionId ? { ...i, estado: 'APROBADA' } : i));
    } else {
      setInscripciones(prev => prev.map(i => i.id === inscripcionId ? { ...i, estado: 'OBSERVADA' } : i));
    }

    return aprobado;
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
      cambiarFaseCampeonato,
      actualizarAsignacionesAreas,
      corregirPesoInscripcion,
      agregarMunicipio,
      eliminarMunicipio,
      agregarCategoria,
      actualizarCategoria,
      eliminarCategoria,
      migrarCatalogoCategoriasFirestore,
      agregarClub,
      toggleEstadoClub,
      registrarUsuarioDesdeAdmin,
      actualizarRolUsuario,
      toggleEstadoUsuario,
      agregarCompetidorEInscribir,
      generarLlavesParaCategoria,
      registrarPesaje,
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
