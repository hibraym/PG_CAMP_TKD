'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  Trash2,
  Loader2,
  CheckSquare,
  Square,
  Lock,
} from 'lucide-react';
import {
  descargarPlantillaExcelAtletas,
  FilaExcelAtleta,
  parsearArchivoExcelAtletas,
  validarYClasificarFila,
} from '@/lib/excel/atletasExcel';
import { GRADOS_CINTURON_POR_CATEGORIA } from '@/core/rules/classificationEngine';
import { DatosInscripcionCompetidor } from '@/context/ChampionshipContext';
import { Club, Genero } from '@/types';
import DatePickerCalendar from '@/components/ui/DatePickerCalendar';

interface ExcelImportPanelProps {
  clubId: string;
  clubNombre?: string;
  clubes?: Club[];
  onCambiarClub?: (nuevoClubId: string) => void;
  etiquetaModo?: string;
  campeonatoNombre: string;
  fechaEvento: string;
  disabled?: boolean;
  motivoBloqueo?: string;
  onImportarMasivo: (lista: DatosInscripcionCompetidor[]) => {
    exito: boolean;
    registrados: number;
    omitidos: number;
    errores: string[];
    mensaje: string;
  };
}

export const ExcelImportPanel: React.FC<ExcelImportPanelProps> = ({
  clubId,
  clubNombre,
  clubes,
  onCambiarClub,
  etiquetaModo,
  campeonatoNombre,
  fechaEvento,
  disabled = false,
  motivoBloqueo,
  onImportarMasivo,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [descargando, setDescargando] = useState(false);
  const [procesandoArchivo, setProcesandoArchivo] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [nombreArchivo, setNombreArchivo] = useState<string>('');
  const [filas, setFilas] = useState<FilaExcelAtleta[]>([]);
  const [feedback, setFeedback] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  // Recalcular edad y categoría automáticamente si cambia la fecha de inicio del evento
  useEffect(() => {
    setFilas((prev) =>
      prev.length === 0
        ? prev
        : prev.map((fila) =>
            validarYClasificarFila(
              {
                idTemp: fila.idTemp,
                numeroFila: fila.numeroFila,
                primerNombre: fila.primerNombre,
                segundoNombre: fila.segundoNombre,
                apellidoPaterno: fila.apellidoPaterno,
                apellidoMaterno: fila.apellidoMaterno,
                fechaNacimiento: fila.fechaNacimiento,
                pesoKg: fila.pesoKg,
                genero: fila.genero,
                generoInferido: fila.generoInferido,
                gradoCinturon: fila.gradoCinturon,
                gradoOriginal: fila.gradoOriginal,
                ci: fila.ci,
                email: fila.email,
                incluyeKyorugui: fila.incluyeKyorugui,
                incluyePoomsae: fila.incluyePoomsae,
                seleccionado: fila.seleccionado,
              },
              fechaEvento
            )
          )
    );
  }, [fechaEvento]);

  const clubDestinoNombre =
    clubNombre || clubes?.find((c) => c.id === clubId)?.nombre || 'Club Seleccionado';

  const handleDescargarPlantilla = async () => {
    setDescargando(true);
    setFeedback(null);
    try {
      await descargarPlantillaExcelAtletas(clubDestinoNombre, campeonatoNombre, fechaEvento);
      setFeedback({
        tipo: 'ok',
        texto:
          'Plantilla Excel descargada. Ingresa Fecha de Nacimiento, marca SI en Kyorugui y/o Poomsae (puedes marcar ambas), elige el Grado desplegable y obtén la Categoría en vivo.',
      });
    } catch (err: any) {
      setFeedback({
        tipo: 'error',
        texto: `No se pudo generar la plantilla Excel: ${err?.message || 'Error inesperado'}`,
      });
    } finally {
      setDescargando(false);
    }
  };

  const procesarArchivo = async (archivo: File) => {
    setProcesandoArchivo(true);
    setFeedback(null);
    setNombreArchivo(archivo.name);
    try {
      const resultado = await parsearArchivoExcelAtletas(archivo, fechaEvento);
      if (!resultado.exito) {
        setFilas([]);
        setFeedback({
          tipo: 'error',
          texto: resultado.errorGeneral || 'No se pudo procesar el documento Excel.',
        });
      } else {
        setFilas(resultado.filas);
        const validas = resultado.filas.filter((f) => f.valido).length;
        const conErrores = resultado.filas.length - validas;
        setFeedback({
          tipo: validas > 0 ? 'ok' : 'error',
          texto: `Archivo "${archivo.name}" analizado (${resultado.filas.length} filas): ${validas} válidas con edad y categoría autoseleccionada${conErrores > 0 ? `, ${conErrores} requieren corrección` : ''}.`,
        });
      }
    } finally {
      setProcesandoArchivo(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void procesarArchivo(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setArrastrando(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void procesarArchivo(file);
    }
  };

  const actualizarCampoFila = (
    idTemp: string,
    cambios: Partial<
      Pick<
        FilaExcelAtleta,
        | 'fechaNacimiento'
        | 'pesoKg'
        | 'genero'
        | 'generoInferido'
        | 'gradoCinturon'
        | 'incluyeKyorugui'
        | 'incluyePoomsae'
        | 'seleccionado'
      >
    >
  ) => {
    setFilas((prev) =>
      prev.map((fila) => {
        if (fila.idTemp !== idTemp) return fila;
        const actualizada = { ...fila, ...cambios };
        return validarYClasificarFila(
          {
            idTemp: actualizada.idTemp,
            numeroFila: actualizada.numeroFila,
            primerNombre: actualizada.primerNombre,
            segundoNombre: actualizada.segundoNombre,
            apellidoPaterno: actualizada.apellidoPaterno,
            apellidoMaterno: actualizada.apellidoMaterno,
            fechaNacimiento: actualizada.fechaNacimiento,
            pesoKg: actualizada.pesoKg,
            genero: actualizada.genero,
            generoInferido: actualizada.generoInferido,
            gradoCinturon: actualizada.gradoCinturon,
            gradoOriginal: actualizada.gradoOriginal,
            ci: actualizada.ci,
            email: actualizada.email,
            incluyeKyorugui: actualizada.incluyeKyorugui,
            incluyePoomsae: actualizada.incluyePoomsae,
            seleccionado:
              cambios.seleccionado !== undefined
                ? cambios.seleccionado
                : !fila.valido
                  ? true
                  : actualizada.seleccionado,
          },
          fechaEvento
        );
      })
    );
  };

  const eliminarFila = (idTemp: string) => {
    setFilas((prev) => prev.filter((f) => f.idTemp !== idTemp));
  };

  const filasValidas = filas.filter((f) => f.valido);
  const filasSeleccionadas = filas.filter((f) => f.valido && f.seleccionado);
  const totalInscripcionesSeleccionadas = filasSeleccionadas.reduce(
    (acc, f) => acc + f.modalidades.length,
    0
  );
  const filasConError = filas.filter((f) => !f.valido);

  const toggleSeleccionarTodas = () => {
    const todasSeleccionadas =
      filasValidas.length > 0 && filasSeleccionadas.length === filasValidas.length;
    setFilas((prev) =>
      prev.map((f) => (f.valido ? { ...f, seleccionado: !todasSeleccionadas } : f))
    );
  };

  const handleConfirmarImportacion = () => {
    if (filasSeleccionadas.length === 0) return;

    const payload: DatosInscripcionCompetidor[] = filasSeleccionadas.map((f) => {
      const nombreCompleto = [f.primerNombre, f.segundoNombre].filter(Boolean).join(' ');
      const apellidosCompletos = [f.apellidoPaterno, f.apellidoMaterno].filter(Boolean).join(' ');
      return {
        nombre: nombreCompleto,
        primerNombre: f.primerNombre,
        segundoNombre: f.segundoNombre || undefined,
        apellidos: apellidosCompletos,
        apellidoPaterno: f.apellidoPaterno,
        apellidoMaterno: f.apellidoMaterno || undefined,
        ci: f.ci || undefined,
        email: f.email || undefined,
        fechaNacimiento: f.fechaNacimiento,
        edad: f.edad ?? undefined,
        genero: f.genero,
        gradoCinturon: f.gradoCinturon,
        pesoDeclaradoKg: f.pesoKg || 0,
        clubId,
        modalidad: f.modalidad,
        modalidades: f.modalidades,
      };
    });

    const res = onImportarMasivo(payload);
    setFeedback({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });

    if (res.exito) {
      const idsImportados = new Set(filasSeleccionadas.map((f) => f.idTemp));
      const restantes = filas.filter((f) => !idsImportados.has(f.idTemp));
      setFilas(restantes);
      if (restantes.length === 0) {
        setNombreArchivo('');
      }
    }
  };

  const limpiarTodo = () => {
    setFilas([]);
    setNombreArchivo('');
    setFeedback(null);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
      {/* Encabezado y botón de descarga de plantilla */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-white flex flex-wrap items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            <span>Carga Masiva de Atletas por Excel</span>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
              Edad y Categoría Automática
            </span>
            {etiquetaModo && (
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700">
                {etiquetaModo}
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-400">
            Descarga la plantilla oficial (<strong className="text-slate-200">Nombres, Apellidos, Fecha de Nacimiento, Peso, Género, Grado desplegable y columnas Kyorugui / Poomsae (SI/NO)</strong>). Puedes inscribir atletas en Kyorugui, Poomsae o ambas modalidades a la vez. Edad calculada al inicio ({fechaEvento}).
          </p>
        </div>

        <button
          type="button"
          onClick={handleDescargarPlantilla}
          disabled={descargando}
          className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-xs rounded-lg transition shadow-md whitespace-nowrap"
        >
          {descargando ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          <span>{descargando ? 'Generando Plantilla...' : 'Descargar Plantilla Excel (.xlsx)'}</span>
        </button>
      </div>

      {/* Selector de Club Destino (para Administrador) */}
      {clubes && clubes.length > 0 && onCambiarClub && !disabled && (
        <div className="bg-indigo-950/30 border border-indigo-800/60 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-bold text-indigo-200 block">
              Club destino para la plantilla Excel:
            </span>
            <span className="text-[11px] text-slate-400">
              Todos los atletas importados desde el archivo se inscribirán en el club seleccionado.
            </span>
          </div>
          <select
            value={clubId}
            onChange={(e) => onCambiarClub(e.target.value)}
            className="bg-slate-950 border border-indigo-600/70 text-amber-300 font-bold text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-amber-400 sm:min-w-[260px]"
          >
            {clubes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre} ({c.municipioId})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Zona de subida de archivo Excel */}
      {disabled ? (
        <div className="border-2 border-dashed border-slate-800 rounded-xl p-5 text-center bg-slate-950/70 opacity-75">
          <div className="flex flex-col items-center space-y-2">
            <div className="p-2.5 rounded-full bg-rose-950/80 border border-rose-800/70">
              <Lock className="w-5 h-5 text-rose-400" />
            </div>
            <div className="text-xs">
              <span className="font-bold text-rose-200 block">
                Carga masiva de inscripciones deshabilitada
              </span>
              {motivoBloqueo && (
                <p className="text-[11px] text-slate-400 mt-1 max-w-xl mx-auto">
                  {motivoBloqueo}
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setArrastrando(true);
        }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer border-2 border-dashed rounded-xl p-5 text-center transition ${
          arrastrando
            ? 'border-blue-400 bg-blue-950/30'
            : 'border-slate-700 hover:border-blue-500/70 bg-slate-950/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.csv"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="flex flex-col items-center space-y-2">
          {procesandoArchivo ? (
            <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
          ) : (
            <div className="p-2.5 rounded-full bg-blue-950/80 border border-blue-800/70">
              <Upload className="w-5 h-5 text-blue-400" />
            </div>
          )}
          <div className="text-xs">
            <span className="font-bold text-white">
              {procesandoArchivo
                ? 'Leyendo archivo y calculando edades y categorías...'
                : 'Haz clic para seleccionar o arrastra tu archivo Excel (.xlsx)'}
            </span>
            {nombreArchivo && (
              <p className="text-[11px] text-blue-300 mt-1">
                Archivo cargado: <strong>{nombreArchivo}</strong>
              </p>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-2 text-[10px] text-slate-400">
            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
              Edad calculada al inicio del evento ({fechaEvento})
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
              Selección desplegable de Grado en Excel
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
              Columnas rápidas Kyorugui / Poomsae (SI/NO o X)
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
              Autoselección de Categoría WT / FBT
            </span>
          </div>
        </div>
      </div>
      )}

      {/* Mensaje de feedback */}
      {feedback && (
        <div
          className={`p-3 rounded-lg text-xs flex items-start space-x-2 ${
            feedback.tipo === 'ok'
              ? 'bg-emerald-950/70 border border-emerald-700/70 text-emerald-300'
              : 'bg-red-950/70 border border-red-700/70 text-red-300'
          }`}
        >
          {feedback.tipo === 'ok' ? (
            <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          )}
          <span>{feedback.texto}</span>
        </div>
      )}

      {/* Vista previa de filas parseadas */}
      {filas.length > 0 && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-xl p-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-200 font-semibold">
                Total: {filas.length}
              </span>
              <span className="px-2.5 py-1 rounded bg-emerald-950 border border-emerald-800 text-emerald-300 font-semibold">
                Válidos: {filasValidas.length}
              </span>
              {filasConError.length > 0 && (
                <span className="px-2.5 py-1 rounded bg-red-950 border border-red-800 text-red-300 font-semibold">
                  Con error: {filasConError.length}
                </span>
              )}
              <button
                type="button"
                onClick={toggleSeleccionarTodas}
                className="text-[11px] text-blue-400 hover:text-blue-300 underline ml-1"
              >
                {filasSeleccionadas.length === filasValidas.length
                  ? 'Desmarcar todos'
                  : 'Seleccionar todos los válidos'}
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={limpiarTodo}
                className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarImportacion}
                disabled={disabled || filasSeleccionadas.length === 0}
                className="inline-flex items-center space-x-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold text-xs rounded-lg transition shadow"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  Confirmar e Inscribir ({filasSeleccionadas.length} atleta{filasSeleccionadas.length === 1 ? '' : 's'}
                  {totalInscripcionesSeleccionadas !== filasSeleccionadas.length
                    ? ` / ${totalInscripcionesSeleccionadas} insc.`
                    : ''}
                  ) en {clubDestinoNombre}
                </span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-2 px-2 text-center w-8">Sel</th>
                  <th className="py-2 px-2">Fila</th>
                  <th className="py-2 px-2">Nombre 1 / Nombre 2</th>
                  <th className="py-2 px-2">Ap. Paterno / Materno</th>
                  <th className="py-2 px-2">Fecha Nac.</th>
                  <th className="py-2 px-2 text-center">Edad (Inicio)</th>
                  <th className="py-2 px-2 text-center">Peso (Kg)</th>
                  <th className="py-2 px-2">Género</th>
                  <th className="py-2 px-2">Grado (Selección)</th>
                  <th className="py-2 px-2">Modalidad (Kyorugui / Poomsae)</th>
                  <th className="py-2 px-2">Categoría Autoseleccionada (WT/FBT)</th>
                  <th className="py-2 px-2 text-center">Quitar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-200">
                {filas.map((fila) => (
                  <tr
                    key={fila.idTemp}
                    className={`${
                      !fila.valido
                        ? 'bg-red-950/20'
                        : fila.seleccionado
                          ? 'bg-slate-900/40 hover:bg-slate-800/40'
                          : 'opacity-50'
                    } transition`}
                  >
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        disabled={!fila.valido}
                        onClick={() =>
                          actualizarCampoFila(fila.idTemp, {
                            seleccionado: !fila.seleccionado,
                          })
                        }
                        className="disabled:opacity-30 text-blue-400 hover:text-blue-300"
                        title={
                          fila.valido
                            ? 'Incluir en la importación'
                            : 'Corrija los errores para poder importar'
                        }
                      >
                        {fila.valido && fila.seleccionado ? (
                          <CheckSquare className="w-4 h-4" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-500" />
                        )}
                      </button>
                    </td>
                    <td className="py-2 px-2 font-mono text-[11px] text-slate-500">
                      #{fila.numeroFila}
                    </td>
                    <td className="py-2 px-2">
                      <div className="font-semibold text-white">
                        {fila.primerNombre || <span className="text-red-400">(Vacío)</span>}
                        {fila.segundoNombre ? ` ${fila.segundoNombre}` : ''}
                      </div>
                      {fila.ci && (
                        <div className="text-[10px] text-slate-400 font-mono">CI: {fila.ci}</div>
                      )}
                    </td>
                    <td className="py-2 px-2">
                      <div className="font-medium text-slate-200">
                        {fila.apellidoPaterno || <span className="text-red-400">(Vacío)</span>}
                        {fila.apellidoMaterno ? ` ${fila.apellidoMaterno}` : ''}
                      </div>
                      {fila.email && (
                        <div className="text-[10px] text-blue-400 font-mono">{fila.email}</div>
                      )}
                    </td>
                    <td className="py-2 px-2">
                      <DatePickerCalendar
                        compact
                        value={/^\d{4}-\d{2}-\d{2}$/.test(fila.fechaNacimiento) ? fila.fechaNacimiento : ''}
                        onChange={(nuevaFecha) =>
                          actualizarCampoFila(fila.idTemp, {
                            fechaNacimiento: nuevaFecha,
                          })
                        }
                        placeholder="Elegir fecha"
                        minYear={1940}
                        maxYear={Math.max(
                          new Date().getFullYear(),
                          Number(fechaEvento.slice(0, 4)) || new Date().getFullYear()
                        )}
                        error={
                          !fila.valido &&
                          fila.errores.some((er) => er.includes('Fecha') || er.includes('Edad'))
                        }
                        ariaLabel={`Fecha de nacimiento fila ${fila.numeroFila}`}
                      />
                    </td>
                    <td className="py-2 px-2 text-center">
                      {fila.edad !== null ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-800/70 text-emerald-300 font-mono font-bold text-[11px] whitespace-nowrap">
                          {fila.edad} años
                        </span>
                      ) : (
                        <span className="text-red-400 text-[11px]">--</span>
                      )}
                    </td>
                    <td className="py-2 px-2 text-center">
                      <input
                        type="number"
                        step="0.1"
                        min={fila.incluyeKyorugui ? 10 : 0}
                        max={200}
                        placeholder={fila.incluyeKyorugui ? 'Kg *' : 'Opc.'}
                        value={fila.pesoKg ?? ''}
                        onChange={(e) =>
                          actualizarCampoFila(fila.idTemp, {
                            pesoKg: e.target.value ? parseFloat(e.target.value) : null,
                          })
                        }
                        className={`w-16 bg-slate-950 border rounded px-1.5 py-1 text-center text-white text-xs focus:outline-none focus:border-blue-500 ${
                          !fila.valido && fila.errores.some((er) => er.includes('Peso'))
                            ? 'border-red-500'
                            : 'border-slate-700'
                        }`}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={fila.genero}
                        onChange={(e) =>
                          actualizarCampoFila(fila.idTemp, {
                            genero: e.target.value as Genero,
                            generoInferido: false,
                          })
                        }
                        className="bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-white text-[11px] focus:outline-none focus:border-blue-500"
                      >
                        <option value="MASCULINO">Masculino</option>
                        <option value="FEMENINO">Femenino</option>
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={fila.gradoCinturon}
                        onChange={(e) =>
                          actualizarCampoFila(fila.idTemp, {
                            gradoCinturon: e.target.value,
                          })
                        }
                        className={`bg-slate-950 border rounded px-1.5 py-1 text-white text-[11px] focus:outline-none focus:border-blue-500 max-w-[160px] ${
                          !fila.valido && fila.errores.some((er) => er.includes('Grado'))
                            ? 'border-red-500'
                            : 'border-slate-700'
                        }`}
                      >
                        {!Object.values(GRADOS_CINTURON_POR_CATEGORIA)
                          .flat()
                          .includes(fila.gradoCinturon) && (
                          <option value={fila.gradoCinturon}>
                            {fila.gradoCinturon || '-- Seleccionar grado --'}
                          </option>
                        )}
                        <optgroup label="Fomento">
                          {GRADOS_CINTURON_POR_CATEGORIA.FOMENTO.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Inicial">
                          {GRADOS_CINTURON_POR_CATEGORIA.INICIAL.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Intermedio">
                          {GRADOS_CINTURON_POR_CATEGORIA.INTERMEDIO.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Avanzado">
                          {GRADOS_CINTURON_POR_CATEGORIA.AVANZADO.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <div className="flex flex-col gap-1">
                        <label className="inline-flex items-center space-x-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={fila.incluyeKyorugui}
                            onChange={(e) =>
                              actualizarCampoFila(fila.idTemp, {
                                incluyeKyorugui: e.target.checked,
                              })
                            }
                            className="rounded border-slate-600 bg-slate-950 text-blue-500 focus:ring-blue-500 focus:ring-offset-0"
                          />
                          <span
                            className={`text-[11px] font-semibold ${
                              fila.incluyeKyorugui ? 'text-blue-300' : 'text-slate-500'
                            }`}
                          >
                            Kyorugui
                          </span>
                        </label>
                        <label className="inline-flex items-center space-x-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={fila.incluyePoomsae}
                            onChange={(e) =>
                              actualizarCampoFila(fila.idTemp, {
                                incluyePoomsae: e.target.checked,
                              })
                            }
                            className="rounded border-slate-600 bg-slate-950 text-fuchsia-500 focus:ring-fuchsia-500 focus:ring-offset-0"
                          />
                          <span
                            className={`text-[11px] font-semibold ${
                              fila.incluyePoomsae ? 'text-fuchsia-300' : 'text-slate-500'
                            }`}
                          >
                            Poomsae
                          </span>
                        </label>
                      </div>
                    </td>
                    <td className="py-2 px-2">
                      {fila.valido && (fila.clasificacionKyorugui || fila.clasificacionPoomsae) ? (
                        <div className="space-y-1">
                          {fila.clasificacionKyorugui && (
                            <div className="space-y-0.5">
                              <div className="inline-flex items-center space-x-1 text-[11px] font-bold text-blue-300">
                                <span className="px-1.5 py-0.2 rounded bg-blue-950 border border-blue-700/70 text-[9px] uppercase">
                                  Kyorugui
                                </span>
                                <span>
                                  {fila.clasificacionKyorugui.rangoEdadTexto} • {fila.clasificacionKyorugui.categoriaGrado}
                                </span>
                              </div>
                              {fila.clasificacionKyorugui.etiquetaDivisionPeso && (
                                <div className="text-[10px] text-amber-300 font-medium">
                                  División: {fila.clasificacionKyorugui.etiquetaDivisionPeso} ({fila.genero})
                                </div>
                              )}
                            </div>
                          )}
                          {fila.clasificacionPoomsae && (
                            <div className="inline-flex items-center space-x-1 text-[11px] font-bold text-fuchsia-300">
                              <span className="px-1.5 py-0.2 rounded bg-fuchsia-950 border border-fuchsia-700/70 text-[9px] uppercase">
                                Poomsae
                              </span>
                              <span>
                                {fila.clasificacionPoomsae.rangoEdadTexto} • {fila.clasificacionPoomsae.categoriaGrado} ({fila.genero})
                              </span>
                            </div>
                          )}
                          {fila.advertencias.length > 0 && (
                            <div className="flex items-center space-x-1 text-[10px] text-amber-400">
                              <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                              <span>{fila.advertencias[0]}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          {fila.errores.map((err, idx) => (
                            <div
                              key={idx}
                              className="flex items-center space-x-1 text-[10px] text-red-400 font-medium"
                            >
                              <AlertCircle className="w-3 h-3 flex-shrink-0" />
                              <span>{err}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => eliminarFila(fila.idTemp)}
                        className="p-1 text-slate-500 hover:text-red-400 transition"
                        title="Quitar fila"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
