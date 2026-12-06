'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { Clock, Bell, Flame, CalendarClock, Filter, Printer } from 'lucide-react';

export const HorariosReportView: React.FC = () => {
  const { campeonato, combates, usuarioActual, cambiarEstadoCombate } = useChampionship();

  const [filtroArea, setFiltroArea] = useState<string>('TODAS');
  const [filtroEstado, setFiltroEstado] = useState<string>('TODOS');

  const puedeIniciarCombate =
    usuarioActual.rol === 'ADMINISTRADOR' || usuarioActual.rol === 'ASISTENTE_TECNICO_JUEZ';

  const tatamis = Array.from({ length: campeonato.numeroTatamis || 3 }, (_, i) => i + 1);

  const combatesFiltrados = combates
    .filter((c) => (filtroArea === 'TODAS' ? true : c.areaId === Number(filtroArea)))
    .filter((c) => (filtroEstado === 'TODOS' ? true : c.estado === filtroEstado))
    .sort((a, b) => a.numeroCombate - b.numeroCombate);

  const getBadgeEstado = (estado: string) => {
    switch (estado) {
      case 'EN_CURSO':
        return 'bg-emerald-950 text-emerald-300 border-emerald-700';
      case 'LLAMADO':
        return 'bg-amber-950 text-amber-300 border-amber-700';
      case 'FINALIZADO':
        return 'bg-slate-800 text-slate-300 border-slate-700';
      default:
        return 'bg-blue-950 text-blue-300 border-blue-800';
    }
  };

  return (
    <div className="space-y-8 p-4 sm:p-6 max-w-7xl mx-auto">
      {/* Banner de Sede y Reporte de Horarios */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-700/60 rounded-xl p-5 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <Flame className="w-4 h-4 text-amber-500 animate-pulse" />
            <span>Módulo de Reportes • Submódulo Horarios</span>
            <span className="text-slate-500">•</span>
            <span className="text-emerald-400">Jornada Activa</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white mt-1">
            Horarios, Tatamis en Vivo y Cronograma de Combates
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            {campeonato.lugar} • <strong className="text-white">{campeonato.numeroTatamis} Tatamis</strong> | Fecha oficial:{' '}
            {campeonato.fechaFinEvento && campeonato.fechaFinEvento !== campeonato.fecha
              ? `${campeonato.fecha} al ${campeonato.fechaFinEvento}`
              : campeonato.fecha}
          </p>
        </div>

        <div className="flex items-center space-x-3 print:hidden">
          <div className="bg-blue-950/60 border border-blue-600/40 rounded-lg p-2.5 max-w-xs hidden lg:flex items-start space-x-2.5">
            <Bell className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0 animate-bounce" />
            <div className="text-[11px]">
              <strong className="text-blue-300 block font-bold">Llamados en Tiempo Real</strong>
              <span className="text-slate-300">Notificación visual por tatami.</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 px-3.5 py-2 rounded-lg text-xs font-bold transition shadow-sm"
          >
            <Printer className="w-4 h-4 text-blue-400" />
            <span>Imprimir Horarios</span>
          </button>
        </div>
      </div>

      {/* Áreas de Competencia en Paralelo (Tatamis) */}
      <div>
        <h3 className="text-lg font-bold text-white flex items-center space-x-2 mb-4">
          <Clock className="w-5 h-5 text-blue-400" />
          <span>Tatamis Oficiales en Desarrollo</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {tatamis.map((areaNum) => {
            const combatesArea = combates.filter((c) => c.areaId === areaNum);
            const combateEnCurso = combatesArea.find((c) => c.estado === 'EN_CURSO');
            const combateSiguiente = combatesArea.find(
              (c) => c.estado === 'LLAMADO' || c.estado === 'PROGRAMADO'
            );

            return (
              <div
                key={areaNum}
                className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg flex flex-col"
              >
                {/* Cabecera del Tatami */}
                <div className="bg-slate-950 px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="font-extrabold text-sm text-white uppercase tracking-wider">
                      Área {areaNum} (Tatami {areaNum})
                    </span>
                  </div>
                  <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">
                    {combateEnCurso ? `Pelea #${combateEnCurso.numeroCombate}` : 'En espera'}
                  </span>
                </div>

                {/* Combate Actual */}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  {combateEnCurso ? (
                    <div>
                      <div className="text-center mb-3">
                        <span className="text-xs font-semibold text-amber-400 uppercase tracking-wide">
                          Ronda {combateEnCurso.ronda} • Categoría{' '}
                          {combateEnCurso.categoriaId.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div className="bg-blue-950/70 border-2 border-blue-600 rounded-lg p-3 text-center">
                          <span className="text-[10px] font-black uppercase tracking-wider text-blue-400 block mb-1">
                            CHONG (Azul)
                          </span>
                          <p
                            className="font-bold text-white text-sm truncate"
                            title={combateEnCurso.nombreAzul || 'Atleta Azul'}
                          >
                            {combateEnCurso.nombreAzul || 'Por definir'}
                          </p>
                          <span className="text-[11px] text-blue-300/80 block truncate">
                            {combateEnCurso.clubAzulNombre || 'Club'}
                          </span>
                          <div className="mt-2 text-3xl font-black text-blue-400 font-mono">
                            {combateEnCurso.puntajeAzul}
                          </div>
                        </div>

                        <div className="bg-red-950/70 border-2 border-red-600 rounded-lg p-3 text-center">
                          <span className="text-[10px] font-black uppercase tracking-wider text-red-400 block mb-1">
                            HONG (Rojo)
                          </span>
                          <p
                            className="font-bold text-white text-sm truncate"
                            title={combateEnCurso.nombreRojo || 'Atleta Rojo'}
                          >
                            {combateEnCurso.nombreRojo || 'Por definir'}
                          </p>
                          <span className="text-[11px] text-red-300/80 block truncate">
                            {combateEnCurso.clubRojoNombre || 'Club'}
                          </span>
                          <div className="mt-2 text-3xl font-black text-red-400 font-mono">
                            {combateEnCurso.puntajeRojo}
                          </div>
                        </div>
                      </div>

                      <div className="text-center text-xs text-emerald-400 font-semibold bg-emerald-950/40 py-1.5 rounded border border-emerald-800/40">
                        Combate en desarrollo • Hora estimada: {combateEnCurso.horaEstimada}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <p className="text-sm">No hay combate activo en este momento.</p>
                      {combateSiguiente && puedeIniciarCombate && (
                        <button
                          onClick={() => cambiarEstadoCombate(combateSiguiente.id, 'EN_CURSO')}
                          className="mt-3 text-xs bg-blue-600 hover:bg-blue-500 text-white font-semibold px-3 py-1.5 rounded transition print:hidden"
                        >
                          Iniciar Combate #{combateSiguiente.numeroCombate}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Siguiente en llamado */}
                  {combateSiguiente && (
                    <div className="mt-4 pt-3 border-t border-slate-800 text-xs">
                      <div className="flex items-center justify-between text-slate-400 mb-1">
                        <span className="font-semibold text-amber-400 flex items-center space-x-1">
                          <Bell className="w-3.5 h-3.5" />
                          <span>Próximo Llamado (#{combateSiguiente.numeroCombate}):</span>
                        </span>
                        <span>{combateSiguiente.horaEstimada}</span>
                      </div>
                      <p className="text-slate-300 font-medium truncate">
                        {combateSiguiente.nombreAzul || 'TBD'} vs{' '}
                        {combateSiguiente.nombreRojo || 'TBD'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cronograma Detallado de Horarios */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-4 border-b border-slate-800 gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <CalendarClock className="w-5 h-5 text-blue-400" />
              <span>Cronograma Oficial de Combates ({combatesFiltrados.length})</span>
            </h3>
            <p className="text-xs text-slate-400">
              Programación horaria por área de combate y estado de desarrollo
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs print:hidden">
            <div className="flex items-center space-x-1.5 text-slate-400">
              <Filter className="w-3.5 h-3.5" />
              <span>Filtros:</span>
            </div>
            <select
              value={filtroArea}
              onChange={(e) => setFiltroArea(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
            >
              <option value="TODAS">Todos los Tatamis</option>
              {tatamis.map((a) => (
                <option key={a} value={String(a)}>
                  Área / Tatami {a}
                </option>
              ))}
            </select>

            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
            >
              <option value="TODOS">Todos los Estados</option>
              <option value="PROGRAMADO">Programado</option>
              <option value="LLAMADO">En Llamado</option>
              <option value="EN_CURSO">En Curso</option>
              <option value="FINALIZADO">Finalizado</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase font-semibold">
              <tr>
                <th className="py-2.5 px-3">Pelea #</th>
                <th className="py-2.5 px-3">Hora Est.</th>
                <th className="py-2.5 px-3">Tatami</th>
                <th className="py-2.5 px-3">Categoría / Ronda</th>
                <th className="py-2.5 px-3">CHONG (Azul)</th>
                <th className="py-2.5 px-3">HONG (Rojo)</th>
                <th className="py-2.5 px-3 text-center">Marcador</th>
                <th className="py-2.5 px-3 text-right">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {combatesFiltrados.map((c) => (
                <tr key={c.id} className="hover:bg-slate-800/40 transition">
                  <td className="py-2.5 px-3 font-mono font-bold text-white">
                    #{c.numeroCombate}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-amber-300 font-semibold">
                    {c.horaEstimada}
                  </td>
                  <td className="py-2.5 px-3 font-semibold">Área {c.areaId}</td>
                  <td className="py-2.5 px-3">
                    <span className="font-bold text-slate-200 block">
                      {c.categoriaId.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] text-slate-400">Ronda {c.ronda}</span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="text-blue-300 font-semibold block">
                      {c.nombreAzul || 'Por definir / Bye'}
                    </span>
                    <span className="text-[10px] text-slate-500">{c.clubAzulNombre || ''}</span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="text-red-300 font-semibold block">
                      {c.nombreRojo || 'Por definir / Bye'}
                    </span>
                    <span className="text-[10px] text-slate-500">{c.clubRojoNombre || ''}</span>
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono font-bold">
                    <span className="text-blue-400">{c.puntajeAzul}</span>
                    <span className="text-slate-500 mx-1">-</span>
                    <span className="text-red-400">{c.puntajeRojo}</span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${getBadgeEstado(
                        c.estado
                      )}`}
                    >
                      {c.estado.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
              {combatesFiltrados.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No hay combates programados para los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
