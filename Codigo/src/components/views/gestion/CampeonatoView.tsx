'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import {
  Campeonato,
  ClaveFaseCronograma,
  CronogramaFasesCampeonato,
  EstadoCampeonato,
  RangoFaseCronograma,
} from '@/types';
import {
  construirUrlAgendarGoogleMeet,
  crearCronogramaPorDefecto,
  DEFINICION_POR_CLAVE,
  detectarPlataformaReunion,
  ETIQUETA_ESTADO_CAMPEONATO_COMPLETA,
  etiquetaPlataformaReunion,
  formatearRangoFaseResumen,
  hoyIsoLocal,
  normalizarUrlReunion,
  obtenerCronogramaDesdeCampeonato,
  ordenarFasesCronologicamente,
  sincronizarCamposPlanosDesdeCronograma,
  validarCronogramaFases,
  validarUrlReunion,
} from '@/lib/cronogramaFases';
import DatePickerCalendar from '@/components/ui/DatePickerCalendar';
import CronogramaTimeline from '@/components/ui/CronogramaTimeline';
import {
  Trophy,
  Calendar,
  MapPin,
  Save,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  Layers,
  Scale,
  Database,
  CloudUpload,
  RefreshCw,
  LogIn,
  AlertTriangle,
  X,
  Clock,
  ArrowUpDown,
  UserPlus,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Video,
  ExternalLink,
  Link2,
} from 'lucide-react';

const ICONO_FASE_EDITOR: Record<
  ClaveFaseCronograma,
  React.ComponentType<{ className?: string }>
> = {
  inscripciones: UserPlus,
  congresilloKyorugui: SlidersHorizontal,
  congresilloPoomsae: Sparkles,
  pesaje: Scale,
  evento: Swords,
};

const COLOR_CARD_FASE: Record<ClaveFaseCronograma, string> = {
  inscripciones: 'border-sky-500/30 bg-sky-950/15 text-sky-300',
  congresilloKyorugui: 'border-indigo-500/35 bg-indigo-950/20 text-indigo-300',
  congresilloPoomsae: 'border-fuchsia-500/35 bg-fuchsia-950/20 text-fuchsia-300',
  pesaje: 'border-violet-500/30 bg-violet-950/15 text-violet-300',
  evento: 'border-emerald-500/35 bg-emerald-950/15 text-emerald-300',
};

interface EditorCronogramaFasesProps {
  titulo: string;
  colorTitulo?: string;
  nombreCampeonato?: string;
  lugarCampeonato?: string;
  cronograma: CronogramaFasesCampeonato;
  ordenVisual: ClaveFaseCronograma[];
  linkCongresilloKyorugui: string;
  linkCongresilloPoomsae: string;
  onChangeLinkKyorugui: (valor: string) => void;
  onChangeLinkPoomsae: (valor: string) => void;
  onChangeFase: (clave: ClaveFaseCronograma, nuevoRango: RangoFaseCronograma) => void;
  onOrdenarPorCronologia: () => void;
  maxYear: number;
  colsDesktop?: 2 | 3;
}

const EditorCronogramaFases: React.FC<EditorCronogramaFasesProps> = ({
  titulo,
  colorTitulo = 'text-blue-300',
  nombreCampeonato,
  lugarCampeonato,
  cronograma,
  ordenVisual,
  linkCongresilloKyorugui,
  linkCongresilloPoomsae,
  onChangeLinkKyorugui,
  onChangeLinkPoomsae,
  onChangeFase,
  onOrdenarPorCronologia,
  maxYear,
  colsDesktop = 2,
}) => {
  const fasesOrdenadas = useMemo(
    () => ordenarFasesCronologicamente(cronograma),
    [cronograma]
  );

  const posicionCronologica = useMemo(() => {
    const mapa = {} as Record<ClaveFaseCronograma, number>;
    fasesOrdenadas.forEach((f, idx) => {
      mapa[f.clave] = idx + 1;
    });
    return mapa;
  }, [fasesOrdenadas]);

  const estaOrdenado = useMemo(
    () => fasesOrdenadas.every((f, idx) => ordenVisual[idx] === f.clave),
    [fasesOrdenadas, ordenVisual]
  );

  const actualizarCampo = (
    clave: ClaveFaseCronograma,
    campo: keyof RangoFaseCronograma,
    valor: string
  ) => {
    const actual = cronograma[clave];
    const siguiente: RangoFaseCronograma = { ...actual, [campo]: valor };
    const esCongresillo =
      clave === 'congresilloKyorugui' || clave === 'congresilloPoomsae';
    const esPesaje = clave === 'pesaje';

    if (esCongresillo) {
      if (campo === 'fechaInicio') {
        siguiente.fechaFin = valor;
      }
      if (campo === 'horaInicio') {
        siguiente.horaFin = valor;
      }
      onChangeFase(clave, siguiente);
      return;
    }

    if (esPesaje) {
      if (campo === 'fechaInicio') {
        siguiente.fechaFin = valor;
      }
      if (campo === 'horaInicio' && valor && valor > siguiente.horaFin) {
        siguiente.horaFin = valor;
      }
      onChangeFase(clave, siguiente);
      return;
    }

    if (campo === 'fechaInicio' && valor) {
      if (!siguiente.fechaFin || valor > siguiente.fechaFin) {
        siguiente.fechaFin = valor;
      }
      if (siguiente.fechaFin === valor && siguiente.horaFin < siguiente.horaInicio) {
        siguiente.horaFin = siguiente.horaInicio;
      }
    }
    if (campo === 'horaInicio' && valor) {
      if (siguiente.fechaInicio === siguiente.fechaFin && valor > siguiente.horaFin) {
        siguiente.horaFin = valor;
      }
    }

    onChangeFase(clave, siguiente);
  };

  return (
    <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className={`flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider ${colorTitulo}`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>{titulo}</span>
        </div>

        <button
          type="button"
          onClick={onOrdenarPorCronologia}
          className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${
            estaOrdenado
              ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
              : 'bg-blue-600/20 border-blue-500/60 text-blue-200 hover:bg-blue-600/35 animate-pulse'
          }`}
          title="Ordenar las tarjetas de fases según fecha y hora de inicio"
        >
          <ArrowUpDown className="w-3 h-3" />
          <span>{estaOrdenado ? 'Ordenado por cronología' : 'Ordenar por cronología'}</span>
        </button>
      </div>

      <p className="text-[11px] text-slate-400">
        Asigna fecha y hora de <strong className="text-slate-200">Inicio</strong> y{' '}
        <strong className="text-slate-200">Fin</strong> para cada fase (incluyendo{' '}
        <span className="text-indigo-300 font-semibold">Congresillo Kyorugui</span> y{' '}
        <span className="text-fuchsia-300 font-semibold">Congresillo de Poomsae</span>). La línea de tiempo se ordena automáticamente por cronología.
      </p>

      <div
        className={`grid grid-cols-1 ${
          colsDesktop === 3 ? 'md:grid-cols-2 xl:grid-cols-3' : 'md:grid-cols-2'
        } gap-3`}
      >
        {ordenVisual.map((clave) => {
          const def = DEFINICION_POR_CLAVE[clave];
          const Icono = ICONO_FASE_EDITOR[clave];
          const rango = cronograma[clave];
          const pos = posicionCronologica[clave];
          const rangoInvalido =
            Boolean(rango.fechaInicio && rango.fechaFin && rango.horaInicio && rango.horaFin) &&
            `${rango.fechaFin}T${rango.horaFin}` < `${rango.fechaInicio}T${rango.horaInicio}`;

          return (
            <div
              key={clave}
              className={`rounded-xl border p-3 space-y-2.5 transition ${
                rangoInvalido
                  ? 'border-red-500/80 bg-red-950/20'
                  : 'border-slate-800 bg-slate-900/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center space-x-2 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center flex-shrink-0 ${COLOR_CARD_FASE[clave]}`}
                  >
                    <Icono className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white truncate">{def.titulo}</div>
                    <div className="text-[10px] text-slate-400 truncate">{def.etiquetaEstado}</div>
                  </div>
                </div>

                <span
                  className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-slate-950 border border-slate-700 text-sky-300 flex-shrink-0"
                  title={`Posición cronológica #${pos} en la línea de tiempo`}
                >
                  #{pos}
                </span>
              </div>

              {/* Controles de fecha y hora según tipo de fase */}
              {clave === 'congresilloKyorugui' || clave === 'congresilloPoomsae' ? (
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300/90 block">
                    Fecha y Hora de Inicio
                  </span>
                  <div className="grid grid-cols-12 gap-1.5">
                    <div className="col-span-7">
                      <DatePickerCalendar
                        required
                        compact
                        value={rango.fechaInicio}
                        onChange={(val) => actualizarCampo(clave, 'fechaInicio', val)}
                        minYear={2020}
                        maxYear={maxYear}
                        ariaLabel={`${def.titulo} - Fecha`}
                        className="!w-full !min-w-0 !py-1.5"
                      />
                    </div>
                    <div className="col-span-5 relative">
                      <Clock className="w-3 h-3 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="time"
                        required
                        value={rango.horaInicio}
                        onChange={(e) => actualizarCampo(clave, 'horaInicio', e.target.value)}
                        aria-label={`${def.titulo} - Hora de inicio`}
                        className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 rounded px-2 pl-6 py-1 text-[11px] font-mono text-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ) : clave === 'pesaje' ? (
                <div className="space-y-2">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-violet-300/90 block">
                      Fecha de Pesaje
                    </span>
                    <DatePickerCalendar
                      required
                      compact
                      value={rango.fechaInicio}
                      onChange={(val) => actualizarCampo(clave, 'fechaInicio', val)}
                      minYear={2020}
                      maxYear={maxYear}
                      ariaLabel={`${def.titulo} - Fecha`}
                      className="!w-full !min-w-0 !py-1.5"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300/90 block">
                        Hora Inicio
                      </span>
                      <div className="relative">
                        <Clock className="w-3 h-3 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="time"
                          required
                          value={rango.horaInicio}
                          onChange={(e) => actualizarCampo(clave, 'horaInicio', e.target.value)}
                          aria-label={`${def.titulo} - Hora de inicio`}
                          className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 rounded px-2 pl-6 py-1 text-[11px] font-mono text-white focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90 block">
                        Hora Fin
                      </span>
                      <div className="relative">
                        <Clock className="w-3 h-3 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="time"
                          required
                          value={rango.horaFin}
                          onChange={(e) => actualizarCampo(clave, 'horaFin', e.target.value)}
                          aria-label={`${def.titulo} - Hora de fin`}
                          className={`w-full bg-slate-950 border rounded px-2 pl-6 py-1 text-[11px] font-mono text-white focus:outline-none ${
                            rangoInvalido
                              ? 'border-red-500 focus:border-red-400'
                              : 'border-slate-800 hover:border-slate-700 focus:border-blue-500'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Inicio: Fecha + Hora */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300/90 block">
                      Inicio
                    </span>
                    <div className="grid grid-cols-12 gap-1.5">
                      <div className="col-span-7">
                        <DatePickerCalendar
                          required
                          compact
                          value={rango.fechaInicio}
                          onChange={(val) => actualizarCampo(clave, 'fechaInicio', val)}
                          minYear={2020}
                          maxYear={maxYear}
                          ariaLabel={`${def.titulo} - Fecha de inicio`}
                          className="!w-full !min-w-0 !py-1.5"
                        />
                      </div>
                      <div className="col-span-5 relative">
                        <Clock className="w-3 h-3 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="time"
                          required
                          value={rango.horaInicio}
                          onChange={(e) => actualizarCampo(clave, 'horaInicio', e.target.value)}
                          aria-label={`${def.titulo} - Hora de inicio`}
                          className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 rounded px-2 pl-6 py-1 text-[11px] font-mono text-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Fin: Fecha + Hora */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90 block">
                      Fin
                    </span>
                    <div className="grid grid-cols-12 gap-1.5">
                      <div className="col-span-7">
                        <DatePickerCalendar
                          required
                          compact
                          value={rango.fechaFin}
                          onChange={(val) => actualizarCampo(clave, 'fechaFin', val)}
                          minDate={rango.fechaInicio || undefined}
                          minYear={2020}
                          maxYear={maxYear}
                          error={rangoInvalido}
                          ariaLabel={`${def.titulo} - Fecha de fin`}
                          className="!w-full !min-w-0 !py-1.5"
                        />
                      </div>
                      <div className="col-span-5 relative">
                        <Clock className="w-3 h-3 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="time"
                          required
                          value={rango.horaFin}
                          onChange={(e) => actualizarCampo(clave, 'horaFin', e.target.value)}
                          aria-label={`${def.titulo} - Hora de fin`}
                          className={`w-full bg-slate-950 border rounded px-2 pl-6 py-1 text-[11px] font-mono text-white focus:outline-none ${
                            rangoInvalido
                              ? 'border-red-500 focus:border-red-400'
                              : 'border-slate-800 hover:border-slate-700 focus:border-blue-500'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {rangoInvalido && (
                <p className="text-[10px] text-red-300 font-semibold">
                  La fecha y hora de fin no puede ser anterior al inicio.
                </p>
              )}

              {clave === 'evento' && (
                <p className="text-[10px] text-emerald-300/90 leading-snug">
                  La fecha de inicio del evento es la referencia oficial para calcular la edad y categoría de los competidores.
                </p>
              )}

              {(clave === 'congresilloKyorugui' || clave === 'congresilloPoomsae') &&
                (() => {
                  const esPoomsae = clave === 'congresilloPoomsae';
                  const linkValor = esPoomsae ? linkCongresilloPoomsae : linkCongresilloKyorugui;
                  const onChangeLink = esPoomsae ? onChangeLinkPoomsae : onChangeLinkKyorugui;
                  const validacionLink = validarUrlReunion(linkValor, def.titulo);
                  const plataforma = detectarPlataformaReunion(linkValor);
                  const tituloEventoCal = `${def.titulo}${
                    nombreCampeonato?.trim() ? ` - ${nombreCampeonato.trim()}` : ''
                  }`;
                  const urlAgendarMeet = construirUrlAgendarGoogleMeet({
                    titulo: tituloEventoCal,
                    rango,
                    descripcion: `${def.descripcion}. Agrega Google Meet para compartir el enlace con entrenadores y delegados.`,
                    ubicacion: lugarCampeonato?.trim() || 'Reunión Virtual (Google Meet)',
                  });

                  return (
                    <div
                      className={`pt-2.5 mt-1 border-t space-y-2 ${
                        esPoomsae ? 'border-fuchsia-800/40' : 'border-indigo-800/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1 ${
                            esPoomsae ? 'text-fuchsia-300' : 'text-indigo-300'
                          }`}
                        >
                          <Video className="w-3 h-3" />
                          <span>Link de reunión</span>
                        </span>

                        {plataforma && validacionLink.valida && (
                          <span
                            className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border ${
                              plataforma === 'MEET'
                                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-600/60'
                                : plataforma === 'ZOOM'
                                  ? 'bg-sky-950/80 text-sky-300 border-sky-600/60'
                                  : 'bg-slate-800 text-slate-300 border-slate-600'
                            }`}
                          >
                            {etiquetaPlataformaReunion(plataforma)}
                          </span>
                        )}
                      </div>

                      {/* Acceso directo para agendar una reunión en Google Meet con la fecha y hora configuradas */}
                      <a
                        href={urlAgendarMeet}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-200 border border-emerald-700/50 text-[10px] font-bold transition"
                        title={`Agendar reunión Meet para ${def.titulo} con la fecha y hora configuradas`}
                      >
                        <Video className="w-3 h-3 text-emerald-400" />
                        <span>Agendar reunión Meet</span>
                        <ExternalLink className="w-2.5 h-2.5 opacity-75" />
                      </a>

                      {/* Campo para pegar el link de la reunión */}
                      <div className="flex items-center gap-1.5">
                        <div className="relative flex-1 min-w-0">
                          <Link2 className="w-3 h-3 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="url"
                            value={linkValor}
                            onChange={(e) => onChangeLink(e.target.value)}
                            placeholder="Pegar link de reunión (https://...)"
                            aria-label={`Link de reunión para ${def.titulo}`}
                            className={`w-full bg-slate-950 border rounded-lg pl-6 pr-2 py-1.5 text-[11px] text-white placeholder:text-slate-600 focus:outline-none ${
                              !validacionLink.valida
                                ? 'border-red-500 focus:border-red-400'
                                : 'border-slate-800 hover:border-slate-700 focus:border-blue-500'
                            }`}
                          />
                        </div>
                        {linkValor.trim() && validacionLink.valida && (
                          <a
                            href={validacionLink.urlNormalizada}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-blue-600/25 hover:bg-blue-600 text-blue-200 hover:text-white border border-blue-500/50 transition flex-shrink-0"
                            title={`Abrir enlace de ${def.titulo}`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>

                      {!validacionLink.valida && validacionLink.error && (
                        <p className="text-[10px] text-red-300 font-semibold">
                          {validacionLink.error}
                        </p>
                      )}
                    </div>
                  );
                })()}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const CampeonatoView: React.FC = () => {
  const {
    campeonato,
    campeonatos,
    firebaseAuthActivo,
    firebaseAuthEmail,
    errorSyncCampeonatos,
    campeonatosSincronizadosFirestore,
    cantidadCampeonatosEnFirestore,
    actualizarCampeonato,
    agregarCampeonato,
    seleccionarCampeonato,
    migrarCampeonatosFirestore,
    cerrarSesion,
  } = useChampionship();

  // Formulario edición del campeonato activo
  const [nombre, setNombre] = useState(campeonato.nombre);
  const [lugar, setLugar] = useState(campeonato.lugar);
  const [estado, setEstado] = useState<EstadoCampeonato>(campeonato.estado);
  const [cronogramaEdicion, setCronogramaEdicion] = useState<CronogramaFasesCampeonato>(() =>
    obtenerCronogramaDesdeCampeonato(campeonato)
  );
  const [ordenVisualEdicion, setOrdenVisualEdicion] = useState<ClaveFaseCronograma[]>(() =>
    ordenarFasesCronologicamente(obtenerCronogramaDesdeCampeonato(campeonato)).map((f) => f.clave)
  );
  const [linkCongresilloKyorugui, setLinkCongresilloKyorugui] = useState(
    campeonato.linkCongresilloKyorugui || ''
  );
  const [linkCongresilloPoomsae, setLinkCongresilloPoomsae] = useState(
    campeonato.linkCongresilloPoomsae || ''
  );
  const [numeroTatamis, setNumeroTatamis] = useState(campeonato.numeroTatamis);
  const [intentosPesajeMax, setIntentosPesajeMax] = useState(campeonato.intentosPesajeMax ?? 2);

  // Formulario nuevo campeonato (todas las fases inician en la fecha actual con horarios secuenciales)
  const [mostrarNuevo, setMostrarNuevo] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoCronograma, setNuevoCronograma] = useState<CronogramaFasesCampeonato>(() =>
    crearCronogramaPorDefecto(hoyIsoLocal())
  );
  const [ordenVisualNuevo, setOrdenVisualNuevo] = useState<ClaveFaseCronograma[]>(() =>
    ordenarFasesCronologicamente(crearCronogramaPorDefecto(hoyIsoLocal())).map((f) => f.clave)
  );
  const [nuevoLinkCongresilloKyorugui, setNuevoLinkCongresilloKyorugui] = useState('');
  const [nuevoLinkCongresilloPoomsae, setNuevoLinkCongresilloPoomsae] = useState('');
  const [nuevoLugar, setNuevoLugar] = useState('Coliseo Cerrado "Julio Borelli Viterito"');
  const [nuevoTatamis, setNuevoTatamis] = useState(3);
  const [nuevoIntentosPesajeMax, setNuevoIntentosPesajeMax] = useState(2);

  const [guardando, setGuardando] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'aviso' | 'error'; texto: string } | null>(
    null
  );
  const [toast, setToast] = useState<{
    id: number;
    tipo: 'ok' | 'aviso' | 'error';
    titulo: string;
    texto: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ultimoSyncKeyRef = useRef<string>('');

  const notificar = (tipo: 'ok' | 'aviso' | 'error', titulo: string, texto: string) => {
    setMensaje({ tipo, texto });
    setToast({ id: Date.now(), tipo, titulo, texto });
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 6000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const reiniciarFechasNuevo = () => {
    const def = crearCronogramaPorDefecto(hoyIsoLocal());
    setNuevoCronograma(def);
    setOrdenVisualNuevo(ordenarFasesCronologicamente(def).map((f) => f.clave));
    setNuevoLinkCongresilloKyorugui('');
    setNuevoLinkCongresilloPoomsae('');
  };

  const cronogramaActualCampeonato = useMemo(
    () => obtenerCronogramaDesdeCampeonato(campeonato),
    [campeonato]
  );

  useEffect(() => {
    const syncKey = `${campeonato.id}|${campeonato.actualizadoEn || ''}|${campeonato.estado}|${
      campeonato.linkCongresilloKyorugui || ''
    }|${campeonato.linkCongresilloPoomsae || ''}|${JSON.stringify(cronogramaActualCampeonato)}`;
    if (ultimoSyncKeyRef.current === syncKey) return;
    ultimoSyncKeyRef.current = syncKey;

    setNombre(campeonato.nombre);
    setLugar(campeonato.lugar);
    setEstado(campeonato.estado);
    setCronogramaEdicion(cronogramaActualCampeonato);
    setOrdenVisualEdicion(
      ordenarFasesCronologicamente(cronogramaActualCampeonato).map((f) => f.clave)
    );
    setLinkCongresilloKyorugui(campeonato.linkCongresilloKyorugui || '');
    setLinkCongresilloPoomsae(campeonato.linkCongresilloPoomsae || '');
    setNumeroTatamis(campeonato.numeroTatamis);
    setIntentosPesajeMax(campeonato.intentosPesajeMax ?? 2);
  }, [campeonato, cronogramaActualCampeonato]);

  const hayCambiosSinGuardar =
    nombre.trim() !== campeonato.nombre.trim() ||
    lugar.trim() !== campeonato.lugar.trim() ||
    estado !== campeonato.estado ||
    linkCongresilloKyorugui.trim() !== (campeonato.linkCongresilloKyorugui || '').trim() ||
    linkCongresilloPoomsae.trim() !== (campeonato.linkCongresilloPoomsae || '').trim() ||
    JSON.stringify(cronogramaEdicion) !== JSON.stringify(cronogramaActualCampeonato) ||
    Number(numeroTatamis) !== Number(campeonato.numeroTatamis) ||
    Number(intentosPesajeMax) !== Number(campeonato.intentosPesajeMax ?? 2);

  const validarYGuardarEdicion = async (estadoOverride?: EstadoCampeonato): Promise<boolean> => {
    const validacion = validarCronogramaFases(cronogramaEdicion);
    if (!validacion.valido) {
      notificar(
        'error',
        validacion.titulo || 'Error en cronograma',
        validacion.mensaje || 'Verifica las fechas y horarios de cada fase.'
      );
      return false;
    }

    const valLinkKyorugui = validarUrlReunion(linkCongresilloKyorugui, 'Congresillo Kyorugui');
    if (!valLinkKyorugui.valida) {
      notificar(
        'error',
        'Enlace inválido en Congresillo Kyorugui',
        valLinkKyorugui.error || 'Ingresa un enlace válido de Meet o Zoom.'
      );
      return false;
    }

    const valLinkPoomsae = validarUrlReunion(linkCongresilloPoomsae, 'Congresillo de Poomsae');
    if (!valLinkPoomsae.valida) {
      notificar(
        'error',
        'Enlace inválido en Congresillo de Poomsae',
        valLinkPoomsae.error || 'Ingresa un enlace válido de Meet o Zoom.'
      );
      return false;
    }

    const intentosNormalizados = Math.round(Number(intentosPesajeMax));
    if (
      !Number.isFinite(intentosNormalizados) ||
      intentosNormalizados < 1 ||
      intentosNormalizados > 10
    ) {
      notificar(
        'error',
        'Intentos de pesaje inválidos',
        'El número máximo de intentos de pesaje debe estar entre 1 y 10.'
      );
      return false;
    }

    const estadoFinal = estadoOverride ?? estado;
    const camposPlanos = sincronizarCamposPlanosDesdeCronograma(cronogramaEdicion);

    setGuardando(true);
    try {
      const res = await actualizarCampeonato({
        nombre: nombre.trim() || campeonato.nombre,
        lugar: lugar.trim() || campeonato.lugar,
        estado: estadoFinal,
        ...camposPlanos,
        linkCongresilloKyorugui: valLinkKyorugui.urlNormalizada,
        linkCongresilloPoomsae: valLinkPoomsae.urlNormalizada,
        cronogramaFases: cronogramaEdicion,
        numeroTatamis: Number(numeroTatamis),
        intentosPesajeMax: intentosNormalizados,
      });
      if (res.exito) {
        setOrdenVisualEdicion(
          ordenarFasesCronologicamente(cronogramaEdicion).map((f) => f.clave)
        );
      }
      const tipo = !res.exito ? 'error' : res.guardadoEnFirestore === false ? 'aviso' : 'ok';
      const titulo = !res.exito
        ? 'No se pudo actualizar'
        : res.guardadoEnFirestore === false
          ? 'Guardado solo localmente'
          : estadoOverride
            ? 'Línea de tiempo actualizada en Firestore'
            : 'Campeonato y cronograma actualizados';
      notificar(tipo, titulo, res.mensaje);
      return res.exito;
    } finally {
      setGuardando(false);
    }
  };

  const handleGuardarCambios = async (e: React.FormEvent) => {
    e.preventDefault();
    await validarYGuardarEdicion();
  };

  const handleSeleccionarEstadoEnLinea = async (nuevoEstado: EstadoCampeonato) => {
    setEstado(nuevoEstado);
    await validarYGuardarEdicion(nuevoEstado);
  };

  const handleSincronizarFirestore = async () => {
    setMensaje(null);
    setSincronizando(true);
    try {
      if (hayCambiosSinGuardar) {
        await validarYGuardarEdicion();
        return;
      }
      const res = await migrarCampeonatosFirestore();
      notificar(
        res.exito ? 'ok' : 'error',
        res.exito ? 'Sincronizado en Cloud Firestore' : 'Error al sincronizar',
        res.mensaje
      );
    } finally {
      setSincronizando(false);
    }
  };

  const handleCrearNuevo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoNombre.trim()) {
      notificar('error', 'Falta nombre', 'Ingresa el nombre del nuevo campeonato.');
      return;
    }

    const validacion = validarCronogramaFases(nuevoCronograma);
    if (!validacion.valido) {
      notificar(
        'error',
        validacion.titulo || 'Error en cronograma',
        validacion.mensaje || 'Verifica las fechas y horarios de cada fase.'
      );
      return;
    }

    const valNuevoKyorugui = validarUrlReunion(
      nuevoLinkCongresilloKyorugui,
      'Congresillo Kyorugui'
    );
    if (!valNuevoKyorugui.valida) {
      notificar(
        'error',
        'Enlace inválido en Congresillo Kyorugui',
        valNuevoKyorugui.error || 'Ingresa un enlace válido de Meet o Zoom.'
      );
      return;
    }

    const valNuevoPoomsae = validarUrlReunion(
      nuevoLinkCongresilloPoomsae,
      'Congresillo de Poomsae'
    );
    if (!valNuevoPoomsae.valida) {
      notificar(
        'error',
        'Enlace inválido en Congresillo de Poomsae',
        valNuevoPoomsae.error || 'Ingresa un enlace válido de Meet o Zoom.'
      );
      return;
    }

    const nuevoIntentosNorm = Math.round(Number(nuevoIntentosPesajeMax));
    if (!Number.isFinite(nuevoIntentosNorm) || nuevoIntentosNorm < 1 || nuevoIntentosNorm > 10) {
      notificar(
        'error',
        'Intentos de pesaje inválidos',
        'El número máximo de intentos de pesaje debe estar entre 1 y 10.'
      );
      return;
    }

    const camposPlanosNuevo = sincronizarCamposPlanosDesdeCronograma(nuevoCronograma);

    setGuardando(true);
    try {
      const res = await agregarCampeonato({
        nombre: nuevoNombre.trim(),
        lugar: nuevoLugar.trim(),
        estado: 'INSCRIPCIONES_ABIERTAS',
        ...camposPlanosNuevo,
        linkCongresilloKyorugui: valNuevoKyorugui.urlNormalizada,
        linkCongresilloPoomsae: valNuevoPoomsae.urlNormalizada,
        cronogramaFases: nuevoCronograma,
        numeroTatamis: Number(nuevoTatamis),
        intentosPesajeMax: nuevoIntentosNorm,
      });
      const tipo = !res.exito ? 'error' : res.guardadoEnFirestore === false ? 'aviso' : 'ok';
      const titulo = !res.exito
        ? 'Error al grabar campeonato'
        : res.guardadoEnFirestore === false
          ? 'Creado solo localmente'
          : 'Campeonato grabado en Firestore';
      notificar(tipo, titulo, res.mensaje);
      if (res.exito) {
        setNuevoNombre('');
        setNuevoIntentosPesajeMax(2);
        reiniciarFechasNuevo();
        setMostrarNuevo(false);
      }
    } finally {
      setGuardando(false);
    }
  };

  const handleSeleccionarCampeonato = async (camp: Campeonato) => {
    await seleccionarCampeonato(camp.id);
    notificar(
      firebaseAuthActivo ? 'ok' : 'aviso',
      'Campeonato activo actualizado',
      firebaseAuthActivo
        ? `Ahora está activo "${camp.nombre}" en línea para todos los usuarios.`
        : `Ahora está activo "${camp.nombre}" en modo local.`
    );
  };

  const maxYear = new Date().getFullYear() + 10;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Módulo de Configuración • Submódulo Campeonato
            </span>
            <span
              className={`inline-flex items-center space-x-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                campeonatosSincronizadosFirestore && cantidadCampeonatosEnFirestore > 0
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                  : campeonatosSincronizadosFirestore
                    ? 'bg-amber-950 text-amber-300 border-amber-700'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              <Database className="w-3 h-3" />
              <span>
                {campeonatosSincronizadosFirestore && cantidadCampeonatosEnFirestore > 0
                  ? `Cloud Firestore Activo (${cantidadCampeonatosEnFirestore} docs • ${firebaseAuthEmail || 'conectado'})`
                  : campeonatosSincronizadosFirestore
                    ? `Firestore conectado (${firebaseAuthEmail || 'listo'} • 0 docs)`
                    : 'Modo Local — Sin sesión Firebase Auth'}
              </span>
            </span>
          </div>
          <h2 className="text-2xl font-black text-white flex items-center space-x-2">
            <Trophy className="w-6 h-6 text-amber-400" />
            <span>Administración de Campeonatos</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Almacenamiento en tiempo real en Cloud Firestore (
            <code className="text-emerald-300">/campeonatos</code>) del cronograma con fecha y hora de inicio/fin por fase, línea de tiempo cronológica, sede y áreas de combate.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <button
            type="button"
            onClick={handleSincronizarFirestore}
            disabled={sincronizando}
            className="flex-1 lg:flex-initial flex items-center justify-center space-x-2 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow disabled:opacity-60"
          >
            {sincronizando ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <CloudUpload className="w-4 h-4" />
            )}
            <span>{sincronizando ? 'Guardando en Firestore...' : 'Guardar en Firestore'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMostrarNuevo((prev) => {
                if (!prev) reiniciarFechasNuevo();
                return !prev;
              });
              setMensaje(null);
            }}
            className="flex-1 lg:flex-initial flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{mostrarNuevo ? 'Cancelar Nuevo' : 'Nuevo Campeonato'}</span>
          </button>
        </div>
      </div>

      {!firebaseAuthActivo && (
        <div className="p-4 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 border bg-amber-950/70 border-amber-700/70 text-amber-200">
          <div className="flex items-start space-x-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold text-amber-100 block">
                Sin sesión activa de Firebase Authentication (Modo Acceso Rápido)
              </strong>
              <span className="leading-relaxed">
                Los campeonatos que crees o edites ahora se guardarán solo en memoria local y{' '}
                <strong>no</strong> en Cloud Firestore. Para guardar en línea en Firestore, ingresa
                por <strong>Ingreso Oficial</strong> con tu cuenta Administrador (
                <code className="text-amber-300">hibraym.udabol@gmail.com</code>).
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => cerrarSesion()}
            className="flex items-center justify-center space-x-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs transition flex-shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Ir a Ingreso Oficial</span>
          </button>
        </div>
      )}

      {errorSyncCampeonatos && (
        <div className="p-4 rounded-xl text-xs flex items-start space-x-2.5 border bg-red-950/80 border-red-700/60 text-red-200">
          <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold block">Error de sincronización con Cloud Firestore</strong>
            <span className="font-mono text-[11px]">{errorSyncCampeonatos}</span>
          </div>
        </div>
      )}

      {mensaje && (
        <div
          className={`p-4 rounded-xl text-xs flex items-start space-x-2.5 border ${
            mensaje.tipo === 'ok'
              ? 'bg-emerald-950/80 border-emerald-700/60 text-emerald-200'
              : mensaje.tipo === 'aviso'
                ? 'bg-amber-950/80 border-amber-700/60 text-amber-200'
                : 'bg-red-950/80 border-red-700/60 text-red-200'
          }`}
        >
          {mensaje.tipo === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          ) : mensaje.tipo === 'aviso' ? (
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          )}
          <span className="font-medium leading-relaxed">{mensaje.texto}</span>
        </div>
      )}

      {mostrarNuevo && (
        <form
          onSubmit={handleCrearNuevo}
          className="bg-slate-900 border border-blue-700/50 rounded-2xl p-5 shadow-xl space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <PlusCircle className="w-4 h-4 text-blue-400" />
              <span>Registrar Nuevo Campeonato Departamental</span>
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-sky-950/80 text-sky-300 border border-sky-700/60">
              Estado inicial: INSCRIPCIONES ABIERTAS
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="md:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1">
                Nombre del Campeonato:
              </label>
              <input
                type="text"
                required
                value={nuevoNombre}
                onChange={(e) => setNuevoNombre(e.target.value)}
                placeholder="Ej. Campeonato Departamental Clausura La Paz 2026"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Sede / Coliseo:</label>
              <input
                type="text"
                required
                value={nuevoLugar}
                onChange={(e) => setNuevoLugar(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Número de Tatamis:</label>
              <input
                type="number"
                min={1}
                max={8}
                required
                value={nuevoTatamis}
                onChange={(e) => setNuevoTatamis(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Intentos de Pesaje:
              </label>
              <input
                type="number"
                min={1}
                max={10}
                required
                value={nuevoIntentosPesajeMax}
                onChange={(e) => setNuevoIntentosPesajeMax(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <EditorCronogramaFases
            titulo="Cronograma de Fechas y Horarios por Fase (Nuevo Campeonato)"
            colorTitulo="text-blue-300"
            nombreCampeonato={nuevoNombre}
            lugarCampeonato={nuevoLugar}
            cronograma={nuevoCronograma}
            ordenVisual={ordenVisualNuevo}
            linkCongresilloKyorugui={nuevoLinkCongresilloKyorugui}
            linkCongresilloPoomsae={nuevoLinkCongresilloPoomsae}
            onChangeLinkKyorugui={setNuevoLinkCongresilloKyorugui}
            onChangeLinkPoomsae={setNuevoLinkCongresilloPoomsae}
            onChangeFase={(clave, nuevoRango) =>
              setNuevoCronograma((prev) => ({ ...prev, [clave]: nuevoRango }))
            }
            onOrdenarPorCronologia={() =>
              setOrdenVisualNuevo(
                ordenarFasesCronologicamente(nuevoCronograma).map((f) => f.clave)
              )
            }
            maxYear={maxYear}
            colsDesktop={3}
          />

          <CronogramaTimeline
            compact
            titulo="Vista Previa de la Línea de Tiempo (Orden Cronológico)"
            subtitulo="Las etapas se ordenan automáticamente al asignar cada fecha y hora. Todo nuevo campeonato inicia en INSCRIPCIONES ABIERTAS."
            estado="INSCRIPCIONES_ABIERTAS"
            fechas={{
              ...sincronizarCamposPlanosDesdeCronograma(nuevoCronograma),
              linkCongresilloKyorugui: normalizarUrlReunion(nuevoLinkCongresilloKyorugui),
              linkCongresilloPoomsae: normalizarUrlReunion(nuevoLinkCongresilloPoomsae),
              cronogramaFases: nuevoCronograma,
            }}
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={guardando}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition shadow disabled:opacity-60"
            >
              {guardando ? 'Guardando en Firestore...' : 'Crear y Activar Campeonato'}
            </button>
          </div>
        </form>
      )}

      {/* Línea de tiempo en vivo del campeonato activo */}
      <CronogramaTimeline
        titulo={`Línea de Tiempo del Cronograma • ${nombre || campeonato.nombre}`}
        subtitulo="Ordenada automáticamente según cronología (fecha y hora de inicio/fin). Se actualiza en línea en Cloud Firestore al guardar o seleccionar una etapa."
        estado={estado}
        sincronizadoFirestore={
          campeonatosSincronizadosFirestore && cantidadCampeonatosEnFirestore > 0
        }
        actualizadoEn={campeonato.actualizadoEn}
        onSelectEstado={handleSeleccionarEstadoEnLinea}
        fechas={{
          ...sincronizarCamposPlanosDesdeCronograma(cronogramaEdicion),
          linkCongresilloKyorugui: normalizarUrlReunion(linkCongresilloKyorugui),
          linkCongresilloPoomsae: normalizarUrlReunion(linkCongresilloPoomsae),
          cronogramaFases: cronogramaEdicion,
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Edición del Campeonato Activo */}
        <form
          onSubmit={handleGuardarCambios}
          className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4 text-xs"
        >
          <div className="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <h3 className="text-base font-bold text-white">
                Configuración del Campeonato Activo
              </h3>
              {hayCambiosSinGuardar && (
                <span className="text-[10px] font-bold bg-amber-950/90 text-amber-300 border border-amber-600/60 px-2 py-0.5 rounded-full animate-pulse">
                  Cambios sin guardar
                </span>
              )}
            </div>
            <span className="text-[10px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-full">
              {campeonato.id}
            </span>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Nombre Oficial:</label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Lugar / Sede Oficial:
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                required
                value={lugar}
                onChange={(e) => setLugar(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2.5 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Cronograma completo de fechas y horas de inicio/fin por fase */}
          <EditorCronogramaFases
            titulo="Cronograma de Fechas y Horarios del Campeonato"
            colorTitulo="text-amber-300"
            nombreCampeonato={nombre}
            lugarCampeonato={lugar}
            cronograma={cronogramaEdicion}
            ordenVisual={ordenVisualEdicion}
            linkCongresilloKyorugui={linkCongresilloKyorugui}
            linkCongresilloPoomsae={linkCongresilloPoomsae}
            onChangeLinkKyorugui={setLinkCongresilloKyorugui}
            onChangeLinkPoomsae={setLinkCongresilloPoomsae}
            onChangeFase={(clave, nuevoRango) =>
              setCronogramaEdicion((prev) => ({ ...prev, [clave]: nuevoRango }))
            }
            onOrdenarPorCronologia={() =>
              setOrdenVisualEdicion(
                ordenarFasesCronologicamente(cronogramaEdicion).map((f) => f.clave)
              )
            }
            maxYear={maxYear}
            colsDesktop={2}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Estado del Campeonato:
              </label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value as EstadoCampeonato)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-semibold focus:outline-none focus:border-blue-500"
              >
                <option value="INSCRIPCIONES_ABIERTAS">INSCRIPCIONES ABIERTAS</option>
                <option value="CONGRESILLO">CONGRESILLO KYORUGUI</option>
                <option value="CONGRESILLO_POOMSAE">CONGRESILLO DE POOMSAE</option>
                <option value="PESAJE">PESAJE OFICIAL</option>
                <option value="EN_CURSO">EVENTO EN CURSO</option>
                <option value="FINALIZADO">FINALIZADO</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Áreas / Tatamis en Paralelo:
              </label>
              <div className="relative">
                <Layers className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="number"
                  min={1}
                  max={8}
                  required
                  value={numeroTatamis}
                  onChange={(e) => setNumeroTatamis(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Intentos Máx. de Pesaje:
              </label>
              <div className="relative">
                <Scale className="w-4 h-4 absolute left-3 top-2.5 text-amber-400" />
                <input
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={intentosPesajeMax}
                  onChange={(e) => setIntentosPesajeMax(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                />
              </div>
              <span className="text-[10px] text-slate-400 block mt-1">
                Oportunidades por atleta en báscula oficial (1 a 10).
              </span>
            </div>
          </div>

          {mensaje && (
            <div
              className={`p-3 rounded-xl text-xs flex items-start space-x-2 border ${
                mensaje.tipo === 'ok'
                  ? 'bg-emerald-950/80 border-emerald-700/60 text-emerald-200'
                  : mensaje.tipo === 'aviso'
                    ? 'bg-amber-950/80 border-amber-700/60 text-amber-200'
                    : 'bg-red-950/80 border-red-700/60 text-red-200'
              }`}
            >
              {mensaje.tipo === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              ) : mensaje.tipo === 'aviso' ? (
                <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              )}
              <span className="font-medium leading-relaxed">{mensaje.texto}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={guardando}
            className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl transition shadow flex items-center justify-center space-x-2 disabled:opacity-60"
          >
            {guardando ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>
              {guardando
                ? 'Actualizando en Cloud Firestore...'
                : 'Guardar Configuración y Línea de Tiempo en Firestore'}
            </span>
          </button>
        </form>

        {/* Listado de Campeonatos */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-blue-400" />
              <span>Campeonatos Registrados ({campeonatos.length})</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Selecciona un evento para establecerlo como campeonato activo en todo el sistema.
            </p>
          </div>

          <div className="space-y-3">
            {campeonatos.map((camp) => {
              const activo = camp.id === campeonato.id;
              const fasesOrdenadasCamp = ordenarFasesCronologicamente(
                obtenerCronogramaDesdeCampeonato(camp)
              );

              return (
                <div
                  key={camp.id}
                  onClick={() => handleSeleccionarCampeonato(camp)}
                  className={`p-4 rounded-xl border cursor-pointer transition space-y-2 ${
                    activo
                      ? 'bg-blue-950/50 border-blue-500 ring-1 ring-blue-500/40'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <strong className="text-xs font-black text-white">{camp.nombre}</strong>
                    {activo && (
                      <span className="text-[10px] bg-blue-600 text-white px-2 py-0.5 rounded-full font-bold flex-shrink-0">
                        Activo
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">{camp.lugar}</p>

                  <div className="space-y-1 pt-1 text-[10px] bg-slate-900/70 border border-slate-800/80 rounded-lg p-2.5">
                    {fasesOrdenadasCamp.map((fase, idx) => {
                      const linkFase =
                        fase.clave === 'congresilloKyorugui'
                          ? camp.linkCongresilloKyorugui
                          : fase.clave === 'congresilloPoomsae'
                            ? camp.linkCongresilloPoomsae
                            : '';
                      const plat = detectarPlataformaReunion(linkFase);

                      return (
                        <div
                          key={fase.clave}
                          className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/60 last:border-b-0 pb-1 last:pb-0"
                        >
                          <span className="text-slate-400 truncate flex items-center gap-1.5">
                            <span className="font-mono text-slate-500">#{idx + 1}</span>
                            <span
                              className={
                                fase.clave === 'congresilloPoomsae'
                                  ? 'text-fuchsia-300 font-semibold'
                                  : fase.clave === 'congresilloKyorugui'
                                    ? 'text-indigo-300 font-semibold'
                                    : fase.clave === 'evento'
                                      ? 'text-emerald-300 font-semibold'
                                      : 'text-slate-300'
                              }
                            >
                              {fase.titulo}:
                            </span>
                            {linkFase && (
                              <a
                                href={normalizarUrlReunion(linkFase)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className={`inline-flex items-center space-x-1 px-1.5 py-0.5 rounded border text-[9px] font-bold transition ${
                                  plat === 'MEET'
                                    ? 'bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border-emerald-700/60'
                                    : plat === 'ZOOM'
                                      ? 'bg-sky-950/80 hover:bg-sky-900 text-sky-300 border-sky-700/60'
                                      : 'bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 border-indigo-700/60'
                                }`}
                                title={`Unirse a ${fase.titulo} (${etiquetaPlataformaReunion(plat)})`}
                              >
                                <Video className="w-2.5 h-2.5" />
                                <span>Link de reunión</span>
                              </a>
                            )}
                          </span>
                          <span className="text-slate-200 font-mono flex-shrink-0">
                            {formatearRangoFaseResumen(fase.rango)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] font-mono text-slate-300">
                    <div className="flex items-center gap-3">
                      <span>🥋 {camp.numeroTatamis} Tatamis</span>
                      <span className="text-amber-300">
                        ⚖️ {camp.intentosPesajeMax ?? 2} Int. Pesaje
                      </span>
                    </div>
                    <span className="text-amber-400 font-bold text-[10px]">
                      {ETIQUETA_ESTADO_CAMPEONATO_COMPLETA[camp.estado] || camp.estado}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Aviso flotante (Toast) visible en cualquier posición de scroll al grabar o actualizar */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-[100] max-w-md w-[calc(100vw-2.5rem)] rounded-2xl border p-4 shadow-2xl shadow-black/70 backdrop-blur-md flex items-start space-x-3 transition-all ${
            toast.tipo === 'ok'
              ? 'bg-emerald-950/95 border-emerald-500/70 text-emerald-100'
              : toast.tipo === 'aviso'
                ? 'bg-amber-950/95 border-amber-500/70 text-amber-100'
                : 'bg-red-950/95 border-red-500/70 text-red-100'
          }`}
        >
          {toast.tipo === 'ok' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
          ) : toast.tipo === 'aviso' ? (
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0 text-xs">
            <strong className="font-black text-white block text-sm">{toast.titulo}</strong>
            <p className="mt-0.5 leading-relaxed opacity-95">{toast.texto}</p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Cerrar aviso"
            className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
