'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import {
  Scale,
  CheckCircle2,
  Search,
  AlertTriangle,
  FileCheck2,
  Filter,
} from 'lucide-react';

export const PesajeView: React.FC = () => {
  const { competidores, inscripciones, pesajes, clubes, registrarPesaje } = useChampionship();

  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'TODOS' | 'PESADO' | 'PENDIENTE'>('TODOS');
  const [inscripcionSeleccionadaId, setInscripcionSeleccionadaId] = useState<string>(
    inscripciones[0]?.id || ''
  );
  const [pesoBalanza, setPesoBalanza] = useState<number>(
    inscripciones[0]?.pesoDeclarado || 51.5
  );
  const [observaciones, setObservaciones] = useState('');
  const [mensajePesaje, setMensajePesaje] = useState<{ tipo: 'ok' | 'alerta'; texto: string } | null>(
    null
  );

  const inscripcionActual =
    inscripciones.find((i) => i.id === inscripcionSeleccionadaId) || inscripciones[0];
  const atletaActual = inscripcionActual
    ? competidores.find((c) => c.id === inscripcionActual.competidorId)
    : null;
  const clubActual = atletaActual ? clubes.find((c) => c.id === atletaActual.clubId) : null;
  const pesajeActual = inscripcionActual ? pesajes[inscripcionActual.id] : null;

  const totalPesados = inscripciones.filter((i) => pesajes[i.id]?.pesajeAprobado).length;

  const handleGuardarPesaje = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inscripcionActual) return;
    const aprobado = registrarPesaje(inscripcionActual.id, Number(pesoBalanza), observaciones);
    setMensajePesaje(
      aprobado
        ? {
            tipo: 'ok',
            texto: '¡Pesaje validado y atleta habilitado oficialmente para la competencia!',
          }
        : {
            tipo: 'alerta',
            texto: 'Atleta observado: Peso fuera del límite de la división reglamentaria.',
          }
    );
  };

  const listaFiltrada = inscripciones.filter((insc) => {
    const at = competidores.find((c) => c.id === insc.competidorId);
    if (!at) return false;
    const p = pesajes[insc.id];

    if (filtroEstado === 'PESADO' && !p?.pesajeAprobado) return false;
    if (filtroEstado === 'PENDIENTE' && p?.pesajeAprobado) return false;

    const query = terminoBusqueda.toLowerCase();
    return (
      at.nombre.toLowerCase().includes(query) ||
      at.apellidos.toLowerCase().includes(query) ||
      at.ci.toLowerCase().includes(query)
    );
  });

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Cabecera */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-400 block mb-1">
            Módulo de Control • Submódulo Pesaje
          </span>
          <h2 className="text-2xl font-black text-white flex items-center space-x-2">
            <Scale className="w-6 h-6 text-amber-400" />
            <span>Mesa de Pesaje Oficial en Báscula</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Validación de tolerancia de peso reglamentaria y acreditación documental del competidor
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-center">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Pesados</span>
            <span className="text-sm font-black text-emerald-400 font-mono">
              {totalPesados} / {inscripciones.length}
            </span>
          </div>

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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Lista de Atletas */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 gap-2">
            <h3 className="text-sm font-bold text-white">
              Inscritos ({listaFiltrada.length})
            </h3>
            <div className="flex items-center space-x-1 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={filtroEstado}
                onChange={(e) =>
                  setFiltroEstado(e.target.value as 'TODOS' | 'PESADO' | 'PENDIENTE')
                }
                className="bg-slate-950 border border-slate-700 text-slate-200 text-[11px] rounded px-2 py-1 focus:outline-none"
              >
                <option value="TODOS">Todos</option>
                <option value="PESADO">Pesados</option>
                <option value="PENDIENTE">Pendientes</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {listaFiltrada.map((insc) => {
              const at = competidores.find((c) => c.id === insc.competidorId);
              if (!at) return null;
              const cl = clubes.find((c) => c.id === at.clubId);
              const p = pesajes[insc.id];
              const seleccionado = insc.id === (inscripcionActual?.id || '');

              return (
                <div
                  key={insc.id}
                  onClick={() => {
                    setInscripcionSeleccionadaId(insc.id);
                    setPesoBalanza(p ? p.pesoOficialKg : at.pesoDeclaradoKg);
                    setObservaciones(p?.observaciones || '');
                    setMensajePesaje(null);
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
                        PESADO ({p.pesoOficialKg} kg)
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
            {listaFiltrada.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-8">
                No se encontraron competidores con ese criterio.
              </p>
            )}
          </div>
        </div>

        {/* Ficha de Pesaje Oficial */}
        {atletaActual && inscripcionActual && (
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
                  Club: <strong className="text-white">{clubActual?.nombre}</strong> | CI:{' '}
                  {atletaActual.ci} | Cinturón: {atletaActual.gradoCinturon}
                </p>
              </div>
              <div className="sm:text-right">
                <span className="text-xs text-slate-400 block">Categoría Asignada</span>
                <span className="text-xs font-bold bg-slate-800 text-amber-300 px-2.5 py-1 rounded inline-block mt-1">
                  {inscripcionActual.categoriaId.replace('_', ' ')}
                </span>
              </div>
            </div>

            {/* Datos de documentación verificada */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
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
                  <strong className="text-amber-300 font-mono">{atletaActual.pesoDeclaradoKg} kg</strong>
                </div>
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
                    Tolerancia según reglamento WT: Exacto al límite de la división de peso
                  </span>
                </div>

                <div className="flex items-center space-x-3">
                  <input
                    type="number"
                    step="0.05"
                    required
                    value={pesoBalanza}
                    onChange={(e) => setPesoBalanza(parseFloat(e.target.value))}
                    className="w-32 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xl font-black text-center text-amber-400 font-mono focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-lg transition shadow-md flex items-center space-x-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Validar Peso</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Observaciones de Báscula (opcional):
                </label>
                <input
                  type="text"
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Ej. Primer intento conforme / Solicita segundo pesaje..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              {mensajePesaje && (
                <div
                  className={`p-3.5 rounded-xl text-xs font-medium flex items-start space-x-2 border ${
                    mensajePesaje.tipo === 'ok'
                      ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-300'
                      : 'bg-amber-950/60 border-amber-600/60 text-amber-300'
                  }`}
                >
                  {mensajePesaje.tipo === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  )}
                  <span>{mensajePesaje.texto}</span>
                </div>
              )}

              {pesajeActual && (
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 text-xs flex flex-wrap items-center justify-between gap-2 text-slate-300">
                  <span>
                    Último registro:{' '}
                    <strong className="text-white font-mono">{pesajeActual.pesoOficialKg} kg</strong>
                  </span>
                  <span>Hora: {pesajeActual.fechaPesaje || 'Registrado'}</span>
                  <span
                    className={`font-bold ${
                      pesajeActual.habilitado ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {pesajeActual.habilitado ? 'HABILITADO PARA COMBATE' : 'OBSERVADO'}
                  </span>
                </div>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
