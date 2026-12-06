'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { Trophy, RefreshCw, CheckCircle, Printer } from 'lucide-react';

export const BracketsView: React.FC = () => {
  const { combates, usuarioActual, generarLlavesParaCategoria } = useChampionship();

  const esAdministrador = usuarioActual.rol === 'ADMINISTRADOR';

  // Obtener las categorías que tienen combates
  const categoriasDisponibles = Array.from(new Set(combates.map(c => c.categoriaId)));
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<string>(
    categoriasDisponibles[0] || 'CADETE_WELTER'
  );

  const combatesCategoria = combates.filter(c => c.categoriaId === categoriaSeleccionada);
  
  // Agrupar combates por ronda
  const rondas = Array.from(new Set(combatesCategoria.map(c => c.ronda))).sort((a, b) => a - b);
  const maxRonda = Math.max(...rondas, 1);

  const getNombreRonda = (ronda: number, totalRondas: number) => {
    if (ronda === totalRondas) return 'GRAN FINAL';
    if (ronda === totalRondas - 1) return 'SEMIFINALES';
    if (ronda === totalRondas - 2) return 'CUARTOS DE FINAL';
    return `RONDA PRELIMINAR ${ronda}`;
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Encabezado y Filtros */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 block mb-1">
            Módulo de Reportes • Submódulo Llaves
          </span>
          <h2 className="text-xl font-black text-white flex items-center space-x-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span>Llaves de Eliminación Directa (Brackets WT)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Algoritmo oficial con distribución de byes y protección de compañeros de club
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end print:hidden">
          <label className="text-xs text-slate-400">Categoría:</label>
          <select
            value={categoriaSeleccionada}
            onChange={(e) => setCategoriaSeleccionada(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-white text-xs font-semibold rounded px-3 py-1.5 focus:outline-none"
          >
            {categoriasDisponibles.map(cat => (
              <option key={cat} value={cat}>
                {cat.replace('_', ' ')}
              </option>
            ))}
          </select>

          {esAdministrador ? (
            <button
              onClick={() => generarLlavesParaCategoria(categoriaSeleccionada, 1)}
              className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3 py-1.5 rounded transition shadow"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Regenerar Llave</span>
            </button>
          ) : (
            <span className="text-[11px] bg-slate-800 text-slate-300 px-2.5 py-1.5 rounded border border-slate-700 font-semibold flex items-center space-x-1">
              <span>👀</span>
              <span>Modo Consulta</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold px-3 py-1.5 rounded transition"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-400" />
            <span>Imprimir</span>
          </button>
        </div>
      </div>

      {/* Visualizador Gráfico de Llaves (Árbol de Rondas) */}
      {combatesCategoria.length > 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 overflow-x-auto shadow-2xl">
          <div className="flex items-start space-x-8 min-w-[700px] justify-around">
            {rondas.map((rondaNum) => {
              const combatesEnRonda = combatesCategoria
                .filter(c => c.ronda === rondaNum)
                .sort((a, b) => a.posicionEnRonda - b.posicionEnRonda);

              return (
                <div key={rondaNum} className="flex-1 flex flex-col items-center space-y-6">
                  {/* Título de la Ronda */}
                  <div className="bg-slate-950 px-3 py-1 rounded-full border border-slate-800 text-[11px] font-black uppercase tracking-wider text-amber-400 text-center w-full shadow">
                    {getNombreRonda(rondaNum, maxRonda)}
                  </div>

                  {/* Lista de Enfrentamientos en la Ronda */}
                  <div className="flex flex-col justify-around w-full h-full space-y-8 my-auto">
                    {combatesEnRonda.map((combate) => {
                      const esFinal = rondaNum === maxRonda;
                      const ganoAzul = combate.colorGanador === 'AZUL';
                      const ganoRojo = combate.colorGanador === 'ROJO';

                      return (
                        <div
                          key={combate.id}
                          className={`bg-slate-950 border rounded-xl overflow-hidden shadow-md transition ${
                            esFinal ? 'border-amber-500/70 ring-1 ring-amber-500/30' : 'border-slate-800'
                          }`}
                        >
                          {/* Datos del combate: # y hora */}
                          <div className="bg-slate-900 px-3 py-1 text-[10px] text-slate-400 flex items-center justify-between border-b border-slate-800">
                            <span className="font-bold text-slate-300">Pelea #{combate.numeroCombate}</span>
                            <span>Área {combate.areaId} • {combate.horaEstimada}</span>
                          </div>

                          {/* Esquina Azul (Chong) */}
                          <div className={`p-2.5 flex items-center justify-between text-xs border-b border-slate-800/80 transition ${
                            ganoAzul ? 'bg-blue-950/60 font-black text-white' : 'text-slate-300'
                          }`}>
                            <div className="flex items-center space-x-2 truncate">
                              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 flex-shrink-0" />
                              <div className="truncate">
                                <p className="truncate font-semibold text-xs">
                                  {combate.nombreAzul || <span className="italic text-slate-500">Pase libre / TBD</span>}
                                </p>
                                <span className="text-[10px] text-slate-400 block truncate">
                                  {combate.clubAzulNombre || ''}
                                </span>
                              </div>
                            </div>
                            <span className="font-mono font-bold text-sm ml-2 text-blue-400">
                              {combate.puntajeAzul}
                            </span>
                          </div>

                          {/* Esquina Roja (Hong) */}
                          <div className={`p-2.5 flex items-center justify-between text-xs transition ${
                            ganoRojo ? 'bg-red-950/60 font-black text-white' : 'text-slate-300'
                          }`}>
                            <div className="flex items-center space-x-2 truncate">
                              <span className="w-2.5 h-2.5 rounded-full bg-red-500 flex-shrink-0" />
                              <div className="truncate">
                                <p className="truncate font-semibold text-xs">
                                  {combate.nombreRojo || <span className="italic text-slate-500">Pase libre / TBD</span>}
                                </p>
                                <span className="text-[10px] text-slate-400 block truncate">
                                  {combate.clubRojoNombre || ''}
                                </span>
                              </div>
                            </div>
                            <span className="font-mono font-bold text-sm ml-2 text-red-400">
                              {combate.puntajeRojo}
                            </span>
                          </div>

                          {/* Ganador declarado */}
                          {combate.ganadorId && (
                            <div className="bg-emerald-950/40 text-emerald-400 text-[10px] py-1 px-2 text-center font-bold flex items-center justify-center space-x-1 border-t border-emerald-900/40">
                              <CheckCircle className="w-3 h-3" />
                              <span>Ganador: {combate.colorGanador}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400">
          No hay llaves generadas para esta categoría. Presiona &quot;Regenerar Llave&quot; para crear los enfrentamientos.
        </div>
      )}
    </div>
  );
};
