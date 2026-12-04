'use client';

import React, { useMemo } from 'react';
import { Campeonato } from '@/types';
import {
  Megaphone,
  UserPlus,
  CalendarCheck2,
  SlidersHorizontal,
  Scale,
  Swords,
  Award,
  CheckCircle2,
  Clock,
  AlertTriangle,
  CalendarRange,
  Database,
} from 'lucide-react';

export interface CronogramaFechas {
  fechaConvocatoria?: string;
  fechaInicioInscripcion?: string;
  fechaFinInscripcion?: string;
  fechaCongresillo?: string;
  fechaPesaje?: string;
  fecha?: string;
  fechaFinEvento?: string;
}

interface CronogramaTimelineProps {
  titulo?: string;
  subtitulo?: string;
  estado: Campeonato['estado'];
  fechas: CronogramaFechas;
  onSelectEstado?: (nuevoEstado: Campeonato['estado']) => void;
  compact?: boolean;
  sincronizadoFirestore?: boolean;
  actualizadoEn?: string;
}

interface HitoDefinicion {
  id: string;
  titulo: string;
  tituloCorto: string;
  fecha?: string;
  estadoAsociado: Campeonato['estado'];
  icono: React.ComponentType<{ className?: string }>;
  etiquetaEstado: string;
}

const MESES_CORTOS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

function parseIsoLocal(iso?: string): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return null;
  }
  return date;
}

function diffDias(desdeIso?: string, hastaIso?: string): number | null {
  const a = parseIsoLocal(desdeIso);
  const b = parseIsoLocal(hastaIso);
  if (!a || !b) return null;
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

function formatearFechaLarga(iso?: string): string {
  const date = parseIsoLocal(iso);
  if (!date) return 'Sin asignar';
  const d = String(date.getDate()).padStart(2, '0');
  return `${d} ${MESES_CORTOS[date.getMonth()]}. ${date.getFullYear()}`;
}

function formatearFechaCorta(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '--/--/----';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function obtenerHoyIso(): string {
  const now = new Date();
  const y = String(now.getFullYear()).padStart(4, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function etiquetaRelativa(iso?: string, hoyIso?: string): string | null {
  const dias = diffDias(hoyIso, iso);
  if (dias === null) return null;
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  if (dias === -1) return 'Ayer';
  if (dias > 1) return `En ${dias} días`;
  return `Hace ${Math.abs(dias)} días`;
}

const ETIQUETA_ESTADO: Record<Campeonato['estado'], string> = {
  CONVOCATORIA: 'CONVOCATORIA',
  INSCRIPCIONES_ABIERTAS: 'INSCRIPCIONES ABIERTAS',
  CONGRESILLO: 'CONGRESILLO TÉCNICO',
  PESAJE: 'PESAJE OFICIAL',
  EN_CURSO: 'EVENTO EN CURSO',
  FINALIZADO: 'FINALIZADO',
};

const COLOR_BADGE_ESTADO: Record<Campeonato['estado'], string> = {
  CONVOCATORIA: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  INSCRIPCIONES_ABIERTAS: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  CONGRESILLO: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
  PESAJE: 'bg-violet-500/15 text-violet-300 border-violet-500/40',
  EN_CURSO: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  FINALIZADO: 'bg-teal-500/15 text-teal-200 border-teal-500/40',
};

type EstadoNodo = 'completado' | 'activo' | 'pendiente';

function calcularEstadoNodo(
  indiceHito: number,
  estadoCampeonato: Campeonato['estado']
): EstadoNodo {
  // Índices de hitos:
  // 0: Convocatoria
  // 1: Inicio Inscripciones
  // 2: Fin Inscripciones
  // 3: Congresillo Técnico
  // 4: Pesaje Oficial
  // 5: Inicio del Evento
  // 6: Fin del Evento
  switch (estadoCampeonato) {
    case 'CONVOCATORIA':
      if (indiceHito === 0) return 'activo';
      return 'pendiente';
    case 'INSCRIPCIONES_ABIERTAS':
      if (indiceHito === 0) return 'completado';
      if (indiceHito === 1 || indiceHito === 2) return 'activo';
      return 'pendiente';
    case 'CONGRESILLO':
      if (indiceHito <= 2) return 'completado';
      if (indiceHito === 3) return 'activo';
      return 'pendiente';
    case 'PESAJE':
      if (indiceHito <= 3) return 'completado';
      if (indiceHito === 4) return 'activo';
      return 'pendiente';
    case 'EN_CURSO':
      if (indiceHito <= 4) return 'completado';
      if (indiceHito === 5) return 'activo';
      return 'pendiente';
    case 'FINALIZADO':
      return 'completado';
    default:
      return 'pendiente';
  }
}

function calcularPorcentajeProgreso(estadoCampeonato: Campeonato['estado']): number {
  switch (estadoCampeonato) {
    case 'CONVOCATORIA':
      return 8;
    case 'INSCRIPCIONES_ABIERTAS':
      return 34;
    case 'CONGRESILLO':
      return 52;
    case 'PESAJE':
      return 68;
    case 'EN_CURSO':
      return 86;
    case 'FINALIZADO':
      return 100;
    default:
      return 0;
  }
}

export default function CronogramaTimeline({
  titulo = 'Línea de Tiempo del Cronograma',
  subtitulo,
  estado,
  fechas,
  onSelectEstado,
  compact = false,
  sincronizadoFirestore = false,
  actualizadoEn,
}: CronogramaTimelineProps) {
  const hoyIso = useMemo(() => obtenerHoyIso(), []);

  const hitos: HitoDefinicion[] = useMemo(
    () => [
      {
        id: 'convocatoria',
        titulo: 'Convocatoria',
        tituloCorto: 'Convocatoria',
        fecha: fechas.fechaConvocatoria,
        estadoAsociado: 'CONVOCATORIA',
        icono: Megaphone,
        etiquetaEstado: 'Publicación',
      },
      {
        id: 'inicio_inscripciones',
        titulo: 'Inicio Inscripciones',
        tituloCorto: 'Inicio Insc.',
        fecha: fechas.fechaInicioInscripcion,
        estadoAsociado: 'INSCRIPCIONES_ABIERTAS',
        icono: UserPlus,
        etiquetaEstado: 'Apertura',
      },
      {
        id: 'fin_inscripciones',
        titulo: 'Fin Inscripciones',
        tituloCorto: 'Fin Insc.',
        fecha: fechas.fechaFinInscripcion,
        estadoAsociado: 'INSCRIPCIONES_ABIERTAS',
        icono: CalendarCheck2,
        etiquetaEstado: 'Cierre',
      },
      {
        id: 'congresillo',
        titulo: 'Congresillo Técnico',
        tituloCorto: 'Congresillo',
        fecha: fechas.fechaCongresillo,
        estadoAsociado: 'CONGRESILLO',
        icono: SlidersHorizontal,
        etiquetaEstado: 'Revisión',
      },
      {
        id: 'pesaje',
        titulo: 'Pesaje Oficial',
        tituloCorto: 'Pesaje',
        fecha: fechas.fechaPesaje,
        estadoAsociado: 'PESAJE',
        icono: Scale,
        etiquetaEstado: 'Báscula',
      },
      {
        id: 'inicio_evento',
        titulo: 'Inicio del Evento',
        tituloCorto: 'Inicio Evento',
        fecha: fechas.fecha,
        estadoAsociado: 'EN_CURSO',
        icono: Swords,
        etiquetaEstado: 'Competencia',
      },
      {
        id: 'fin_evento',
        titulo: 'Fin del Evento',
        tituloCorto: 'Fin Evento',
        fecha: fechas.fechaFinEvento || fechas.fecha,
        estadoAsociado: 'FINALIZADO',
        icono: Award,
        etiquetaEstado: 'Clausura',
      },
    ],
    [fechas]
  );

  const progreso = calcularPorcentajeProgreso(estado);
  const fechasAsignadas = hitos.filter((h) => Boolean(parseIsoLocal(h.fecha))).length;

  // Duración total desde la primera fecha asignada hasta la última
  const duracionTotal = useMemo(() => {
    const primera = fechas.fechaConvocatoria || fechas.fechaInicioInscripcion || fechas.fecha;
    const ultima = fechas.fechaFinEvento || fechas.fecha;
    const dias = diffDias(primera, ultima);
    if (dias === null) return null;
    if (dias < 0) return null;
    return dias === 0 ? 'Mismo día' : `${dias + 1} días de cronograma`;
  }, [fechas]);

  // Detectar si alguna fecha queda fuera de orden cronológico
  const advertenciasOrden = useMemo(() => {
    const indicesDesordenados = new Set<number>();
    for (let i = 1; i < hitos.length; i++) {
      const prev = hitos[i - 1].fecha;
      const curr = hitos[i].fecha;
      const diff = diffDias(prev, curr);
      if (diff !== null && diff < 0) {
        indicesDesordenados.add(i);
      }
    }
    return indicesDesordenados;
  }, [hitos]);

  return (
    <div
      className={`bg-slate-900 border border-slate-800 rounded-2xl shadow-xl ${
        compact ? 'p-4 space-y-4' : 'p-5 sm:p-6 space-y-5'
      }`}
    >
      {/* Cabecera de la línea de tiempo */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={`font-black text-white flex items-center space-x-2 ${
                compact ? 'text-sm' : 'text-base sm:text-lg'
              }`}
            >
              <CalendarRange className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
              <span>{titulo}</span>
            </h3>
            <span
              className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-bold tracking-wider uppercase ${COLOR_BADGE_ESTADO[estado]}`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
              <span>{ETIQUETA_ESTADO[estado]}</span>
            </span>
            {sincronizadoFirestore && (
              <span
                title={
                  actualizadoEn
                    ? `Sincronizado en Cloud Firestore (${new Date(actualizadoEn).toLocaleString('es-BO')})`
                    : 'Sincronizado en tiempo real con Cloud Firestore'
                }
                className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full border bg-emerald-950/70 text-emerald-300 border-emerald-700/60 text-[10px] font-bold"
              >
                <Database className="w-2.5 h-2.5" />
                <span>En línea • Firestore</span>
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {subtitulo ||
              'Se actualiza en tiempo real al asignar fechas o cambiar el estado del campeonato.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 font-mono">
            Fechas: <strong className="text-white">{fechasAsignadas}/7</strong>
          </span>
          {duracionTotal && (
            <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
              {duracionTotal}
            </span>
          )}
          <span className="px-2.5 py-1 rounded-lg bg-blue-950/60 border border-blue-800/60 text-blue-300 font-mono font-bold">
            Avance: {progreso}%
          </span>
        </div>
      </div>

      {/* Barra global de progreso según estado */}
      <div className="space-y-1.5">
        <div className="w-full h-2 bg-slate-950 border border-slate-800 rounded-full overflow-hidden">
          <div
            style={{ width: `${progreso}%` }}
            className={`h-full rounded-full transition-all duration-500 ease-out ${
              estado === 'FINALIZADO'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                : estado === 'EN_CURSO'
                  ? 'bg-gradient-to-r from-amber-500 via-blue-500 to-emerald-400'
                  : 'bg-gradient-to-r from-amber-500 via-sky-500 to-indigo-500'
            }`}
          />
        </div>
        {advertenciasOrden.size > 0 && (
          <div className="flex items-center space-x-1.5 text-[11px] text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 text-amber-400" />
            <span>
              Algunas fechas asignadas son anteriores a la etapa previa; verifica el orden cronológico.
            </span>
          </div>
        )}
      </div>

      {/* Línea de tiempo horizontal en escritorio (lg+) */}
      <div className="hidden lg:block relative pt-2 pb-1">
        {/* Riel conector horizontal */}
        <div className="absolute left-8 right-8 top-7 h-1 bg-slate-800 rounded-full overflow-hidden">
          <div
            style={{ width: `${progreso}%` }}
            className="h-full bg-gradient-to-r from-emerald-500 via-blue-500 to-amber-400 transition-all duration-500 ease-out"
          />
        </div>

        <div className="grid grid-cols-7 gap-2 relative">
          {hitos.map((hito, idx) => {
            const Icono = hito.icono;
            const estadoNodo = calcularEstadoNodo(idx, estado);
            const tieneFecha = Boolean(parseIsoLocal(hito.fecha));
            const desordenado = advertenciasOrden.has(idx);
            const relativa = etiquetaRelativa(hito.fecha, hoyIso);
            const deltaAnterior = idx > 0 ? diffDias(hitos[idx - 1].fecha, hito.fecha) : null;
            const interactivo = Boolean(onSelectEstado);

            const circleClass =
              estadoNodo === 'completado'
                ? 'bg-emerald-600 border-emerald-400 text-white shadow-lg shadow-emerald-950/60'
                : estadoNodo === 'activo'
                  ? 'bg-blue-600 border-blue-300 text-white ring-4 ring-blue-500/25 shadow-lg shadow-blue-950/70 scale-105'
                  : tieneFecha
                    ? 'bg-slate-900 border-slate-600 text-slate-300 hover:border-slate-400'
                    : 'bg-slate-950 border-dashed border-slate-700 text-slate-600';

            const cardClass =
              estadoNodo === 'activo'
                ? 'bg-blue-950/40 border-blue-500/60 ring-1 ring-blue-500/30'
                : estadoNodo === 'completado'
                  ? 'bg-emerald-950/25 border-emerald-800/50'
                  : desordenado
                    ? 'bg-amber-950/25 border-amber-600/60'
                    : 'bg-slate-950/70 border-slate-800/90';

            return (
              <div key={hito.id} className="flex flex-col items-center text-center group">
                {/* Nodo circular */}
                <button
                  type="button"
                  disabled={!interactivo}
                  onClick={() => onSelectEstado?.(hito.estadoAsociado)}
                  title={
                    interactivo
                      ? `Cambiar estado a ${ETIQUETA_ESTADO[hito.estadoAsociado]}`
                      : hito.titulo
                  }
                  className={`relative z-10 w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${circleClass} ${
                    interactivo ? 'cursor-pointer hover:scale-110' : 'cursor-default'
                  }`}
                >
                  {estadoNodo === 'completado' ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Icono className="w-4 h-4" />
                  )}
                  {estadoNodo === 'activo' && (
                    <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-amber-400 border-2 border-slate-900 animate-pulse" />
                  )}
                </button>

                {/* Etiqueta de diferencia de días respecto a la etapa previa */}
                <div className="h-4 mt-1 flex items-center justify-center">
                  {deltaAnterior !== null ? (
                    <span
                      className={`text-[9px] font-mono px-1.5 rounded ${
                        deltaAnterior < 0
                          ? 'bg-amber-950/80 text-amber-300 border border-amber-700/50'
                          : deltaAnterior === 0
                            ? 'text-slate-500'
                            : 'text-slate-400'
                      }`}
                    >
                      {deltaAnterior < 0
                        ? `${deltaAnterior}d`
                        : deltaAnterior === 0
                          ? 'mismo día'
                          : `+${deltaAnterior}d`}
                    </span>
                  ) : (
                    <span className="text-[9px] uppercase tracking-wider text-slate-500">
                      Inicio
                    </span>
                  )}
                </div>

                {/* Tarjeta del hito */}
                <div
                  onClick={() => interactivo && onSelectEstado?.(hito.estadoAsociado)}
                  className={`w-full mt-1 rounded-xl border p-2.5 transition-all space-y-1 ${cardClass} ${
                    interactivo ? 'cursor-pointer hover:border-blue-500/70' : ''
                  }`}
                >
                  <div className="text-[11px] font-bold text-white leading-tight">
                    {hito.tituloCorto}
                  </div>

                  <div
                    className={`text-[11px] font-mono font-bold ${
                      !tieneFecha
                        ? 'text-slate-500 italic font-sans font-normal'
                        : estadoNodo === 'activo'
                          ? 'text-blue-300'
                          : estadoNodo === 'completado'
                            ? 'text-emerald-300'
                            : 'text-slate-200'
                    }`}
                  >
                    {tieneFecha ? formatearFechaLarga(hito.fecha) : 'Sin fecha'}
                  </div>

                  {tieneFecha && (
                    <div className="text-[9px] font-mono text-slate-500">
                      {formatearFechaCorta(hito.fecha)}
                    </div>
                  )}

                  <div className="pt-0.5 flex items-center justify-center gap-1 flex-wrap">
                    {estadoNodo === 'activo' ? (
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-blue-600/30 text-blue-200 border border-blue-500/40">
                        En curso
                      </span>
                    ) : estadoNodo === 'completado' ? (
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-600/20 text-emerald-300 border border-emerald-600/40">
                        Completado
                      </span>
                    ) : relativa ? (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800 inline-flex items-center gap-0.5">
                        <Clock className="w-2.5 h-2.5" />
                        {relativa}
                      </span>
                    ) : (
                      <span className="text-[9px] text-slate-500">Pendiente</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Línea de tiempo vertical en móvil / tablet (< lg) */}
      <div className="lg:hidden relative pl-7 space-y-3">
        <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-slate-800" />
        {hitos.map((hito, idx) => {
          const Icono = hito.icono;
          const estadoNodo = calcularEstadoNodo(idx, estado);
          const tieneFecha = Boolean(parseIsoLocal(hito.fecha));
          const desordenado = advertenciasOrden.has(idx);
          const relativa = etiquetaRelativa(hito.fecha, hoyIso);
          const interactivo = Boolean(onSelectEstado);

          return (
            <div
              key={hito.id}
              onClick={() => interactivo && onSelectEstado?.(hito.estadoAsociado)}
              className={`relative rounded-xl border p-3 flex items-center justify-between gap-3 transition ${
                estadoNodo === 'activo'
                  ? 'bg-blue-950/40 border-blue-500/60'
                  : estadoNodo === 'completado'
                    ? 'bg-emerald-950/25 border-emerald-800/50'
                    : desordenado
                      ? 'bg-amber-950/25 border-amber-600/60'
                      : 'bg-slate-950/70 border-slate-800'
              } ${interactivo ? 'cursor-pointer' : ''}`}
            >
              {/* Punto sobre el riel vertical */}
              <div
                className={`absolute -left-7 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  estadoNodo === 'completado'
                    ? 'bg-emerald-600 border-emerald-400 text-white'
                    : estadoNodo === 'activo'
                      ? 'bg-blue-600 border-blue-300 text-white ring-4 ring-blue-500/20'
                      : 'bg-slate-900 border-slate-600 text-slate-400'
                }`}
              >
                {estadoNodo === 'completado' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Icono className="w-3 h-3" />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-white">{hito.titulo}</span>
                  {estadoNodo === 'activo' && (
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-blue-600/30 text-blue-200 border border-blue-500/40">
                      En curso
                    </span>
                  )}
                  {estadoNodo === 'completado' && (
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-600/20 text-emerald-300 border border-emerald-600/40">
                      Listo
                    </span>
                  )}
                  {desordenado && (
                    <span className="text-[9px] font-bold text-amber-300">⚠ Revisar orden</span>
                  )}
                </div>
                {relativa && (
                  <span className="text-[10px] text-slate-400">{relativa}</span>
                )}
              </div>

              <div className="text-right flex-shrink-0">
                <div
                  className={`text-xs font-mono font-bold ${
                    tieneFecha ? 'text-slate-100' : 'text-slate-500'
                  }`}
                >
                  {tieneFecha ? formatearFechaLarga(hito.fecha) : 'Sin asignar'}
                </div>
                {tieneFecha && (
                  <div className="text-[10px] font-mono text-slate-500">
                    {formatearFechaCorta(hito.fecha)}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {onSelectEstado && (
        <p className="text-[10px] text-slate-500 text-right">
          Tip: Haz clic en cualquier etapa de la línea de tiempo para cambiar el estado del campeonato.
        </p>
      )}
    </div>
  );
}
