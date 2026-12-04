import ExcelJS from 'exceljs';
import {
  calcularEdadAlEvento,
  clasificarCompetidor,
  estimarFechaNacimientoPorEdad,
  GRADOS_CINTURON_POR_CATEGORIA,
  mapearCategoriaGrado,
  normalizarGradoCinturon,
  obtenerDivisionesPeso,
  ResultadoClasificacion,
  TODOS_LOS_GRADOS_CINTURON,
} from '@/core/rules/classificationEngine';
import { Genero, Modalidad } from '@/types';

export interface FilaExcelAtleta {
  idTemp: string;
  numeroFila: number;
  primerNombre: string;
  segundoNombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  fechaNacimiento: string; // YYYY-MM-DD
  edad: number | null; // Calculada automáticamente desde fechaNacimiento
  pesoKg: number | null;
  genero: Genero;
  generoInferido: boolean;
  gradoCinturon: string;
  gradoOriginal: string;
  ci: string;
  email: string;
  modalidad: Modalidad;
  clasificacion: ResultadoClasificacion | null;
  errores: string[];
  advertencias: string[];
  valido: boolean;
  seleccionado: boolean;
}

export interface ResultadoParseoExcel {
  exito: boolean;
  filas: FilaExcelAtleta[];
  hojaUsada?: string;
  errorGeneral?: string;
}

/**
 * Formatea nombres y apellidos con la primera letra de cada palabra en mayúscula y las demás en minúscula
 * (respetando tildes, ñ y nombres compuestos con guion)
 */
export function capitalizarNombre(texto: string): string {
  const limpio = texto.trim().replace(/\s+/g, ' ');
  if (!limpio) return '';
  return limpio
    .toLocaleLowerCase('es')
    .split(' ')
    .map((palabra) =>
      palabra
        .split('-')
        .map((parte) =>
          parte ? parte.charAt(0).toLocaleUpperCase('es') + parte.slice(1) : ''
        )
        .join('-')
    )
    .join(' ');
}

/**
 * Normaliza un texto para comparación flexible de encabezados y valores
 */
function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Extrae texto limpio de cualquier tipo de celda de ExcelJS (primitivo, Date, richText, hyperlink, formula)
 */
function extraerTextoCelda(valor: ExcelJS.CellValue): string {
  if (valor === null || valor === undefined) return '';
  if (typeof valor === 'string') return valor.trim();
  if (typeof valor === 'number') return String(valor);
  if (typeof valor === 'boolean') return valor ? 'SI' : 'NO';
  if (valor instanceof Date) {
    // ExcelJS almacena fechas de Excel en UTC medianoche: usar componentes UTC evita desfase -1 día
    const anio = valor.getUTCFullYear();
    const mes = String(valor.getUTCMonth() + 1).padStart(2, '0');
    const dia = String(valor.getUTCDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }

  if (typeof valor === 'object') {
    if ('richText' in valor && Array.isArray(valor.richText)) {
      return valor.richText.map((part) => part.text || '').join('').trim();
    }
    if ('text' in valor && typeof valor.text === 'string') {
      return valor.text.trim();
    }
    if ('result' in valor) {
      return extraerTextoCelda(valor.result as ExcelJS.CellValue);
    }
  }
  return String(valor).trim();
}

/**
 * Convierte cualquier representación de fecha de nacimiento (YYYY-MM-DD, DD/MM/YYYY, serial de Excel) a YYYY-MM-DD
 */
export function parsearFechaNacimientoISO(valor: string): string | null {
  const txt = valor.trim();
  if (!txt) return null;

  // 1. Formato ISO: YYYY-MM-DD o YYYY/MM/DD
  const isoMatch = txt.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    const anio = parseInt(isoMatch[1], 10);
    const mes = parseInt(isoMatch[2], 10);
    const dia = parseInt(isoMatch[3], 10);
    if (esFechaCalendarioValida(anio, mes, dia)) {
      return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    }
    return null;
  }

  // 2. Formato latinoamericano: DD/MM/YYYY o DD-MM-YYYY
  const latamMatch = txt.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (latamMatch) {
    const dia = parseInt(latamMatch[1], 10);
    const mes = parseInt(latamMatch[2], 10);
    const anio = parseInt(latamMatch[3], 10);
    if (esFechaCalendarioValida(anio, mes, dia)) {
      return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    }
    return null;
  }

  // 3. Número serial de fecha de Excel (ej. 41408 -> 2013-05-14)
  if (/^\d+(\.\d+)?$/.test(txt)) {
    const serial = Math.floor(Number(txt));
    if (serial > 10000 && serial < 70000) {
      // Época Excel (1899-12-30 UTC)
      const ms = Date.UTC(1899, 11, 30) + serial * 86400000;
      const d = new Date(ms);
      const anio = d.getUTCFullYear();
      const mes = d.getUTCMonth() + 1;
      const dia = d.getUTCDate();
      if (esFechaCalendarioValida(anio, mes, dia)) {
        return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
      }
    }
  }

  return null;
}

function esFechaCalendarioValida(anio: number, mes: number, dia: number): boolean {
  if (anio < 1920 || anio > 2100 || mes < 1 || mes > 12 || dia < 1 || dia > 31) return false;
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    d.getUTCFullYear() === anio &&
    d.getUTCMonth() + 1 === mes &&
    d.getUTCDate() === dia
  );
}

function parsearNumero(valor: string): number | null {
  if (!valor) return null;
  const limpio = valor
    .replace(/kg/gi, '')
    .replace(/años|anos/gi, '')
    .replace(',', '.')
    .trim();
  const num = Number(limpio);
  return Number.isFinite(num) ? num : null;
}

function parsearGenero(valor: string): { genero: Genero; inferido: boolean } {
  const n = normalizarTexto(valor);
  if (!n) return { genero: 'MASCULINO', inferido: true };
  if (
    n === 'f' ||
    n.startsWith('fem') ||
    n.startsWith('muj') ||
    n.startsWith('dam') ||
    n === 'nina'
  ) {
    return { genero: 'FEMENINO', inferido: false };
  }
  if (
    n === 'm' ||
    n.startsWith('masc') ||
    n.startsWith('var') ||
    n.startsWith('hom') ||
    n === 'nino'
  ) {
    return { genero: 'MASCULINO', inferido: false };
  }
  return { genero: 'MASCULINO', inferido: true };
}

function parsearModalidad(valor: string): Modalidad {
  const n = normalizarTexto(valor);
  if (n.includes('poomsae') || n.includes('forma')) return 'POOMSAE';
  return 'KYORUGUI';
}

function crearFechaUTCParaExcel(fechaISO: string): Date {
  const match = fechaISO.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) {
    return new Date(
      Date.UTC(
        parseInt(match[1], 10),
        parseInt(match[2], 10) - 1,
        parseInt(match[3], 10)
      )
    );
  }
  const hoy = new Date();
  return new Date(Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()));
}

/**
 * Re-evalúa validación, edad calculada desde fecha de nacimiento y clasificación automática WT/FBT
 */
export function validarYClasificarFila(
  fila: Omit<FilaExcelAtleta, 'edad' | 'clasificacion' | 'errores' | 'advertencias' | 'valido'>,
  fechaEvento: string,
  advertenciaInicial?: string
): FilaExcelAtleta {
  const errores: string[] = [];
  const advertencias: string[] = [];
  if (advertenciaInicial) advertencias.push(advertenciaInicial);

  const pNombre = capitalizarNombre(fila.primerNombre);
  const sNombre = capitalizarNombre(fila.segundoNombre);
  const aPaterno = capitalizarNombre(fila.apellidoPaterno);
  const aMaterno = capitalizarNombre(fila.apellidoMaterno);
  const emailNormalizado = fila.email.trim().toLowerCase();

  if (!pNombre) {
    errores.push('Falta Nombre 1');
  }
  if (!aPaterno) {
    errores.push('Falta Apellido Paterno');
  }

  const fechaISO = parsearFechaNacimientoISO(fila.fechaNacimiento);
  let edadCalculada: number | null = null;

  if (!fila.fechaNacimiento.trim()) {
    errores.push('Falta Fecha de Nacimiento');
  } else if (!fechaISO) {
    errores.push(`Fecha de Nacimiento inválida: "${fila.fechaNacimiento}" (use AAAA-MM-DD o DD/MM/AAAA)`);
  } else {
    edadCalculada = calcularEdadAlEvento(fechaISO, fechaEvento);
    if (edadCalculada < 6 || edadCalculada > 90) {
      errores.push(`Edad calculada fuera de rango (${edadCalculada} años; mínimo 6)`);
    }
  }

  if (fila.modalidad === 'KYORUGUI') {
    if (fila.pesoKg === null || Number.isNaN(fila.pesoKg) || fila.pesoKg <= 0) {
      errores.push('Peso inválido o vacío');
    } else if (fila.pesoKg < 10 || fila.pesoKg > 200) {
      advertencias.push(`Verifique el peso ingresado (${fila.pesoKg} kg)`);
    }
  }

  const gradoNormalizado = normalizarGradoCinturon(fila.gradoCinturon);
  if (!gradoNormalizado) {
    errores.push(
      fila.gradoCinturon
        ? `Grado no reconocido: "${fila.gradoCinturon}"`
        : 'Falta Grado de cinturón'
    );
  }

  if (fila.generoInferido) {
    advertencias.push('Género no especificado; asignado MASCULINO por defecto (editable)');
  }

  let clasificacion: ResultadoClasificacion | null = null;
  if (
    fechaISO &&
    edadCalculada !== null &&
    edadCalculada >= 6 &&
    gradoNormalizado &&
    (fila.modalidad === 'POOMSAE' || (fila.pesoKg !== null && fila.pesoKg > 0))
  ) {
    clasificacion = clasificarCompetidor({
      fechaNacimiento: fechaISO,
      pesoKg: fila.pesoKg || 0,
      gradoCinturon: gradoNormalizado,
      genero: fila.genero,
      modalidad: fila.modalidad,
      fechaEvento,
    });
    if (!clasificacion.valido) {
      errores.push(...clasificacion.observaciones);
    }
  }

  const valido = errores.length === 0 && clasificacion !== null && clasificacion.valido;

  return {
    ...fila,
    primerNombre: pNombre,
    segundoNombre: sNombre,
    apellidoPaterno: aPaterno,
    apellidoMaterno: aMaterno,
    email: emailNormalizado,
    fechaNacimiento: fechaISO || fila.fechaNacimiento,
    edad: edadCalculada,
    gradoCinturon: gradoNormalizado || fila.gradoCinturon,
    clasificacion,
    errores,
    advertencias,
    valido,
    seleccionado: valido ? fila.seleccionado : false,
  };
}

/**
 * Construye el ArrayBuffer de la plantilla Excel (.xlsx) oficial con:
 * - Fecha de Nacimiento con cálculo automático de Edad a la fecha del campeonato
 * - Listas desplegables reales en Excel para Grado (19 grados oficiales) y Género
 * - Fórmulas en vivo que autoseleccionan Edad, Categoría de Grado, Rango de Edad y Categoría Oficial WT/FBT
 */
export async function construirBufferPlantillaExcel(
  nombreClub?: string,
  nombreCampeonato?: string,
  fechaEvento: string = new Date().toISOString().split('T')[0]
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sistema de Gestión de Campeonatos de Taekwondo - ADTKDLP';
  workbook.created = new Date();

  const fechaEventoDate = crearFechaUTCParaExcel(fechaEvento);

  // =========================================================================
  // HOJA 1: Registro_Atletas (Planilla principal para el Instructor)
  // =========================================================================
  const ws = workbook.addWorksheet('Registro_Atletas', {
    views: [{ state: 'frozen', ySplit: 3 }],
  });

  // Título principal
  ws.mergeCells('A1:N1');
  const tituloCell = ws.getCell('A1');
  tituloCell.value = `PLANTILLA DE INSCRIPCIÓN MASIVA DE ATLETAS — ${nombreCampeonato || 'CAMPEONATO DE TAEKWONDO WT / ADTKDLP'}`;
  tituloCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  tituloCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  tituloCell.alignment = { vertical: 'middle', horizontal: 'center' };
  ws.getRow(1).height = 28;

  // Subtítulo con instrucciones rápidas
  ws.mergeCells('A2:N2');
  const subCell = ws.getCell('A2');
  subCell.value = `${nombreClub ? `Club: ${nombreClub} | ` : ''}Complete columnas A–J (* obligatorios). Ingrese Fecha de Nacimiento (AAAA-MM-DD o DD/MM/AAAA): la Edad (col. K) y la Categoría (cols. L–N) se calculan automáticamente.`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF1E3A8A' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(2).height = 22;

  const encabezados = [
    { key: 'nombre1', header: 'Nombre 1 *', width: 16, auto: false },
    { key: 'nombre2', header: 'Nombre 2', width: 15, auto: false },
    { key: 'apPaterno', header: 'Apellido Paterno *', width: 18, auto: false },
    { key: 'apMaterno', header: 'Apellido Materno', width: 18, auto: false },
    { key: 'fechaNac', header: 'Fecha Nacimiento *', width: 18, auto: false },
    { key: 'peso', header: 'Peso (Kg) *', width: 12, auto: false },
    { key: 'genero', header: 'Género *', width: 14, auto: false },
    { key: 'grado', header: 'Grado *', width: 24, auto: false },
    { key: 'ci', header: 'C.I. (Opcional)', width: 15, auto: false },
    { key: 'email', header: 'Correo (Opcional)', width: 23, auto: false },
    { key: 'edadAuto', header: 'Edad (Auto)', width: 12, auto: true },
    { key: 'catGrado', header: 'Categoría Grado (Auto)', width: 19, auto: true },
    { key: 'rangoEdad', header: 'Rango Edad (Auto)', width: 22, auto: true },
    { key: 'catAuto', header: 'Categoría Automática (WT/FBT)', width: 46, auto: true },
  ];

  ws.columns = encabezados.map((col) => ({ key: col.key, width: col.width }));

  const headerRow = ws.getRow(3);
  headerRow.height = 28;
  encabezados.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = {
      name: 'Calibri',
      size: 10,
      bold: true,
      color: { argb: 'FFFFFFFF' },
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: col.auto ? 'FF065F46' : 'FF1E3A8A' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } },
    };
  });

  // =========================================================================
  // HOJA 2: Catalogos (Listas para desplegables + fecha del evento + tablas WT)
  // =========================================================================
  const wsCat = workbook.addWorksheet('Catalogos');

  // Tabla A:B -> Grado oficial -> Categoría de Grado
  wsCat.getCell('A1').value = 'Grado Oficial';
  wsCat.getCell('B1').value = 'Categoria Grado';
  wsCat.getColumn('A').width = 25;
  wsCat.getColumn('B').width = 18;

  TODOS_LOS_GRADOS_CINTURON.forEach((grado, index) => {
    const r = index + 2;
    wsCat.getCell(`A${r}`).value = grado;
    wsCat.getCell(`B${r}`).value = mapearCategoriaGrado(grado);
  });

  // Tabla D -> Géneros y Fecha del Campeonato (D6)
  wsCat.getCell('D1').value = 'Genero';
  wsCat.getCell('D2').value = 'MASCULINO';
  wsCat.getCell('D3').value = 'FEMENINO';
  wsCat.getCell('D5').value = 'Fecha Evento';
  wsCat.getCell('D5').font = { bold: true };
  wsCat.getCell('D6').value = fechaEventoDate;
  wsCat.getCell('D6').numFmt = 'yyyy-mm-dd';
  wsCat.getColumn('D').width = 16;

  // Tablas de divisiones de peso WT ordenadas ascendentemente por minKg (para VLOOKUP aproximado)
  const escribirTablaPeso = (
    colMin: string,
    colEtq: string,
    titulo: string,
    divisiones: { minKg: number; maxKg: number; etiqueta: string }[]
  ) => {
    wsCat.getCell(`${colMin}1`).value = `${titulo} MinKg`;
    wsCat.getCell(`${colEtq}1`).value = `${titulo} Division`;
    wsCat.getColumn(colMin).width = 14;
    wsCat.getColumn(colEtq).width = 24;
    divisiones.forEach((div, idx) => {
      const r = idx + 2;
      wsCat.getCell(`${colMin}${r}`).value =
        idx === 0 ? 0 : Number((divisiones[idx - 1].maxKg + 0.01).toFixed(2));
      wsCat.getCell(`${colEtq}${r}`).value = div.etiqueta;
    });
  };

  const divInfantil = obtenerDivisionesPeso('INFANTIL', 'MASCULINO');
  const divCadM = obtenerDivisionesPeso('CADETE', 'MASCULINO');
  const divCadF = obtenerDivisionesPeso('CADETE', 'FEMENINO');
  const divJuvM = obtenerDivisionesPeso('JUVENIL', 'MASCULINO');
  const divJuvF = obtenerDivisionesPeso('JUVENIL', 'FEMENINO');
  const divMayM = obtenerDivisionesPeso('MAYOR', 'MASCULINO');
  const divMayF = obtenerDivisionesPeso('MAYOR', 'FEMENINO');

  escribirTablaPeso('F', 'G', 'Infantil', divInfantil);
  escribirTablaPeso('I', 'J', 'Cadete_M', divCadM);
  escribirTablaPeso('L', 'M', 'Cadete_F', divCadF);
  escribirTablaPeso('O', 'P', 'Juvenil_M', divJuvM);
  escribirTablaPeso('R', 'S', 'Juvenil_F', divJuvF);
  escribirTablaPeso('U', 'V', 'Mayor_M', divMayM);
  escribirTablaPeso('X', 'Y', 'Mayor_F', divMayF);

  wsCat.getRow(1).font = { bold: true };

  // =========================================================================
  // Rango de filas listas para llenar en Registro_Atletas (Filas 4 a 153)
  // =========================================================================
  const FILA_INICIO = 4;
  const FILA_FIN = 153;
  const maxRowInfantil = divInfantil.length + 1;
  const maxRowCadM = divCadM.length + 1;
  const maxRowCadF = divCadF.length + 1;
  const maxRowJuvM = divJuvM.length + 1;
  const maxRowJuvF = divJuvF.length + 1;
  const maxRowMayM = divMayM.length + 1;
  const maxRowMayF = divMayF.length + 1;
  const maxRowGrados = TODOS_LOS_GRADOS_CINTURON.length + 1;

  for (let r = FILA_INICIO; r <= FILA_FIN; r++) {
    const row = ws.getRow(r);
    row.height = 20;

    // Columna K (11): Edad calculada automáticamente desde Fecha Nacimiento (E) a la Fecha del Evento (Catalogos!$D$6)
    const formulaEdadAuto = `IF(E${r}="","",IFERROR(YEAR(Catalogos!$D$6)-YEAR(E${r})-IF(DATE(YEAR(Catalogos!$D$6),MONTH(E${r}),DAY(E${r}))>Catalogos!$D$6,1,0),"Fecha inválida"))`;

    // Columna L (12): Categoría de Grado automática desde Grado (H)
    const formulaCatGrado = `IF(H${r}="","",IFERROR(VLOOKUP(H${r},Catalogos!$A$2:$B$${maxRowGrados},2,FALSE),"Grado no válido"))`;

    // Columna M (13): Rango de Edad automático desde Edad calculada (K)
    const formulaRangoEdad = `IF(OR(K${r}="",NOT(ISNUMBER(K${r}))),"",IF(K${r}<6,"Menor de 6 años (Exhibición)",IF(K${r}<=7,"Pre-infantiles A (6-7)",IF(K${r}<=9,"Pre-infantiles B (8-9)",IF(K${r}<=11,"Infantiles (10-11)",IF(K${r}<=14,"Cadetes (12-14)",IF(K${r}<=17,"Juveniles (15-17)",IF(K${r}<=34,"Mayores (18-34)",IF(K${r}<=44,"Master U-45 (35-44)",IF(K${r}<=54,"Master U-55 (45-54)","Master +55 (55+)"))))))))))`;

    // Columna N (14): Categoría Automática completa WT/FBT desde Edad (K), Peso (F), Género (G), Grado (H)
    const formulaPesoLookup =
      `IF(K${r}<=11,VLOOKUP(F${r},Catalogos!$F$2:$G$${maxRowInfantil},2,TRUE),` +
      `IF(K${r}<=14,IF(G${r}="FEMENINO",VLOOKUP(F${r},Catalogos!$L$2:$M$${maxRowCadF},2,TRUE),VLOOKUP(F${r},Catalogos!$I$2:$J$${maxRowCadM},2,TRUE)),` +
      `IF(K${r}<=17,IF(G${r}="FEMENINO",VLOOKUP(F${r},Catalogos!$R$2:$S$${maxRowJuvF},2,TRUE),VLOOKUP(F${r},Catalogos!$O$2:$P$${maxRowJuvM},2,TRUE)),` +
      `IF(G${r}="FEMENINO",VLOOKUP(F${r},Catalogos!$X$2:$Y$${maxRowMayF},2,TRUE),VLOOKUP(F${r},Catalogos!$U$2:$V$${maxRowMayM},2,TRUE)))))`;

    const formulaCategoriaAuto = `IF(OR(E${r}="",F${r}="",G${r}="",H${r}="",NOT(ISNUMBER(K${r}))),"",IF(K${r}<6,"Exhibición (<6 años)",IFERROR(M${r}&" | "&G${r}&" | "&L${r}&" | "&${formulaPesoLookup},"Verifique datos")))`;

    row.getCell(11).value = { formula: formulaEdadAuto };
    row.getCell(12).value = { formula: formulaCatGrado };
    row.getCell(13).value = { formula: formulaRangoEdad };
    row.getCell(14).value = { formula: formulaCategoriaAuto };

    // Validación de datos por celda
    row.getCell(5).dataValidation = {
      type: 'date',
      operator: 'between',
      allowBlank: true,
      formulae: [new Date(Date.UTC(1930, 0, 1)), fechaEventoDate],
      showErrorMessage: true,
      errorStyle: 'warning',
      errorTitle: 'Fecha de Nacimiento',
      error: 'Ingrese una fecha válida (ejemplo: 2013-05-14 o 14/05/2013).',
    };

    row.getCell(6).dataValidation = {
      type: 'decimal',
      operator: 'between',
      allowBlank: true,
      formulae: [10, 200],
      showErrorMessage: true,
      errorStyle: 'warning',
      errorTitle: 'Peso en kilogramos',
      error: 'Ingrese el peso en kilogramos entre 10 y 200 (ejemplo: 51.5).',
    };

    row.getCell(7).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['Catalogos!$D$2:$D$3'],
      showErrorMessage: true,
      errorStyle: 'stop',
      errorTitle: 'Seleccione Género',
      error: 'Use la lista desplegable: MASCULINO o FEMENINO.',
    };

    row.getCell(8).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [`Catalogos!$A$2:$A$${maxRowGrados}`],
      showErrorMessage: true,
      errorStyle: 'stop',
      errorTitle: 'Seleccione Grado de Cinturón',
      error: 'Seleccione un grado oficial de la lista desplegable.',
    };

    // Formato visual de celdas
    const esPar = r % 2 === 0;
    for (let c = 1; c <= 14; c++) {
      const cell = row.getCell(c);
      const esAuto = c >= 11;
      cell.font = {
        name: 'Calibri',
        size: 10,
        bold: c === 11 || c === 12 || c === 14,
        color: { argb: esAuto ? 'FF065F46' : 'FF0F172A' },
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: {
          argb: esAuto
            ? esPar
              ? 'FFECFDF5'
              : 'FFD1FAE5'
            : esPar
              ? 'FFFFFFFF'
              : 'FFF8FAFC',
        },
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
      if (c === 5) {
        cell.numFmt = 'yyyy-mm-dd';
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (c === 6) {
        cell.numFmt = '0.0';
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (c === 11) {
        cell.numFmt = '0';
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (c === 7 || c === 12) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
    }
  }

  // =========================================================================
  // HOJA 3: Instrucciones (Guía rápida + ejemplos reales para el Instructor)
  // =========================================================================
  const wsGuia = workbook.addWorksheet('Instrucciones');
  wsGuia.getColumn('A').width = 24;
  wsGuia.getColumn('B').width = 18;
  wsGuia.getColumn('C').width = 20;
  wsGuia.getColumn('D').width = 20;
  wsGuia.getColumn('E').width = 18;
  wsGuia.getColumn('F').width = 12;
  wsGuia.getColumn('G').width = 14;
  wsGuia.getColumn('H').width = 22;

  wsGuia.mergeCells('A1:H1');
  const guiaTitle = wsGuia.getCell('A1');
  guiaTitle.value = 'GUÍA DE USO — CARGA MASIVA DE ATLETAS (MÓDULO DE INSTRUCTOR)';
  guiaTitle.font = { size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  guiaTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
  guiaTitle.alignment = { vertical: 'middle', horizontal: 'center' };
  wsGuia.getRow(1).height = 28;

  const pasos = [
    ['1. Hoja de llenado', 'Vaya a la pestaña "Registro_Atletas" y comience a llenar desde la fila 4.'],
    ['2. Campos obligatorios (*)', 'Nombre 1, Apellido Paterno, Fecha de Nacimiento, Peso (Kg), Género y Grado. Nombre 2, Apellido Materno, C.I. y Correo son opcionales.'],
    ['3. Cálculo de Edad', `Ingrese la Fecha de Nacimiento (ej. 2013-05-14 o 14/05/2013). La Edad (col. K) se calcula automáticamente respecto a la fecha del campeonato (${fechaEvento}).`],
    ['4. Selección de Grado', 'Haga clic en la celda de la columna "Grado *" y seleccione el cinturón desde la lista desplegable oficial.'],
    ['5. Categoría Automática', 'No modifique las columnas verdes (K, L, M y N): calculan Edad y Categoría WT/FBT automáticamente. Al subir el archivo al sistema, también se autoselecciona la categoría.'],
    ['6. Subir al sistema', 'Guarde este archivo (.xlsx) y súbalo en el Módulo de Entrenadores -> "Carga Masiva de Atletas por Excel".'],
  ];

  pasos.forEach(([paso, desc], idx) => {
    const r = idx + 3;
    wsGuia.getCell(`A${r}`).value = paso;
    wsGuia.getCell(`A${r}`).font = { bold: true, color: { argb: 'FF0F172A' } };
    wsGuia.mergeCells(`B${r}:H${r}`);
    wsGuia.getCell(`B${r}`).value = desc;
    wsGuia.getCell(`B${r}`).alignment = { wrapText: true };
    wsGuia.getRow(r).height = 22;
  });

  wsGuia.mergeCells('A11:H11');
  const ejTitle = wsGuia.getCell('A11');
  ejTitle.value = 'EJEMPLO DE LLENADO CORRECTO (NO SE IMPORTA DESDE ESTA HOJA)';
  ejTitle.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ejTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
  ejTitle.alignment = { vertical: 'middle', horizontal: 'center' };
  wsGuia.getRow(11).height = 24;

  const ejHeaders = [
    'Nombre 1',
    'Nombre 2',
    'Apellido Paterno',
    'Apellido Materno',
    'Fecha Nacimiento',
    'Peso (Kg)',
    'Género',
    'Grado',
  ];
  ejHeaders.forEach((h, i) => {
    const c = wsGuia.getRow(12).getCell(i + 1);
    c.value = h;
    c.font = { bold: true };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  });

  const ejemplos = [
    ['Mateo', 'Alejandro', 'Vargas', 'Luna', '2013-05-14', 51.5, 'MASCULINO', 'Azul'],
    ['Luciana', '', 'Siles', 'Benitez', '2010-03-12', 51.2, 'FEMENINO', 'Rojo'],
    ['Hibraym', 'Daniel', 'Orellana', 'Bravo', '2002-04-10', 57.5, 'MASCULINO', 'Negro 2do Dan'],
  ];
  ejemplos.forEach((ej, idx) => {
    ej.forEach((val, colIdx) => {
      wsGuia.getRow(13 + idx).getCell(colIdx + 1).value = val;
    });
  });

  // Resumen de grados por categoría en la guía
  wsGuia.getCell('A18').value = 'REFERENCIA DE GRADOS POR CATEGORÍA:';
  wsGuia.getCell('A18').font = { bold: true, color: { argb: 'FF1E3A8A' } };
  const cats = Object.entries(GRADOS_CINTURON_POR_CATEGORIA);
  cats.forEach(([cat, grados], idx) => {
    const r = 19 + idx;
    wsGuia.getCell(`A${r}`).value = cat;
    wsGuia.getCell(`A${r}`).font = { bold: true };
    wsGuia.mergeCells(`B${r}:H${r}`);
    wsGuia.getCell(`B${r}`).value = grados.join(', ');
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return buffer as ArrayBuffer;
}

/**
 * Genera y descarga la plantilla Excel (.xlsx) directamente en el navegador
 */
export async function descargarPlantillaExcelAtletas(
  nombreClub?: string,
  nombreCampeonato?: string,
  fechaEvento?: string
): Promise<void> {
  const buffer = await construirBufferPlantillaExcel(
    nombreClub,
    nombreCampeonato,
    fechaEvento
  );
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const sufijoClub = nombreClub
    ? '_' +
      nombreClub
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
    : '';

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Plantilla_Atletas_TKD${sufijoClub}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

type CampoMapeado =
  | 'primerNombre'
  | 'segundoNombre'
  | 'apellidoPaterno'
  | 'apellidoMaterno'
  | 'fechaNacimiento'
  | 'edad'
  | 'peso'
  | 'genero'
  | 'grado'
  | 'ci'
  | 'email'
  | 'modalidad';

function identificarColumna(encabezado: string): CampoMapeado | null {
  const h = normalizarTexto(encabezado);
  if (!h) return null;

  if (
    h === 'nombre 1' ||
    h === 'nombre1' ||
    h === 'primer nombre' ||
    h === '1er nombre' ||
    h === 'nombres' ||
    h === 'nombre'
  ) {
    return 'primerNombre';
  }
  if (
    h === 'nombre 2' ||
    h === 'nombre2' ||
    h === 'segundo nombre' ||
    h === '2do nombre'
  ) {
    return 'segundoNombre';
  }
  if (
    h === 'apellido paterno' ||
    h === 'ap paterno' ||
    h === 'apellido 1' ||
    h === 'primer apellido' ||
    h === 'paterno' ||
    h === 'apellidos'
  ) {
    return 'apellidoPaterno';
  }
  if (
    h === 'apellido materno' ||
    h === 'ap materno' ||
    h === 'apellido 2' ||
    h === 'segundo apellido' ||
    h === 'materno'
  ) {
    return 'apellidoMaterno';
  }
  if (
    h.includes('fecha nacimiento') ||
    h.includes('fecha de nacimiento') ||
    h === 'f nacimiento' ||
    h === 'f nac' ||
    h === 'nacimiento' ||
    h === 'fechanacimiento'
  ) {
    return 'fechaNacimiento';
  }
  if (h === 'edad' || h === 'edad auto' || (h.startsWith('edad ') && !h.includes('rango'))) {
    return 'edad';
  }
  if (h === 'peso' || h.startsWith('peso ')) {
    return 'peso';
  }
  if (h === 'genero' || h.startsWith('genero ') || h === 'sexo' || h === 'rama') {
    return 'genero';
  }
  if (
    h === 'grado' ||
    h.startsWith('grado ') ||
    h.includes('cinturon') ||
    h.includes('cinta') ||
    h === 'kup' ||
    h === 'dan'
  ) {
    return 'grado';
  }
  if (
    h === 'ci' ||
    h === 'c i' ||
    h.startsWith('ci ') ||
    h.startsWith('c i ') ||
    h.includes('carnet') ||
    h.includes('documento')
  ) {
    return 'ci';
  }
  if (h.includes('correo') || h.includes('email') || h.includes('mail')) {
    return 'email';
  }
  if (h.includes('modalidad')) {
    return 'modalidad';
  }
  return null;
}

/**
 * Parsea un archivo Excel (.xlsx) o CSV subido por el Instructor,
 * calcula la edad a partir de la Fecha de Nacimiento y autoselecciona la categoría WT/FBT
 */
export async function parsearArchivoExcelAtletas(
  archivo: File,
  fechaEvento: string
): Promise<ResultadoParseoExcel> {
  try {
    const nombreArchivo = archivo.name.toLowerCase();
    if (!nombreArchivo.endsWith('.xlsx') && !nombreArchivo.endsWith('.csv')) {
      return {
        exito: false,
        filas: [],
        errorGeneral: 'Formato no compatible. Por favor suba un archivo Excel (.xlsx) o CSV (.csv).',
      };
    }

    const buffer = await archivo.arrayBuffer();

    // Soporte para CSV simple como alternativa
    if (nombreArchivo.endsWith('.csv')) {
      const texto = new TextDecoder('utf-8').decode(buffer);
      return parsearMatrizFilas(
        texto
          .split(/\r?\n/)
          .filter((l) => l.trim().length > 0)
          .map((linea) => linea.split(/[;,]/).map((c) => c.replace(/^"|"$/g, '').trim())),
        'CSV',
        fechaEvento
      );
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);

    // Priorizar la hoja oficial "Registro_Atletas", evitando "Catalogos" e "Instrucciones"
    const hoja =
      workbook.getWorksheet('Registro_Atletas') ||
      workbook.worksheets.find((w) => {
        const n = normalizarTexto(w.name);
        return n !== 'catalogos' && n !== 'instrucciones';
      }) ||
      workbook.worksheets[0];

    if (!hoja) {
      return {
        exito: false,
        filas: [],
        errorGeneral: 'El archivo Excel no contiene hojas de cálculo.',
      };
    }

    const matriz: string[][] = [];
    const maxCols = Math.max(hoja.columnCount, 14);
    hoja.eachRow({ includeEmpty: true }, (row, rowNumber) => {
      const valores: string[] = [];
      for (let c = 1; c <= maxCols; c++) {
        valores.push(extraerTextoCelda(row.getCell(c).value));
      }
      matriz[rowNumber - 1] = valores;
    });

    return parsearMatrizFilas(matriz, hoja.name, fechaEvento);
  } catch (err: any) {
    return {
      exito: false,
      filas: [],
      errorGeneral: `No se pudo leer el archivo Excel: ${err?.message || 'Verifique que el archivo no esté dañado ni protegido con contraseña.'}`,
    };
  }
}

function parsearMatrizFilas(
  matriz: string[][],
  nombreHoja: string,
  fechaEvento: string
): ResultadoParseoExcel {
  // Detectar fila de encabezados dentro de las primeras 10 filas
  let filaEncabezadoIdx = -1;
  let mapaColumnas: Partial<Record<CampoMapeado, number>> = {};

  const limiteBusqueda = Math.min(matriz.length, 10);
  for (let r = 0; r < limiteBusqueda; r++) {
    const fila = matriz[r] || [];
    const mapaCandidato: Partial<Record<CampoMapeado, number>> = {};
    let coincidencias = 0;

    fila.forEach((celda, colIdx) => {
      const campo = identificarColumna(celda);
      if (campo && mapaCandidato[campo] === undefined) {
        mapaCandidato[campo] = colIdx;
        coincidencias++;
      }
    });

    if (coincidencias >= 3) {
      filaEncabezadoIdx = r;
      mapaColumnas = mapaCandidato;
      break;
    }
  }

  if (filaEncabezadoIdx === -1) {
    return {
      exito: false,
      filas: [],
      hojaUsada: nombreHoja,
      errorGeneral:
        'No se reconocieron los encabezados requeridos (Nombre 1, Apellido Paterno, Fecha Nacimiento, Peso, Grado). Descargue y utilice la Plantilla Excel Oficial.',
    };
  }

  const filasResultado: FilaExcelAtleta[] = [];
  const getVal = (fila: string[], campo: CampoMapeado) => {
    const idx = mapaColumnas[campo];
    return idx !== undefined ? (fila[idx] || '').trim() : '';
  };

  for (let r = filaEncabezadoIdx + 1; r < matriz.length; r++) {
    const fila = matriz[r] || [];

    const primerNombre = getVal(fila, 'primerNombre');
    const segundoNombre = getVal(fila, 'segundoNombre');
    const apellidoPaterno = getVal(fila, 'apellidoPaterno');
    const apellidoMaterno = getVal(fila, 'apellidoMaterno');
    const fechaNacRaw = getVal(fila, 'fechaNacimiento');
    const edadRaw = getVal(fila, 'edad');
    const pesoRaw = getVal(fila, 'peso');
    const generoRaw = getVal(fila, 'genero');
    const gradoRaw = getVal(fila, 'grado');
    const ci = getVal(fila, 'ci');
    const email = getVal(fila, 'email');
    const modalidadRaw = getVal(fila, 'modalidad');

    // Ignorar filas completamente vacías (las celdas con fórmulas en K-N no cuentan como entrada si las columnas de datos están vacías)
    const tieneAlgunDato = [
      primerNombre,
      segundoNombre,
      apellidoPaterno,
      apellidoMaterno,
      fechaNacRaw,
      pesoRaw,
      gradoRaw,
      ci,
      email,
    ].some((v) => v.length > 0);

    if (!tieneAlgunDato) continue;

    // Si el archivo solo traía columna "Edad" (sin Fecha Nacimiento), estimar fecha como respaldo con advertencia
    let fechaNacFinal = fechaNacRaw;
    let advertenciaFecha: string | undefined;
    if (!fechaNacFinal && edadRaw) {
      const edadNum = parsearNumero(edadRaw);
      if (edadNum && edadNum >= 6 && edadNum <= 90) {
        fechaNacFinal = estimarFechaNacimientoPorEdad(Math.floor(edadNum), fechaEvento);
        advertenciaFecha =
          'Fecha de nacimiento estimada desde columna Edad; verifique la fecha exacta.';
      }
    }

    const { genero, inferido } = parsearGenero(generoRaw);
    const pesoKg = parsearNumero(pesoRaw);
    const modalidad = parsearModalidad(modalidadRaw);

    const evaluada = validarYClasificarFila(
      {
        idTemp: `ROW_${r + 1}_${Date.now()}`,
        numeroFila: r + 1,
        primerNombre,
        segundoNombre,
        apellidoPaterno,
        apellidoMaterno,
        fechaNacimiento: fechaNacFinal,
        pesoKg,
        genero,
        generoInferido: inferido,
        gradoCinturon: gradoRaw,
        gradoOriginal: gradoRaw,
        ci,
        email,
        modalidad,
        seleccionado: true,
      },
      fechaEvento,
      advertenciaFecha
    );

    filasResultado.push(evaluada);
  }

  if (filasResultado.length === 0) {
    return {
      exito: false,
      filas: [],
      hojaUsada: nombreHoja,
      errorGeneral:
        'El archivo no contiene atletas registrados debajo de los encabezados. Complete al menos una fila en "Registro_Atletas" y vuelva a subirlo.',
    };
  }

  return {
    exito: true,
    filas: filasResultado,
    hojaUsada: nombreHoja,
  };
}
