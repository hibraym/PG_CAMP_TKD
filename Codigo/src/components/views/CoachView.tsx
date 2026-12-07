'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import {
  UserPlus,
  Users,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Lock,
  Unlock,
  Layers,
  ChevronDown,
  ChevronRight,
  Pencil,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  calcularEdadAlEvento,
  clasificarCompetidor,
  GRADOS_CINTURON_POR_CATEGORIA,
} from '@/core/rules/classificationEngine';
import { ExcelImportPanel } from '@/components/views/ExcelImportPanel';
import { EditarInscripcionModal } from '@/components/views/EditarInscripcionModal';
import DatePickerCalendar from '@/components/ui/DatePickerCalendar';
import CronogramaTimeline from '@/components/ui/CronogramaTimeline';
import {
  evaluarHabilitacionInscripciones,
  evaluarPermisoEdicionCongresillo,
} from '@/lib/inscripcionValidation';
import {
  agruparAtletasPorCategoria,
  BADGE_GRADO_ESTILO,
} from '@/lib/agruparPorCategoria';
import { Modalidad } from '@/types';

export const CoachView: React.FC = () => {
  const {
    clubes,
    competidores,
    inscripciones,
    campeonato,
    campeonatosSincronizadosFirestore,
    cantidadCampeonatosEnFirestore,
    atletasSincronizadosFirestore,
    errorSyncAtletas,
    usuarioActual,
    agregarCompetidorEInscribir,
    agregarCompetidoresMasivo,
    editarInscripcionAtleta,
    eliminarInscripcionAtleta,
    eliminarInscripcionesMasivo,
  } = useChampionship();

  const esInstructor = usuarioActual.rol === 'INSTRUCTOR';
  const clubAsignadoId =
    esInstructor && usuarioActual.clubId ? usuarioActual.clubId : clubes[0]?.id || '';
  const [clubSeleccionadoId, setClubSeleccionadoId] = useState<string>(clubAsignadoId);

  // Asegurar que si es instructor esté siempre fijo a su club
  const clubEfectivoId = esInstructor
    ? clubAsignadoId
    : clubSeleccionadoId || clubes[0]?.id || '';

  // Formulario de nuevo competidor con nombres/apellidos separados y fecha de nacimiento
  const [primerNombre, setPrimerNombre] = useState('');
  const [segundoNombre, setSegundoNombre] = useState('');
  const [apellidoPaterno, setApellidoPaterno] = useState('');
  const [apellidoMaterno, setApellidoMaterno] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('2013-05-15');
  const [ci, setCi] = useState('');
  const [email, setEmail] = useState('');
  const [genero, setGenero] = useState<'MASCULINO' | 'FEMENINO'>('MASCULINO');
  const [gradoCinturon, setGradoCinturon] = useState('Rojo');
  const [pesoKg, setPesoKg] = useState<number>(51.5);
  const [incluyeKyorugui, setIncluyeKyorugui] = useState<boolean>(true);
  const [incluyePoomsae, setIncluyePoomsae] = useState<boolean>(false);

  const [mensajeResultado, setMensajeResultado] = useState<{
    tipo: 'ok' | 'error';
    texto: string;
  } | null>(null);
  const [mensajeEdicion, setMensajeEdicion] = useState<{
    tipo: 'ok' | 'error';
    texto: string;
  } | null>(null);
  const [inscripcionEditandoId, setInscripcionEditandoId] = useState<string | null>(null);

  const modalidadesSeleccionadas: Modalidad[] = useMemo(() => {
    const lista: Modalidad[] = [];
    if (incluyeKyorugui) lista.push('KYORUGUI');
    if (incluyePoomsae) lista.push('POOMSAE');
    return lista;
  }, [incluyeKyorugui, incluyePoomsae]);

  const pesoNumericoValido = Number.isFinite(pesoKg) && pesoKg > 0 ? pesoKg : 0;

  // Clasificación y cálculo de edad en tiempo real desde la fecha de nacimiento (Kyorugui, Poomsae o ambas)
  const clasificacionKyorugui = incluyeKyorugui
    ? clasificarCompetidor({
        fechaNacimiento,
        pesoKg: pesoNumericoValido,
        gradoCinturon,
        genero,
        modalidad: 'KYORUGUI',
        fechaEvento: campeonato.fecha,
      })
    : null;

  const clasificacionPoomsae = incluyePoomsae
    ? clasificarCompetidor({
        fechaNacimiento,
        pesoKg: pesoNumericoValido,
        gradoCinturon,
        genero,
        modalidad: 'POOMSAE',
        fechaEvento: campeonato.fecha,
      })
    : null;

  const clasificacionPrevia = clasificacionKyorugui || clasificacionPoomsae;
  const edadCalculadaPrevia = fechaNacimiento
    ? calcularEdadAlEvento(fechaNacimiento, campeonato.fecha)
    : 0;

  // Validación en tiempo real: solo habilitado dentro del rango de inscripción y antes de Congresillo
  const estadoInscripcion = useMemo(
    () => evaluarHabilitacionInscripciones(campeonato),
    [campeonato]
  );
  const inscripcionHabilitada = estadoInscripcion.habilitado;

  // Regla de Congresillo: únicamente el Administrador puede adicionar, editar, eliminar o cargar Excel durante la fase de Congresillo
  const permisoEdicionCongresillo = useMemo(
    () => evaluarPermisoEdicionCongresillo(campeonato, usuarioActual.rol),
    [campeonato, usuarioActual.rol]
  );

  // El Administrador en Congresillo puede adicionar atletas individualmente y subir plantilla Excel por club
  const puedeRegistrarOImportar = inscripcionHabilitada || permisoEdicionCongresillo.puedeEditar;

  const inscripcionEnEdicion = useMemo(
    () =>
      inscripcionEditandoId
        ? inscripciones.find((i) => i.id === inscripcionEditandoId) || null
        : null,
    [inscripcionEditandoId, inscripciones]
  );
  const atletaEnEdicion = useMemo(
    () =>
      inscripcionEnEdicion
        ? competidores.find((c) => c.id === inscripcionEnEdicion.competidorId) || null
        : null,
    [inscripcionEnEdicion, competidores]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!puedeRegistrarOImportar) {
      setMensajeResultado({
        tipo: 'error',
        texto: permisoEdicionCongresillo.enCongresillo
          ? `${permisoEdicionCongresillo.titulo}: ${permisoEdicionCongresillo.motivo}`
          : `${estadoInscripcion.titulo}: ${estadoInscripcion.motivo}`,
      });
      return;
    }
    if (!primerNombre.trim() || !apellidoPaterno.trim() || !fechaNacimiento) {
      setMensajeResultado({
        tipo: 'error',
        texto: 'Por favor complete Nombre 1, Apellido Paterno y Fecha de Nacimiento.',
      });
      return;
    }
    if (modalidadesSeleccionadas.length === 0) {
      setMensajeResultado({
        tipo: 'error',
        texto: 'Seleccione al menos una modalidad de competencia (Kyorugui y/o Poomsae).',
      });
      return;
    }
    if (incluyeKyorugui && pesoNumericoValido <= 0) {
      setMensajeResultado({
        tipo: 'error',
        texto: 'Debe ingresar un Peso (Kg) válido para inscribir en modalidad Kyorugui.',
      });
      return;
    }

    const nombreCompleto = [primerNombre.trim(), segundoNombre.trim()]
      .filter(Boolean)
      .join(' ');
    const apellidosCompletos = [apellidoPaterno.trim(), apellidoMaterno.trim()]
      .filter(Boolean)
      .join(' ');

    const res = agregarCompetidorEInscribir({
      nombre: nombreCompleto,
      primerNombre: primerNombre.trim(),
      segundoNombre: segundoNombre.trim() || undefined,
      apellidos: apellidosCompletos,
      apellidoPaterno: apellidoPaterno.trim(),
      apellidoMaterno: apellidoMaterno.trim() || undefined,
      ci: ci.trim() || undefined,
      email: email.trim() || undefined,
      fechaNacimiento,
      edad: clasificacionPrevia?.edadCalculada ?? edadCalculadaPrevia,
      genero,
      gradoCinturon,
      pesoDeclaradoKg: pesoNumericoValido,
      clubId: clubEfectivoId,
      modalidad: modalidadesSeleccionadas[0],
      modalidades: modalidadesSeleccionadas,
    });

    if (res.exito) {
      setMensajeResultado({ tipo: 'ok', texto: res.mensaje });
      setPrimerNombre('');
      setSegundoNombre('');
      setApellidoPaterno('');
      setApellidoMaterno('');
      setCi('');
      setEmail('');
    } else {
      setMensajeResultado({ tipo: 'error', texto: res.mensaje });
    }
  };

  const handleEliminarInscripcion = (inscripcionId: string, nombreCompleto: string) => {
    if (!permisoEdicionCongresillo.puedeEditar) return;
    const confirmado = window.confirm(
      `¿Confirmas eliminar al atleta "${nombreCompleto}" de las inscripciones del campeonato?`
    );
    if (!confirmado) return;
    const res = eliminarInscripcionAtleta(inscripcionId);
    setMensajeEdicion({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
  };

  const competidoresDelClub = useMemo(
    () => competidores.filter((c) => c.clubId === clubEfectivoId),
    [competidores, clubEfectivoId]
  );
  const inscripcionesDelClub = useMemo(
    () =>
      inscripciones.filter(
        (i) => i.clubId === clubEfectivoId && i.campeonatoId === campeonato.id
      ),
    [inscripciones, clubEfectivoId, campeonato.id]
  );
  const clubActual = clubes.find((c) => c.id === clubEfectivoId);

  const [filtroCategoriaNomina, setFiltroCategoriaNomina] = useState<string>('TODAS');
  const [categoriasColapsadas, setCategoriasColapsadas] = useState<Record<string, boolean>>({});
  const [seleccionadosIds, setSeleccionadosIds] = useState<string[]>([]);

  useEffect(() => {
    setSeleccionadosIds([]);
  }, [clubEfectivoId, campeonato.id]);

  const gruposCategoriasClub = useMemo(
    () =>
      agruparAtletasPorCategoria(
        inscripcionesDelClub,
        (insc) => competidores.find((c) => c.id === insc.competidorId),
        campeonato.fecha,
        (insc) => insc
      ),
    [inscripcionesDelClub, competidores, campeonato.fecha]
  );

  const gruposVisibles = useMemo(() => {
    if (filtroCategoriaNomina === 'TODAS') return gruposCategoriasClub;
    return gruposCategoriasClub.filter((g) => g.clave === filtroCategoriaNomina);
  }, [gruposCategoriasClub, filtroCategoriaNomina]);

  const inscripcionesVisiblesIds = useMemo(
    () => gruposVisibles.flatMap((g) => g.items.map(({ item }) => item.id)),
    [gruposVisibles]
  );

  const seleccionadosSet = useMemo(() => new Set(seleccionadosIds), [seleccionadosIds]);

  const seleccionadosVisibles = useMemo(
    () => inscripcionesVisiblesIds.filter((id) => seleccionadosSet.has(id)),
    [inscripcionesVisiblesIds, seleccionadosSet]
  );

  const todosVisiblesMarcados =
    inscripcionesVisiblesIds.length > 0 &&
    seleccionadosVisibles.length === inscripcionesVisiblesIds.length;
  const algunosVisiblesMarcados =
    seleccionadosVisibles.length > 0 && !todosVisiblesMarcados;

  const toggleMarcarInscripcion = (inscripcionId: string) => {
    setSeleccionadosIds((prev) =>
      prev.includes(inscripcionId)
        ? prev.filter((id) => id !== inscripcionId)
        : [...prev, inscripcionId]
    );
  };

  const toggleMarcarGrupo = (idsGrupo: string[]) => {
    const todosMarcadosEnGrupo =
      idsGrupo.length > 0 && idsGrupo.every((id) => seleccionadosSet.has(id));
    setSeleccionadosIds((prev) => {
      if (todosMarcadosEnGrupo) {
        const grupoSet = new Set(idsGrupo);
        return prev.filter((id) => !grupoSet.has(id));
      }
      const combinado = new Set(prev);
      idsGrupo.forEach((id) => combinado.add(id));
      return Array.from(combinado);
    });
  };

  const toggleMarcarTodosVisibles = () => {
    if (todosVisiblesMarcados) {
      const visiblesSet = new Set(inscripcionesVisiblesIds);
      setSeleccionadosIds((prev) => prev.filter((id) => !visiblesSet.has(id)));
    } else {
      const combinado = new Set(seleccionadosIds);
      inscripcionesVisiblesIds.forEach((id) => combinado.add(id));
      setSeleccionadosIds(Array.from(combinado));
    }
  };

  const handleEliminarSeleccionados = () => {
    if (!puedeRegistrarOImportar || seleccionadosVisibles.length === 0) return;
    const total = seleccionadosVisibles.length;
    const confirmado = window.confirm(
      `¿Confirmas borrar ${total === 1 ? 'el atleta marcado' : `los ${total} atletas marcados`} de la nómina?`
    );
    if (!confirmado) return;

    const res = eliminarInscripcionesMasivo(seleccionadosVisibles);
    setMensajeEdicion({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (res.exito) {
      const eliminadosSet = new Set(seleccionadosVisibles);
      setSeleccionadosIds((prev) => prev.filter((id) => !eliminadosSet.has(id)));
    }
  };

  const toggleCategoriaColapsada = (clave: string) => {
    setCategoriasColapsadas((prev) => ({ ...prev, [clave]: !prev[clave] }));
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Banner / Selector de Club */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex flex-wrap items-center gap-2">
            <Users className="w-5 h-5 text-blue-400" />
            <span>Módulo de Entrenadores & Registro de Atletas</span>
            {atletasSincronizadosFirestore && (
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700/70">
                Cloud Firestore Activo
              </span>
            )}
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-950/80 text-amber-300 border border-amber-700/70">
              Campeonato: {campeonato.nombre}
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {esInstructor ? (
              <span className="text-blue-300">
                Sesión de Entrenador vinculada a:{' '}
                <strong className="text-white">{usuarioActual.nombreVisible}</strong> (
                {usuarioActual.correo})
              </span>
            ) : (
              'Vista de Administrador: Selecciona cualquier club para gestionar sus atletas'
            )}
          </p>
          {errorSyncAtletas && (
            <p className="text-[11px] text-rose-300 mt-1 flex items-center space-x-1">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Error Firestore: {errorSyncAtletas}</span>
            </p>
          )}
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <label className="text-xs text-slate-400 font-semibold">Club / Dojang:</label>
          {esInstructor ? (
            <div className="bg-blue-950 border border-blue-800 text-blue-200 font-bold text-xs rounded px-3 py-1.5 flex items-center space-x-2">
              <span>🥋</span>
              <span>{clubActual?.nombre || 'Club Asignado'}</span>
            </div>
          ) : (
            <select
              value={clubEfectivoId}
              onChange={(e) => setClubSeleccionadoId(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-amber-400 font-bold text-xs rounded px-3 py-1.5 focus:outline-none"
            >
              {clubes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre} ({c.municipioId})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Línea de tiempo del cronograma oficial del campeonato */}
      <CronogramaTimeline
        compact
        titulo={`Línea de Tiempo del Cronograma • ${campeonato.nombre}`}
        subtitulo="La inscripción de atletas solo está habilitada dentro del rango de inscripciones y antes de las fases de Congresillo."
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

      {/* Aviso de estado de habilitación de inscripciones y edición en Congresillo */}
      <div
        className={`rounded-xl border p-4 flex items-start space-x-3 text-xs ${
          inscripcionHabilitada
            ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
            : permisoEdicionCongresillo.puedeEditar
              ? 'bg-indigo-950/70 border-indigo-600/70 text-indigo-200'
              : 'bg-rose-950/70 border-rose-700/70 text-rose-200'
        }`}
      >
        {inscripcionHabilitada ? (
          <Unlock className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
        ) : permisoEdicionCongresillo.puedeEditar ? (
          <ShieldCheck className="w-5 h-5 text-indigo-400 flex-shrink-0 mt-0.5" />
        ) : (
          <Lock className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
        )}
        <div className="space-y-0.5">
          <div className="font-bold text-sm text-white">
            {permisoEdicionCongresillo.enCongresillo
              ? permisoEdicionCongresillo.titulo
              : estadoInscripcion.titulo}
          </div>
          <p className="leading-relaxed">
            {permisoEdicionCongresillo.enCongresillo
              ? permisoEdicionCongresillo.motivo
              : estadoInscripcion.motivo}
          </p>
          {!inscripcionHabilitada && !permisoEdicionCongresillo.puedeEditar && (
            <p className="text-[11px] text-rose-300/90 pt-0.5">
              {permisoEdicionCongresillo.enCongresillo
                ? 'En fase de Congresillo (Kyorugui / Poomsae), los formularios de alta están cerrados y la edición de atletas inscritos es exclusiva del Administrador.'
                : 'Los formularios de registro individual y carga masiva están bloqueados. Puedes consultar la nómina de deportistas registrados en modo solo lectura.'}
            </p>
          )}
          {permisoEdicionCongresillo.puedeEditar && (
            <p className="text-[11px] text-indigo-300/95 pt-0.5">
              En fase de Congresillo, puedes <strong>subir una plantilla Excel seleccionando el club</strong>, <strong>adicionar atletas</strong>, o <strong>editar / eliminar</strong> cualquier inscripción desde la nómina.
            </p>
          )}
        </div>
      </div>

      {mensajeEdicion && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center space-x-2 border ${
            mensajeEdicion.tipo === 'ok'
              ? 'bg-emerald-950/70 border-emerald-600/70 text-emerald-200'
              : 'bg-rose-950/70 border-rose-600/70 text-rose-200'
          }`}
        >
          {mensajeEdicion.tipo === 'ok' ? (
            <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
          )}
          <span className="font-medium">{mensajeEdicion.texto}</span>
        </div>
      )}

      {/* Carga Masiva por Excel (Descargar Plantilla + Subir Excel con Edad y Categoría Automática) */}
      <ExcelImportPanel
        clubId={clubEfectivoId}
        clubNombre={clubActual?.nombre}
        clubes={!esInstructor ? clubes : undefined}
        onCambiarClub={!esInstructor ? setClubSeleccionadoId : undefined}
        etiquetaModo={permisoEdicionCongresillo.puedeEditar ? 'Congresillo • Solo Admin' : undefined}
        campeonatoNombre={campeonato.nombre}
        fechaEvento={campeonato.fecha}
        disabled={!puedeRegistrarOImportar}
        motivoBloqueo={
          permisoEdicionCongresillo.enCongresillo
            ? permisoEdicionCongresillo.motivo
            : estadoInscripcion.motivo
        }
        onImportarMasivo={agregarCompetidoresMasivo}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulario de Registro Individual con Motor de Reglas */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center justify-between gap-2">
              <span className="flex items-center space-x-2">
                <UserPlus className="w-4 h-4 text-emerald-400" />
                <span>
                  {permisoEdicionCongresillo.puedeEditar
                    ? 'Adicionar Competidor (Congresillo)'
                    : 'Inscribir Competidor (Individual)'}
                </span>
              </span>
              {permisoEdicionCongresillo.puedeEditar && (
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700">
                  Admin
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-400">
              Club: <strong className="text-slate-200">{clubActual?.nombre}</strong>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <fieldset disabled={!puedeRegistrarOImportar} className="space-y-3 disabled:opacity-60">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 mb-1 font-medium">Nombre 1 *</label>
                <input
                  type="text"
                  required
                  value={primerNombre}
                  onChange={(e) => setPrimerNombre(e.target.value)}
                  placeholder="Ej. Mateo"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-medium">Nombre 2</label>
                <input
                  type="text"
                  value={segundoNombre}
                  onChange={(e) => setSegundoNombre(e.target.value)}
                  placeholder="Opcional"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 mb-1 font-medium">
                  Apellido Paterno *
                </label>
                <input
                  type="text"
                  required
                  value={apellidoPaterno}
                  onChange={(e) => setApellidoPaterno(e.target.value)}
                  placeholder="Ej. Vargas"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-medium">Apellido Materno</label>
                <input
                  type="text"
                  value={apellidoMaterno}
                  onChange={(e) => setApellidoMaterno(e.target.value)}
                  placeholder="Ej. Luna"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-slate-300 mb-1 font-medium">
                  Fecha de Nacimiento *
                </label>
                <DatePickerCalendar
                  required
                  disabled={!puedeRegistrarOImportar}
                  value={fechaNacimiento}
                  onChange={setFechaNacimiento}
                  placeholder="Seleccionar fecha"
                  minYear={1940}
                  maxYear={Math.max(
                    new Date().getFullYear(),
                    Number(campeonato.fecha.slice(0, 4)) || new Date().getFullYear()
                  )}
                  ariaLabel="Fecha de Nacimiento"
                  className="rounded px-2 py-1.5"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-medium" title={`Edad calculada al inicio del evento (${campeonato.fecha})`}>
                  Edad (Inicio)
                </label>
                <div className="w-full bg-emerald-950/50 border border-emerald-800/70 rounded px-2 py-1.5 text-emerald-300 font-bold text-center">
                  {fechaNacimiento ? `${edadCalculadaPrevia} años` : '--'}
                </div>
              </div>
            </div>

            {/* Selección de Modalidad (Checkbox: Kyorugui, Poomsae o Ambas) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-slate-300 font-medium">
                  Modalidad de Competencia *
                </label>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                    incluyeKyorugui && incluyePoomsae
                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/70'
                      : incluyeKyorugui
                        ? 'bg-blue-950/80 text-blue-300 border-blue-700/70'
                        : incluyePoomsae
                          ? 'bg-fuchsia-950/80 text-fuchsia-300 border-fuchsia-700/70'
                          : 'bg-red-950/80 text-red-300 border-red-700/70'
                  }`}
                >
                  {incluyeKyorugui && incluyePoomsae
                    ? 'Ambas (Kyorugui + Poomsae)'
                    : incluyeKyorugui
                      ? 'Solo Kyorugui'
                      : incluyePoomsae
                        ? 'Solo Poomsae'
                        : 'Elige al menos una'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label
                  className={`flex items-center space-x-2 p-2.5 rounded-lg border cursor-pointer transition select-none ${
                    incluyeKyorugui
                      ? 'bg-blue-950/40 border-blue-500/80 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={incluyeKyorugui}
                    onChange={(e) => {
                      const marcado = e.target.checked;
                      setIncluyeKyorugui(marcado);
                      if (!marcado) {
                        setPesoKg(Number.NaN);
                      }
                    }}
                    className="rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-blue-500 focus:ring-offset-0"
                  />
                  <div className="leading-tight">
                    <span className="font-bold block text-xs">Kyorugui</span>
                    <span className="text-[10px] text-slate-400">Combate (peso req.)</span>
                  </div>
                </label>

                <label
                  className={`flex items-center space-x-2 p-2.5 rounded-lg border cursor-pointer transition select-none ${
                    incluyePoomsae
                      ? 'bg-fuchsia-950/40 border-fuchsia-500/80 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={incluyePoomsae}
                    onChange={(e) => setIncluyePoomsae(e.target.checked)}
                    className="rounded border-slate-600 bg-slate-900 text-fuchsia-500 focus:ring-fuchsia-500 focus:ring-offset-0"
                  />
                  <div className="leading-tight">
                    <span className="font-bold block text-xs">Poomsae</span>
                    <span className="text-[10px] text-slate-400">Formas (sin peso)</span>
                  </div>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 mb-1 font-medium">
                  {incluyeKyorugui ? 'Peso (Kg) *' : 'Peso (Kg) (Opcional en Poomsae)'}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={incluyeKyorugui ? 10 : 0}
                  max={200}
                  required={incluyeKyorugui}
                  placeholder={incluyeKyorugui ? 'Ej. 51.5' : 'No obligatorio en Poomsae'}
                  value={Number.isNaN(pesoKg) ? '' : pesoKg}
                  onChange={(e) =>
                    setPesoKg(e.target.value === '' ? Number.NaN : parseFloat(e.target.value))
                  }
                  className={`w-full bg-slate-950 border rounded px-2 py-1.5 text-white focus:outline-none focus:border-blue-500 ${
                    incluyeKyorugui
                      ? 'border-slate-800'
                      : 'border-slate-800/70 text-slate-300 placeholder:text-slate-600'
                  }`}
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-medium">Género *</label>
                <select
                  value={genero}
                  onChange={(e) => setGenero(e.target.value as 'MASCULINO' | 'FEMENINO')}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="MASCULINO">Masculino</option>
                  <option value="FEMENINO">Femenino</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-medium">Grado de Cinturón *</label>
              <select
                value={gradoCinturon}
                onChange={(e) => setGradoCinturon(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-white focus:outline-none focus:border-blue-500"
              >
                <optgroup label="Categoría Fomento">
                  {GRADOS_CINTURON_POR_CATEGORIA.FOMENTO.map((grado) => (
                    <option key={grado} value={grado}>
                      {grado} (Fomento)
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Categoría Inicial">
                  {GRADOS_CINTURON_POR_CATEGORIA.INICIAL.map((grado) => (
                    <option key={grado} value={grado}>
                      {grado} (Inicial)
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Categoría Intermedio">
                  {GRADOS_CINTURON_POR_CATEGORIA.INTERMEDIO.map((grado) => (
                    <option key={grado} value={grado}>
                      {grado} (Intermedio)
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Categoría Avanzado">
                  {GRADOS_CINTURON_POR_CATEGORIA.AVANZADO.map((grado) => (
                    <option key={grado} value={grado}>
                      {grado} (Avanzado)
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 mb-1 font-medium">C.I. (Opcional)</label>
                <input
                  type="text"
                  value={ci}
                  onChange={(e) => setCi(e.target.value)}
                  placeholder="Ej. 9843211 LP"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-medium">Correo (Opcional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="atleta@tkdlapaz.bo"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Resultado del Motor de Reglas en Vivo */}
            <div className="bg-slate-950 border border-blue-900/60 rounded-xl p-3 space-y-1.5">
              <div className="flex items-center space-x-1 text-[11px] font-bold text-amber-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Asignación Automática WT / FBT</span>
              </div>
              {modalidadesSeleccionadas.length === 0 ? (
                <p className="text-red-400 text-xs font-semibold">
                  Marca al menos una modalidad (Kyorugui y/o Poomsae) para calcular la categoría.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {clasificacionKyorugui && (
                    <div className="text-xs">
                      <span className="inline-block text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-700/70 mr-1.5">
                        Kyorugui
                      </span>
                      <span
                        className={
                          clasificacionKyorugui.valido
                            ? 'text-white font-semibold'
                            : 'text-red-400 font-semibold'
                        }
                      >
                        {clasificacionKyorugui.valido
                          ? clasificacionKyorugui.descripcionCategoria
                          : clasificacionKyorugui.observaciones.join(', ')}
                      </span>
                    </div>
                  )}
                  {clasificacionPoomsae && (
                    <div className="text-xs">
                      <span className="inline-block text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-fuchsia-950 text-fuchsia-300 border border-fuchsia-700/70 mr-1.5">
                        Poomsae
                      </span>
                      <span
                        className={
                          clasificacionPoomsae.valido
                            ? 'text-white font-semibold'
                            : 'text-red-400 font-semibold'
                        }
                      >
                        {clasificacionPoomsae.valido
                          ? clasificacionPoomsae.descripcionCategoria
                          : clasificacionPoomsae.observaciones.join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              )}
              <div className="text-[10px] text-slate-400">
                Edad al inicio del evento ({campeonato.fecha}):{' '}
                <strong className="text-slate-200">{edadCalculadaPrevia} años</strong>
                {clasificacionPrevia ? ` | Rango: ${clasificacionPrevia.rangoEdadTexto}` : ''}
              </div>
            </div>

            {mensajeResultado && (
              <div
                className={`p-2.5 rounded text-xs flex items-center space-x-2 ${
                  mensajeResultado.tipo === 'ok'
                    ? 'bg-emerald-950/70 border border-emerald-600/70 text-emerald-300'
                    : 'bg-red-950/70 border border-red-600/70 text-red-300'
                }`}
              >
                {mensajeResultado.tipo === 'ok' ? (
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                )}
                <span>{mensajeResultado.texto}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!puedeRegistrarOImportar}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold rounded-lg transition shadow-md flex items-center justify-center space-x-2 text-xs"
            >
              {puedeRegistrarOImportar ? (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>
                    {permisoEdicionCongresillo.puedeEditar
                      ? 'Adicionar Atleta en Congresillo'
                      : 'Confirmar Inscripción Oficial'}
                  </span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Inscripciones Deshabilitadas</span>
                </>
              )}
            </button>
            </fieldset>
          </form>
        </div>

        {/* Lista de Atletas Registrados por el Club (Agrupada por Categoría) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>Nómina de Deportistas Registrados por Categoría</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Total inscritos: <strong className="text-white">{competidoresDelClub.length}</strong>{' '}
                atletas ({inscripcionesDelClub.length} inscripciones) en{' '}
                <strong className="text-amber-300">{gruposCategoriasClub.length}</strong>{' '}
                categoría(s)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {gruposCategoriasClub.length > 1 && (
                <select
                  value={filtroCategoriaNomina}
                  onChange={(e) => setFiltroCategoriaNomina(e.target.value)}
                  className="bg-slate-950 border border-slate-700 text-slate-200 text-[11px] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500 max-w-[240px]"
                >
                  <option value="TODAS">
                    Todas las categorías ({gruposCategoriasClub.length})
                  </option>
                  {gruposCategoriasClub.map((g) => (
                    <option key={g.clave} value={g.clave}>
                      {g.titulo} • {g.genero === 'MASCULINO' ? 'Masc' : 'Fem'} ({g.items.length})
                    </option>
                  ))}
                </select>
              )}
              <span className="text-xs bg-slate-800 text-slate-300 px-2.5 py-1 rounded-lg">
                {clubActual?.entrenadorNombre}
              </span>
            </div>
          </div>

          {puedeRegistrarOImportar && inscripcionesVisiblesIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-950/80 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs">
              <label className="inline-flex items-center space-x-2 cursor-pointer select-none text-slate-200 font-semibold">
                <input
                  type="checkbox"
                  checked={todosVisiblesMarcados}
                  ref={(el) => {
                    if (el) el.indeterminate = algunosVisiblesMarcados;
                  }}
                  onChange={toggleMarcarTodosVisibles}
                  className="w-4 h-4 rounded border-slate-600 bg-slate-900 text-rose-500 focus:ring-rose-500 focus:ring-offset-0 cursor-pointer"
                />
                <span>
                  {todosVisiblesMarcados ? 'Desmarcar todo' : 'Marcar todo'} ({inscripcionesVisiblesIds.length})
                </span>
              </label>

              <div className="flex items-center gap-2">
                {seleccionadosVisibles.length > 0 && (
                  <span className="text-[11px] font-bold text-rose-300 bg-rose-950/70 border border-rose-800/70 px-2.5 py-1 rounded-lg">
                    {seleccionadosVisibles.length}{' '}
                    {seleccionadosVisibles.length === 1 ? 'marcado' : 'marcados'}
                  </span>
                )}
                <button
                  type="button"
                  disabled={seleccionadosVisibles.length === 0}
                  onClick={handleEliminarSeleccionados}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-bold text-[11px] transition shadow-sm"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    Borrar marcados{seleccionadosVisibles.length > 0 ? ` (${seleccionadosVisibles.length})` : ''}
                  </span>
                </button>
              </div>
            </div>
          )}

          {gruposVisibles.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-500 bg-slate-950/60 border border-slate-800 rounded-xl">
              No hay deportistas registrados en este club todavía.
            </div>
          ) : (
            <div className="space-y-4">
              {gruposVisibles.map((grupo) => {
                const colapsado = Boolean(categoriasColapsadas[grupo.clave]);
                const idsGrupo = grupo.items.map(({ item }) => item.id);
                const marcadosEnGrupo = idsGrupo.filter((id) => seleccionadosSet.has(id)).length;
                const todosGrupoMarcados =
                  idsGrupo.length > 0 && marcadosEnGrupo === idsGrupo.length;
                const algunosGrupoMarcados = marcadosEnGrupo > 0 && !todosGrupoMarcados;
                return (
                  <div
                    key={grupo.clave}
                    className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/40"
                  >
                    <button
                      type="button"
                      onClick={() => toggleCategoriaColapsada(grupo.clave)}
                      className="w-full flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-950/90 hover:bg-slate-900/90 border-b border-slate-800 text-left transition"
                    >
                      <div className="flex items-center space-x-2 min-w-0">
                        {colapsado ? (
                          <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-amber-400 flex-shrink-0" />
                        )}
                        <span className="text-xs font-bold text-amber-300 truncate">
                          {grupo.titulo}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                            grupo.modalidad === 'POOMSAE'
                              ? 'bg-fuchsia-950/80 text-fuchsia-300 border-fuchsia-800/60'
                              : 'bg-sky-950/80 text-sky-300 border-sky-800/60'
                          }`}
                        >
                          {grupo.modalidad === 'POOMSAE' ? 'Poomsae' : 'Kyorugui'}
                        </span>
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
                    </button>

                    {!colapsado && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-950/60 text-slate-400 uppercase font-semibold text-[10px]">
                            <tr>
                              {puedeRegistrarOImportar && (
                                <th className="py-2 px-3 w-10 text-center">
                                  <input
                                    type="checkbox"
                                    checked={todosGrupoMarcados}
                                    ref={(el) => {
                                      if (el) el.indeterminate = algunosGrupoMarcados;
                                    }}
                                    onChange={() => toggleMarcarGrupo(idsGrupo)}
                                    aria-label={`Marcar todos en ${grupo.titulo}`}
                                    title="Marcar/desmarcar esta categoría"
                                    className="w-3.5 h-3.5 rounded border-slate-600 bg-slate-900 text-rose-500 focus:ring-rose-500 focus:ring-offset-0 cursor-pointer"
                                  />
                                </th>
                              )}
                              <th className="py-2 px-3">Atleta</th>
                              <th className="py-2 px-3 text-center">Edad (Inicio) / F. Nac.</th>
                              <th className="py-2 px-3">Peso</th>
                              <th className="py-2 px-3">Grado</th>
                              <th className="py-2 px-3 text-center">Estado</th>
                              {permisoEdicionCongresillo.enCongresillo && (
                                <th className="py-2 px-3 text-right">Congresillo</th>
                              )}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80 text-slate-300">
                            {grupo.items.map(({ item: inscAtleta, competidor: c }) => {
                              const edadMostrada = calcularEdadAlEvento(
                                c.fechaNacimiento,
                                campeonato.fecha
                              );
                              const estaMarcado = seleccionadosSet.has(inscAtleta.id);
                              return (
                                <tr
                                  key={inscAtleta.id}
                                  className={`transition ${
                                    estaMarcado
                                      ? 'bg-rose-950/25 hover:bg-rose-950/35'
                                      : 'hover:bg-slate-800/40'
                                  }`}
                                >
                                  {puedeRegistrarOImportar && (
                                    <td className="py-2.5 px-3 text-center">
                                      <input
                                        type="checkbox"
                                        checked={estaMarcado}
                                        onChange={() => toggleMarcarInscripcion(inscAtleta.id)}
                                        aria-label={`Seleccionar a ${c.nombre} ${c.apellidos}`}
                                        className="w-3.5 h-3.5 rounded border-slate-600 bg-slate-900 text-rose-500 focus:ring-rose-500 focus:ring-offset-0 cursor-pointer"
                                      />
                                    </td>
                                  )}
                                  <td className="py-2.5 px-3">
                                    <div className="font-semibold text-white">
                                      {c.nombre} {c.apellidos}
                                    </div>
                                    <div className="text-[10px] text-slate-400 font-mono">
                                      {c.ci !== 'S/N' ? `CI: ${c.ci} • ` : ''}
                                      {c.email}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3 text-center font-mono">
                                    <div className="text-slate-200 font-semibold">
                                      {edadMostrada} años
                                    </div>
                                    <div className="text-[10px] text-slate-500">
                                      {c.fechaNacimiento}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                    {c.pesoDeclaradoKg > 0 ? `${c.pesoDeclaradoKg} kg` : '—'}
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <span className="px-2 py-0.5 bg-slate-800 text-slate-200 rounded text-[11px] whitespace-nowrap">
                                      {c.gradoCinturon}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                    {(() => {
                                      const est = inscAtleta?.estado || 'PENDIENTE';
                                      const cls =
                                        est === 'APROBADA'
                                          ? 'bg-emerald-950 text-emerald-300 border-emerald-700/70'
                                          : est === 'OBSERVADA'
                                            ? 'bg-orange-950 text-orange-300 border-orange-700/70'
                                            : est === 'RECHAZADA'
                                              ? 'bg-rose-950 text-rose-300 border-rose-700/70'
                                              : 'bg-amber-950 text-amber-300 border-amber-700/70';
                                      return (
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cls}`}>
                                          {est}
                                        </span>
                                      );
                                    })()}
                                  </td>
                                  {permisoEdicionCongresillo.enCongresillo && (
                                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                      {permisoEdicionCongresillo.puedeEditar && inscAtleta ? (
                                        <div className="inline-flex items-center justify-end gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setMensajeEdicion(null);
                                              setInscripcionEditandoId(inscAtleta.id);
                                            }}
                                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] transition shadow-sm"
                                          >
                                            <Pencil className="w-3 h-3" />
                                            <span>Editar</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleEliminarInscripcion(
                                                inscAtleta.id,
                                                `${c.nombre} ${c.apellidos}`
                                              )
                                            }
                                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-rose-950 hover:bg-rose-800 text-rose-200 border border-rose-700/70 font-bold text-[11px] transition"
                                            title="Eliminar atleta de la inscripción"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                            <span>Eliminar</span>
                                          </button>
                                        </div>
                                      ) : (
                                        <span className="inline-flex items-center space-x-1 text-[10px] text-slate-500 font-semibold">
                                          <Lock className="w-3 h-3" />
                                          <span>Solo Admin</span>
                                        </span>
                                      )}
                                    </td>
                                  )}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal de Edición de Inscripción (Solo Administrador en Fase de Congresillo) */}
      {permisoEdicionCongresillo.puedeEditar && inscripcionEnEdicion && atletaEnEdicion && (
        <EditarInscripcionModal
          inscripcion={inscripcionEnEdicion}
          atleta={atletaEnEdicion}
          clubes={clubes}
          fechaEvento={campeonato.fecha}
          onCerrar={() => setInscripcionEditandoId(null)}
          onGuardar={(inscId, datos) => {
            const res = editarInscripcionAtleta(inscId, datos);
            setMensajeEdicion({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
            return res;
          }}
        />
      )}
    </div>
  );
};
