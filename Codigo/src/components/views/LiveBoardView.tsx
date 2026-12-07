'use client';

import React from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { Trophy, Clock, Bell, UserCheck, Flame, Award } from 'lucide-react';

export const LiveBoardView: React.FC = () => {
  const {
    campeonato,
    combates,
    rankingClubesKyorugui,
    rankingClubesPoomsae,
    cambiarEstadoCombate,
  } = useChampionship();

  // Filtrar combates por tatami
  const tatamis = [1, 2, 3];

  return (
    <div className="space-y-8 p-4 sm:p-6 max-w-7xl mx-auto">
      {/* Banner de Sede y Estado */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-700/60 rounded-xl p-5 shadow-lg flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <Flame className="w-4 h-4 text-amber-500 animate-pulse" />
            <span>Coliseo Cerrado Julio Borelli Viterito</span>
            <span className="text-slate-500">•</span>
            <span className="text-emerald-400">Jornada Activa en Vivo</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white mt-1">
            {campeonato.nombre}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            Áreas de competencia en paralelo: <strong className="text-white">{campeonato.numeroTatamis} Tatamis</strong> | Fecha oficial:{' '}
            {campeonato.fechaFinEvento && campeonato.fechaFinEvento !== campeonato.fecha
              ? `${campeonato.fecha} al ${campeonato.fechaFinEvento}`
              : campeonato.fecha}
          </p>
        </div>

        {/* Alerta de Llamados sin micrófono */}
        <div className="bg-blue-950/60 border border-blue-600/40 rounded-lg p-3 max-w-sm flex items-start space-x-3">
          <Bell className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0 animate-bounce" />
          <div className="text-xs">
            <strong className="text-blue-300 block font-bold">Pantalla de Llamados en Tiempo Real</strong>
            <span className="text-slate-300">
              Notificación visual para atletas y entrenadores ante el ruido ambiente del coliseo.
            </span>
          </div>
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
            const combatesArea = combates.filter(c => c.areaId === areaNum);
            const combateEnCurso = combatesArea.find(c => c.estado === 'EN_CURSO');
            const combateSiguiente = combatesArea.find(c => c.estado === 'LLAMADO' || c.estado === 'PROGRAMADO');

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
                          Ronda {combateEnCurso.ronda} • Categoría {combateEnCurso.categoriaId.replace('_', ' ')}
                        </span>
                      </div>

                      {/* Marcador Peto Rojo (Hong) vs Peto Azul (Chong) */}
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        {/* Esquina Azul (Chong) */}
                        <div className="bg-blue-950/70 border-2 border-blue-600 rounded-lg p-3 text-center">
                          <span className="text-[10px] font-black uppercase tracking-wider text-blue-400 block mb-1">
                            CHONG (Azul)
                          </span>
                          <p className="font-bold text-white text-sm truncate" title={combateEnCurso.nombreAzul || 'Atleta Azul'}>
                            {combateEnCurso.nombreAzul || 'Por definir'}
                          </p>
                          <span className="text-[11px] text-blue-300/80 block truncate">
                            {combateEnCurso.clubAzulNombre || 'Club'}
                          </span>
                          <div className="mt-2 text-3xl font-black text-blue-400 font-mono">
                            {combateEnCurso.puntajeAzul}
                          </div>
                        </div>

                        {/* Esquina Roja (Hong) */}
                        <div className="bg-red-950/70 border-2 border-red-600 rounded-lg p-3 text-center">
                          <span className="text-[10px] font-black uppercase tracking-wider text-red-400 block mb-1">
                            HONG (Rojo)
                          </span>
                          <p className="font-bold text-white text-sm truncate" title={combateEnCurso.nombreRojo || 'Atleta Rojo'}>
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
                      {combateSiguiente && (
                        <button
                          onClick={() => cambiarEstadoCombate(combateSiguiente.id, 'EN_CURSO')}
                          className="mt-3 text-xs bg-blue-600 hover:bg-blue-500 text-white font-semibold px-3 py-1.5 rounded transition"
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
                        {combateSiguiente.nombreAzul || 'TBD'} vs {combateSiguiente.nombreRojo || 'TBD'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Medallero y Ranking Oficial de Clubes (ADTKDLP) dividido en Kyorugui y Poomsae */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-800 gap-2">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <Award className="w-5 h-5 text-amber-400" />
              <span>Ranking y Medallero Oficial de Clubes (Kyorugui y Poomsae)</span>
            </h3>
            <p className="text-xs text-slate-400">
              Puntuación reglamentaria: Oro (15 pts), Plata (7 pts), Bronce (3 pts)
            </p>
          </div>
          <span className="text-xs bg-slate-800 text-amber-300 font-mono px-2.5 py-1 rounded border border-slate-700">
            Actualización Automática
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {[
            {
              titulo: 'Ranking Kyorugui (Combate)',
              badge: 'Kyorugui',
              badgeClase: 'bg-sky-950/80 text-sky-300 border-sky-700/70',
              bordeClase: 'border-sky-800/40',
              lista: rankingClubesKyorugui,
            },
            {
              titulo: 'Ranking Poomsae (Formas)',
              badge: 'Poomsae',
              badgeClase: 'bg-fuchsia-950/80 text-fuchsia-300 border-fuchsia-700/70',
              bordeClase: 'border-fuchsia-800/40',
              lista: rankingClubesPoomsae,
            },
          ].map((grupo) => (
            <div
              key={grupo.badge}
              className={`bg-slate-950/60 border ${grupo.bordeClase} rounded-xl p-3.5 space-y-3`}
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-black text-white">{grupo.titulo}</h4>
                <span
                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${grupo.badgeClase}`}
                >
                  {grupo.badge}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 text-[11px] uppercase font-semibold">
                    <tr>
                      <th className="py-2 px-2.5">Puesto</th>
                      <th className="py-2 px-2.5">Club / Dojang</th>
                      <th className="py-2 px-2 text-center">Oro</th>
                      <th className="py-2 px-2 text-center">Plata</th>
                      <th className="py-2 px-2 text-center">Bronce</th>
                      <th className="py-2 px-2.5 text-right font-black text-amber-400">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300">
                    {grupo.lista.map((club, idx) => (
                      <tr key={club.clubId} className="hover:bg-slate-800/50 transition">
                        <td className="py-2 px-2.5 font-bold whitespace-nowrap">
                          {idx === 0 ? '🥇 1º' : idx === 1 ? '🥈 2º' : idx === 2 ? '🥉 3º' : `${idx + 1}º`}
                        </td>
                        <td className="py-2 px-2.5">
                          <div className="font-semibold text-white">{club.clubNombre}</div>
                          <div className="text-[10px] text-slate-400">{club.municipioNombre}</div>
                        </td>
                        <td className="py-2 px-2 text-center font-mono font-bold text-amber-400">
                          {club.medallasOro}
                        </td>
                        <td className="py-2 px-2 text-center font-mono font-bold text-slate-300">
                          {club.medallasPlata}
                        </td>
                        <td className="py-2 px-2 text-center font-mono font-bold text-amber-600">
                          {club.medallasBronce}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono font-black text-amber-400">
                          {club.puntosTotales}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
