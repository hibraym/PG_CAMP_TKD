'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { Shield, CheckCircle2, AlertTriangle, ArrowRight, Play, RotateCcw } from 'lucide-react';

export const JudgeControlView: React.FC = () => {
  const { 
    combates, 
    actualizarPuntosCombate, 
    declararGanadorCombate, 
    cambiarEstadoCombate 
  } = useChampionship();

  const [tatamiSeleccionado, setTatamiSeleccionado] = useState<number>(1);
  const [combateIdActivo, setCombateIdActivo] = useState<string>('');

  const combatesDelTatami = combates.filter(c => c.areaId === tatamiSeleccionado);
  
  // Combate seleccionado o el primero en curso/programado
  const combateSeleccionado = combatesDelTatami.find(c => c.id === combateIdActivo) 
    || combatesDelTatami.find(c => c.estado === 'EN_CURSO') 
    || combatesDelTatami.find(c => c.estado === 'PROGRAMADO' || c.estado === 'LLAMADO')
    || combatesDelTatami[0];

  const sumarPuntosRojo = (delta: number) => {
    if (!combateSeleccionado) return;
    actualizarPuntosCombate(
      combateSeleccionado.id, 
      combateSeleccionado.puntajeRojo + delta, 
      combateSeleccionado.puntajeAzul
    );
  };

  const sumarPuntosAzul = (delta: number) => {
    if (!combateSeleccionado) return;
    actualizarPuntosCombate(
      combateSeleccionado.id, 
      combateSeleccionado.puntajeRojo, 
      combateSeleccionado.puntajeAzul + delta
    );
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Selector de Tatami y Combate */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3 w-full md:w-auto">
          <Shield className="w-6 h-6 text-amber-400" />
          <div>
            <h2 className="text-base font-bold text-white">Mesa de Juez & Asistente Técnico</h2>
            <p className="text-xs text-slate-400">Control oficial de tatami y validación de resultados</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
          {/* Selector de Tatami */}
          <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
            {[1, 2, 3].map(t => (
              <button
                key={t}
                onClick={() => {
                  setTatamiSeleccionado(t);
                  setCombateIdActivo('');
                }}
                className={`px-3 py-1 text-xs font-bold rounded ${
                  tatamiSeleccionado === t
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Área {t}
              </button>
            ))}
          </div>

          {/* Selector de Pelea en el Tatami */}
          <select
            value={combateSeleccionado?.id || ''}
            onChange={(e) => setCombateIdActivo(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-white text-xs rounded px-3 py-1.5 focus:outline-none"
          >
            {combatesDelTatami.map(c => (
              <option key={c.id} value={c.id}>
                Pelea #{c.numeroCombate} (Ronda {c.ronda}) - [{c.estado}]
              </option>
            ))}
          </select>
        </div>
      </div>

      {combateSeleccionado ? (
        <div className="space-y-6">
          {/* Barra de Estado del Combate */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between flex-wrap gap-3">
            <div>
              <span className="text-xs font-semibold text-amber-400 uppercase tracking-wide">
                Categoría: {combateSeleccionado.categoriaId.replace('_', ' ')} • Área {combateSeleccionado.areaId}
              </span>
              <h3 className="text-xl font-black text-white">
                Combate #{combateSeleccionado.numeroCombate} (Ronda {combateSeleccionado.ronda})
              </h3>
            </div>

            <div className="flex items-center space-x-2">
              <span className={`text-xs px-2.5 py-1 rounded font-bold uppercase ${
                combateSeleccionado.estado === 'EN_CURSO' ? 'bg-emerald-600 text-white animate-pulse' :
                combateSeleccionado.estado === 'FINALIZADO' ? 'bg-slate-700 text-slate-300' :
                'bg-amber-600/90 text-white'
              }`}>
                {combateSeleccionado.estado}
              </span>

              {combateSeleccionado.estado !== 'EN_CURSO' && combateSeleccionado.estado !== 'FINALIZADO' && (
                <button
                  onClick={() => cambiarEstadoCombate(combateSeleccionado.id, 'EN_CURSO')}
                  className="flex items-center space-x-1 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 rounded text-xs font-bold transition"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Iniciar Pelea</span>
                </button>
              )}
            </div>
          </div>

          {/* Marcador Principal de Competencia (Dual Chong / Hong) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Esquina Azul (Chong) */}
            <div className="bg-slate-900 border-2 border-blue-600 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-blue-900/60 pb-3 mb-4">
                  <span className="px-3 py-1 bg-blue-600 text-white text-xs font-black rounded uppercase tracking-wider">
                    CHONG (AZUL)
                  </span>
                  <span className="text-xs text-blue-300 font-medium">
                    {combateSeleccionado.clubAzulNombre || 'Sin club'}
                  </span>
                </div>
                <h4 className="text-xl font-black text-white truncate">
                  {combateSeleccionado.nombreAzul || 'Por definir (Pase o TBD)'}
                </h4>
              </div>

              {/* Puntos y Controles */}
              <div className="my-6 text-center">
                <div className="text-6xl font-black font-mono text-blue-400 mb-4">
                  {combateSeleccionado.puntajeAzul}
                </div>

                {/* Botones de Puntuación WT */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => sumarPuntosAzul(1)}
                    className="bg-blue-900/80 hover:bg-blue-800 text-white font-bold py-2 rounded text-xs transition"
                  >
                    +1 Puño
                  </button>
                  <button
                    onClick={() => sumarPuntosAzul(2)}
                    className="bg-blue-800 hover:bg-blue-700 text-white font-bold py-2 rounded text-xs transition"
                  >
                    +2 Peto
                  </button>
                  <button
                    onClick={() => sumarPuntosAzul(3)}
                    className="bg-blue-700 hover:bg-blue-600 text-white font-bold py-2 rounded text-xs transition"
                  >
                    +3 Cabeza
                  </button>
                  <button
                    onClick={() => sumarPuntosAzul(4)}
                    className="bg-blue-900/90 hover:bg-blue-800 text-white font-bold py-2 rounded text-xs transition"
                  >
                    +4 Giro Peto
                  </button>
                  <button
                    onClick={() => sumarPuntosAzul(5)}
                    className="bg-blue-800/90 hover:bg-blue-700 text-white font-bold py-2 rounded text-xs transition"
                  >
                    +5 Giro Cabeza
                  </button>
                  <button
                    onClick={() => sumarPuntosAzul(-1)}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2 rounded text-xs transition flex items-center justify-center"
                    title="Corregir -1 punto"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1" /> -1
                  </button>
                </div>

                {/* Gam-Jeom a favor de Azul (Penalización a Rojo) */}
                <button
                  onClick={() => sumarPuntosAzul(1)}
                  className="w-full mt-2 bg-amber-600/80 hover:bg-amber-600 text-white font-bold py-1.5 rounded text-xs transition"
                >
                  Gam-jeom a Hong (+1 a Chong)
                </button>
              </div>

              {/* Botón Ganador Azul */}
              <button
                disabled={combateSeleccionado.estado === 'FINALIZADO'}
                onClick={() => declararGanadorCombate(combateSeleccionado.id, 'AZUL', 'PUNTOS')}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white font-extrabold rounded-lg shadow-md transition text-sm flex items-center justify-center space-x-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Declarar Ganador CHONG (Azul)</span>
              </button>
            </div>

            {/* Esquina Roja (Hong) */}
            <div className="bg-slate-900 border-2 border-red-600 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-red-900/60 pb-3 mb-4">
                  <span className="px-3 py-1 bg-red-600 text-white text-xs font-black rounded uppercase tracking-wider">
                    HONG (ROJO)
                  </span>
                  <span className="text-xs text-red-300 font-medium">
                    {combateSeleccionado.clubRojoNombre || 'Sin club'}
                  </span>
                </div>
                <h4 className="text-xl font-black text-white truncate">
                  {combateSeleccionado.nombreRojo || 'Por definir (Pase o TBD)'}
                </h4>
              </div>

              {/* Puntos y Controles */}
              <div className="my-6 text-center">
                <div className="text-6xl font-black font-mono text-red-400 mb-4">
                  {combateSeleccionado.puntajeRojo}
                </div>

                {/* Botones de Puntuación WT */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => sumarPuntosRojo(1)}
                    className="bg-red-900/80 hover:bg-red-800 text-white font-bold py-2 rounded text-xs transition"
                  >
                    +1 Puño
                  </button>
                  <button
                    onClick={() => sumarPuntosRojo(2)}
                    className="bg-red-800 hover:bg-red-700 text-white font-bold py-2 rounded text-xs transition"
                  >
                    +2 Peto
                  </button>
                  <button
                    onClick={() => sumarPuntosRojo(3)}
                    className="bg-red-700 hover:bg-red-600 text-white font-bold py-2 rounded text-xs transition"
                  >
                    +3 Cabeza
                  </button>
                  <button
                    onClick={() => sumarPuntosRojo(4)}
                    className="bg-red-900/90 hover:bg-red-800 text-white font-bold py-2 rounded text-xs transition"
                  >
                    +4 Giro Peto
                  </button>
                  <button
                    onClick={() => sumarPuntosRojo(5)}
                    className="bg-red-800/90 hover:bg-red-700 text-white font-bold py-2 rounded text-xs transition"
                  >
                    +5 Giro Cabeza
                  </button>
                  <button
                    onClick={() => sumarPuntosRojo(-1)}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2 rounded text-xs transition flex items-center justify-center"
                    title="Corregir -1 punto"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1" /> -1
                  </button>
                </div>

                {/* Gam-Jeom a favor de Rojo (Penalización a Azul) */}
                <button
                  onClick={() => sumarPuntosRojo(1)}
                  className="w-full mt-2 bg-amber-600/80 hover:bg-amber-600 text-white font-bold py-1.5 rounded text-xs transition"
                >
                  Gam-jeom a Chong (+1 a Hong)
                </button>
              </div>

              {/* Botón Ganador Rojo */}
              <button
                disabled={combateSeleccionado.estado === 'FINALIZADO'}
                onClick={() => declararGanadorCombate(combateSeleccionado.id, 'ROJO', 'PUNTOS')}
                className="w-full py-3 bg-red-600 hover:bg-red-500 disabled:bg-slate-800 text-white font-extrabold rounded-lg shadow-md transition text-sm flex items-center justify-center space-x-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Declarar Ganador HONG (Rojo)</span>
              </button>
            </div>
          </div>

          {/* Información de Cierre de Combate */}
          {combateSeleccionado.estado === 'FINALIZADO' && (
            <div className="bg-emerald-950/60 border border-emerald-600/60 rounded-xl p-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                <div>
                  <h4 className="text-white font-bold">Combate Finalizado Oficialmente</h4>
                  <p className="text-xs text-emerald-300">
                    Ganador: <strong className="text-white">{combateSeleccionado.colorGanador === 'ROJO' ? combateSeleccionado.nombreRojo : combateSeleccionado.nombreAzul}</strong> ({combateSeleccionado.colorGanador}) • Avanzó a la siguiente ronda de la llave.
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  const siguiente = combatesDelTatami.find(c => c.estado !== 'FINALIZADO');
                  if (siguiente) setCombateIdActivo(siguiente.id);
                }}
                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2 rounded-lg transition"
              >
                <span>Siguiente Pelea</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400">
          No hay combates programados en esta área de tatami.
        </div>
      )}
    </div>
  );
};
