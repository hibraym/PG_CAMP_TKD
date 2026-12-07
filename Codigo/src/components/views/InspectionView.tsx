'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import {
  agruparAtletasPorCategoria,
  detectarModalidadInscripcion,
} from '@/lib/agruparPorCategoria';
import { obtenerRangoPesoInicial } from '@/core/rules/classificationEngine';
import { Genero, ResultadoPesaje } from '@/types';
import { Scale, ShieldCheck, CheckCircle2, Search, AlertTriangle, Filter, RotateCcw } from 'lucide-react';

export const InspectionView: React.FC = () => {
  const { 
    campeonato,
    competidores, 
    inscripciones, 
    pesajes, 
    clubes, 
    categorias,
    registrarPesaje, 
    registrarInspeccion 
  } = useChampionship();

  const inscripcionesKyorugui = useMemo(
    () => inscripciones.filter((i) => detectarModalidadInscripcion(i.categoriaId) === 'KYORUGUI'),
    [inscripciones]
  );

  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [filtroClubId, setFiltroClubId] = useState<string>('TODOS');
  const [filtroSexo, setFiltroSexo] = useState<'TODOS' | Genero>('TODOS');
  const [filtroCategoria, setFiltroCategoria] = useState<string>('TODAS');
  const [inscripcionSeleccionadaId, setInscripcionSeleccionadaId] = useState<string>(
    inscripcionesKyorugui[0]?.id || ''
  );
  const [pesoBalanza, setPesoBalanza] = useState<number>(51.5);
  
  // Checklist de equipo
  const [casco, setCasco] = useState(true);
  const [peto, setPeto] = useState(true);
  const [bucal, setBucal] = useState(true);
  const [guantes, setGuantes] = useState(true);
  const [espinilleras, setEspinilleras] = useState(true);
  const [empeineras, setEmpeineras] = useState(true);

  const [resultadoPesaje, setResultadoPesaje] = useState<ResultadoPesaje | null>(null);

  const intentosMax = Math.max(1, campeonato.intentosPesajeMax ?? 2);
  const inscripcionActual =
    inscripcionesKyorugui.find(i => i.id === inscripcionSeleccionadaId) || inscripcionesKyorugui[0];
  const atletaActual = inscripcionActual ? competidores.find(c => c.id === inscripcionActual.competidorId) : null;
  const clubActual = atletaActual ? clubes.find(c => c.id === atletaActual.clubId) : null;
  const pesajeActual = inscripcionActual ? pesajes[inscripcionActual.id] : null;
  const intentosUsadosActual = pesajeActual?.intentosRealizados ?? 0;
  const sinIntentosActual = Boolean(
    pesajeActual && !pesajeActual.pesajeAprobado && intentosUsadosActual >= intentosMax
  );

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

  const handleGuardarPesaje = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inscripcionActual) return;
    const res = registrarPesaje(inscripcionActual.id, Number(pesoBalanza));
    setResultadoPesaje(res);
  };

  const handleGuardarInspeccion = () => {
    if (!inscripcionActual) return;
    registrarInspeccion('COMBATE_ACTUAL', inscripcionActual.id, {
      casco,
      peto,
      bucal,
      guantes,
      espinilleras,
      empeineras,
    });
    alert('Inspección de equipo registrada con éxito.');
  };

  const gruposBase = useMemo(
    () =>
      agruparAtletasPorCategoria(
        inscripcionesKyorugui,
        (insc) => competidores.find((c) => c.id === insc.competidorId),
        campeonato.fecha,
        (insc) => insc
      ),
    [inscripcionesKyorugui, competidores, campeonato.fecha]
  );

  const categoriaClavePorInscripcion = useMemo(() => {
    const mapa = new Map<string, string>();
    gruposBase.forEach((g) => {
      g.items.forEach(({ item }) => mapa.set(item.id, g.clave));
    });
    return mapa;
  }, [gruposBase]);

  const opcionesClubes = useMemo(() => {
    const conteo = new Map<string, number>();
    inscripcionesKyorugui.forEach((insc) => {
      const at = competidores.find((c) => c.id === insc.competidorId);
      const cid = insc.clubId || at?.clubId;
      if (cid) conteo.set(cid, (conteo.get(cid) || 0) + 1);
    });
    return Array.from(conteo.entries())
      .map(([id, total]) => ({
        id,
        nombre: clubes.find((c) => c.id === id)?.nombre || id,
        total,
      }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [inscripcionesKyorugui, competidores, clubes]);

  const opcionesCategorias = useMemo(
    () =>
      gruposBase
        .filter((g) => filtroSexo === 'TODOS' || g.genero === filtroSexo)
        .map((g) => ({
          clave: g.clave,
          etiqueta: `${g.titulo} • ${g.genero === 'MASCULINO' ? 'Masc' : 'Fem'} • ${g.categoriaGrado}`,
          total:
            filtroClubId === 'TODOS'
              ? g.items.length
              : g.items.filter(({ item, competidor }) => (item.clubId || competidor.clubId) === filtroClubId)
                  .length,
        }))
        .filter((opt) => filtroClubId === 'TODOS' || opt.total > 0),
    [gruposBase, filtroSexo, filtroClubId]
  );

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
      inscripcionesKyorugui.filter(insc => {
        const at = competidores.find(c => c.id === insc.competidorId);
        if (!at) return false;
        if (filtroClubId !== 'TODOS' && (insc.clubId || at.clubId) !== filtroClubId) return false;
        if (filtroSexo !== 'TODOS' && at.genero !== filtroSexo) return false;
        if (
          filtroCategoria !== 'TODAS' &&
          categoriaClavePorInscripcion.get(insc.id) !== filtroCategoria
        ) {
          return false;
        }
        const query = terminoBusqueda.trim().toLowerCase();
        if (!query) return true;
        return at.nombre.toLowerCase().includes(query) || 
               at.apellidos.toLowerCase().includes(query) || 
               at.ci.toLowerCase().includes(query);
      }),
    [
      inscripcionesKyorugui,
      competidores,
      filtroClubId,
      filtroSexo,
      filtroCategoria,
      categoriaClavePorInscripcion,
      terminoBusqueda,
    ]
  );

  const gruposInspeccion = useMemo(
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
    terminoBusqueda.trim() !== '';

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center space-x-2">
            <Scale className="w-5 h-5 text-amber-400" />
            <span>Mesa de Pesaje Oficial & Acreditación de Equipamiento</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Validación de tolerancia de peso y control obligatorio de elementos de protección WT
          </p>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            value={terminoBusqueda}
            onChange={e => setTerminoBusqueda(e.target.value)}
            placeholder="Buscar por nombre o CI..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-200">
            <Filter className="w-3.5 h-3.5 text-amber-400" />
            <span>Filtros (Club, Sexo y Categoría)</span>
          </span>
          {hayFiltrosActivos && (
            <button
              type="button"
              onClick={() => {
                setFiltroClubId('TODOS');
                setFiltroSexo('TODOS');
                setFiltroCategoria('TODAS');
                setTerminoBusqueda('');
              }}
              className="inline-flex items-center space-x-1 text-[11px] font-bold text-amber-300 hover:text-amber-200 bg-slate-950 border border-slate-700 px-2 py-1 rounded-lg transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Limpiar</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
          <select
            value={filtroClubId}
            onChange={(e) => setFiltroClubId(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
          >
            <option value="TODOS">Todos los clubes ({opcionesClubes.length})</option>
            {opcionesClubes.map((cl) => (
              <option key={cl.id} value={cl.id}>
                {cl.nombre} ({cl.total})
              </option>
            ))}
          </select>
          <select
            value={filtroSexo}
            onChange={(e) => setFiltroSexo(e.target.value as 'TODOS' | Genero)}
            className="bg-slate-950 border border-slate-700 text-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
          >
            <option value="TODOS">Todos los sexos</option>
            <option value="MASCULINO">Masculino</option>
            <option value="FEMENINO">Femenino</option>
          </select>
          <select
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value)}
            className="sm:col-span-2 bg-slate-950 border border-slate-700 text-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
          >
            <option value="TODAS">Todas las categorías ({opcionesCategorias.length})</option>
            {opcionesCategorias.map((cat) => (
              <option key={cat.clave} value={cat.clave}>
                {cat.etiqueta} ({cat.total})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de Atletas para Pesaje */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-2">
            Competidores Inscritos ({listaFiltrada.length})
          </h3>
          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {gruposInspeccion.map((grupo) => (
              <div key={grupo.clave} className="space-y-1.5">
                <div className="sticky top-0 z-10 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/95 border border-slate-800 text-[10px]">
                  <span className="font-bold text-amber-300 truncate">
                    {grupo.titulo} • {grupo.genero === 'MASCULINO' ? 'Masc' : 'Fem'} • {grupo.categoriaGrado}
                  </span>
                  <span className="font-mono font-bold text-slate-300 bg-slate-800 px-1.5 py-0.5 rounded flex-shrink-0">
                    {grupo.items.length}
                  </span>
                </div>
                {grupo.items.map(({ item: insc, competidor: at }) => {
                  const cl = clubes.find(c => c.id === at.clubId);
                  const p = pesajes[insc.id];
                  const seleccionado = insc.id === inscripcionSeleccionadaId;

                  return (
                    <div
                      key={insc.id}
                      onClick={() => {
                        setInscripcionSeleccionadaId(insc.id);
                        setPesoBalanza(p ? p.pesoOficialKg : at.pesoDeclaradoKg);
                        setResultadoPesaje(null);
                      }}
                      className={`p-3 rounded-xl border cursor-pointer transition ${
                        seleccionado
                          ? 'bg-blue-950/60 border-blue-500 shadow-md'
                          : 'bg-slate-950 border-slate-800 hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-white">
                          {at.nombre} {at.apellidos}
                        </span>
                        {p?.pesajeAprobado ? (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 font-bold border border-emerald-800">
                            PESADO
                          </span>
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950 text-amber-400 font-bold border border-amber-800">
                            PENDIENTE
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                        <span>{cl?.nombre}</span>
                        <span className="font-mono text-slate-300">Decl: {at.pesoDeclaradoKg} kg</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Módulo de Validación de Pesaje Oficial */}
        {atletaActual && inscripcionActual && (
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
              <div className="flex items-start justify-between border-b border-slate-800 pb-4">
                <div>
                  <span className="text-xs text-amber-400 font-bold uppercase tracking-wider">
                    Ficha de Pesaje Oficial
                  </span>
                  <h3 className="text-2xl font-black text-white mt-1">
                    {atletaActual.nombre} {atletaActual.apellidos}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Club: <strong className="text-white">{clubActual?.nombre}</strong> | CI: {atletaActual.ci} | Cinturón: {atletaActual.gradoCinturon}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400 block">Categoría Asignada</span>
                  <span className="text-xs font-bold bg-slate-800 text-amber-300 px-2.5 py-1 rounded inline-block mt-1">
                    {inscripcionActual.categoriaId.replace('_', ' ')}
                  </span>
                </div>
              </div>

              {/* Registro de Peso en Báscula */}
              <form onSubmit={handleGuardarPesaje} className="space-y-4">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Peso Registrado en Báscula Oficial (Kg)
                    </label>
                    <span className="text-[11px] text-slate-400 block">
                      Rango inicial: <strong className="text-slate-200 font-mono">{rangoInicialActual?.rangoTexto || 'Reglamentario'}</strong> • Intentos: <strong className="text-amber-300 font-mono">{intentosUsadosActual}/{intentosMax}</strong>
                    </span>
                  </div>

                  <div className="flex items-center space-x-3">
                    <input
                      type="number"
                      step="0.05"
                      required
                      disabled={sinIntentosActual}
                      value={pesoBalanza}
                      onChange={e => setPesoBalanza(parseFloat(e.target.value))}
                      className="w-32 bg-slate-900 border border-slate-700 disabled:opacity-50 rounded-lg px-3 py-2 text-xl font-black text-center text-amber-400 font-mono focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      disabled={sinIntentosActual}
                      className={`font-bold text-xs px-4 py-2.5 rounded-lg transition shadow-md flex items-center space-x-1 ${
                        sinIntentosActual
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{sinIntentosActual ? 'Sin Intentos' : 'Validar Peso'}</span>
                    </button>
                  </div>
                </div>

                {resultadoPesaje && (
                  <div className={`p-3 rounded-lg text-xs font-medium flex items-start space-x-2 border ${
                    resultadoPesaje.aprobado 
                      ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-300' 
                      : resultadoPesaje.estadoPeso === 'FALTA_PESO'
                        ? 'bg-amber-950/60 border-amber-600/60 text-amber-300'
                        : 'bg-rose-950/60 border-rose-600/60 text-rose-300'
                  }`}>
                    {resultadoPesaje.aprobado ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      {!resultadoPesaje.aprobado && resultadoPesaje.exito && (
                        <strong className="block mb-0.5">
                          {resultadoPesaje.estadoPeso === 'FALTA_PESO'
                            ? `¡Le falta ${resultadoPesaje.diferenciaKg.toFixed(2)} kg!`
                            : `¡Le sobra ${resultadoPesaje.diferenciaKg.toFixed(2)} kg!`}
                        </strong>
                      )}
                      <span>{resultadoPesaje.mensaje}</span>
                    </div>
                  </div>
                )}
              </form>

              {/* Checklist de Equipamiento Reglamentario */}
              <div className="pt-4 border-t border-slate-800">
                <h4 className="text-sm font-bold text-white flex items-center space-x-2 mb-3">
                  <ShieldCheck className="w-4 h-4 text-blue-400" />
                  <span>Inspección de Equipo de Protección Obligatorio</span>
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <label className="flex items-center space-x-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={casco}
                      onChange={e => setCasco(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-0"
                    />
                    <span className="text-slate-300">Casco WT</span>
                  </label>

                  <label className="flex items-center space-x-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={peto}
                      onChange={e => setPeto(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-0"
                    />
                    <span className="text-slate-300">Peto Protector</span>
                  </label>

                  <label className="flex items-center space-x-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bucal}
                      onChange={e => setBucal(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-0"
                    />
                    <span className="text-slate-300">Protector Bucal</span>
                  </label>

                  <label className="flex items-center space-x-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={guantes}
                      onChange={e => setGuantes(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-0"
                    />
                    <span className="text-slate-300">Guantes Oficiales</span>
                  </label>

                  <label className="flex items-center space-x-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={espinilleras}
                      onChange={e => setEspinilleras(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-0"
                    />
                    <span className="text-slate-300">Espinilleras</span>
                  </label>

                  <label className="flex items-center space-x-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={empeineras}
                      onChange={e => setEmpeineras(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-0"
                    />
                    <span className="text-slate-300">Empeineras</span>
                  </label>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    onClick={handleGuardarInspeccion}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2 rounded-lg transition shadow flex items-center space-x-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Aprobar Inspección de Equipamiento</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
