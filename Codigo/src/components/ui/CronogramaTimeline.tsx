'use client';

import React, { useMemo } from 'react';
import {
  ClaveFaseCronograma,
  CronogramaFasesCampeonato,
  EstadoCampeonato,
  EstadoNodoLineaTiempo,
} from '@/types';
import {
  calcularEstadoNodoCronologico,
  calcularPorcentajeCronologico,
  detectarPlataformaReunion,
  ETIQUETA_ESTADO_CAMPEONATO_COMPLETA,
  etiquetaPlataformaReunion,
  formatearFechaCortaEs,
  formatearFechaLargaEs,
  normalizarUrlReunion,
  obtenerCronogramaDesdeCampeonato,
  ordenarFasesCronologicamente,
  parseFechaHoraLocal,
} from '@/lib/cronogramaFases';
import {
  UserPlus,
  SlidersHorizontal,
  Sparkles,
  Scale,
  Swords,
  Award,
  CheckCircle2,
  Clock,
  AlertTriangle,
  CalendarRange,
  Database,
  ArrowUpDown,
  Video,
  ExternalLink,
} from 'lucide-react';

export interface CronogramaFechas {
  fechaInicioInscripcion?: string;
  fechaFinInscripcion?: string;
  fechaCongresillo?: string;
  fechaCongresilloPoomsae?: string;
  linkCongresilloKyorugui?: string;
  linkCongresilloPoomsae?: string;
  fechaPesaje?: string;
  fecha?: string;
  fechaFinEvento?: string;
  cronogramaFases?: CronogramaFasesCampeonato;
}

interface CronogramaTimelineProps {
  titulo?: string;
  subtitulo?: string;
  estado: EstadoCampeonato;
  fechas: CronogramaFechas;
  onSelectEstado?: (nuevoEstado: EstadoCampeonato) => void;
  compact?: boolean;
  sincronizadoFirestore?: boolean;
  actualizadoEn?: string;
}

const ICONO_POR_CLAVE: Record<
  ClaveFaseCronograma,
  React.ComponentType<{ className?: string }>
> = {
  inscripciones: UserPlus,
  congresilloKyorugui: SlidersHorizontal,
  congresilloPoomsae: Sparkles,
  pesaje: Scale,
  evento: Swords,
};

const COLOR_BADGE_ESTADO: Record<EstadoCampeonato, string> = {
  INSCRIPCIONES_ABIERTAS: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  CONGRESILLO: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
  CONGRESILLO_POOMSAE: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/40',
  PESAJE: 'bg-violet-500/15 text-violet-300 border-violet-500/40',
  EN_CURSO: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  FINALIZADO: 'bg-teal-500/15 text-teal-200 border-teal-500/40',
};

function formatearDeltaEntreFases(prevFinMs: number | null, currInicioMs: number | null): {
  texto: string;
  superpuesta: boolean;
} | null {
  if (prevFinMs === null || currInicioMs === null) return null;
  const diffMin = Math.round((currInicioMs - prevFinMs) / 60000);
  if (diffMin < 0) {
    return { texto: 'En paralelo', superpuesta: true };
  }
  if (diffMin === 0) {
    return { texto: 'Inmediato', superpuesta: false };
  }
  if (diffMin < 60) {
    return { texto: `+${diffMin} min`, superpuesta: false };
  }
  const horas = Math.round(diffMin / 60);
  if (horas < 24) {
    return { texto: `+${horas}h`, superpuesta: false };
  }
  const dias = Math.round(diffMin / (60 * 24));
  return { texto: `+${dias}d`, superpuesta: false };
}

function etiquetaRelativaMs(inicioMs: number | null, finMs: number | null, ahoraMs: number): string | null {
  if (inicioMs === null) return null;
  if (finMs !== null && ahoraMs >= inicioMs && ahoraMs <= finMs) {
    return 'En horario';
  }
  const diffDias = Math.round((inicioMs - ahoraMs) / (1000 * 60 * 60 * 24));
  if (diffDias === 0) {
    const diffHoras = Math.round((inicioMs - ahoraMs) / (1000 * 60 * 60));
    if (diffHoras === 0) return 'Hoy';
    return diffHoras > 0 ? `En ${diffHoras}h` : `Hace ${Math.abs(diffHoras)}h`;
  }
  if (diffDias === 1) return 'Mañana';
  if (diffDias === -1) return 'Ayer';
  if (diffDias > 1) return `En ${diffDias} días`;
  return `Hace ${Math.abs(diffDias)} días`;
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
  const ahoraMs = useMemo(() => Date.now(), []);

  const cronogramaNormalizado = useMemo(
    () => obtenerCronogramaDesdeCampeonato(fechas),
    [fechas]
  );

  // Fases ordenadas automáticamente según cronología (fecha + hora de inicio, luego fin)
  const hitosOrdenados = useMemo(
    () => ordenarFasesCronologicamente(cronogramaNormalizado),
    [cronogramaNormalizado]
  );

  const progreso = useMemo(
    () => calcularPorcentajeCronologico(hitosOrdenados, estado),
    [hitosOrdenados, estado]
  );

  const fasesProgramadas = hitosOrdenados.filter(
    (h) => h.inicioMs !== null && h.finMs !== null
  ).length;

  // Duración total desde el inicio de la primera fase cronológica hasta el fin de la última
  const duracionTotal = useMemo(() => {
    const inicios = hitosOrdenados.map((h) => h.inicioMs).filter((v): v is number => v !== null);
    const fines = hitosOrdenados.map((h) => h.finMs).filter((v): v is number => v !== null);
    if (inicios.length === 0 || fines.length === 0) return null;
    const minMs = Math.min(...inicios);
    const maxMs = Math.max(...fines);
    if (maxMs < minMs) return null;
    const diffHoras = Math.round((maxMs - minMs) / (1000 * 60 * 60));
    if (diffHoras < 24) {
      return diffHoras <= 1 ? 'Mismo día' : `${diffHoras}h de cronograma`;
    }
    const dias = Math.floor((maxMs - minMs) / (1000 * 60 * 60 * 24)) + 1;
    return `${dias} días de cronograma`;
  }, [hitosOrdenados]);

  // Detectar si alguna fase tiene fin anterior a su propio inicio
  const indicesRangoInvalido = useMemo(() => {
    const set = new Set<number>();
    hitosOrdenados.forEach((h, idx) => {
      if (h.inicioMs !== null && h.finMs !== null && h.finMs < h.inicioMs) {
        set.add(idx);
      }
    });
    return set;
  }, [hitosOrdenados]);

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
              <span>{ETIQUETA_ESTADO_CAMPEONATO_COMPLETA[estado]}</span>
            </span>
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full border bg-blue-950/60 text-blue-300 border-blue-800/60 text-[10px] font-bold">
              <ArrowUpDown className="w-2.5 h-2.5" />
              <span>Orden cronológico</span>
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
              'Ordenada automáticamente por fecha y hora de inicio/fin en tiempo real.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 font-mono">
            Fases: <strong className="text-white">{fasesProgramadas}/{hitosOrdenados.length}</strong>
          </span>
          {duracionTotal && (
            <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
              {duracionTotal}
            </span>
          )}
          <span className="px-2.5 py-1 rounded-lg bg-blue-950/60 border border-blue-800/60 text-blue-300 font-mono font-bold">
            Avance: {progreso}%
          </span>
          {onSelectEstado && (
            <button
              type="button"
              onClick={() => onSelectEstado('FINALIZADO')}
              disabled={estado === 'FINALIZADO'}
              className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg border text-[10px] font-bold transition ${
                estado === 'FINALIZADO'
                  ? 'bg-teal-950/80 text-teal-200 border-teal-600/60 cursor-default'
                  : 'bg-slate-950 hover:bg-teal-950/60 text-teal-300 border-teal-700/50 cursor-pointer'
              }`}
              title="Marcar el campeonato como Finalizado (100%)"
            >
              <Award className="w-3 h-3" />
              <span>{estado === 'FINALIZADO' ? 'Finalizado' : 'Finalizar'}</span>
            </button>
          )}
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
                  : 'bg-gradient-to-r from-amber-500 via-sky-500 to-fuchsia-500'
            }`}
          />
        </div>
        {indicesRangoInvalido.size > 0 && (
          <div className="flex items-center space-x-1.5 text-[11px] text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 text-amber-400" />
            <span>
              Alguna fase tiene fecha/hora de fin anterior a su inicio; verifica el rango horario.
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
            className="h-full bg-gradient-to-r from-emerald-500 via-blue-500 to-fuchsia-400 transition-all duration-500 ease-out"
          />
        </div>

        <div className="grid grid-cols-5 gap-2.5 relative">
          {hitosOrdenados.map((hito, idx) => {
            const Icono = ICONO_POR_CLAVE[hito.clave];
            const estadoNodo: EstadoNodoLineaTiempo = calcularEstadoNodoCronologico(
              idx,
              hitosOrdenados,
              estado
            );
            const tieneFecha = hito.inicioMs !== null && hito.finMs !== null;
            const rangoInvalido = indicesRangoInvalido.has(idx);
            const relativa = etiquetaRelativaMs(hito.inicioMs, hito.finMs, ahoraMs);
            const deltaAnterior =
              idx > 0
                ? formatearDeltaEntreFases(hitosOrdenados[idx - 1].finMs, hito.inicioMs)
                : null;
            const interactivo = Boolean(onSelectEstado);
            const mismoDia = hito.rango.fechaInicio === hito.rango.fechaFin;
            const esPoomsae = hito.clave === 'congresilloPoomsae';
            const linkReunion =
              hito.clave === 'congresilloKyorugui'
                ? normalizarUrlReunion(fechas.linkCongresilloKyorugui)
                : hito.clave === 'congresilloPoomsae'
                  ? normalizarUrlReunion(fechas.linkCongresilloPoomsae)
                  : '';
            const plataformaReunion = detectarPlataformaReunion(linkReunion);

            const circleClass =
              estadoNodo === 'completado'
                ? 'bg-emerald-600 border-emerald-400 text-white shadow-lg shadow-emerald-950/60'
                : estadoNodo === 'activo'
                  ? esPoomsae
                    ? 'bg-fuchsia-600 border-fuchsia-300 text-white ring-4 ring-fuchsia-500/25 shadow-lg shadow-fuchsia-950/70 scale-105'
                    : 'bg-blue-600 border-blue-300 text-white ring-4 ring-blue-500/25 shadow-lg shadow-blue-950/70 scale-105'
                  : tieneFecha
                    ? 'bg-slate-900 border-slate-600 text-slate-300 hover:border-slate-400'
                    : 'bg-slate-950 border-dashed border-slate-700 text-slate-600';

            const cardClass =
              estadoNodo === 'activo'
                ? esPoomsae
                  ? 'bg-fuchsia-950/35 border-fuchsia-500/60 ring-1 ring-fuchsia-500/30'
                  : 'bg-blue-950/40 border-blue-500/60 ring-1 ring-blue-500/30'
                : estadoNodo === 'completado'
                  ? 'bg-emerald-950/25 border-emerald-800/50'
                  : rangoInvalido
                    ? 'bg-amber-950/25 border-amber-600/60'
                    : 'bg-slate-950/70 border-slate-800/90';

            return (
              <div key={hito.clave} className="flex flex-col items-center text-center group">
                {/* Nodo circular */}
                <button
                  type="button"
                  disabled={!interactivo}
                  onClick={() => onSelectEstado?.(hito.estadoAsociado)}
                  title={
                    interactivo
                      ? `Cambiar estado a ${ETIQUETA_ESTADO_CAMPEONATO_COMPLETA[hito.estadoAsociado]}`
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
                  <span className="absolute -bottom-1 -left-1 w-4 h-4 rounded-full bg-slate-950 border border-slate-700 text-[9px] font-mono font-black text-slate-300 flex items-center justify-center">
                    {idx + 1}
                  </span>
                  {estadoNodo === 'activo' && (
                    <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-amber-400 border-2 border-slate-900 animate-pulse" />
                  )}
                </button>

                {/* Etiqueta de intervalo respecto a la fase cronológica previa */}
                <div className="h-4 mt-1.5 flex items-center justify-center">
                  {deltaAnterior ? (
                    <span
                      className={`text-[9px] font-mono px-1.5 rounded ${
                        deltaAnterior.superpuesta
                          ? 'bg-amber-950/80 text-amber-300 border border-amber-700/50'
                          : 'text-slate-400'
                      }`}
                    >
                      {deltaAnterior.texto}
                    </span>
                  ) : (
                    <span className="text-[9px] uppercase tracking-wider text-slate-500">
                      1ra Etapa
                    </span>
                  )}
                </div>

                {/* Tarjeta de la fase */}
                <div
                  onClick={() => interactivo && onSelectEstado?.(hito.estadoAsociado)}
                  className={`w-full mt-1 rounded-xl border p-2.5 transition-all space-y-1.5 ${cardClass} ${
                    interactivo ? 'cursor-pointer hover:border-blue-500/70' : ''
                  }`}
                >
                  <div className="text-[11px] font-bold text-white leading-tight">
                    {hito.titulo}
                  </div>

                  {tieneFecha ? (
                    mismoDia ? (
                      <div className="space-y-0.5">
                        <div
                          className={`text-[11px] font-mono font-bold ${
                            estadoNodo === 'activo'
                              ? esPoomsae
                                ? 'text-fuchsia-300'
                                : 'text-blue-300'
                              : estadoNodo === 'completado'
                                ? 'text-emerald-300'
                                : 'text-slate-200'
                          }`}
                        >
                          {formatearFechaLargaEs(hito.rango.fechaInicio)}
                        </div>
                        <div className="text-[10px] font-mono text-slate-300 bg-slate-900/90 border border-slate-800 rounded px-1.5 py-0.5 inline-flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5 text-amber-400" />
                          <span>
                            {hito.clave === 'congresilloKyorugui' ||
                            hito.clave === 'congresilloPoomsae' ||
                            hito.rango.horaInicio === hito.rango.horaFin
                              ? hito.rango.horaInicio
                              : `${hito.rango.horaInicio} – ${hito.rango.horaFin}`}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1 text-[10px] font-mono bg-slate-900/75 border border-slate-800/80 rounded-lg p-1.5 text-left">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[9px] uppercase text-slate-500 font-sans font-semibold">
                            Ini:
                          </span>
                          <span className="text-slate-200 font-bold">
                            {formatearFechaCortaEs(hito.rango.fechaInicio)}{' '}
                            <span className="text-sky-300">{hito.rango.horaInicio}</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[9px] uppercase text-slate-500 font-sans font-semibold">
                            Fin:
                          </span>
                          <span className="text-slate-200 font-bold">
                            {formatearFechaCortaEs(hito.rango.fechaFin)}{' '}
                            <span className="text-amber-300">{hito.rango.horaFin}</span>
                          </span>
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="text-[11px] text-slate-500 italic">Sin fecha</div>
                  )}

                  {linkReunion && (
                    <div className="pt-0.5 flex justify-center">
                      <a
                        href={linkReunion}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-md border text-[9px] font-bold transition ${
                          plataformaReunion === 'MEET'
                            ? 'bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border-emerald-600/60'
                            : plataformaReunion === 'ZOOM'
                              ? 'bg-sky-950/80 hover:bg-sky-900 text-sky-300 border-sky-600/60'
                              : 'bg-indigo-950/80 hover:bg-indigo-900 text-indigo-200 border-indigo-600/60'
                        }`}
                        title={`Unirse a ${hito.titulo} vía ${etiquetaPlataformaReunion(plataformaReunion)}`}
                      >
                        <Video className="w-2.5 h-2.5" />
                        <span>Link de reunión</span>
                        <ExternalLink className="w-2 h-2 opacity-80" />
                      </a>
                    </div>
                  )}

                  <div className="pt-0.5 flex items-center justify-center gap-1 flex-wrap">
                    {estadoNodo === 'activo' ? (
                      <span
                        className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                          esPoomsae
                            ? 'bg-fuchsia-600/30 text-fuchsia-200 border-fuchsia-500/40'
                            : 'bg-blue-600/30 text-blue-200 border-blue-500/40'
                        }`}
                      >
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
        {hitosOrdenados.map((hito, idx) => {
          const Icono = ICONO_POR_CLAVE[hito.clave];
          const estadoNodo = calcularEstadoNodoCronologico(idx, hitosOrdenados, estado);
          const tieneFecha =
            parseFechaHoraLocal(hito.rango.fechaInicio, hito.rango.horaInicio) !== null;
          const rangoInvalido = indicesRangoInvalido.has(idx);
          const relativa = etiquetaRelativaMs(hito.inicioMs, hito.finMs, ahoraMs);
          const interactivo = Boolean(onSelectEstado);
          const mismoDia = hito.rango.fechaInicio === hito.rango.fechaFin;
          const esPoomsae = hito.clave === 'congresilloPoomsae';
          const linkReunion =
            hito.clave === 'congresilloKyorugui'
              ? normalizarUrlReunion(fechas.linkCongresilloKyorugui)
              : hito.clave === 'congresilloPoomsae'
                ? normalizarUrlReunion(fechas.linkCongresilloPoomsae)
                : '';
          const plataformaReunion = detectarPlataformaReunion(linkReunion);

          return (
            <div
              key={hito.clave}
              onClick={() => interactivo && onSelectEstado?.(hito.estadoAsociado)}
              className={`relative rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition ${
                estadoNodo === 'activo'
                  ? esPoomsae
                    ? 'bg-fuchsia-950/35 border-fuchsia-500/60'
                    : 'bg-blue-950/40 border-blue-500/60'
                  : estadoNodo === 'completado'
                    ? 'bg-emerald-950/25 border-emerald-800/50'
                    : rangoInvalido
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
                      ? esPoomsae
                        ? 'bg-fuchsia-600 border-fuchsia-300 text-white ring-4 ring-fuchsia-500/20'
                        : 'bg-blue-600 border-blue-300 text-white ring-4 ring-blue-500/20'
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
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                    #{idx + 1}
                  </span>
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
                  {rangoInvalido && (
                    <span className="text-[9px] font-bold text-amber-300">⚠ Revisar rango</span>
                  )}
                </div>
                {relativa && <span className="text-[10px] text-slate-400">{relativa}</span>}
                {linkReunion && (
                  <div className="mt-1">
                    <a
                      href={linkReunion}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-md border text-[10px] font-bold transition ${
                        plataformaReunion === 'MEET'
                          ? 'bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border-emerald-600/60'
                          : plataformaReunion === 'ZOOM'
                            ? 'bg-sky-950/80 hover:bg-sky-900 text-sky-300 border-sky-600/60'
                            : 'bg-indigo-950/80 hover:bg-indigo-900 text-indigo-200 border-indigo-600/60'
                      }`}
                    >
                      <Video className="w-3 h-3" />
                      <span>Link de reunión</span>
                      <ExternalLink className="w-2.5 h-2.5 opacity-80" />
                    </a>
                  </div>
                )}
              </div>

              <div className="text-left sm:text-right flex-shrink-0 font-mono">
                {tieneFecha ? (
                  mismoDia ? (
                    <>
                      <div className="text-xs font-bold text-slate-100">
                        {formatearFechaLargaEs(hito.rango.fechaInicio)}
                      </div>
                      <div className="text-[10px] text-amber-300">
                        {hito.clave === 'congresilloKyorugui' ||
                        hito.clave === 'congresilloPoomsae' ||
                        hito.rango.horaInicio === hito.rango.horaFin
                          ? hito.rango.horaInicio
                          : `${hito.rango.horaInicio} – ${hito.rango.horaFin}`}
                      </div>
                    </>
                  ) : (
                    <div className="text-[10px] space-y-0.5">
                      <div className="text-slate-200">
                        <span className="text-slate-500">Ini:</span>{' '}
                        {formatearFechaCortaEs(hito.rango.fechaInicio)}{' '}
                        <span className="text-sky-300">{hito.rango.horaInicio}</span>
                      </div>
                      <div className="text-slate-200">
                        <span className="text-slate-500">Fin:</span>{' '}
                        {formatearFechaCortaEs(hito.rango.fechaFin)}{' '}
                        <span className="text-amber-300">{hito.rango.horaFin}</span>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="text-xs text-slate-500">Sin asignar</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {onSelectEstado && (
        <p className="text-[10px] text-slate-500 text-right">
          Tip: Haz clic en cualquier etapa de la línea de tiempo para cambiar el estado del campeonato. Las etapas se ordenan automáticamente por cronología.
        </p>
      )}
    </div>
  );
}
