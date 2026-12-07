'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import {
  agruparAtletasPorCategoria,
  detectarModalidadInscripcion,
} from '@/lib/agruparPorCategoria';
import {
  calcularEdadAlEvento,
  obtenerRangoPesoInicial,
} from '@/core/rules/classificationEngine';
import { Genero, ResultadoPesaje } from '@/types';
import {
  Scale,
  CheckCircle2,
  Search,
  FileCheck2,
  Filter,
  ArrowDownCircle,
  ArrowUpCircle,
  RotateCcw,
  Ban,
  History,
  Database,
  CloudUpload,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

export const PesajeView: React.FC = () => {
  const {
    campeonato,
    competidores,
    inscripciones,
    pesajes,
    clubes,
    categorias,
    usuarioActual,
    firebaseAuthActivo,
    pesajesSincronizadosFirestore,
    errorSyncPesajes,
    registrarPesaje,
    reiniciarIntentosPesaje,
    sincronizarPesajesFirestore,
  } = useChampionship();

  // El pesaje oficial aplica únicamente a atletas inscritos en modalidad Kyorugui
  const inscripcionesKyorugui = useMemo(
    () => inscripciones.filter((i) => detectarModalidadInscripcion(i.categoriaId) === 'KYORUGUI'),
    [inscripciones]
  );

  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'TODOS' | 'PESADO' | 'OBSERVADO' | 'PENDIENTE'>(
    'TODOS'
  );
  const [filtroClubId, setFiltroClubId] = useState<string>('TODOS');
  const [filtroSexo, setFiltroSexo] = useState<'TODOS' | Genero>('TODOS');
  const [filtroCategoria, setFiltroCategoria] = useState<string>('TODAS');
  const [inscripcionSeleccionadaId, setInscripcionSeleccionadaId] = useState<string>(
    inscripcionesKyorugui[0]?.id || ''
  );
  const [pesoBalanzaInput, setPesoBalanzaInput] = useState<string>(
    inscripcionesKyorugui[0] ? String(inscripcionesKyorugui[0].pesoDeclarado) : ''
  );
  const [observaciones, setObservaciones] = useState('');
  const [resultadoAlerta, setResultadoAlerta] = useState<ResultadoPesaje | null>(null);
  const [mensajeInfo, setMensajeInfo] = useState<string | null>(null);
  const [subiendoFirestore, setSubiendoFirestore] = useState(false);
  const [mensajeSync, setMensajeSync] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const intentosMax = Math.max(1, campeonato.intentosPesajeMax ?? 2);

  // Agrupación completa de Kyorugui para poblar opciones de filtros (Club y Categoría)
  const gruposKyoruguiBase = useMemo(
    () =>
      agruparAtletasPorCategoria(
        inscripcionesKyorugui,
        (insc) => competidores.find((c) => c.id === insc.competidorId),
        campeonato.fecha,
        (insc) => insc
      ),
    [inscripcionesKyorugui, competidores, campeonato.fecha]
  );

  // Mapa rápido inscripcionId -> clave de categoría
  const categoriaClavePorInscripcion = useMemo(() => {
    const mapa = new Map<string, string>();
    gruposKyoruguiBase.forEach((g) => {
      g.items.forEach(({ item }) => {
        mapa.set(item.id, g.clave);
      });
    });
    return mapa;
  }, [gruposKyoruguiBase]);

  // Opciones de clubes presentes en las inscripciones Kyorugui
  const opcionesClubes = useMemo(() => {
    const conteoPorClub = new Map<string, number>();
    inscripcionesKyorugui.forEach((insc) => {
      const at = competidores.find((c) => c.id === insc.competidorId);
      const cid = insc.clubId || at?.clubId;
      if (cid) {
        conteoPorClub.set(cid, (conteoPorClub.get(cid) || 0) + 1);
      }
    });
    return Array.from(conteoPorClub.entries())
      .map(([id, total]) => ({
        id,
        nombre: clubes.find((c) => c.id === id)?.nombre || id,
        total,
      }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [inscripcionesKyorugui, competidores, clubes]);

  // Opciones de categorías (filtradas dinámicamente si se eligió Sexo o Club)
  const opcionesCategorias = useMemo(
    () =>
      gruposKyoruguiBase
        .filter((g) => filtroSexo === 'TODOS' || g.genero === filtroSexo)
        .map((g) => {
          const totalEnClub =
            filtroClubId === 'TODOS'
              ? g.items.length
              : g.items.filter(({ item, competidor }) => (item.clubId || competidor.clubId) === filtroClubId)
                  .length;
          return {
            clave: g.clave,
            etiqueta: `${g.titulo} • ${g.genero === 'MASCULINO' ? 'Masc' : 'Fem'} • ${g.categoriaGrado}`,
            total: totalEnClub,
          };
        })
        .filter((opt) => filtroClubId === 'TODOS' || opt.total > 0),
    [gruposKyoruguiBase, filtroSexo, filtroClubId]
  );

  // Si la categoría seleccionada deja de ser válida al cambiar sexo o club, restablecerla a TODAS
  useEffect(() => {
    if (
      filtroCategoria !== 'TODAS' &&
      !opcionesCategorias.some((opt) => opt.clave === filtroCategoria)
    ) {
      setFiltroCategoria('TODAS');
    }
  }, [filtroCategoria, opcionesCategorias]);

  const listaFiltrada = useMemo(
    () =>
      inscripcionesKyorugui.filter((insc) => {
        const at = competidores.find((c) => c.id === insc.competidorId);
        if (!at) return false;
        const p = pesajes[insc.id];
        const intentos = p?.intentosRealizados ?? 0;

        if (filtroClubId !== 'TODOS' && (insc.clubId || at.clubId) !== filtroClubId) return false;
        if (filtroSexo !== 'TODOS' && at.genero !== filtroSexo) return false;
        if (
          filtroCategoria !== 'TODAS' &&
          categoriaClavePorInscripcion.get(insc.id) !== filtroCategoria
        ) {
          return false;
        }

        if (filtroEstado === 'PESADO' && !p?.pesajeAprobado) return false;
        if (filtroEstado === 'OBSERVADO' && (p?.pesajeAprobado || intentos === 0)) return false;
        if (filtroEstado === 'PENDIENTE' && (p?.pesajeAprobado || intentos > 0)) return false;

        const query = terminoBusqueda.trim().toLowerCase();
        if (!query) return true;
        const clubNombre = clubes.find((c) => c.id === (insc.clubId || at.clubId))?.nombre || '';
        return (
          at.nombre.toLowerCase().includes(query) ||
          at.apellidos.toLowerCase().includes(query) ||
          `${at.nombre} ${at.apellidos}`.toLowerCase().includes(query) ||
          at.ci.toLowerCase().includes(query) ||
          clubNombre.toLowerCase().includes(query)
        );
      }),
    [
      inscripcionesKyorugui,
      competidores,
      pesajes,
      clubes,
      filtroClubId,
      filtroSexo,
      filtroCategoria,
      categoriaClavePorInscripcion,
      filtroEstado,
      terminoBusqueda,
    ]
  );

  const gruposPesaje = useMemo(
    () =>
      agruparAtletasPorCategoria(
        listaFiltrada,
        (insc) => competidores.find((c) => c.id === insc.competidorId),
        campeonato.fecha,
        (insc) => insc
      ),
    [listaFiltrada, competidores, campeonato.fecha]
  );

  const hayFiltrosActivos =
    filtroClubId !== 'TODOS' ||
    filtroSexo !== 'TODOS' ||
    filtroCategoria !== 'TODAS' ||
    filtroEstado !== 'TODOS' ||
    terminoBusqueda.trim() !== '';

  const limpiarFiltros = () => {
    setFiltroClubId('TODOS');
    setFiltroSexo('TODOS');
    setFiltroCategoria('TODAS');
    setFiltroEstado('TODOS');
    setTerminoBusqueda('');
  };

  const inscripcionActual =
    listaFiltrada.find((i) => i.id === inscripcionSeleccionadaId) ||
    listaFiltrada[0] ||
    inscripcionesKyorugui.find((i) => i.id === inscripcionSeleccionadaId) ||
    inscripcionesKyorugui[0];
  const atletaActual = inscripcionActual
    ? competidores.find((c) => c.id === inscripcionActual.competidorId)
    : null;
  const clubActual = atletaActual ? clubes.find((c) => c.id === atletaActual.clubId) : null;
  const pesajeActual = inscripcionActual ? pesajes[inscripcionActual.id] : null;

  // Sincronizar selección cuando cambian las inscripciones filtradas de Kyorugui
  useEffect(() => {
    const listaObjetivo = listaFiltrada.length > 0 ? listaFiltrada : inscripcionesKyorugui;
    const existeSeleccion = listaObjetivo.some((i) => i.id === inscripcionSeleccionadaId);
    if (!existeSeleccion && listaObjetivo.length > 0) {
      const primera = listaObjetivo[0];
      const p = pesajes[primera.id];
      setInscripcionSeleccionadaId(primera.id);
      setPesoBalanzaInput(String(p ? p.pesoOficialKg : primera.pesoDeclarado));
      setObservaciones(p?.observaciones || '');
      setResultadoAlerta(null);
      setMensajeInfo(null);
    } else if (inscripcionesKyorugui.length === 0 && inscripcionSeleccionadaId) {
      setInscripcionSeleccionadaId('');
      setPesoBalanzaInput('');
    }
  }, [listaFiltrada, inscripcionesKyorugui, inscripcionSeleccionadaId, pesajes]);

  const rangoInicialActual = useMemo(() => {
    if (!inscripcionActual || !atletaActual) return null;
    return obtenerRangoPesoInicial({
      categoriaId: inscripcionActual.categoriaId,
      pesoDeclaradoKg: inscripcionActual.pesoDeclarado || atletaActual.pesoDeclaradoKg,
      fechaNacimiento: atletaActual.fechaNacimiento,
      edad: atletaActual.edad,
      genero: atletaActual.genero,
      gradoCinturon: atletaActual.gradoCinturon,
      fechaEvento: campeonato.fecha,
      categorias,
    });
  }, [inscripcionActual, atletaActual, campeonato.fecha, categorias]);

  const intentosUsadosActual = pesajeActual?.intentosRealizados ?? 0;
  const intentosRestantesActual = Math.max(0, intentosMax - intentosUsadosActual);
  const sinIntentosActual =
    Boolean(pesajeActual && !pesajeActual.pesajeAprobado && intentosUsadosActual >= intentosMax);

  const totalPesados = inscripcionesKyorugui.filter((i) => pesajes[i.id]?.pesajeAprobado).length;

  const handleSeleccionarAtleta = (inscId: string, pesoSugerido: number, obs?: string) => {
    setInscripcionSeleccionadaId(inscId);
    setPesoBalanzaInput(String(pesoSugerido));
    setObservaciones(obs || '');
    setResultadoAlerta(null);
    setMensajeInfo(null);
  };

  const handleGuardarPesaje = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inscripcionActual) return;
    const pesoNumerico = parseFloat(pesoBalanzaInput.replace(',', '.'));
    setMensajeInfo(null);
    const res = registrarPesaje(inscripcionActual.id, pesoNumerico, observaciones);
    setResultadoAlerta(res);
  };

  const handleReiniciarIntentos = () => {
    if (!inscripcionActual || !atletaActual) return;
    const res = reiniciarIntentosPesaje(inscripcionActual.id);
    setResultadoAlerta(null);
    setMensajeInfo(res.mensaje);
    if (res.exito) {
      setPesoBalanzaInput(String(inscripcionActual.pesoDeclarado || atletaActual.pesoDeclaradoKg));
      setObservaciones('');
    }
  };

  const handleSubirPesajesFirestore = async () => {
    setMensajeSync(null);
    setSubiendoFirestore(true);
    try {
      const res = await sincronizarPesajesFirestore();
      setMensajeSync({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    } finally {
      setSubiendoFirestore(false);
    }
  };

  const totalRegistrosPesaje = Object.keys(pesajes).length;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Cabecera */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Módulo de Control • Submódulo Pesaje
            </span>
            <span
              className={`inline-flex items-center space-x-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                pesajesSincronizadosFirestore
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              <Database className="w-3 h-3" />
              <span>
                {pesajesSincronizadosFirestore
                  ? 'Firestore /pesajes Activo'
                  : 'Modo Local (sin Firebase Auth)'}
              </span>
            </span>
          </div>
          <h2 className="text-2xl font-black text-white flex items-center space-x-2">
            <Scale className="w-6 h-6 text-amber-400" />
            <span>Mesa de Pesaje Oficial en Báscula</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Solo competidores de modalidad Kyorugui • Validación contra el rango de peso registrado inicialmente y guardado automático en Cloud Firestore
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-center">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Pesados</span>
            <span className="text-sm font-black text-emerald-400 font-mono">
              {totalPesados} / {inscripcionesKyorugui.length}
            </span>
          </div>

          <div className="bg-slate-950 border border-amber-800/60 rounded-xl px-4 py-2 text-center">
            <span className="text-[10px] text-amber-300/80 uppercase font-bold block">
              Intentos Máx.
            </span>
            <span className="text-sm font-black text-amber-400 font-mono">
              {intentosMax} {intentosMax === 1 ? 'intento' : 'intentos'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSubirPesajesFirestore}
            disabled={subiendoFirestore || !firebaseAuthActivo || totalRegistrosPesaje === 0}
            title={
              !firebaseAuthActivo
                ? 'Inicia sesión con Firebase Auth (Ingreso Oficial) para subir a Firestore'
                : totalRegistrosPesaje === 0
                  ? 'Aún no hay registros de pesaje para subir'
                  : `Subir ${totalRegistrosPesaje} registro(s) de pesaje a Cloud Firestore`
            }
            className="inline-flex items-center space-x-1.5 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition shadow"
          >
            {subiendoFirestore ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CloudUpload className="w-3.5 h-3.5" />
            )}
            <span>
              {subiendoFirestore
                ? 'Subiendo...'
                : `Subir Pesajes a Firestore (${totalRegistrosPesaje})`}
            </span>
          </button>

          <div className="relative flex-1 md:w-60">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              value={terminoBusqueda}
              onChange={(e) => setTerminoBusqueda(e.target.value)}
              placeholder="Buscar por nombre o CI..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {(errorSyncPesajes || mensajeSync) && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-start space-x-2 border ${
            mensajeSync?.tipo === 'ok' && !errorSyncPesajes
              ? 'bg-emerald-950/70 border-emerald-700/70 text-emerald-200'
              : 'bg-rose-950/70 border-rose-700/70 text-rose-200'
          }`}
        >
          {mensajeSync?.tipo === 'ok' && !errorSyncPesajes ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
          )}
          <span>{errorSyncPesajes || mensajeSync?.texto}</span>
        </div>
      )}

      {/* Barra de Filtros: Club, Sexo, Categoría y Estado */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-200">
            <Filter className="w-4 h-4 text-amber-400" />
            <span>Filtros de Pesaje (Kyorugui)</span>
          </div>
          {hayFiltrosActivos && (
            <button
              type="button"
              onClick={limpiarFiltros}
              className="inline-flex items-center space-x-1 text-[11px] font-bold text-amber-300 hover:text-amber-200 bg-slate-950 border border-slate-700 hover:border-amber-600/60 px-2.5 py-1 rounded-lg transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Club
            </label>
            <select
              value={filtroClubId}
              onChange={(e) => setFiltroClubId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-2 focus:outline-none focus:border-blue-500"
            >
              <option value="TODOS">Todos los clubes ({opcionesClubes.length})</option>
              {opcionesClubes.map((cl) => (
                <option key={cl.id} value={cl.id}>
                  {cl.nombre} ({cl.total})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Sexo
            </label>
            <select
              value={filtroSexo}
              onChange={(e) => setFiltroSexo(e.target.value as 'TODOS' | Genero)}
              className="w-full bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-2 focus:outline-none focus:border-blue-500"
            >
              <option value="TODOS">Todos</option>
              <option value="MASCULINO">Masculino</option>
              <option value="FEMENINO">Femenino</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Categoría
            </label>
            <select
              value={filtroCategoria}
              onChange={(e) => setFiltroCategoria(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-2 focus:outline-none focus:border-blue-500"
            >
              <option value="TODAS">Todas las categorías ({opcionesCategorias.length})</option>
              {opcionesCategorias.map((cat) => (
                <option key={cat.clave} value={cat.clave}>
                  {cat.etiqueta} ({cat.total})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Estado
            </label>
            <select
              value={filtroEstado}
              onChange={(e) =>
                setFiltroEstado(
                  e.target.value as 'TODOS' | 'PESADO' | 'OBSERVADO' | 'PENDIENTE'
                )
              }
              className="w-full bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-2 focus:outline-none focus:border-blue-500"
            >
              <option value="TODOS">Todos</option>
              <option value="PESADO">Pesados</option>
              <option value="OBSERVADO">Observados</option>
              <option value="PENDIENTE">Pendientes</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Lista de Atletas */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 gap-2">
            <h3 className="text-sm font-bold text-white">
              Inscritos Kyorugui ({listaFiltrada.length})
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              {gruposPesaje.length} {gruposPesaje.length === 1 ? 'categoría' : 'categorías'}
            </span>
          </div>

          <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
            {gruposPesaje.map((grupo) => (
              <div key={grupo.clave} className="space-y-1.5">
                <div className="sticky top-0 z-10 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/95 border border-slate-800 text-[10px]">
                  <span className="font-bold text-amber-300 truncate">
                    {grupo.titulo} • {grupo.genero === 'MASCULINO' ? 'Masc' : 'Fem'} •{' '}
                    {grupo.categoriaGrado}
                  </span>
                  <span className="font-mono font-bold text-slate-300 bg-slate-800 px-1.5 py-0.5 rounded flex-shrink-0">
                    {grupo.items.length}
                  </span>
                </div>
                {grupo.items.map(({ item: insc, competidor: at }) => {
                  const cl = clubes.find((c) => c.id === at.clubId);
                  const p = pesajes[insc.id];
                  const intentos = p?.intentosRealizados ?? 0;
                  const sinIntentos = Boolean(p && !p.pesajeAprobado && intentos >= intentosMax);
                  const observado = Boolean(p && !p.pesajeAprobado && intentos > 0 && !sinIntentos);
                  const seleccionado = insc.id === (inscripcionActual?.id || '');

                  return (
                    <div
                      key={insc.id}
                      onClick={() =>
                        handleSeleccionarAtleta(
                          insc.id,
                          p ? p.pesoOficialKg : at.pesoDeclaradoKg,
                          p?.observaciones
                        )
                      }
                      className={`p-3 rounded-xl border cursor-pointer transition ${
                        seleccionado
                          ? 'bg-blue-950/60 border-blue-500 shadow-md'
                          : 'bg-slate-950 border-slate-800 hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-white truncate">
                          {at.nombre} {at.apellidos}
                        </span>
                        {p?.pesajeAprobado ? (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 font-bold border border-emerald-800 flex-shrink-0">
                            PESADO ({p.pesoOficialKg} kg)
                          </span>
                        ) : sinIntentos ? (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-rose-950 text-rose-300 font-bold border border-rose-700 flex-shrink-0">
                            SIN INTENTOS ({intentos}/{intentosMax})
                          </span>
                        ) : observado ? (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950 text-amber-300 font-bold border border-amber-700 flex-shrink-0">
                            OBS. ({intentos}/{intentosMax})
                          </span>
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold border border-slate-700 flex-shrink-0">
                            PENDIENTE
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                        <span className="truncate">{cl?.nombre}</span>
                        <span className="font-mono text-slate-300 flex-shrink-0">
                          Decl: {at.pesoDeclaradoKg} kg
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
            {listaFiltrada.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-8">
                No se encontraron competidores con ese criterio.
              </p>
            )}
          </div>
        </div>

        {/* Ficha de Pesaje Oficial */}
        {atletaActual && inscripcionActual && rangoInicialActual && (
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between border-b border-slate-800 pb-4 gap-3">
              <div>
                <span className="text-xs text-amber-400 font-bold uppercase tracking-wider">
                  Ficha de Pesaje Oficial
                </span>
                <h3 className="text-2xl font-black text-white mt-1">
                  {atletaActual.nombre} {atletaActual.apellidos}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Club: <strong className="text-white">{clubActual?.nombre}</strong> | Edad:{' '}
                  <strong className="text-emerald-300">
                    {calcularEdadAlEvento(atletaActual.fechaNacimiento, campeonato.fecha)} años
                  </strong>{' '}
                  (al {campeonato.fecha}) | CI: {atletaActual.ci} | Cinturón:{' '}
                  {atletaActual.gradoCinturon}
                </p>
              </div>
              <div className="sm:text-right">
                <span className="text-xs text-slate-400 block">Categoría Inicial Registrada</span>
                <span className="text-xs font-bold bg-slate-800 text-amber-300 px-2.5 py-1 rounded inline-block mt-1">
                  {inscripcionActual.categoriaId.replace(/_/g, ' ')}
                </span>
              </div>
            </div>

            {/* Datos de documentación y rango inicial */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center space-x-2">
                <FileCheck2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <div>
                  <span className="text-slate-400 block text-[10px]">Documento</span>
                  <strong className="text-slate-200">CI Verificado</strong>
                </div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center space-x-2">
                <FileCheck2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <div>
                  <span className="text-slate-400 block text-[10px]">Grado Oficial</span>
                  <strong className="text-slate-200">{atletaActual.gradoCinturon}</strong>
                </div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center space-x-2">
                <Scale className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <div>
                  <span className="text-slate-400 block text-[10px]">Peso Declarado</span>
                  <strong className="text-amber-300 font-mono">
                    {inscripcionActual.pesoDeclarado || atletaActual.pesoDeclaradoKg} kg
                  </strong>
                </div>
              </div>
              <div className="bg-blue-950/30 border border-blue-800/60 rounded-xl p-3 flex items-center space-x-2">
                <Scale className="w-4 h-4 text-blue-400 flex-shrink-0" />
                <div className="min-w-0">
                  <span className="text-blue-300 block text-[10px] font-semibold">
                    Rango Inicial Permitido
                  </span>
                  <strong className="text-white font-mono block truncate">
                    {rangoInicialActual.rangoTexto}
                  </strong>
                  <span className="text-[10px] text-slate-400 block truncate">
                    {rangoInicialActual.etiquetaDivision}
                  </span>
                </div>
              </div>
            </div>

            {/* Indicador de intentos de pesaje parametrizado */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center space-x-2 text-xs">
                  <span className="font-bold text-slate-200">Control de Intentos en Báscula:</span>
                  <span
                    className={`font-mono font-bold px-2 py-0.5 rounded text-[11px] ${
                      sinIntentosActual
                        ? 'bg-rose-950 text-rose-300 border border-rose-700'
                        : pesajeActual?.pesajeAprobado && intentosUsadosActual > 0
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                          : 'bg-amber-950 text-amber-300 border border-amber-700'
                    }`}
                  >
                    {intentosUsadosActual} / {intentosMax}{' '}
                    {intentosMax === 1 ? 'intento' : 'intentos'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {sinIntentosActual
                    ? 'Límite alcanzado: el competidor agotó sus intentos reglamentarios configurados en el campeonato.'
                    : `Intentos restantes disponibles: ${intentosRestantesActual} (configurable en Configuración → Campeonato).`}
                </p>
              </div>

              <div className="flex items-center flex-wrap gap-1.5">
                {Array.from({ length: intentosMax }, (_, idx) => {
                  const intento = pesajeActual?.historialIntentos?.[idx];
                  if (!intento) {
                    return (
                      <span
                        key={idx}
                        className="text-[10px] font-mono px-2 py-1 rounded-md border border-dashed border-slate-700 text-slate-500"
                      >
                        #{idx + 1} Libre
                      </span>
                    );
                  }
                  const ok = intento.resultado === 'CONFORME';
                  return (
                    <span
                      key={idx}
                      className={`text-[10px] font-mono font-bold px-2 py-1 rounded-md border ${
                        ok
                          ? 'bg-emerald-950/70 border-emerald-700 text-emerald-300'
                          : intento.resultado === 'FALTA_PESO'
                            ? 'bg-amber-950/70 border-amber-700 text-amber-300'
                            : 'bg-rose-950/70 border-rose-700 text-rose-300'
                      }`}
                    >
                      #{intento.numero}: {intento.pesoKg} kg (
                      {ok
                        ? 'OK'
                        : intento.resultado === 'FALTA_PESO'
                          ? `-${intento.diferenciaKg.toFixed(2)}`
                          : `+${intento.diferenciaKg.toFixed(2)}`}
                      )
                    </span>
                  );
                })}

                {usuarioActual.rol === 'ADMINISTRADOR' && intentosUsadosActual > 0 && (
                  <button
                    type="button"
                    onClick={handleReiniciarIntentos}
                    title="Reiniciar intentos de pesaje (solo Administrador)"
                    className="ml-1 inline-flex items-center space-x-1 text-[10px] font-bold px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reiniciar</span>
                  </button>
                )}
              </div>
            </div>

            {/* Formulario de Registro de Peso */}
            <form onSubmit={handleGuardarPesaje} className="space-y-4">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Peso Registrado en Báscula Oficial (Kg)
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Rango reglamentario de su categoría inicial:{' '}
                    <strong className="text-slate-200 font-mono">
                      {rangoInicialActual.rangoTexto}
                    </strong>
                  </span>
                </div>

                <div className="flex items-center space-x-3">
                  <input
                    type="number"
                    step="0.05"
                    min="1"
                    required
                    disabled={sinIntentosActual}
                    value={pesoBalanzaInput}
                    onChange={(e) => setPesoBalanzaInput(e.target.value)}
                    className="w-32 bg-slate-900 border border-slate-700 disabled:opacity-50 rounded-lg px-3 py-2 text-xl font-black text-center text-amber-400 font-mono focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    disabled={sinIntentosActual}
                    className={`font-bold text-xs px-4 py-2.5 rounded-lg transition shadow-md flex items-center space-x-1.5 ${
                      sinIntentosActual
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {sinIntentosActual ? (
                      <>
                        <Ban className="w-4 h-4" />
                        <span>Sin Intentos</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Validar Peso</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Observaciones de Báscula (opcional):
                </label>
                <input
                  type="text"
                  disabled={sinIntentosActual}
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Ej. Primer intento observado / Solicita segundo pesaje..."
                  className="w-full bg-slate-950 border border-slate-800 disabled:opacity-50 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              {mensajeInfo && (
                <div className="p-3.5 rounded-xl text-xs font-medium bg-blue-950/60 border border-blue-700/60 text-blue-200 flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  <span>{mensajeInfo}</span>
                </div>
              )}

              {/* Alerta detallada al presionar Validar Peso */}
              {resultadoAlerta && (
                <div
                  role="alert"
                  className={`p-4 rounded-xl text-xs border space-y-2 ${
                    !resultadoAlerta.exito
                      ? 'bg-rose-950/70 border-rose-600/70 text-rose-200'
                      : resultadoAlerta.aprobado
                        ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-200'
                        : resultadoAlerta.estadoPeso === 'FALTA_PESO'
                          ? 'bg-amber-950/70 border-amber-500/70 text-amber-200'
                          : 'bg-rose-950/70 border-rose-500/70 text-rose-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start space-x-2.5">
                      {!resultadoAlerta.exito ? (
                        <Ban className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
                      ) : resultadoAlerta.aprobado ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      ) : resultadoAlerta.estadoPeso === 'FALTA_PESO' ? (
                        <ArrowDownCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                      ) : (
                        <ArrowUpCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
                      )}

                      <div>
                        <p className="font-black text-sm">
                          {!resultadoAlerta.exito
                            ? 'Pesaje bloqueado — Sin intentos disponibles'
                            : resultadoAlerta.aprobado
                              ? '¡Pesaje Aprobado y Dentro del Rango Inicial!'
                              : resultadoAlerta.estadoPeso === 'FALTA_PESO'
                                ? `¡Alerta de Bajo Peso! Le falta ${resultadoAlerta.diferenciaKg.toFixed(2)} kg`
                                : `¡Alerta de Exceso de Peso! Le sobra ${resultadoAlerta.diferenciaKg.toFixed(2)} kg`}
                        </p>
                        <p className="mt-0.5 leading-relaxed opacity-95">
                          {resultadoAlerta.mensaje}
                        </p>
                      </div>
                    </div>

                    {resultadoAlerta.exito && !resultadoAlerta.aprobado && (
                      <span
                        className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full flex-shrink-0 ${
                          resultadoAlerta.descalificado
                            ? 'bg-rose-900 text-rose-100 border border-rose-500'
                            : 'bg-slate-900/80 text-amber-300 border border-amber-600/60'
                        }`}
                      >
                        {resultadoAlerta.descalificado
                          ? 'Intentos Agotados'
                          : `Quedan ${resultadoAlerta.intentosRestantes}`}
                      </span>
                    )}
                  </div>

                  {resultadoAlerta.exito && !resultadoAlerta.aprobado && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-white/10 font-mono text-[11px]">
                      <div className="bg-black/25 rounded-lg px-2.5 py-1.5">
                        <span className="text-[10px] opacity-75 block font-sans">
                          Rango inicial permitido
                        </span>
                        <strong>{resultadoAlerta.rangoTexto}</strong>
                      </div>
                      <div className="bg-black/25 rounded-lg px-2.5 py-1.5">
                        <span className="text-[10px] opacity-75 block font-sans">
                          {resultadoAlerta.estadoPeso === 'FALTA_PESO'
                            ? 'Diferencia faltante'
                            : 'Excedente de peso'}
                        </span>
                        <strong>
                          {resultadoAlerta.estadoPeso === 'FALTA_PESO'
                            ? `Le falta ${resultadoAlerta.diferenciaKg.toFixed(2)} kg`
                            : `Le sobra ${resultadoAlerta.diferenciaKg.toFixed(2)} kg`}
                        </strong>
                      </div>
                      <div className="bg-black/25 rounded-lg px-2.5 py-1.5">
                        <span className="text-[10px] opacity-75 block font-sans">
                          Intentos utilizados
                        </span>
                        <strong>
                          {resultadoAlerta.intentosUsados} / {resultadoAlerta.intentosMax}
                        </strong>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Resumen del último registro */}
              {pesajeActual && (
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 text-xs flex flex-wrap items-center justify-between gap-2 text-slate-300">
                  <span>
                    Último registro:{' '}
                    <strong className="text-white font-mono">
                      {pesajeActual.pesoOficialKg} kg
                    </strong>
                  </span>
                  <span>Hora: {pesajeActual.fechaPesaje || 'Registrado'}</span>
                  <span
                    className={`font-bold ${
                      pesajeActual.habilitado
                        ? 'text-emerald-400'
                        : sinIntentosActual
                          ? 'text-rose-400'
                          : 'text-amber-400'
                    }`}
                  >
                    {pesajeActual.habilitado
                      ? 'HABILITADO PARA COMBATE'
                      : sinIntentosActual
                        ? 'NO HABILITADO (INTENTOS AGOTADOS)'
                        : pesajeActual.estadoPeso === 'FALTA_PESO'
                          ? `OBSERVADO (LE FALTA ${(pesajeActual.diferenciaPesoKg ?? 0).toFixed(2)} kg)`
                          : pesajeActual.estadoPeso === 'SOBRA_PESO'
                            ? `OBSERVADO (LE SOBRA ${(pesajeActual.diferenciaPesoKg ?? 0).toFixed(2)} kg)`
                            : 'OBSERVADO'}
                  </span>
                </div>
              )}

              {/* Historial de intentos del competidor */}
              {pesajeActual?.historialIntentos && pesajeActual.historialIntentos.length > 0 && (
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center space-x-2 text-xs font-bold text-slate-200">
                    <History className="w-4 h-4 text-amber-400" />
                    <span>
                      Historial de Intentos ({pesajeActual.historialIntentos.length} / {intentosMax})
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {pesajeActual.historialIntentos.map((intento) => (
                      <div
                        key={intento.numero}
                        className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-900 border border-slate-800 rounded-lg px-3 py-2"
                      >
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-bold text-slate-400">
                            Intento #{intento.numero}
                          </span>
                          <span className="font-mono font-black text-white">
                            {intento.pesoKg.toFixed(2)} kg
                          </span>
                          {intento.observaciones && (
                            <span className="text-slate-400">• {intento.observaciones}</span>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          <span
                            className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                              intento.resultado === 'CONFORME'
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                : intento.resultado === 'FALTA_PESO'
                                  ? 'bg-amber-950 text-amber-300 border border-amber-800'
                                  : 'bg-rose-950 text-rose-300 border border-rose-800'
                            }`}
                          >
                            {intento.resultado === 'CONFORME'
                              ? 'CONFORME'
                              : intento.resultado === 'FALTA_PESO'
                                ? `LE FALTA ${intento.diferenciaKg.toFixed(2)} kg`
                                : `LE SOBRA ${intento.diferenciaKg.toFixed(2)} kg`}
                          </span>
                          <span className="text-slate-500 font-mono">{intento.fechaHora}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
