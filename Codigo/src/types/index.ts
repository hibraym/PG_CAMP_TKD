// Modelos de datos del Sistema Web de Gestión de Campeonatos de Taekwondo
// Caso: Asociación Departamental de Taekwondo de La Paz (ADTKDLP)

export type Modalidad = 'KYORUGUI' | 'POOMSAE';
export type Genero = 'MASCULINO' | 'FEMENINO';

export type CategoriaGrado = 'FOMENTO' | 'INICIAL' | 'INTERMEDIO' | 'AVANZADO';

export type RangoEdad = 
  | 'PRE_INFANTIL_A' // 6-7 años
  | 'PRE_INFANTIL_B' // 8-9 años
  | 'INFANTIL'        // 10-11 años
  | 'CADETE'          // 12-14 años
  | 'JUVENIL'         // 15-17 años
  | 'MAYOR'           // 18+ años
  | 'MASTER_U45'      // 35-44 años
  | 'MASTER_U55'      // 45-54 años
  | 'MASTER_PLUS55';  // 55+ años

export type DivisionPesoNombre = 
  | 'FIN'
  | 'FLY'
  | 'BANTAM'
  | 'FEATHER'
  | 'LIGHT'
  | 'LIGHT_WELTER'
  | 'WELTER'
  | 'LIGHT_MIDDLE'
  | 'MIDDLE'
  | 'LIGHT_HEAVY'
  | 'HEAVY'
  | 'LIBRE';

export type RolUsuario = 
  | 'ADMINISTRADOR'                // Administrador: Acceso total a todos los módulos
  | 'INSTRUCTOR'                   // Entrenador / Club: Solo inscripción de atletas de su club
  | 'ASISTENTE_TECNICO_JUEZ'       // Mesa de Tatami: Solo registro y actualización de resultados
  | 'ASISTENTE_TECNICO_INSPECCION' // Pesaje y Equipamiento: Solo pesaje oficial y chequeo de equipo
  | 'PUBLICO_COMPETIDOR';          // Competidor y público: Solo consulta de horarios y resultados en vivo

export interface Usuario {
  id: string;
  nombreVisible: string;
  primerNombre?: string;
  segundoNombre?: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string;
  correo: string;
  rol: RolUsuario;
  clubId?: string;
  clubNombre?: string;
  activo: boolean;
}

export interface AsociacionMunicipal {
  id: string;
  nombre: string;
  municipio: string;
  siglas?: string;
  correo?: string;
  celular?: string;
}

export interface Club {
  id: string;
  nombre: string;
  municipioId: string;
  entrenadorNombre: string;
  email: string; // Email del instructor/club para acceso según su rol
  telefonoContacto: string;
  activo: boolean;
}

export interface Competidor {
  id: string;
  clubId: string;
  nombre: string;
  primerNombre?: string;
  segundoNombre?: string;
  apellidos: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string;
  ci: string;
  email: string; // Email del competidor para acceso al sistema y notificaciones
  fechaNacimiento: string; // YYYY-MM-DD
  edad?: number;
  genero: Genero;
  gradoCinturon: string; // Ej: "Blanco", "Amarillo", "Verde", "Rojo", "Negro 1er Dan"
  categoriaGrado: CategoriaGrado;
  pesoDeclaradoKg: number;
}

export const TOTAL_FASES_CAMPEONATO = 9;
export type FaseCampeonato = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type EstadoCampeonato =
  | 'INSCRIPCIONES_ABIERTAS'
  | 'CONGRESILLO'
  | 'CONGRESILLO_POOMSAE'
  | 'PESAJE'
  | 'EN_CURSO'
  | 'FINALIZADO';

export type ClaveFaseCronograma =
  | 'inscripciones'
  | 'congresilloKyorugui'
  | 'congresilloPoomsae'
  | 'pesaje'
  | 'evento';

export interface RangoFaseCronograma {
  fechaInicio: string; // YYYY-MM-DD
  horaInicio: string;  // HH:mm (24h)
  fechaFin: string;    // YYYY-MM-DD
  horaFin: string;     // HH:mm (24h)
}

export type CronogramaFasesCampeonato = Record<ClaveFaseCronograma, RangoFaseCronograma>;

export type ModoInspeccion = 'GLOBAL' | 'POR_AREA';

export interface ConfiguracionAsignaciones {
  juezPorArea: Record<number, string>;        // areaId -> usuarioId del juez asignado
  modoInspeccion: ModoInspeccion;             // GLOBAL (toda la sede) o POR_AREA (por tatami)
  inspectorGlobalId?: string;                 // usuarioId si modoInspeccion === 'GLOBAL'
  inspectorPorArea: Record<number, string>;   // areaId -> usuarioId si modoInspeccion === 'POR_AREA'
}

export type EstadoNodoLineaTiempo = 'completado' | 'activo' | 'pendiente';

export interface HitoLineaTiempo {
  id: string;
  titulo: string;
  fecha: string;
  fechaInicio?: string;
  horaInicio?: string;
  fechaFin?: string;
  horaFin?: string;
  linkReunion?: string;
  estadoAsociado: EstadoCampeonato;
  estadoNodo: EstadoNodoLineaTiempo;
}

export interface LineaTiempoCampeonato {
  estadoActual: EstadoCampeonato;
  faseActual: FaseCampeonato;
  porcentajeAvance: number;
  hitos: HitoLineaTiempo[];
  actualizadoEn: string;
}

export interface Campeonato {
  id: string;
  nombre: string;
  fecha: string; // Fecha inicial del evento (y referencia de cálculo de edad)
  fechaFinEvento?: string; // Fecha fin del evento
  lugar: string; // Ej: "Coliseo Cerrado Julio Borelli Viterito"
  estado: EstadoCampeonato;
  fechaInicioInscripcion: string; // Fecha inicio de inscripciones
  fechaFinInscripcion: string; // Fecha fin de inscripciones
  fechaCongresillo?: string; // Fecha de Congresillo Kyorugui
  fechaCongresilloPoomsae?: string; // Fecha de Congresillo de Poomsae
  linkCongresilloKyorugui?: string; // Link de reunión (Google Meet / Zoom) para Congresillo Kyorugui
  linkCongresilloPoomsae?: string; // Link de reunión (Google Meet / Zoom) para Congresillo de Poomsae
  fechaPesaje?: string; // Fecha de pesaje oficial
  cronogramaFases?: CronogramaFasesCampeonato; // Fecha y hora de inicio y fin por cada fase
  numeroTatamis: number; // Áreas de competencia simultáneas
  intentosPesajeMax: number; // Número máximo de intentos de pesaje permitidos en báscula
  faseActual?: FaseCampeonato;
  asignaciones?: ConfiguracionAsignaciones;
  lineaTiempo?: LineaTiempoCampeonato;
  creadoEn?: string;
  actualizadoEn?: string;
}

export interface CategoriaCompetencia {
  id: string;
  campeonatoId: string;
  modalidad: Modalidad;
  genero: Genero;
  rangoEdad: RangoEdad;
  categoriaGrado: CategoriaGrado;
  nombreDivisionPeso?: DivisionPesoNombre;
  pesoMinKg?: number;
  pesoMaxKg?: number;
  descripcion: string;
  activa?: boolean;
  actualizadoEn?: string;
}

export type EstadoInscripcion = 'PENDIENTE' | 'OBSERVADA' | 'APROBADA' | 'RECHAZADA';

export interface Inscripcion {
  id: string;
  competidorId: string;
  campeonatoId: string;
  clubId: string;
  categoriaId: string;
  pesoDeclarado: number;
  estado: EstadoInscripcion;
  observaciones?: string;
  fechaRegistro: string;
}

export type EstadoPesoPesaje = 'CONFORME' | 'FALTA_PESO' | 'SOBRA_PESO';

export interface IntentoPesaje {
  numero: number;
  pesoKg: number;
  resultado: EstadoPesoPesaje;
  diferenciaKg: number; // 0 si conforme; > 0 indica cuánto le falta o cuánto le sobra
  fechaHora: string;
  observaciones?: string;
}

export interface ResultadoPesaje {
  exito: boolean;
  aprobado: boolean;
  estadoPeso: EstadoPesoPesaje;
  diferenciaKg: number;
  pesoMinKg: number;
  pesoMaxKg: number;
  tieneLimitePeso: boolean;
  esHeavy: boolean;
  etiquetaDivision: string;
  rangoTexto: string;
  intentosUsados: number;
  intentosMax: number;
  intentosRestantes: number;
  descalificado: boolean;
  mensaje: string;
}

export interface AcreditacionPesaje {
  id: string;
  inscripcionId: string;
  pesoOficialKg: number;
  pesajeAprobado: boolean;
  carnetIdentidadVerificado: boolean;
  certificadoGradoVerificado: boolean;
  cartaDeslindeFirmada: boolean;
  habilitado: boolean;
  observaciones?: string;
  fechaPesaje?: string;
  intentosRealizados?: number;
  historialIntentos?: IntentoPesaje[];
  estadoPeso?: EstadoPesoPesaje;
  diferenciaPesoKg?: number;
  descalificadoPorPesaje?: boolean;
}

export interface InspeccionEquipo {
  id: string;
  combateId: string;
  inscripcionId: string;
  cascoOk: boolean;
  petoOk: boolean;
  bucalOk: boolean;
  guantesOk: boolean;
  espinillerasOk: boolean;
  empeinerasOk: boolean;
  conforme: boolean;
  observaciones?: string;
}

export type EstadoCombate = 'PROGRAMADO' | 'LLAMADO' | 'EN_CURSO' | 'FINALIZADO' | 'SUSPENDIDO';

export interface Combate {
  id: string;
  llaveId: string;
  campeonatoId: string;
  categoriaId: string;
  areaId: number; // Número de tatami (1, 2, 3...)
  numeroCombate: number; // Número correlativo de pelea
  ronda: number; // 1 = preliminares, 2 = cuartos, 3 = semifinales, 4 = final
  posicionEnRonda: number;
  
  // Esquina Roja (Hong)
  competidorRojoId?: string;
  nombreRojo?: string;
  clubRojoNombre?: string;
  
  // Esquina Azul (Chong)
  competidorAzulId?: string;
  nombreAzul?: string;
  clubAzulNombre?: string;
  
  puntajeRojo: number;
  puntajeAzul: number;
  rondasRojo: number; // Mejor de 3 rondas (Round-Robin según WT)
  rondasAzul: number;
  
  ganadorId?: string;
  colorGanador?: 'ROJO' | 'AZUL';
  tipoVictoria?: 'PUNTOS' | 'DIFERENCIA_PUNTOS' | 'RSC_REFEREE' | 'DESCALIFICACION' | 'INCOMPARECENCIA_BYE';
  
  estado: EstadoCombate;
  horaEstimada: string; // Ej: "10:30"
  horaInicioReal?: string;
  horaFinReal?: string;
  siguienteCombateId?: string;
}

export interface LlaveCategoria {
  id: string;
  categoriaId: string;
  campeonatoId: string;
  estado: 'GENERADA' | 'EN_CURSO' | 'FINALIZADA';
  combates: Combate[];
}

export interface RankingClub {
  clubId: string;
  clubNombre: string;
  municipioNombre: string;
  medallasOro: number;
  medallasPlata: number;
  medallasBronce: number;
  puntosTotales: number; // Oro: 15 pts, Plata: 7 pts, Bronce: 3 pts
}

export interface SorteoFormasCategoria {
  categoriaClave: string;
  categoriaTitulo: string;
  modalidad: Modalidad;
  rangoEdad: RangoEdad;
  rangoEdadTexto: string;
  genero: Genero;
  categoriaGrado: CategoriaGrado;
  formasDisponibles: string[];
  formasSorteadas: string[];
  cantidadFormas: 1 | 2;
  fechaHoraSorteo: string; // ISO timestamp
  sorteadoPor: string;
}
