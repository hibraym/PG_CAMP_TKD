'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useChampionship } from '@/context/ChampionshipContext';
import {
  ClaveFaseCronograma,
  FaseCampeonato,
  ConfiguracionAsignaciones,
  ModoInspeccion,
  Genero,
  Modalidad,
  TOTAL_FASES_CAMPEONATO,
} from '@/types';
import {
  detectarPlataformaReunion,
  formatearRangoFaseResumen,
  normalizarUrlReunion,
  obtenerCronogramaDesdeCampeonato,
} from '@/lib/cronogramaFases';
import CronogramaTimeline from '@/components/ui/CronogramaTimeline';
import { EditarInscripcionModal } from '@/components/views/EditarInscripcionModal';
import { ExcelImportPanel } from '@/components/views/ExcelImportPanel';
import DatePickerCalendar from '@/components/ui/DatePickerCalendar';
import { evaluarPermisoEdicionCongresillo } from '@/lib/inscripcionValidation';
import {
  calcularEdadAlEvento,
  clasificarCompetidor,
  GRADOS_CINTURON_POR_CATEGORIA,
} from '@/core/rules/classificationEngine';
import {
  agruparAtletasPorCategoria,
  BADGE_GRADO_ESTILO,
  detectarModalidadInscripcion,
} from '@/lib/agruparPorCategoria';
import {
  Flag,
  Trophy,
  UserPlus,
  SlidersHorizontal,
  GitBranch,
  Scale,
  MapPin,
  Swords,
  FileBarChart2,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  Lock,
  Unlock,
  Globe,
  Layers,
  Save,
  AlertCircle,
  ExternalLink,
  Search,
  ShieldCheck,
  Award,
  Pencil,
  Trash2,
  FileSpreadsheet,
  Sparkles,
  Video,
  Copy,
} from 'lucide-react';

interface DefinicionFase {
  numero: FaseCampeonato;
  tituloCorto: string;
  titulo: string;
  subtitulo: string;
  descripcion: string;
  icono: React.ComponentType<{ className?: string }>;
  colorBadge: string;
  colorActivo: string;
  actividades: string[];
  claveCronograma?: ClaveFaseCronograma;
}

const FASES_CAMPEONATO: DefinicionFase[] = [
  {
    numero: 1,
    tituloCorto: 'Creación',
    titulo: '1ra Fase: Creación del Campeonato',
    subtitulo: 'Configuración institucional, sede, categorías y clubes',
    descripcion:
      'Apertura oficial del campeonato departamental: definición de sede, cronograma de fechas y horarios, cantidad de tatamis, categorías reglamentarias WT y afiliación de clubes.',
    icono: Trophy,
    colorBadge: 'text-amber-300 bg-amber-500/15 border-amber-400/35',
    colorActivo: 'from-amber-500 to-orange-600',
    actividades: [
      'Definir nombre oficial, cronograma con fecha/hora de inicio y fin, sede y número de áreas (tatamis)',
      'Aplicar las categorías reglamentarias WT / FBT directamente desde el motor de reglas',
      'Registrar municipios, clubes afiliados y cuentas de entrenadores',
    ],
  },
  {
    numero: 2,
    tituloCorto: 'Inscripción',
    titulo: '2da Fase: Inscripción de Atletas',
    subtitulo: 'Registro por entrenadores con clasificación automática',
    descripcion:
      'Los entrenadores ingresan con su cuenta de Google y registran a los competidores de su club con asignación automática por edad, peso declarado, género y grado de cinturón.',
    icono: UserPlus,
    colorBadge: 'text-sky-300 bg-sky-500/15 border-sky-400/35',
    colorActivo: 'from-sky-500 to-blue-600',
    claveCronograma: 'inscripciones',
    actividades: [
      'Habilitar el registro de atletas a todos los clubes afiliados',
      'Clasificación automática en Fomento, Inicial, Intermedio y Avanzado',
      'Verificación de correo, C.I. y peso declarado de cada deportista',
    ],
  },
  {
    numero: 3,
    tituloCorto: 'Cong. Kyorugui',
    titulo: '3ra Fase: Congresillo Kyorugui',
    subtitulo: 'Ajuste de inscripciones de combate y corrección de pesos',
    descripcion:
      'Reunión técnica de Kyorugui con entrenadores y delegados para revisar nóminas de combate, corregir pesos declarados, reubicar divisiones de peso y subsanar observaciones.',
    icono: SlidersHorizontal,
    colorBadge: 'text-indigo-300 bg-indigo-500/15 border-indigo-400/35',
    colorActivo: 'from-indigo-500 to-violet-600',
    claveCronograma: 'congresilloKyorugui',
    actividades: [
      'Revisar listados de inscritos de Kyorugui por club y división reglamentaria',
      'Corregir pesos declarados y recalcular automáticamente la categoría',
      'Validar observaciones pendientes previo al cierre de inscripciones',
    ],
  },
  {
    numero: 4,
    tituloCorto: 'Cong. Poomsae',
    titulo: '4ta Fase: Congresillo de Poomsae',
    subtitulo: 'Revisión de nóminas, grados, categorías y formas de Poomsae',
    descripcion:
      'Reunión técnica específica de Poomsae con delegados y entrenadores para validar inscripciones de formas, verificar rangos de edad, categorías de grado y conformar el orden de presentación.',
    icono: Sparkles,
    colorBadge: 'text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-400/35',
    colorActivo: 'from-fuchsia-500 to-purple-600',
    claveCronograma: 'congresilloPoomsae',
    actividades: [
      'Verificar nóminas de atletas inscritos en modalidad Poomsae por edad y grado',
      'Subsanar altas, cambios de grado o correcciones exclusivas del Administrador',
      'Confirmar categorías oficiales y secuencia de presentación de Poomsae',
    ],
  },
  {
    numero: 5,
    tituloCorto: 'Cierre y Sorteo',
    titulo: '5ta Fase: Cierre de Inscripciones y Sorteo de Llaves',
    subtitulo: 'Bloqueo de registros y generación oficial de llaves WT',
    descripcion:
      'Se cierran oficialmente las inscripciones para todos los clubes y se ejecuta el algoritmo de sorteo de llaves de eliminación directa con distribución de byes y protección de compañeros de club.',
    icono: GitBranch,
    colorBadge: 'text-orange-300 bg-orange-500/15 border-orange-400/35',
    colorActivo: 'from-orange-500 to-rose-600',
    actividades: [
      'Cierre oficial de inscripciones (solo lectura para entrenadores)',
      'Generación de llaves oficiales por categoría (eliminación directa WT)',
      'Verificación de separación de clubes en primera ronda y byes',
    ],
  },
  {
    numero: 6,
    tituloCorto: 'Pesaje y Docs',
    titulo: '6ta Fase: Pesaje y Recepción de Documentos',
    subtitulo: 'Báscula oficial y acreditación documental',
    descripcion:
      'Control oficial de peso en báscula según la división reglamentaria y recepción de documentos obligatorios (C.I., certificado de grado y carta de deslinde firmada).',
    icono: Scale,
    colorBadge: 'text-teal-300 bg-teal-500/15 border-teal-400/35',
    colorActivo: 'from-teal-500 to-emerald-600',
    claveCronograma: 'pesaje',
    actividades: [
      'Registro oficial de peso en báscula por el Asistente de Inspección',
      'Verificación de Carnet de Identidad, certificado de grado y carta de deslinde',
      'Habilitación oficial de competidores aptos para ingresar a combate',
    ],
  },
  {
    numero: 7,
    tituloCorto: 'Áreas y Personal',
    titulo: '7ma Fase: Asignación de Áreas, Horarios y Asistentes',
    subtitulo: 'Tatamis, cronograma, jueces por área e inspección global o por área',
    descripcion:
      'Organización operativa previa al inicio: asignación de áreas de competencia y horarios estimados, designación de asistentes técnicos (jueces) por tatami y configuración de inspección de equipos (global o por área).',
    icono: MapPin,
    colorBadge: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/35',
    colorActivo: 'from-cyan-500 to-blue-600',
    actividades: [
      'Asignar categorías y horarios a cada área de competencia (tatami)',
      'Designar Asistentes Técnicos (Jueces de Mesa) por cada área',
      'Configurar control de inspección en modo Global o Por Área',
    ],
  },
  {
    numero: 8,
    tituloCorto: 'Desarrollo',
    titulo: '8va Fase: Desarrollo del Campeonato',
    subtitulo: 'Combates en vivo, marcadores y control de protección',
    descripcion:
      'Jornada oficial en curso: inspección previa de equipos de protección obligatorios, pantalla de llamados por tatami, marcador digital en mesa de juez y avance automático en llaves.',
    icono: Swords,
    colorBadge: 'text-rose-300 bg-rose-500/15 border-rose-400/35',
    colorActivo: 'from-rose-500 to-red-600',
    claveCronograma: 'evento',
    actividades: [
      'Verificación de equipos de protección (casco, peto, bucal, guantes, espinilleras, empeineras)',
      'Control de puntajes y declaración de ganadores en Mesa de Juez',
      'Seguimiento en tiempo real de tatamis y llamados en Reportes → Horarios',
    ],
  },
  {
    numero: 9,
    tituloCorto: 'Resultados',
    titulo: '9na Fase: Informe de Resultados',
    subtitulo: 'Medallero final, ranking de clubes y reportes oficiales',
    descripcion:
      'Cierre del campeonato con emisión de reportes finales: medallero de oro, plata y bronce, ranking general por clubes (15 / 7 / 3 pts) y llaves oficiales completas listas para impresión.',
    icono: FileBarChart2,
    colorBadge: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/35',
    colorActivo: 'from-emerald-500 to-teal-600',
    actividades: [
      'Consolidación del medallero y ranking final por club y municipio',
      'Verificación de llaves finalizadas y ganadores por categoría',
      'Impresión de reportes oficiales de Ranking, Horarios y Llaves',
    ],
  },
];

export const FasesCampeonatoView: React.FC = () => {
  const router = useRouter();
  const {
    campeonato,
    campeonatosSincronizadosFirestore,
    cantidadCampeonatosEnFirestore,
    usuarioActual,
    clubes,
    categorias,
    competidores,
    inscripciones,
    pesajes,
    inspecciones,
    combates,
    usuarios,
    rankingClubes,
    cambiarFaseCampeonato,
    actualizarAsignacionesAreas,
    corregirPesoInscripcion,
    editarInscripcionAtleta,
    eliminarInscripcionAtleta,
    agregarCompetidorEInscribir,
    agregarCompetidoresMasivo,
    setVistaActiva,
  } = useChampionship();

  const esAdmin = usuarioActual.rol === 'ADMINISTRADOR';
  const faseActual: FaseCampeonato = campeonato.faseActual ?? 1;
  const permisoEdicionCongresillo = evaluarPermisoEdicionCongresillo(campeonato, usuarioActual.rol);
  const cronogramaCampeonato = obtenerCronogramaDesdeCampeonato(campeonato);

  // Fase seleccionada para visualizar detalles (sincroniza inicialmente con la fase activa)
  const [faseVista, setFaseVista] = useState<FaseCampeonato>(faseActual);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  // Estado para Fase 3: Congresillo (corrección rápida de pesos, edición, alta, eliminación y Excel por club)
  const [busquedaCongresillo, setBusquedaCongresillo] = useState('');
  const [pesosEditables, setPesosEditables] = useState<Record<string, string>>({});
  const [inscripcionEditandoId, setInscripcionEditandoId] = useState<string | null>(null);
  const [panelCongresilloActivo, setPanelCongresilloActivo] = useState<'NINGUNO' | 'ALTA' | 'EXCEL'>('NINGUNO');
  const [clubCongresilloId, setClubCongresilloId] = useState<string>(clubes[0]?.id || '');

  // Formulario rápido de alta de atleta en Congresillo (solo Administrador)
  const [nuevoPrimerNombre, setNuevoPrimerNombre] = useState('');
  const [nuevoSegundoNombre, setNuevoSegundoNombre] = useState('');
  const [nuevoApellidoPaterno, setNuevoApellidoPaterno] = useState('');
  const [nuevoApellidoMaterno, setNuevoApellidoMaterno] = useState('');
  const [nuevaFechaNac, setNuevaFechaNac] = useState('2013-05-15');
  const [nuevoGenero, setNuevoGenero] = useState<Genero>('MASCULINO');
  const [nuevoGrado, setNuevoGrado] = useState('Rojo');
  const [nuevoPesoInput, setNuevoPesoInput] = useState('51.5');
  const [nuevoCi, setNuevoCi] = useState('');
  const [nuevoEmail, setNuevoEmail] = useState('');
  const [nuevoIncluyeKyorugui, setNuevoIncluyeKyorugui] = useState(true);
  const [nuevoIncluyePoomsae, setNuevoIncluyePoomsae] = useState(false);

  useEffect(() => {
    if (faseVista === 4) {
      setNuevoIncluyeKyorugui(false);
      setNuevoIncluyePoomsae(true);
      setNuevoPesoInput('');
    } else if (faseVista === 3) {
      setNuevoIncluyeKyorugui(true);
      setNuevoIncluyePoomsae(false);
    }
  }, [faseVista]);

  const clubCongresilloEfectivoId = clubCongresilloId || clubes[0]?.id || '';
  const clubCongresilloActual = clubes.find((c) => c.id === clubCongresilloEfectivoId);
  const modalidadesNuevoCongresillo: Modalidad[] = [
    ...(nuevoIncluyeKyorugui ? (['KYORUGUI'] as Modalidad[]) : []),
    ...(nuevoIncluyePoomsae ? (['POOMSAE'] as Modalidad[]) : []),
  ];

  const nuevoPesoNumerico = parseFloat(nuevoPesoInput.replace(',', '.'));
  const nuevoPesoValido = Number.isFinite(nuevoPesoNumerico) && nuevoPesoNumerico > 0 ? nuevoPesoNumerico : 0;

  const clasificacionNuevoKyorugui = nuevoIncluyeKyorugui
    ? clasificarCompetidor({
        fechaNacimiento: nuevaFechaNac,
        pesoKg: nuevoPesoValido,
        gradoCinturon: nuevoGrado,
        genero: nuevoGenero,
        modalidad: 'KYORUGUI',
        fechaEvento: campeonato.fecha,
      })
    : null;

  const clasificacionNuevoPoomsae = nuevoIncluyePoomsae
    ? clasificarCompetidor({
        fechaNacimiento: nuevaFechaNac,
        pesoKg: nuevoPesoValido,
        gradoCinturon: nuevoGrado,
        genero: nuevoGenero,
        modalidad: 'POOMSAE',
        fechaEvento: campeonato.fecha,
      })
    : null;

  const clasificacionNuevoCongresillo = clasificacionNuevoKyorugui || clasificacionNuevoPoomsae;
  const nuevoCongresilloValido =
    modalidadesNuevoCongresillo.length > 0 &&
    (!nuevoIncluyeKyorugui || Boolean(clasificacionNuevoKyorugui?.valido)) &&
    (!nuevoIncluyePoomsae || Boolean(clasificacionNuevoPoomsae?.valido));

  const inscripcionEnEdicion = inscripcionEditandoId
    ? inscripciones.find((i) => i.id === inscripcionEditandoId) || null
    : null;
  const atletaEnEdicion = inscripcionEnEdicion
    ? competidores.find((c) => c.id === inscripcionEnEdicion.competidorId) || null
    : null;

  // Estado para Fase 6: Asignación de Áreas, Jueces e Inspección (Global / Por Área)
  const [juezPorArea, setJuezPorArea] = useState<Record<number, string>>(
    campeonato.asignaciones?.juezPorArea || {}
  );
  const [modoInspeccion, setModoInspeccion] = useState<ModoInspeccion>(
    campeonato.asignaciones?.modoInspeccion || 'GLOBAL'
  );
  const [inspectorGlobalId, setInspectorGlobalId] = useState<string>(
    campeonato.asignaciones?.inspectorGlobalId || ''
  );
  const [inspectorPorArea, setInspectorPorArea] = useState<Record<number, string>>(
    campeonato.asignaciones?.inspectorPorArea || {}
  );

  useEffect(() => {
    setJuezPorArea(campeonato.asignaciones?.juezPorArea || {});
    setModoInspeccion(campeonato.asignaciones?.modoInspeccion || 'GLOBAL');
    setInspectorGlobalId(campeonato.asignaciones?.inspectorGlobalId || '');
    setInspectorPorArea(campeonato.asignaciones?.inspectorPorArea || {});
  }, [campeonato.id, campeonato.asignaciones]);

  const infoFaseActual = FASES_CAMPEONATO.find((f) => f.numero === faseActual) || FASES_CAMPEONATO[0];
  const infoFaseVista = FASES_CAMPEONATO.find((f) => f.numero === faseVista) || FASES_CAMPEONATO[0];
  const IconoVista = infoFaseVista.icono;

  const progresoPorcentaje = Math.round((faseActual / TOTAL_FASES_CAMPEONATO) * 100);
  const tatamis = Array.from({ length: campeonato.numeroTatamis || 3 }, (_, idx) => idx + 1);

  // Personal técnico elegible para Fase 6
  const juecesDisponibles = usuarios.filter(
    (u) => u.rol === 'ASISTENTE_TECNICO_JUEZ' || u.rol === 'ADMINISTRADOR'
  );
  const inspectoresDisponibles = usuarios.filter(
    (u) => u.rol === 'ASISTENTE_TECNICO_INSPECCION' || u.rol === 'ADMINISTRADOR'
  );

  // Métricas en vivo del campeonato
  const categoriasConLlaves = Array.from(new Set(combates.map((c) => c.categoriaId))).length;
  const inscripcionesKyorugui = inscripciones.filter(
    (i) => detectarModalidadInscripcion(i.categoriaId) === 'KYORUGUI'
  );
  const pesadosAprobados = inscripcionesKyorugui.filter((i) => pesajes[i.id]?.pesajeAprobado).length;
  const inspeccionesOk = Object.values(inspecciones).filter((ins) => ins.conforme).length;
  const combatesEnCurso = combates.filter((c) => c.estado === 'EN_CURSO').length;
  const combatesFinalizados = combates.filter((c) => c.estado === 'FINALIZADO').length;

  const handleCambiarFase = async (nuevaFase: FaseCampeonato) => {
    setMensaje(null);
    const res = await cambiarFaseCampeonato(nuevaFase);
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (res.exito) {
      setFaseVista(nuevaFase);
    }
  };

  const handleGuardarAsignaciones = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    const config: ConfiguracionAsignaciones = {
      juezPorArea,
      modoInspeccion,
      inspectorGlobalId,
      inspectorPorArea,
    };
    const res = await actualizarAsignacionesAreas(config);
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
  };

  const handleCorregirPeso = (inscripcionId: string, pesoActual: number) => {
    setMensaje(null);
    const valorStr = pesosEditables[inscripcionId];
    const nuevoPeso = valorStr !== undefined ? parseFloat(valorStr) : pesoActual;
    const res = corregirPesoInscripcion(inscripcionId, nuevoPeso);
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
  };

  const handleEliminarInscripcionCongresillo = (inscripcionId: string, nombreAtleta: string) => {
    if (!permisoEdicionCongresillo.puedeEditar) return;
    const confirmado = window.confirm(
      `¿Confirmas eliminar al atleta "${nombreAtleta}" de las inscripciones del campeonato?`
    );
    if (!confirmado) return;
    setMensaje(null);
    const res = eliminarInscripcionAtleta(inscripcionId);
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
  };

  const handleAdicionarAtletaCongresillo = (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    if (!permisoEdicionCongresillo.puedeEditar) {
      setMensaje({ tipo: 'error', texto: permisoEdicionCongresillo.motivo });
      return;
    }
    if (!nuevoPrimerNombre.trim() || !nuevoApellidoPaterno.trim() || !nuevaFechaNac) {
      setMensaje({
        tipo: 'error',
        texto: 'Complete Nombre 1, Apellido Paterno y Fecha de Nacimiento para adicionar al atleta.',
      });
      return;
    }
    if (modalidadesNuevoCongresillo.length === 0) {
      setMensaje({
        tipo: 'error',
        texto: 'Seleccione al menos una modalidad (Kyorugui y/o Poomsae) para adicionar al atleta.',
      });
      return;
    }
    const nombreCompleto = [nuevoPrimerNombre.trim(), nuevoSegundoNombre.trim()]
      .filter(Boolean)
      .join(' ');
    const apellidosCompletos = [nuevoApellidoPaterno.trim(), nuevoApellidoMaterno.trim()]
      .filter(Boolean)
      .join(' ');

    const res = agregarCompetidorEInscribir({
      nombre: nombreCompleto,
      primerNombre: nuevoPrimerNombre.trim(),
      segundoNombre: nuevoSegundoNombre.trim() || undefined,
      apellidos: apellidosCompletos,
      apellidoPaterno: nuevoApellidoPaterno.trim(),
      apellidoMaterno: nuevoApellidoMaterno.trim() || undefined,
      ci: nuevoCi.trim() || undefined,
      email: nuevoEmail.trim() || undefined,
      fechaNacimiento: nuevaFechaNac,
      edad: clasificacionNuevoCongresillo?.edadCalculada,
      genero: nuevoGenero,
      gradoCinturon: nuevoGrado,
      pesoDeclaradoKg: nuevoPesoValido,
      clubId: clubCongresilloEfectivoId,
      modalidad: modalidadesNuevoCongresillo[0],
      modalidades: modalidadesNuevoCongresillo,
    });
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (res.exito) {
      setNuevoPrimerNombre('');
      setNuevoSegundoNombre('');
      setNuevoApellidoPaterno('');
      setNuevoApellidoMaterno('');
      setNuevoCi('');
      setNuevoEmail('');
    }
  };

  const irAMesaJuez = () => {
    setVistaActiva('judge');
    router.push('/');
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Cabecera Principal con Barra de Progreso */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/50 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-300 text-xs font-bold">
                <Flag className="w-3.5 h-3.5" />
                <span>Fase Oficial Actual: {faseActual} de {TOTAL_FASES_CAMPEONATO}</span>
              </span>
              <span
                className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full border text-[11px] font-bold ${
                  faseActual >= 5
                    ? 'bg-rose-500/15 border-rose-400/35 text-rose-300'
                    : faseActual === 4
                      ? 'bg-fuchsia-500/15 border-fuchsia-400/35 text-fuchsia-300'
                      : faseActual === 3
                        ? 'bg-indigo-500/15 border-indigo-400/35 text-indigo-300'
                        : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                }`}
              >
                {faseActual >= 5 ? (
                  <>
                    <Lock className="w-3 h-3" />
                    <span>Inscripciones Cerradas</span>
                  </>
                ) : faseActual === 4 ? (
                  <>
                    <ShieldCheck className="w-3 h-3" />
                    <span>Congresillo Poomsae • Edición Solo Admin</span>
                  </>
                ) : faseActual === 3 ? (
                  <>
                    <ShieldCheck className="w-3 h-3" />
                    <span>Congresillo Kyorugui • Edición Solo Admin</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-3 h-3" />
                    <span>Inscripciones Abiertas</span>
                  </>
                )}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-white">
              Fases de Desarrollo del Campeonato
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              {campeonato.nombre} • Etapa activa:{' '}
              <strong className="text-amber-300">{infoFaseActual.titulo}</strong>
            </p>
          </div>

          {/* Controles de Avance de Fase (Exclusivo Administrador) */}
          {esAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={faseActual <= 1}
                onClick={() => handleCambiarFase((faseActual - 1) as FaseCampeonato)}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Fase Anterior</span>
              </button>
              <button
                type="button"
                disabled={faseActual >= TOTAL_FASES_CAMPEONATO}
                onClick={() => handleCambiarFase((faseActual + 1) as FaseCampeonato)}
                className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold transition shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>Avanzar a Fase {Math.min(TOTAL_FASES_CAMPEONATO, faseActual + 1)}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Barra de Progreso Global */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-semibold">Progreso General del Evento</span>
            <span className="font-mono font-black text-sky-300">{progresoPorcentaje}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-400 transition-all duration-500 rounded-full"
              style={{ width: `${progresoPorcentaje}%` }}
            />
          </div>
        </div>
      </div>

      {/* Mensajes de confirmación / alerta */}
      {mensaje && (
        <div
          className={`p-4 rounded-xl text-xs flex items-start space-x-2.5 border ${
            mensaje.tipo === 'ok'
              ? 'bg-emerald-950/80 border-emerald-700/60 text-emerald-200'
              : 'bg-red-950/80 border-red-700/60 text-red-200'
          }`}
        >
          {mensaje.tipo === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          )}
          <span className="font-medium leading-relaxed">{mensaje.texto}</span>
        </div>
      )}

      {/* Línea de tiempo del cronograma sincronizada con el estado actual */}
      <CronogramaTimeline
        compact
        titulo="Línea de Tiempo del Cronograma Oficial"
        subtitulo="Progreso automático ordenado cronológicamente y sincronizado en línea con Cloud Firestore."
        estado={campeonato.estado}
        sincronizadoFirestore={campeonatosSincronizadosFirestore && cantidadCampeonatosEnFirestore > 0}
        actualizadoEn={campeonato.actualizadoEn}
        fechas={{
          fechaInicioInscripcion: campeonato.fechaInicioInscripcion,
          fechaFinInscripcion: campeonato.fechaFinInscripcion,
          fechaCongresillo: campeonato.fechaCongresillo,
          fechaCongresilloPoomsae: campeonato.fechaCongresilloPoomsae,
          linkCongresilloKyorugui: campeonato.linkCongresilloKyorugui,
          linkCongresilloPoomsae: campeonato.linkCongresilloPoomsae,
          fechaPesaje: campeonato.fechaPesaje,
          fecha: campeonato.fecha,
          fechaFinEvento: campeonato.fechaFinEvento,
          cronogramaFases: campeonato.cronogramaFases,
        }}
      />

      {/* Selector Visual de las 9 Fases (Responsivo: Grid 2 cols en móvil, 3 en tablet, 9 en escritorio) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2">
        {FASES_CAMPEONATO.map((fase) => {
          const Icon = fase.icono;
          const completada = fase.numero < faseActual;
          const esActual = fase.numero === faseActual;
          const seleccionada = fase.numero === faseVista;

          return (
            <button
              key={fase.numero}
              type="button"
              onClick={() => {
                setFaseVista(fase.numero);
                setMensaje(null);
              }}
              className={`relative p-3 rounded-2xl border text-left transition flex flex-col justify-between min-h-[108px] active:scale-[0.98] ${
                seleccionada
                  ? 'bg-slate-800/95 border-sky-400 ring-1 ring-sky-400/50 shadow-lg'
                  : esActual
                  ? 'bg-slate-900 border-amber-500/60'
                  : completada
                  ? 'bg-emerald-950/20 border-emerald-800/50 hover:border-emerald-600/60'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black ${
                    esActual
                      ? `bg-gradient-to-br ${fase.colorActivo} text-white shadow`
                      : completada
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {completada ? <CheckCircle2 className="w-4 h-4" /> : fase.numero}
                </span>

                <Icon
                  className={`w-4 h-4 ${
                    esActual
                      ? 'text-amber-300'
                      : completada
                      ? 'text-emerald-400'
                      : 'text-slate-500'
                  }`}
                />
              </div>

              <div className="mt-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Fase {fase.numero}
                </span>
                <strong className="text-xs font-extrabold text-white block leading-tight mt-0.5">
                  {fase.tituloCorto}
                </strong>
                {fase.claveCronograma && (
                  <span className="text-[9px] font-mono text-slate-400 block mt-1 leading-tight truncate">
                    {formatearRangoFaseResumen(cronogramaCampeonato[fase.claveCronograma])}
                  </span>
                )}
              </div>

              {esActual && (
                <span className="mt-1.5 inline-flex items-center space-x-1 text-[9px] font-black uppercase text-amber-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  <span>En curso</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Panel de Detalle y Operación de la Fase Seleccionada */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-start space-x-3.5">
            <div
              className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${infoFaseVista.colorActivo} flex items-center justify-center text-white shadow-lg flex-shrink-0`}
            >
              <IconoVista className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-[10px] uppercase font-black px-2.5 py-0.5 rounded-full border ${infoFaseVista.colorBadge}`}
                >
                  {faseVista < faseActual
                    ? 'Fase Completada'
                    : faseVista === faseActual
                    ? 'Fase Activa Actual'
                    : 'Fase Pendiente'}
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  {infoFaseVista.subtitulo}
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-white mt-1">
                {infoFaseVista.titulo}
              </h3>
              {infoFaseVista.claveCronograma && (
                <div className="mt-1.5 inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-sky-300">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    Programado:{' '}
                    <strong className="text-white">
                      {formatearRangoFaseResumen(cronogramaCampeonato[infoFaseVista.claveCronograma])}
                    </strong>
                  </span>
                </div>
              )}
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl leading-relaxed">
                {infoFaseVista.descripcion}
              </p>
            </div>
          </div>

          {esAdmin && faseVista !== faseActual && (
            <button
              type="button"
              onClick={() => handleCambiarFase(faseVista)}
              className={`px-4 py-2.5 rounded-xl bg-gradient-to-r ${infoFaseVista.colorActivo} text-white text-xs font-bold shadow-md hover:opacity-95 transition flex items-center space-x-2 flex-shrink-0`}
            >
              <Flag className="w-4 h-4" />
              <span>Establecer como Fase Activa</span>
            </button>
          )}
        </div>

        {/* Checklist de Actividades de la Fase + Accesos Rápidos */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Objetivos y Tareas de la Fase {faseVista}
            </h4>
            <div className="space-y-2">
              {infoFaseVista.actividades.map((act, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 flex items-start space-x-2.5"
                >
                  <CheckCircle2
                    className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                      faseVista <= faseActual ? 'text-emerald-400' : 'text-slate-600'
                    }`}
                  />
                  <span>{act}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Resumen de Estado en Vivo y Botones de Módulo */}
          <div className="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-400">
              Indicadores y Acceso Directo
            </h4>

            {faseVista === 1 && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-lg font-black text-amber-400 block">{campeonato.numeroTatamis}</span>
                    <span className="text-[10px] text-slate-400">Tatamis</span>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-lg font-black text-emerald-400 block">{categorias.length}</span>
                    <span className="text-[10px] text-slate-400">Categorías</span>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-lg font-black text-sky-400 block">{clubes.length}</span>
                    <span className="text-[10px] text-slate-400">Clubes</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Link href="/gestion/campeonato" className="w-full py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold flex items-center justify-between">
                    <span>Configurar Campeonato</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <Link href="/gestion/competidores" className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center justify-between">
                    <span>Ver Competidores por Categorías WT</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {faseVista === 2 && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-lg font-black text-sky-400 block">{competidores.length}</span>
                    <span className="text-[10px] text-slate-400">Atletas Inscritos</span>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-lg font-black text-indigo-400 block">{clubes.length}</span>
                    <span className="text-[10px] text-slate-400">Clubes Participantes</span>
                  </div>
                </div>
                <Link href="/gestion/inscripciones" className="w-full py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center justify-between">
                  <span>Ir a Inscripción de Atletas</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            {faseVista === 3 && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-300 leading-relaxed">
                  Inscripciones de <strong className="text-indigo-300">Kyorugui</strong> listas para revisión:{' '}
                  <strong className="text-white">
                    {inscripciones.filter((i) => detectarModalidadInscripcion(i.categoriaId) === 'KYORUGUI').length}
                  </strong>
                  . Usa el panel inferior para corregir pesos y recalcular categorías al instante.
                </p>
                {(() => {
                  const linkK = normalizarUrlReunion(campeonato.linkCongresilloKyorugui);
                  const platK = detectarPlataformaReunion(linkK);
                  return linkK ? (
                    <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-700/50 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300 flex items-center space-x-1">
                          <Video className="w-3.5 h-3.5" />
                          <span>Link de reunión • Congresillo Kyorugui</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={linkK}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex-1 py-2 px-3 rounded-lg text-white font-bold flex items-center justify-center space-x-1.5 transition ${
                            platK === 'MEET'
                              ? 'bg-emerald-600 hover:bg-emerald-500'
                              : platK === 'ZOOM'
                                ? 'bg-sky-600 hover:bg-sky-500'
                                : 'bg-indigo-600 hover:bg-indigo-500'
                          }`}
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Abrir link de reunión</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(linkK);
                            setMensaje({
                              tipo: 'ok',
                              texto: 'Link de reunión del Congresillo Kyorugui copiado al portapapeles.',
                            });
                          }}
                          className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition"
                          title="Copiar link de reunión"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400">
                      Sin link de reunión asignado aún para Congresillo Kyorugui. Configúralo en{' '}
                      <Link href="/gestion/campeonato" className="text-indigo-300 underline font-semibold">
                        Configuración → Campeonato
                      </Link>
                      .
                    </div>
                  );
                })()}
                <div className="flex flex-col gap-2">
                  <Link href="/gestion/competidores" className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center justify-between">
                    <span>Competidores por Categorías y Ajustes</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <Link href="/gestion/inscripciones" className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center justify-between">
                    <span>Abrir Módulo de Inscripciones</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {faseVista === 4 && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-300 leading-relaxed">
                  Revisión técnica exclusiva de <strong className="text-fuchsia-300">Congresillo de Poomsae</strong>. Atletas inscritos en Poomsae:{' '}
                  <strong className="text-fuchsia-300">
                    {inscripciones.filter((i) => detectarModalidadInscripcion(i.categoriaId) === 'POOMSAE').length}
                  </strong>
                  .
                </p>
                {(() => {
                  const linkP = normalizarUrlReunion(campeonato.linkCongresilloPoomsae);
                  const platP = detectarPlataformaReunion(linkP);
                  return linkP ? (
                    <div className="p-3 rounded-xl bg-fuchsia-950/35 border border-fuchsia-700/50 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-fuchsia-300 flex items-center space-x-1">
                          <Video className="w-3.5 h-3.5" />
                          <span>Link de reunión • Congresillo de Poomsae</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={linkP}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex-1 py-2 px-3 rounded-lg text-white font-bold flex items-center justify-center space-x-1.5 transition ${
                            platP === 'MEET'
                              ? 'bg-emerald-600 hover:bg-emerald-500'
                              : platP === 'ZOOM'
                                ? 'bg-sky-600 hover:bg-sky-500'
                                : 'bg-fuchsia-600 hover:bg-fuchsia-500'
                          }`}
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Abrir link de reunión</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(linkP);
                            setMensaje({
                              tipo: 'ok',
                              texto: 'Link de reunión del Congresillo de Poomsae copiado al portapapeles.',
                            });
                          }}
                          className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition"
                          title="Copiar link de reunión"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400">
                      Sin link de reunión asignado aún para Congresillo de Poomsae. Configúralo en{' '}
                      <Link href="/gestion/campeonato" className="text-fuchsia-300 underline font-semibold">
                        Configuración → Campeonato
                      </Link>
                      .
                    </div>
                  );
                })()}
                <div className="flex flex-col gap-2">
                  <Link href="/gestion/competidores" className="w-full py-2.5 px-3 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-bold flex items-center justify-between">
                    <span>Competidores por Categorías y Sorteo de Formas</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <Link href="/gestion/inscripciones" className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center justify-between">
                    <span>Abrir Módulo de Inscripciones</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {faseVista === 5 && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-lg font-black text-orange-400 block">{categoriasConLlaves}</span>
                    <span className="text-[10px] text-slate-400">Llaves Sorteadas</span>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-lg font-black text-amber-400 block">{combates.length}</span>
                    <span className="text-[10px] text-slate-400">Combates Generados</span>
                  </div>
                </div>
                <Link href="/gestion/llaves" className="w-full py-2.5 px-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold flex items-center justify-between">
                  <span>Ir a Generación y Sorteo de Llaves</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            {faseVista === 6 && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-lg font-black text-emerald-400 block">{pesadosAprobados}</span>
                    <span className="text-[10px] text-slate-400">Pesajes Aprobados</span>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-lg font-black text-amber-400 block">
                      {Math.max(0, inscripcionesKyorugui.length - pesadosAprobados)}
                    </span>
                    <span className="text-[10px] text-slate-400">Pendientes</span>
                  </div>
                </div>
                <Link href="/control/pesaje" className="w-full py-2.5 px-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold flex items-center justify-between">
                  <span>Abrir Mesa de Pesaje y Documentos</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            {faseVista === 7 && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-lg font-black text-cyan-400 block">{tatamis.length}</span>
                    <span className="text-[10px] text-slate-400">Áreas / Tatamis</span>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-sm font-black text-emerald-400 block mt-1">
                      {modoInspeccion === 'GLOBAL' ? 'GLOBAL' : 'POR ÁREA'}
                    </span>
                    <span className="text-[10px] text-slate-400">Inspección</span>
                  </div>
                </div>
                <Link href="/reportes/horarios" className="w-full py-2 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center justify-between">
                  <span>Ver Cronograma y Áreas</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            {faseVista === 8 && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-lg font-black text-rose-400 block">{combatesEnCurso}</span>
                    <span className="text-[10px] text-slate-400">En Curso</span>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-lg font-black text-emerald-400 block">{combatesFinalizados}</span>
                    <span className="text-[10px] text-slate-400">Finalizados</span>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <span className="text-lg font-black text-teal-400 block">{inspeccionesOk}</span>
                    <span className="text-[10px] text-slate-400">Equipos OK</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={irAMesaJuez}
                    className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center justify-between"
                  >
                    <span>Ir a Mesa de Juez (Marcador)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <Link href="/control/equipos" className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center justify-between">
                    <span>Control de Equipos de Protección</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {faseVista === 9 && (
              <div className="space-y-3 text-xs">
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Club Líder</span>
                    <strong className="text-white text-sm">
                      {rankingClubes[0]?.clubNombre || 'Sin resultados'}
                    </strong>
                  </div>
                  <div className="text-right">
                    <Award className="w-5 h-5 text-amber-400 ml-auto" />
                    <span className="text-amber-300 font-mono font-black">
                      {rankingClubes[0]?.puntosTotales ?? 0} pts
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Link href="/reportes/ranking" className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-between">
                    <span>Ver Informe de Ranking y Medallero</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <Link href="/reportes/llaves" className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center justify-between">
                    <span>Ver Reporte Final de Llaves</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* PANEL INTERACTIVO ESPECIAL FASES 3 Y 4: CONGRESILLO KYORUGUI Y CONGRESILLO DE POOMSAE */}
        {(faseVista === 3 || faseVista === 4) && (
          <div className="pt-5 border-t border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-base font-black text-white flex items-center space-x-2">
                  {faseVista === 4 ? (
                    <Sparkles className="w-4 h-4 text-fuchsia-400" />
                  ) : (
                    <SlidersHorizontal className="w-4 h-4 text-indigo-400" />
                  )}
                  <span>
                    {faseVista === 4
                      ? 'Mesa de Congresillo de Poomsae: Gestión de Atletas, Grados y Categorías'
                      : 'Mesa de Congresillo Kyorugui: Gestión de Atletas, Plantillas Excel y Pesos'}
                  </span>
                </h4>
                <p className="text-xs text-slate-400">
                  {faseVista === 4
                    ? 'Únicamente el Administrador puede adicionar o eliminar atletas, subir plantillas Excel y editar inscripciones durante la Fase 4 (Congresillo de Poomsae).'
                    : 'Únicamente el Administrador puede adicionar o eliminar atletas, subir plantillas Excel de un club seleccionado y editar inscripciones durante la Fase 3 (Congresillo Kyorugui).'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {permisoEdicionCongresillo.puedeEditar && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setPanelCongresilloActivo((prev) => (prev === 'ALTA' ? 'NINGUNO' : 'ALTA'))
                      }
                      className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-bold transition border ${
                        panelCongresilloActivo === 'ALTA'
                          ? 'bg-blue-600 text-white border-blue-400 shadow'
                          : 'bg-slate-950 hover:bg-slate-800 text-blue-300 border-blue-700/60'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Adicionar Atleta</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPanelCongresilloActivo((prev) => (prev === 'EXCEL' ? 'NINGUNO' : 'EXCEL'))
                      }
                      className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-bold transition border ${
                        panelCongresilloActivo === 'EXCEL'
                          ? 'bg-emerald-600 text-white border-emerald-400 shadow'
                          : 'bg-slate-950 hover:bg-slate-800 text-emerald-300 border-emerald-700/60'
                      }`}
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Subir Plantilla por Club</span>
                    </button>
                  </>
                )}
                <div className="relative w-full sm:w-56">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    value={busquedaCongresillo}
                    onChange={(e) => setBusquedaCongresillo(e.target.value)}
                    placeholder="Buscar atleta o club..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            {!permisoEdicionCongresillo.puedeEditar && (
              <div className="p-3.5 rounded-xl bg-amber-950/60 border border-amber-700/60 text-amber-200 text-xs flex items-start space-x-2.5">
                <Lock className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-amber-100">{permisoEdicionCongresillo.titulo}</strong>
                  <span className="leading-relaxed">{permisoEdicionCongresillo.motivo}</span>
                </div>
              </div>
            )}

            {/* Panel: Subir Plantilla Excel seleccionando club (Solo Administrador en Fase 3) */}
            {permisoEdicionCongresillo.puedeEditar && panelCongresilloActivo === 'EXCEL' && (
              <ExcelImportPanel
                clubId={clubCongresilloEfectivoId}
                clubNombre={clubCongresilloActual?.nombre}
                clubes={clubes}
                onCambiarClub={setClubCongresilloId}
                etiquetaModo="Congresillo • Solo Admin"
                campeonatoNombre={campeonato.nombre}
                fechaEvento={campeonato.fecha}
                onImportarMasivo={(lista) => {
                  const res = agregarCompetidoresMasivo(lista);
                  setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
                  return res;
                }}
              />
            )}

            {/* Panel: Adicionar Atleta individual en Congresillo (Solo Administrador en Fase 3) */}
            {permisoEdicionCongresillo.puedeEditar && panelCongresilloActivo === 'ALTA' && (
              <form
                onSubmit={handleAdicionarAtletaCongresillo}
                className="bg-slate-950 border border-indigo-700/60 rounded-2xl p-4 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div className="flex items-center space-x-2 font-bold text-white text-sm">
                    <UserPlus className="w-4 h-4 text-blue-400" />
                    <span>
                      {faseVista === 4
                        ? 'Adicionar Atleta en Congresillo de Poomsae'
                        : 'Adicionar Atleta en Congresillo Kyorugui'}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700">
                    Exclusivo Administrador
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-semibold mb-1">Club / Dojang *</label>
                    <select
                      value={clubCongresilloEfectivoId}
                      onChange={(e) => setClubCongresilloId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-amber-300 font-bold focus:outline-none focus:border-indigo-500"
                    >
                      {clubes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre} ({c.municipioId})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Nombre 1 *</label>
                    <input
                      type="text"
                      required
                      value={nuevoPrimerNombre}
                      onChange={(e) => setNuevoPrimerNombre(e.target.value)}
                      placeholder="Ej. Mateo"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Nombre 2</label>
                    <input
                      type="text"
                      value={nuevoSegundoNombre}
                      onChange={(e) => setNuevoSegundoNombre(e.target.value)}
                      placeholder="Opcional"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Apellido Paterno *</label>
                    <input
                      type="text"
                      required
                      value={nuevoApellidoPaterno}
                      onChange={(e) => setNuevoApellidoPaterno(e.target.value)}
                      placeholder="Ej. Vargas"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Apellido Materno</label>
                    <input
                      type="text"
                      value={nuevoApellidoMaterno}
                      onChange={(e) => setNuevoApellidoMaterno(e.target.value)}
                      placeholder="Opcional"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="block text-slate-300 font-semibold mb-1">Fecha de Nacimiento *</label>
                      <DatePickerCalendar
                        required
                        value={nuevaFechaNac}
                        onChange={setNuevaFechaNac}
                        minYear={1940}
                        maxYear={Math.max(
                          new Date().getFullYear(),
                          Number(campeonato.fecha.slice(0, 4)) || new Date().getFullYear()
                        )}
                        ariaLabel="Fecha de Nacimiento"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1" title={`Calculada al inicio del evento (${campeonato.fecha})`}>
                        Edad (Inicio)
                      </label>
                      <div className="w-full bg-emerald-950/50 border border-emerald-800/70 rounded-lg px-2 py-2 text-emerald-300 font-bold text-center">
                        {nuevaFechaNac && clasificacionNuevoCongresillo
                          ? `${clasificacionNuevoCongresillo.edadCalculada} años`
                          : '--'}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">
                        {nuevoIncluyeKyorugui ? 'Peso (Kg) *' : 'Peso (Kg) (Opcional)'}
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min={nuevoIncluyeKyorugui ? 10 : 0}
                        max={200}
                        required={nuevoIncluyeKyorugui}
                        placeholder={nuevoIncluyeKyorugui ? 'Ej. 51.5' : 'No obligatorio en Poomsae'}
                        value={nuevoPesoInput}
                        onChange={(e) => setNuevoPesoInput(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-mono focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">Género *</label>
                      <select
                        value={nuevoGenero}
                        onChange={(e) => setNuevoGenero(e.target.value as Genero)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-white focus:outline-none focus:border-indigo-500"
                      >
                        <option value="MASCULINO">Masc.</option>
                        <option value="FEMENINO">Fem.</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Grado de Cinturón *</label>
                    <select
                      value={nuevoGrado}
                      onChange={(e) => setNuevoGrado(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-indigo-500"
                    >
                      <optgroup label="Fomento">
                        {GRADOS_CINTURON_POR_CATEGORIA.FOMENTO.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Inicial">
                        {GRADOS_CINTURON_POR_CATEGORIA.INICIAL.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Intermedio">
                        {GRADOS_CINTURON_POR_CATEGORIA.INTERMEDIO.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Avanzado">
                        {GRADOS_CINTURON_POR_CATEGORIA.AVANZADO.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">C.I. (Opcional)</label>
                    <input
                      type="text"
                      value={nuevoCi}
                      onChange={(e) => setNuevoCi(e.target.value)}
                      placeholder="Ej. 9843211 LP"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-semibold mb-1">Correo (Opcional)</label>
                    <input
                      type="email"
                      value={nuevoEmail}
                      onChange={(e) => setNuevoEmail(e.target.value)}
                      placeholder="atleta@tkdlapaz.bo"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-4">
                    <label className="block text-slate-300 font-semibold mb-1.5">
                      Modalidad de Competencia * (puede marcar una o ambas)
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label
                        className={`inline-flex items-center space-x-2 px-3 py-2 rounded-lg border cursor-pointer transition select-none ${
                          nuevoIncluyeKyorugui
                            ? 'bg-blue-950/40 border-blue-500 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={nuevoIncluyeKyorugui}
                          onChange={(e) => setNuevoIncluyeKyorugui(e.target.checked)}
                          className="rounded border-slate-600 bg-slate-950 text-blue-500 focus:ring-blue-500"
                        />
                        <span className="font-bold text-xs">Kyorugui (Combate)</span>
                      </label>
                      <label
                        className={`inline-flex items-center space-x-2 px-3 py-2 rounded-lg border cursor-pointer transition select-none ${
                          nuevoIncluyePoomsae
                            ? 'bg-fuchsia-950/40 border-fuchsia-500 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={nuevoIncluyePoomsae}
                          onChange={(e) => setNuevoIncluyePoomsae(e.target.checked)}
                          className="rounded border-slate-600 bg-slate-950 text-fuchsia-500 focus:ring-fuchsia-500"
                        />
                        <span className="font-bold text-xs">Poomsae (Formas)</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 border border-indigo-900/60 rounded-xl p-3">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-1.5 text-[11px] font-bold text-amber-400">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        Clasificación Automática (
                        {clasificacionNuevoCongresillo
                          ? `${clasificacionNuevoCongresillo.edadCalculada} años`
                          : '--'}{' '}
                        al inicio del evento: {campeonato.fecha})
                      </span>
                    </div>
                    {modalidadesNuevoCongresillo.length === 0 ? (
                      <p className="text-red-400 font-semibold text-xs">
                        Marque Kyorugui y/o Poomsae para calcular la categoría.
                      </p>
                    ) : (
                      <div className="space-y-0.5 text-xs">
                        {clasificacionNuevoKyorugui && (
                          <p className={clasificacionNuevoKyorugui.valido ? 'text-white font-semibold' : 'text-red-400 font-semibold'}>
                            <span className="text-blue-300 font-bold mr-1">Kyorugui:</span>
                            {clasificacionNuevoKyorugui.valido
                              ? clasificacionNuevoKyorugui.descripcionCategoria
                              : clasificacionNuevoKyorugui.observaciones.join(', ')}
                          </p>
                        )}
                        {clasificacionNuevoPoomsae && (
                          <p className={clasificacionNuevoPoomsae.valido ? 'text-white font-semibold' : 'text-red-400 font-semibold'}>
                            <span className="text-fuchsia-300 font-bold mr-1">Poomsae:</span>
                            {clasificacionNuevoPoomsae.valido
                              ? clasificacionNuevoPoomsae.descripcionCategoria
                              : clasificacionNuevoPoomsae.observaciones.join(', ')}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPanelCongresilloActivo('NINGUNO')}
                      className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
                    >
                      Cerrar
                    </button>
                    <button
                      type="submit"
                      disabled={!nuevoCongresilloValido}
                      className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold shadow"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Adicionar al Club</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {(() => {
                const esCongresilloPoomsae = faseVista === 4;
                const modalidadEsperada: Modalidad = esCongresilloPoomsae ? 'POOMSAE' : 'KYORUGUI';

                const inscripcionesFiltradas = inscripciones.filter((insc) => {
                  if (detectarModalidadInscripcion(insc.categoriaId) !== modalidadEsperada) {
                    return false;
                  }
                  const at = competidores.find((c) => c.id === insc.competidorId);
                  const cl = clubes.find((c) => c.id === insc.clubId);
                  if (!at) return false;
                  const q = busquedaCongresillo.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    at.nombre.toLowerCase().includes(q) ||
                    at.apellidos.toLowerCase().includes(q) ||
                    (cl?.nombre.toLowerCase().includes(q) ?? false) ||
                    insc.categoriaId.toLowerCase().includes(q) ||
                    at.gradoCinturon.toLowerCase().includes(q)
                  );
                });

                const gruposCongresillo = agruparAtletasPorCategoria(
                  inscripcionesFiltradas,
                  (insc) => competidores.find((c) => c.id === insc.competidorId),
                  campeonato.fecha,
                  (insc) => insc
                );

                if (gruposCongresillo.length === 0) {
                  return (
                    <div className="text-center py-6 text-xs text-slate-400 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                      <p className="font-semibold text-slate-300">
                        {busquedaCongresillo.trim()
                          ? `No se encontraron atletas de ${esCongresilloPoomsae ? 'Poomsae' : 'Kyorugui'} que coincidan con la búsqueda.`
                          : esCongresilloPoomsae
                            ? 'Aún no hay atletas inscritos en la modalidad Poomsae.'
                            : 'Aún no hay atletas inscritos en la modalidad Kyorugui.'}
                      </p>
                      {esCongresilloPoomsae && (
                        <p className="text-[11px] text-slate-500">
                          En esta fase se muestran únicamente los competidores registrados en Poomsae.
                        </p>
                      )}
                    </div>
                  );
                }

                return gruposCongresillo.map((grupo) => (
                  <div
                    key={grupo.clave}
                    className="overflow-x-auto bg-slate-950 border border-slate-800 rounded-xl"
                  >
                    <div
                      className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-slate-800 ${
                        esCongresilloPoomsae ? 'bg-fuchsia-950/30' : 'bg-indigo-950/40'
                      }`}
                    >
                      <span className="text-xs font-bold text-amber-300">{grupo.titulo}</span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                            grupo.genero === 'MASCULINO'
                              ? 'bg-blue-950/80 text-blue-300 border-blue-800/60'
                              : 'bg-pink-950/80 text-pink-300 border-pink-800/60'
                          }`}
                        >
                          {grupo.genero === 'MASCULINO' ? 'Masculino' : 'Femenino'}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border ${BADGE_GRADO_ESTILO[grupo.categoriaGrado]}`}
                        >
                          {grupo.categoriaGrado}
                        </span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-white">
                          {grupo.items.length}{' '}
                          {grupo.items.length === 1 ? 'atleta' : 'atletas'}
                        </span>
                      </div>
                    </div>

                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900/70 text-slate-400 uppercase font-semibold text-[10px]">
                        <tr>
                          <th className="py-2 px-3">Atleta</th>
                          <th className="py-2 px-3 text-center">Edad (Inicio)</th>
                          <th className="py-2 px-3">Club</th>
                          <th className="py-2 px-3">
                            {esCongresilloPoomsae ? 'Grado / Cinturón' : 'Peso Declarado (kg)'}
                          </th>
                          {!esCongresilloPoomsae && (
                            <th className="py-2 px-3 text-center">Estado</th>
                          )}
                          <th className="py-2 px-3 text-right">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800 text-slate-300">
                        {grupo.items.map(({ item: insc, competidor: at }) => {
                          const cl = clubes.find((c) => c.id === insc.clubId);
                          const estadoInsc = insc.estado || 'PENDIENTE';
                          const estiloEstado =
                            estadoInsc === 'APROBADA'
                              ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
                              : estadoInsc === 'OBSERVADA'
                                ? 'bg-orange-950/80 text-orange-300 border-orange-700/60'
                                : estadoInsc === 'RECHAZADA'
                                  ? 'bg-rose-950/80 text-rose-300 border-rose-700/60'
                                  : 'bg-amber-950/80 text-amber-300 border-amber-700/60';
                          return (
                            <tr key={insc.id} className="hover:bg-slate-900/50">
                              <td className="py-2.5 px-3 font-bold text-white">
                                {at.nombre} {at.apellidos}
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono text-slate-200 whitespace-nowrap">
                                {calcularEdadAlEvento(at.fechaNacimiento, campeonato.fecha)} años
                              </td>
                              <td className="py-2.5 px-3 text-slate-400">{cl?.nombre}</td>
                              <td className="py-2.5 px-3">
                                {esCongresilloPoomsae ? (
                                  <span className="text-fuchsia-200 font-semibold">
                                    {at.gradoCinturon}
                                  </span>
                                ) : (
                                  <input
                                    type="number"
                                    step="0.1"
                                    disabled={!permisoEdicionCongresillo.puedeEditar}
                                    value={
                                      pesosEditables[insc.id] !== undefined
                                        ? pesosEditables[insc.id]
                                        : String(at.pesoDeclaradoKg)
                                    }
                                    onChange={(e) =>
                                      setPesosEditables((prev) => ({
                                        ...prev,
                                        [insc.id]: e.target.value,
                                      }))
                                    }
                                    className="w-24 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono text-xs disabled:opacity-50"
                                  />
                                )}
                              </td>
                              {!esCongresilloPoomsae && (
                                <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                  <span
                                    className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${estiloEstado}`}
                                  >
                                    {estadoInsc}
                                  </span>
                                </td>
                              )}
                              <td className="py-2.5 px-3 text-right">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  {!esCongresilloPoomsae && (
                                    <button
                                      type="button"
                                      disabled={!permisoEdicionCongresillo.puedeEditar}
                                      onClick={() => handleCorregirPeso(insc.id, at.pesoDeclaradoKg)}
                                      className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] transition disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                      Ajustar Peso
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={!permisoEdicionCongresillo.puedeEditar}
                                    onClick={() => {
                                      setMensaje(null);
                                      setInscripcionEditandoId(insc.id);
                                    }}
                                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-[11px] transition disabled:opacity-40 disabled:cursor-not-allowed"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    <span>Editar</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!permisoEdicionCongresillo.puedeEditar}
                                    onClick={() =>
                                      handleEliminarInscripcionCongresillo(
                                        insc.id,
                                        `${at.nombre} ${at.apellidos}`
                                      )
                                    }
                                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-rose-950 hover:bg-rose-800 text-rose-200 border border-rose-700/70 font-bold text-[11px] transition disabled:opacity-40 disabled:cursor-not-allowed"
                                    title="Eliminar atleta de la inscripción"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Eliminar</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ));
              })()}
            </div>
          </div>
        )}

        {/* PANEL INTERACTIVO ESPECIAL FASE 7: ASIGNACIÓN DE ÁREAS, JUECES E INSPECCIÓN (GLOBAL O POR ÁREA) */}
        {faseVista === 7 && (
          <form onSubmit={handleGuardarAsignaciones} className="pt-5 border-t border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-base font-black text-white flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-cyan-400" />
                  <span>Asignación de Áreas, Asistentes Técnicos (Jueces) e Inspección</span>
                </h4>
                <p className="text-xs text-slate-400">
                  Designa el juez responsable de cada tatami y define si la inspección de equipos opera de forma Global o Por Área.
                </p>
              </div>
              {esAdmin && (
                <button
                  type="submit"
                  className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow transition"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar Asignaciones</span>
                </button>
              )}
            </div>

            {/* Selector de Modalidad de Inspección: Global vs Por Área */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <span className="text-xs font-bold text-slate-200 block">
                Modalidad de Inspección de Equipos de Protección:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <button
                  type="button"
                  disabled={!esAdmin}
                  onClick={() => setModoInspeccion('GLOBAL')}
                  className={`p-3.5 rounded-xl border text-left transition flex items-start space-x-3 ${
                    modoInspeccion === 'GLOBAL'
                      ? 'bg-teal-950/60 border-teal-500 text-white ring-1 ring-teal-500/40'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Globe className="w-5 h-5 text-teal-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-bold">Inspección Global (Mesa Única)</strong>
                    <span className="text-[11px] text-slate-400">
                      Un equipo/asistente de inspección atiende a los competidores de todas las áreas.
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={!esAdmin}
                  onClick={() => setModoInspeccion('POR_AREA')}
                  className={`p-3.5 rounded-xl border text-left transition flex items-start space-x-3 ${
                    modoInspeccion === 'POR_AREA'
                      ? 'bg-cyan-950/60 border-cyan-500 text-white ring-1 ring-cyan-500/40'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Layers className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-bold">Inspección Por Área (Por Tatami)</strong>
                    <span className="text-[11px] text-slate-400">
                      Se asigna un asistente de inspección dedicado a cada tatami en paralelo.
                    </span>
                  </div>
                </button>
              </div>

              {modoInspeccion === 'GLOBAL' && (
                <div className="pt-2">
                  <label className="block text-xs font-semibold text-teal-300 mb-1.5 flex items-center space-x-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Asistente de Inspección Global Asignado:</span>
                  </label>
                  <select
                    disabled={!esAdmin}
                    value={inspectorGlobalId}
                    onChange={(e) => setInspectorGlobalId(e.target.value)}
                    className="w-full sm:w-96 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 disabled:opacity-60"
                  >
                    <option value="">-- Seleccionar Asistente de Inspección --</option>
                    {inspectoresDisponibles.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nombreVisible} ({u.correo})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Tarjetas por Área / Tatami */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {tatamis.map((areaNum) => {
                const combatesEnArea = combates.filter((c) => c.areaId === areaNum);
                const primerCombate = combatesEnArea[0];
                return (
                  <div
                    key={areaNum}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <strong className="text-sm font-black text-white">
                        Área {areaNum} (Tatami {areaNum})
                      </strong>
                      <span className="text-[10px] font-mono bg-slate-800 text-cyan-300 px-2 py-0.5 rounded">
                        {combatesEnArea.length} combates
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-400 flex items-center space-x-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        Inicio programado:{' '}
                        <strong className="text-slate-200">
                          {primerCombate?.horaEstimada || 'Por programar'}
                        </strong>
                      </span>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Asistente Técnico (Juez de Mesa):
                      </label>
                      <select
                        disabled={!esAdmin}
                        value={juezPorArea[areaNum] || ''}
                        onChange={(e) =>
                          setJuezPorArea((prev) => ({ ...prev, [areaNum]: e.target.value }))
                        }
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 disabled:opacity-60"
                      >
                        <option value="">-- Sin juez asignado --</option>
                        {juecesDisponibles.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.nombreVisible}
                          </option>
                        ))}
                      </select>
                    </div>

                    {modoInspeccion === 'POR_AREA' && (
                      <div>
                        <label className="block text-[11px] font-semibold text-teal-300 mb-1">
                          Asistente de Inspección (Área {areaNum}):
                        </label>
                        <select
                          disabled={!esAdmin}
                          value={inspectorPorArea[areaNum] || ''}
                          onChange={(e) =>
                            setInspectorPorArea((prev) => ({
                              ...prev,
                              [areaNum]: e.target.value,
                            }))
                          }
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-teal-500 disabled:opacity-60"
                        >
                          <option value="">-- Sin inspector asignado --</option>
                          {inspectoresDisponibles.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.nombreVisible}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </form>
        )}
      </div>

      {/* Modal de Edición Completa de Inscripción (Exclusivo Administrador en Fase 3: Congresillo) */}
      {permisoEdicionCongresillo.puedeEditar && inscripcionEnEdicion && atletaEnEdicion && (
        <EditarInscripcionModal
          inscripcion={inscripcionEnEdicion}
          atleta={atletaEnEdicion}
          clubes={clubes}
          fechaEvento={campeonato.fecha}
          onCerrar={() => setInscripcionEditandoId(null)}
          onGuardar={(inscId, datos) => {
            const res = editarInscripcionAtleta(inscId, datos);
            setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
            return res;
          }}
        />
      )}
    </div>
  );
};
