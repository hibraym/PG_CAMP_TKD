// Datos iniciales de prueba representativos para la Asociación Departamental de Taekwondo de La Paz
// Se incluye el campo email en todos los actores para autenticación y resolución de roles

import { Campeonato, Club, Competidor, AsociacionMunicipal, CategoriaCompetencia } from '@/types';
import { crearCronogramaPorDefecto } from '@/lib/cronogramaFases';

export const ASOCIACIONES_INICIALES: AsociacionMunicipal[] = [
  { id: 'ASOC_LPZ', nombre: 'Asociación Municipal de Taekwondo La Paz', municipio: 'Nuestra Señora de La Paz', siglas: 'AMTLP', correo: 'amtlp@tkdlapaz.bo', celular: '71500001' },
  { id: 'ASOC_ALT', nombre: 'Asociación Municipal de Taekwondo El Alto', municipio: 'El Alto', siglas: 'AMTEA', correo: 'amtea@tkdlapaz.bo', celular: '71500002' },
  { id: 'ASOC_VIA', nombre: 'Asociación Municipal de Taekwondo Viacha', municipio: 'Viacha', siglas: 'AMTV', correo: 'amtv@tkdlapaz.bo', celular: '71500003' },
];

export const CLUBES_INICIALES: Club[] = [
  { 
    id: 'CLUB_1', 
    nombre: 'Fortaleza Kwan', 
    municipioId: 'Nuestra Señora de La Paz', 
    entrenadorNombre: 'Sabonim Carlos Flores', 
    email: 'instructor.fortaleza@tkdlapaz.bo', 
    telefonoContacto: '77212345', 
    activo: true 
  },
  { 
    id: 'CLUB_2', 
    nombre: 'Tigres de Acero', 
    municipioId: 'El Alto', 
    entrenadorNombre: 'Sabonim Marcelo Quispe', 
    email: 'instructor.tigres@tkdlapaz.bo', 
    telefonoContacto: '76598765', 
    activo: true 
  },
  { 
    id: 'CLUB_3', 
    nombre: 'Dojang Olímpico Miraflores', 
    municipioId: 'Nuestra Señora de La Paz', 
    entrenadorNombre: 'Sabonim Rodrigo Mamani', 
    email: 'instructor.olimpico@tkdlapaz.bo', 
    telefonoContacto: '70611223', 
    activo: true 
  },
  { 
    id: 'CLUB_4', 
    nombre: 'Dragones Dorados Zona Sur', 
    municipioId: 'Nuestra Señora de La Paz', 
    entrenadorNombre: 'Sabonim Andrea Morales', 
    email: 'instructor.dragones@tkdlapaz.bo', 
    telefonoContacto: '71544332', 
    activo: true 
  },
  { 
    id: 'CLUB_5', 
    nombre: 'Club Fénix Taekwondo', 
    municipioId: 'Viacha', 
    entrenadorNombre: 'Sabonim Juan Condori', 
    email: 'instructor.fenix@tkdlapaz.bo', 
    telefonoContacto: '78899001', 
    activo: true 
  },
];

export function obtenerFechaActualIso(): string {
  const now = new Date();
  const y = String(now.getFullYear()).padStart(4, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const FECHA_ACTUAL_DEFAULT = obtenerFechaActualIso();

export const CAMPEONATO_ACTUAL: Campeonato = {
  id: 'CAMP_LPZ_2026_01',
  nombre: 'Campeonato Departamental Apertura La Paz 2026',
  fecha: FECHA_ACTUAL_DEFAULT,
  fechaFinEvento: FECHA_ACTUAL_DEFAULT,
  lugar: 'Coliseo Cerrado "Julio Borelli Viterito" (Curva Norte Hernando Siles)',
  estado: 'INSCRIPCIONES_ABIERTAS',
  fechaInicioInscripcion: FECHA_ACTUAL_DEFAULT,
  fechaFinInscripcion: FECHA_ACTUAL_DEFAULT,
  fechaCongresillo: FECHA_ACTUAL_DEFAULT,
  fechaCongresilloPoomsae: FECHA_ACTUAL_DEFAULT,
  fechaPesaje: FECHA_ACTUAL_DEFAULT,
  cronogramaFases: crearCronogramaPorDefecto(FECHA_ACTUAL_DEFAULT),
  numeroTatamis: 3,
  intentosPesajeMax: 2,
  faseActual: 1,
  asignaciones: {
    juezPorArea: {
      1: 'USR_JUEZ',
      2: 'USR_JUEZ',
      3: '',
    },
    modoInspeccion: 'GLOBAL',
    inspectorGlobalId: 'USR_INSPECCION',
    inspectorPorArea: {
      1: 'USR_INSPECCION',
      2: '',
      3: '',
    },
  },
};

export const CATEGORIAS_INICIALES: CategoriaCompetencia[] = [
  {
    id: 'CADETE_WELTER',
    campeonatoId: 'CAMP_LPZ_2026_01',
    modalidad: 'KYORUGUI',
    genero: 'MASCULINO',
    rangoEdad: 'CADETE',
    categoriaGrado: 'INTERMEDIO',
    nombreDivisionPeso: 'WELTER',
    pesoMinKg: 49.01,
    pesoMaxKg: 53,
    descripcion: 'Cadete Masculino Welter (-53 kg) • Intermedio',
  },
  {
    id: 'JUVENIL_LIGHT',
    campeonatoId: 'CAMP_LPZ_2026_01',
    modalidad: 'KYORUGUI',
    genero: 'FEMENINO',
    rangoEdad: 'JUVENIL',
    categoriaGrado: 'INTERMEDIO',
    nombreDivisionPeso: 'LIGHT',
    pesoMinKg: 49.01,
    pesoMaxKg: 52,
    descripcion: 'Juvenil Femenino Light (-52 kg) • Intermedio',
  },
  {
    id: 'MAYOR_FLY',
    campeonatoId: 'CAMP_LPZ_2026_01',
    modalidad: 'KYORUGUI',
    genero: 'MASCULINO',
    rangoEdad: 'MAYOR',
    categoriaGrado: 'AVANZADO',
    nombreDivisionPeso: 'FLY',
    pesoMinKg: 54.01,
    pesoMaxKg: 58,
    descripcion: 'Mayor Masculino Fly (-58 kg) • Cinturón Negro',
  },
  {
    id: 'INFANTIL_FIN',
    campeonatoId: 'CAMP_LPZ_2026_01',
    modalidad: 'KYORUGUI',
    genero: 'MASCULINO',
    rangoEdad: 'INFANTIL',
    categoriaGrado: 'INICIAL',
    nombreDivisionPeso: 'FIN',
    pesoMinKg: 0,
    pesoMaxKg: 30,
    descripcion: 'Infantil Masculino Fin (-30 kg) • Inicial',
  },
  {
    id: 'MAYOR_POOMSAE_LIBRE',
    campeonatoId: 'CAMP_LPZ_2026_01',
    modalidad: 'POOMSAE',
    genero: 'FEMENINO',
    rangoEdad: 'MAYOR',
    categoriaGrado: 'AVANZADO',
    nombreDivisionPeso: 'LIBRE',
    descripcion: 'Mayor Femenino Poomsae Individual • Avanzado',
  },
];

export const ATLETAS_INICIALES: Competidor[] = [
  // Cadetes Masculino Welter (-53kg)
  { 
    id: 'ATL_01', 
    clubId: 'CLUB_1', 
    nombre: 'Mateo', 
    apellidos: 'Vargas Luna', 
    ci: '9843211 LP', 
    email: 'mateo.vargas@tkdlapaz.bo',
    fechaNacimiento: '2013-05-14', 
    genero: 'MASCULINO', 
    gradoCinturon: 'Azul', 
    categoriaGrado: 'INTERMEDIO', 
    pesoDeclaradoKg: 51.5 
  },
  { 
    id: 'ATL_02', 
    clubId: 'CLUB_2', 
    nombre: 'Joel', 
    apellidos: 'Choque Huanca', 
    ci: '1029384 LP', 
    email: 'joel.choque@tkdlapaz.bo',
    fechaNacimiento: '2013-02-20', 
    genero: 'MASCULINO', 
    gradoCinturon: 'Rojo', 
    categoriaGrado: 'INTERMEDIO', 
    pesoDeclaradoKg: 52.8 
  },
  { 
    id: 'ATL_03', 
    clubId: 'CLUB_3', 
    nombre: 'Gabriel', 
    apellidos: 'Mendoza Paz', 
    ci: '1102938 LP', 
    email: 'gabriel.mendoza@tkdlapaz.bo',
    fechaNacimiento: '2012-11-05', 
    genero: 'MASCULINO', 
    gradoCinturon: 'Azul punta Roja', 
    categoriaGrado: 'INTERMEDIO', 
    pesoDeclaradoKg: 50.0 
  },
  { 
    id: 'ATL_04', 
    clubId: 'CLUB_4', 
    nombre: 'Santiago', 
    apellidos: 'Roca Aliaga', 
    ci: '1293847 LP', 
    email: 'santiago.roca@tkdlapaz.bo',
    fechaNacimiento: '2013-08-19', 
    genero: 'MASCULINO', 
    gradoCinturon: 'Rojo punta negra', 
    categoriaGrado: 'INTERMEDIO', 
    pesoDeclaradoKg: 52.2 
  },
  { 
    id: 'ATL_05', 
    clubId: 'CLUB_5', 
    nombre: 'Brian', 
    apellidos: 'Tarqui Flores', 
    ci: '1394857 LP', 
    email: 'brian.tarqui@tkdlapaz.bo',
    fechaNacimiento: '2012-07-11', 
    genero: 'MASCULINO', 
    gradoCinturon: 'Azul', 
    categoriaGrado: 'INTERMEDIO', 
    pesoDeclaradoKg: 51.0 
  },

  // Juvenil Femenino Light (-52kg)
  { 
    id: 'ATL_06', 
    clubId: 'CLUB_1', 
    nombre: 'Luciana', 
    apellidos: 'Siles Benitez', 
    ci: '8765432 LP', 
    email: 'luciana.siles@tkdlapaz.bo',
    fechaNacimiento: '2010-03-12', 
    genero: 'FEMENINO', 
    gradoCinturon: 'Rojo', 
    categoriaGrado: 'INTERMEDIO', 
    pesoDeclaradoKg: 51.2 
  },
  { 
    id: 'ATL_07', 
    clubId: 'CLUB_2', 
    nombre: 'Camila', 
    apellidos: 'Quispe Mamani', 
    ci: '8765433 LP', 
    email: 'camila.quispe@tkdlapaz.bo',
    fechaNacimiento: '2009-09-24', 
    genero: 'FEMENINO', 
    gradoCinturon: 'Azul', 
    categoriaGrado: 'INTERMEDIO', 
    pesoDeclaradoKg: 50.8 
  },
  { 
    id: 'ATL_08', 
    clubId: 'CLUB_3', 
    nombre: 'Valentina', 
    apellidos: 'Gutiérrez Ortiz', 
    ci: '8765434 LP', 
    email: 'valentina.gutierrez@tkdlapaz.bo',
    fechaNacimiento: '2010-01-18', 
    genero: 'FEMENINO', 
    gradoCinturon: 'Negro 1er Dan', 
    categoriaGrado: 'AVANZADO', 
    pesoDeclaradoKg: 51.9 
  },
  { 
    id: 'ATL_09', 
    clubId: 'CLUB_4', 
    nombre: 'Fernanda', 
    apellidos: 'López Castro', 
    ci: '8765435 LP', 
    email: 'fernanda.lopez@tkdlapaz.bo',
    fechaNacimiento: '2009-12-02', 
    genero: 'FEMENINO', 
    gradoCinturon: 'Rojo', 
    categoriaGrado: 'INTERMEDIO', 
    pesoDeclaradoKg: 49.5 
  },

  // Mayores Masculino Fly (-58kg)
  { 
    id: 'ATL_10', 
    clubId: 'CLUB_1', 
    nombre: 'Hibraym', 
    apellidos: 'Orellana Bravo', 
    ci: '6892341 LP', 
    email: 'hibraym.orellana@tkdlapaz.bo',
    fechaNacimiento: '2002-04-10', 
    genero: 'MASCULINO', 
    gradoCinturon: 'Negro 2do Dan', 
    categoriaGrado: 'AVANZADO', 
    pesoDeclaradoKg: 57.5 
  },
  { 
    id: 'ATL_11', 
    clubId: 'CLUB_2', 
    nombre: 'Jhonny', 
    apellidos: 'Condori Nina', 
    ci: '7123984 LP', 
    email: 'jhonny.condori@tkdlapaz.bo',
    fechaNacimiento: '2001-08-15', 
    genero: 'MASCULINO', 
    gradoCinturon: 'Negro 1er Dan', 
    categoriaGrado: 'AVANZADO', 
    pesoDeclaradoKg: 56.8 
  },
  { 
    id: 'ATL_12', 
    clubId: 'CLUB_3', 
    nombre: 'Kevin', 
    apellidos: 'Salazar Rios', 
    ci: '7829102 LP', 
    email: 'kevin.salazar@tkdlapaz.bo',
    fechaNacimiento: '2000-11-20', 
    genero: 'MASCULINO', 
    gradoCinturon: 'Negro 1er Dan', 
    categoriaGrado: 'AVANZADO', 
    pesoDeclaradoKg: 57.9 
  },
  { 
    id: 'ATL_13', 
    clubId: 'CLUB_4', 
    nombre: 'Diego', 
    apellidos: 'Aramayo Pinto', 
    ci: '8291039 LP', 
    email: 'diego.aramayo@tkdlapaz.bo',
    fechaNacimiento: '2003-06-05', 
    genero: 'MASCULINO', 
    gradoCinturon: 'Negro 2do Dan', 
    categoriaGrado: 'AVANZADO', 
    pesoDeclaradoKg: 57.0 
  },
];
