'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { Campeonato } from '@/types';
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
} from 'lucide-react';

function hoyLocalIso(): string {
  const now = new Date();
  const y = String(now.getFullYear()).padStart(4, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatearFechaEs(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '--';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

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
  const [fecha, setFecha] = useState(campeonato.fecha || hoyLocalIso());
  const [fechaFinEvento, setFechaFinEvento] = useState(
    campeonato.fechaFinEvento || campeonato.fecha || hoyLocalIso()
  );
  const [lugar, setLugar] = useState(campeonato.lugar);
  const [estado, setEstado] = useState<Campeonato['estado']>(campeonato.estado);
  const [fechaConvocatoria, setFechaConvocatoria] = useState(
    campeonato.fechaConvocatoria || hoyLocalIso()
  );
  const [fechaInicio, setFechaInicio] = useState(
    campeonato.fechaInicioInscripcion || hoyLocalIso()
  );
  const [fechaFin, setFechaFin] = useState(campeonato.fechaFinInscripcion || hoyLocalIso());
  const [fechaCongresillo, setFechaCongresillo] = useState(
    campeonato.fechaCongresillo || hoyLocalIso()
  );
  const [fechaPesaje, setFechaPesaje] = useState(campeonato.fechaPesaje || hoyLocalIso());
  const [numeroTatamis, setNumeroTatamis] = useState(campeonato.numeroTatamis);
  const [intentosPesajeMax, setIntentosPesajeMax] = useState(campeonato.intentosPesajeMax ?? 2);

  // Formulario nuevo campeonato (todas las fechas inician en la fecha actual)
  const [mostrarNuevo, setMostrarNuevo] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevaFechaConvocatoria, setNuevaFechaConvocatoria] = useState(() => hoyLocalIso());
  const [nuevoFechaInicio, setNuevoFechaInicio] = useState(() => hoyLocalIso());
  const [nuevoFechaFin, setNuevoFechaFin] = useState(() => hoyLocalIso());
  const [nuevaFechaCongresillo, setNuevaFechaCongresillo] = useState(() => hoyLocalIso());
  const [nuevaFechaPesaje, setNuevaFechaPesaje] = useState(() => hoyLocalIso());
  const [nuevaFecha, setNuevaFecha] = useState(() => hoyLocalIso());
  const [nuevaFechaFinEvento, setNuevaFechaFinEvento] = useState(() => hoyLocalIso());
  const [nuevoLugar, setNuevoLugar] = useState('Coliseo Cerrado "Julio Borelli Viterito"');
  const [nuevoTatamis, setNuevoTatamis] = useState(3);
  const [nuevoIntentosPesajeMax, setNuevoIntentosPesajeMax] = useState(2);

  const [guardando, setGuardando] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'aviso' | 'error'; texto: string } | null>(null);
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
    const hoy = hoyLocalIso();
    setNuevaFechaConvocatoria(hoy);
    setNuevoFechaInicio(hoy);
    setNuevoFechaFin(hoy);
    setNuevaFechaCongresillo(hoy);
    setNuevaFechaPesaje(hoy);
    setNuevaFecha(hoy);
    setNuevaFechaFinEvento(hoy);
  };

  useEffect(() => {
    const syncKey = `${campeonato.id}|${campeonato.actualizadoEn || ''}|${campeonato.estado}|${campeonato.fecha}|${campeonato.fechaConvocatoria || ''}|${campeonato.fechaInicioInscripcion}|${campeonato.fechaFinInscripcion}|${campeonato.fechaCongresillo || ''}|${campeonato.fechaPesaje || ''}|${campeonato.fechaFinEvento || ''}`;
    if (ultimoSyncKeyRef.current === syncKey) return;
    ultimoSyncKeyRef.current = syncKey;

    const hoy = hoyLocalIso();
    setNombre(campeonato.nombre);
    setFecha(campeonato.fecha || hoy);
    setFechaFinEvento(campeonato.fechaFinEvento || campeonato.fecha || hoy);
    setLugar(campeonato.lugar);
    setEstado(campeonato.estado);
    setFechaConvocatoria(campeonato.fechaConvocatoria || hoy);
    setFechaInicio(campeonato.fechaInicioInscripcion || hoy);
    setFechaFin(campeonato.fechaFinInscripcion || hoy);
    setFechaCongresillo(campeonato.fechaCongresillo || hoy);
    setFechaPesaje(campeonato.fechaPesaje || hoy);
    setNumeroTatamis(campeonato.numeroTatamis);
    setIntentosPesajeMax(campeonato.intentosPesajeMax ?? 2);
  }, [campeonato]);

  const hayCambiosSinGuardar =
    nombre.trim() !== campeonato.nombre.trim() ||
    lugar.trim() !== campeonato.lugar.trim() ||
    estado !== campeonato.estado ||
    fecha !== (campeonato.fecha || '') ||
    fechaFinEvento !== (campeonato.fechaFinEvento || campeonato.fecha || '') ||
    fechaConvocatoria !== (campeonato.fechaConvocatoria || campeonato.fecha || '') ||
    fechaInicio !== (campeonato.fechaInicioInscripcion || '') ||
    fechaFin !== (campeonato.fechaFinInscripcion || '') ||
    fechaCongresillo !== (campeonato.fechaCongresillo || campeonato.fechaFinInscripcion || '') ||
    fechaPesaje !== (campeonato.fechaPesaje || campeonato.fecha || '') ||
    Number(numeroTatamis) !== Number(campeonato.numeroTatamis) ||
    Number(intentosPesajeMax) !== Number(campeonato.intentosPesajeMax ?? 2);

  const validarYGuardarEdicion = async (
    estadoOverride?: Campeonato['estado']
  ): Promise<boolean> => {
    if (fechaInicio && fechaFin && fechaFin < fechaInicio) {
      notificar(
        'error',
        'Error en fechas de inscripción',
        'La fecha de fin de inscripciones no puede ser anterior al inicio de inscripciones.'
      );
      return false;
    }
    if (fecha && fechaFinEvento && fechaFinEvento < fecha) {
      notificar(
        'error',
        'Error en fechas del evento',
        'La fecha fin del evento no puede ser anterior a la fecha inicial del evento.'
      );
      return false;
    }
    const intentosNormalizados = Math.round(Number(intentosPesajeMax));
    if (!Number.isFinite(intentosNormalizados) || intentosNormalizados < 1 || intentosNormalizados > 10) {
      notificar(
        'error',
        'Intentos de pesaje inválidos',
        'El número máximo de intentos de pesaje debe estar entre 1 y 10.'
      );
      return false;
    }

    const estadoFinal = estadoOverride ?? estado;
    setGuardando(true);
    try {
      const res = await actualizarCampeonato({
        nombre: nombre.trim() || campeonato.nombre,
        fecha,
        fechaFinEvento: fechaFinEvento || fecha,
        lugar: lugar.trim() || campeonato.lugar,
        estado: estadoFinal,
        fechaConvocatoria,
        fechaInicioInscripcion: fechaInicio,
        fechaFinInscripcion: fechaFin,
        fechaCongresillo,
        fechaPesaje,
        numeroTatamis: Number(numeroTatamis),
        intentosPesajeMax: intentosNormalizados,
      });
      const tipo = !res.exito ? 'error' : res.guardadoEnFirestore === false ? 'aviso' : 'ok';
      const titulo = !res.exito
        ? 'No se pudo actualizar'
        : res.guardadoEnFirestore === false
        ? 'Guardado solo localmente'
        : estadoOverride
        ? 'Línea de tiempo actualizada en Firestore'
        : 'Campeonato y fechas actualizados';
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

  const handleSeleccionarEstadoEnLinea = async (nuevoEstado: Campeonato['estado']) => {
    setEstado(nuevoEstado);
    await validarYGuardarEdicion(nuevoEstado);
  };

  const handleSincronizarFirestore = async () => {
    setMensaje(null);
    setSincronizando(true);
    try {
      // Si hay cambios editados en el formulario activo, guardarlos directamente en Firestore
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
    if (nuevoFechaInicio && nuevoFechaFin && nuevoFechaFin < nuevoFechaInicio) {
      notificar(
        'error',
        'Error en fechas de inscripción',
        'La fecha de fin de inscripciones no puede ser anterior al inicio de inscripciones.'
      );
      return;
    }
    if (nuevaFecha && nuevaFechaFinEvento && nuevaFechaFinEvento < nuevaFecha) {
      notificar(
        'error',
        'Error en fechas del evento',
        'La fecha fin del evento no puede ser anterior a la fecha inicial del evento.'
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
    setGuardando(true);
    try {
      const res = await agregarCampeonato({
        nombre: nuevoNombre.trim(),
        fecha: nuevaFecha,
        fechaFinEvento: nuevaFechaFinEvento || nuevaFecha,
        lugar: nuevoLugar.trim(),
        estado: 'CONVOCATORIA',
        fechaConvocatoria: nuevaFechaConvocatoria,
        fechaInicioInscripcion: nuevoFechaInicio,
        fechaFinInscripcion: nuevoFechaFin,
        fechaCongresillo: nuevaFechaCongresillo,
        fechaPesaje: nuevaFechaPesaje,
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
              Módulo de Gestión • Submódulo Campeonato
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
            Almacenamiento en tiempo real en Cloud Firestore (<code className="text-emerald-300">/campeonatos</code>) del cronograma, línea de tiempo, sede y áreas de combate.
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
            <span>
              {sincronizando ? 'Guardando en Firestore...' : 'Guardar en Firestore'}
            </span>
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
                Los campeonatos que crees o edites ahora se guardarán solo en memoria local y <strong>no</strong> en Cloud Firestore. Para guardar en línea en Firestore, ingresa por <strong>Ingreso Oficial</strong> con tu cuenta Administrador (<code className="text-amber-300">hibraym.udabol@gmail.com</code>).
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
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-950/80 text-amber-300 border border-amber-700/60">
              Estado inicial: CONVOCATORIA
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="md:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1">Nombre del Campeonato:</label>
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
              <label className="block text-slate-300 font-semibold mb-1">Intentos de Pesaje:</label>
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

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-blue-300">
              <Calendar className="w-3.5 h-3.5 text-blue-400" />
              <span>Cronograma de Fechas</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Fecha de Convocatoria:
                </label>
                <DatePickerCalendar
                  required
                  value={nuevaFechaConvocatoria}
                  onChange={setNuevaFechaConvocatoria}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Fecha de Convocatoria"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Inicio de Inscripciones:
                </label>
                <DatePickerCalendar
                  required
                  value={nuevoFechaInicio}
                  onChange={(val) => {
                    setNuevoFechaInicio(val);
                    if (nuevoFechaFin && val > nuevoFechaFin) {
                      setNuevoFechaFin(val);
                    }
                  }}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Inicio de Inscripciones"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Fin de Inscripciones:
                </label>
                <DatePickerCalendar
                  required
                  value={nuevoFechaFin}
                  onChange={setNuevoFechaFin}
                  minDate={nuevoFechaInicio || undefined}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Fin de Inscripciones"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Fecha de Congresillo:
                </label>
                <DatePickerCalendar
                  required
                  value={nuevaFechaCongresillo}
                  onChange={setNuevaFechaCongresillo}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Fecha de Congresillo"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Fecha de Pesaje:
                </label>
                <DatePickerCalendar
                  required
                  value={nuevaFechaPesaje}
                  onChange={setNuevaFechaPesaje}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Fecha de Pesaje"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Fecha Inicial del Evento:
                </label>
                <DatePickerCalendar
                  required
                  value={nuevaFecha}
                  onChange={(val) => {
                    setNuevaFecha(val);
                    if (nuevaFechaFinEvento && val > nuevaFechaFinEvento) {
                      setNuevaFechaFinEvento(val);
                    }
                  }}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Fecha Inicial del Evento"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Fecha Fin del Evento:
                </label>
                <DatePickerCalendar
                  required
                  value={nuevaFechaFinEvento}
                  onChange={setNuevaFechaFinEvento}
                  minDate={nuevaFecha || undefined}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Fecha Fin del Evento"
                />
              </div>
            </div>
          </div>

          <CronogramaTimeline
            compact
            titulo="Vista Previa del Cronograma (Nuevo Campeonato)"
            subtitulo="Las etapas se actualizan al asignar cada fecha. Todo nuevo campeonato inicia en CONVOCATORIA."
            estado="CONVOCATORIA"
            fechas={{
              fechaConvocatoria: nuevaFechaConvocatoria,
              fechaInicioInscripcion: nuevoFechaInicio,
              fechaFinInscripcion: nuevoFechaFin,
              fechaCongresillo: nuevaFechaCongresillo,
              fechaPesaje: nuevaFechaPesaje,
              fecha: nuevaFecha,
              fechaFinEvento: nuevaFechaFinEvento,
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
        subtitulo="Se actualiza en línea en Cloud Firestore al guardar fechas o hacer clic en una etapa."
        estado={estado}
        sincronizadoFirestore={campeonatosSincronizadosFirestore && cantidadCampeonatosEnFirestore > 0}
        actualizadoEn={campeonato.actualizadoEn}
        onSelectEstado={handleSeleccionarEstadoEnLinea}
        fechas={{
          fechaConvocatoria,
          fechaInicioInscripcion: fechaInicio,
          fechaFinInscripcion: fechaFin,
          fechaCongresillo,
          fechaPesaje,
          fecha,
          fechaFinEvento,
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
              <h3 className="text-base font-bold text-white">Configuración del Campeonato Activo</h3>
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
            <label className="block text-slate-300 font-semibold mb-1">Lugar / Sede Oficial:</label>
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

          {/* Cronograma completo de fechas del campeonato */}
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-3">
            <div className="flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>Cronograma de Fechas del Campeonato</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-slate-300 font-semibold mb-1">
                  Fecha de Convocatoria:
                </label>
                <DatePickerCalendar
                  required
                  value={fechaConvocatoria}
                  onChange={setFechaConvocatoria}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Fecha de Convocatoria"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Inicio de Inscripciones:
                </label>
                <DatePickerCalendar
                  required
                  value={fechaInicio}
                  onChange={(val) => {
                    setFechaInicio(val);
                    if (fechaFin && val > fechaFin) {
                      setFechaFin(val);
                    }
                  }}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Inicio de Inscripciones"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Fin de Inscripciones:
                </label>
                <DatePickerCalendar
                  required
                  value={fechaFin}
                  onChange={setFechaFin}
                  minDate={fechaInicio || undefined}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Fin de Inscripciones"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Fecha de Congresillo:
                </label>
                <DatePickerCalendar
                  required
                  value={fechaCongresillo}
                  onChange={setFechaCongresillo}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Fecha de Congresillo"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Fecha de Pesaje:
                </label>
                <DatePickerCalendar
                  required
                  value={fechaPesaje}
                  onChange={setFechaPesaje}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Fecha de Pesaje"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Fecha Inicial del Evento:
                </label>
                <DatePickerCalendar
                  required
                  value={fecha}
                  onChange={(val) => {
                    setFecha(val);
                    if (fechaFinEvento && val > fechaFinEvento) {
                      setFechaFinEvento(val);
                    }
                  }}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Fecha Inicial del Evento"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Fecha Fin del Evento:
                </label>
                <DatePickerCalendar
                  required
                  value={fechaFinEvento}
                  onChange={setFechaFinEvento}
                  minDate={fecha || undefined}
                  minYear={2020}
                  maxYear={maxYear}
                  ariaLabel="Fecha Fin del Evento"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Estado del Campeonato:</label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value as Campeonato['estado'])}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-semibold focus:outline-none focus:border-blue-500"
              >
                <option value="CONVOCATORIA">CONVOCATORIA</option>
                <option value="INSCRIPCIONES_ABIERTAS">INSCRIPCIONES ABIERTAS</option>
                <option value="CONGRESILLO">CONGRESILLO TÉCNICO</option>
                <option value="PESAJE">PESAJE OFICIAL</option>
                <option value="EN_CURSO">EN CURSO</option>
                <option value="FINALIZADO">FINALIZADO</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Áreas / Tatamis en Paralelo:</label>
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
            {guardando ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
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

                  <div className="grid grid-cols-2 gap-1.5 pt-1 text-[10px] bg-slate-900/70 border border-slate-800/80 rounded-lg p-2">
                    <div className="col-span-2">
                      <span className="text-slate-500">Convocatoria: </span>
                      <span className="text-amber-300 font-mono font-semibold">
                        {formatearFechaEs(camp.fechaConvocatoria)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Inscripciones:</span>
                      <span className="text-slate-200 font-mono">
                        {formatearFechaEs(camp.fechaInicioInscripcion)} →{' '}
                        {formatearFechaEs(camp.fechaFinInscripcion)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Evento:</span>
                      <span className="text-emerald-300 font-mono font-semibold">
                        {formatearFechaEs(camp.fecha)}
                        {camp.fechaFinEvento && camp.fechaFinEvento !== camp.fecha
                          ? ` → ${formatearFechaEs(camp.fechaFinEvento)}`
                          : ''}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Congresillo:</span>
                      <span className="text-slate-200 font-mono">
                        {formatearFechaEs(camp.fechaCongresillo)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Pesaje:</span>
                      <span className="text-slate-200 font-mono">
                        {formatearFechaEs(camp.fechaPesaje)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] font-mono text-slate-300">
                    <div className="flex items-center gap-3">
                      <span>🥋 {camp.numeroTatamis} Tatamis</span>
                      <span className="text-amber-300">⚖️ {camp.intentosPesajeMax ?? 2} Int. Pesaje</span>
                    </div>
                    <span className="text-amber-400 font-bold">{camp.estado}</span>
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
