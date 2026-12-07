'use client';

import React, { useMemo, useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { detectarModalidadCombate } from '@/core/ranking/rankingCalculator';
import { Modalidad, RankingClub } from '@/types';
import {
  Award,
  Trophy,
  Medal,
  Search,
  Printer,
  Building2,
  Swords,
  Sparkles,
} from 'lucide-react';

interface GrupoRankingProps {
  modalidad: Modalidad;
  titulo: string;
  subtitulo: string;
  ranking: RankingClub[];
  busqueda: string;
  totalLlavesCombates: number;
  finalizados: number;
}

const GrupoRankingModalidad: React.FC<GrupoRankingProps> = ({
  modalidad,
  titulo,
  subtitulo,
  ranking,
  busqueda,
  totalLlavesCombates,
  finalizados,
}) => {
  const esPoomsae = modalidad === 'POOMSAE';

  const rankingFiltrado = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return ranking;
    return ranking.filter(
      (c) =>
        c.clubNombre.toLowerCase().includes(q) ||
        c.municipioNombre.toLowerCase().includes(q)
    );
  }, [ranking, busqueda]);

  const totalOro = ranking.reduce((acc, c) => acc + c.medallasOro, 0);
  const totalPlata = ranking.reduce((acc, c) => acc + c.medallasPlata, 0);
  const totalBronce = ranking.reduce((acc, c) => acc + c.medallasBronce, 0);
  const top3 = ranking.slice(0, 3);

  return (
    <section
      className={`bg-slate-900/90 border rounded-2xl p-5 shadow-xl space-y-5 ${
        esPoomsae ? 'border-fuchsia-800/50' : 'border-sky-800/50'
      }`}
    >
      {/* Cabecera del Grupo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-start space-x-3">
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${
              esPoomsae
                ? 'bg-fuchsia-500/15 border-fuchsia-500/40 text-fuchsia-300'
                : 'bg-sky-500/15 border-sky-500/40 text-sky-300'
            }`}
          >
            {esPoomsae ? <Sparkles className="w-5 h-5" /> : <Swords className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-black text-white">{titulo}</h3>
              <span
                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                  esPoomsae
                    ? 'bg-fuchsia-950/80 text-fuchsia-300 border-fuchsia-700/70'
                    : 'bg-sky-950/80 text-sky-300 border-sky-700/70'
                }`}
              >
                {esPoomsae ? 'Poomsae' : 'Kyorugui'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{subtitulo}</p>
          </div>
        </div>

        {/* KPIs rápidos del grupo */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-amber-500/30 text-amber-400 font-bold">
            🥇 Oro: {totalOro}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 font-bold">
            🥈 Plata: {totalPlata}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-amber-800/50 text-amber-500 font-bold">
            🥉 Bronce: {totalBronce}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-emerald-400 font-bold">
            Finalizados: {finalizados}/{totalLlavesCombates}
          </span>
        </div>
      </div>

      {/* Podio Top 3 del Grupo */}
      {top3.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {top3.map((club, idx) => {
            const estilos =
              idx === 0
                ? 'border-amber-500/60 bg-gradient-to-b from-amber-950/40 to-slate-950'
                : idx === 1
                ? 'border-slate-500/50 bg-gradient-to-b from-slate-800/40 to-slate-950'
                : 'border-amber-700/50 bg-gradient-to-b from-amber-950/20 to-slate-950';

            const insignia = idx === 0 ? '🥇 1º Lugar' : idx === 1 ? '🥈 2º Lugar' : '🥉 3º Lugar';

            return (
              <div key={club.clubId} className={`border rounded-xl p-4 shadow-md ${estilos}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                    {insignia}
                  </span>
                  <span className="text-lg font-black font-mono text-amber-400">
                    {club.puntosTotales} pts
                  </span>
                </div>
                <h4 className="text-base font-black text-white mt-2 truncate">{club.clubNombre}</h4>
                <p className="text-xs text-slate-400">{club.municipioNombre}</p>
                <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono">
                  <span className="text-amber-400 font-bold">Oro: {club.medallasOro}</span>
                  <span className="text-slate-300 font-bold">Plata: {club.medallasPlata}</span>
                  <span className="text-amber-600 font-bold">Bronce: {club.medallasBronce}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tabla Completa del Grupo */}
      <div className="overflow-x-auto border border-slate-800 rounded-xl">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-slate-950 text-slate-400 text-xs uppercase font-semibold">
            <tr>
              <th className="py-2.5 px-3">Puesto</th>
              <th className="py-2.5 px-3">Club / Dojang</th>
              <th className="py-2.5 px-3">Municipio</th>
              <th className="py-2.5 px-3 text-center">Oro (15 pts)</th>
              <th className="py-2.5 px-3 text-center">Plata (7 pts)</th>
              <th className="py-2.5 px-3 text-center">Bronce (3 pts)</th>
              <th className="py-2.5 px-3 text-right font-black text-amber-400">Puntaje Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-300">
            {rankingFiltrado.map((club) => {
              const posicionReal = ranking.findIndex((r) => r.clubId === club.clubId);
              return (
                <tr key={club.clubId} className="hover:bg-slate-800/50 transition">
                  <td className="py-2.5 px-3 font-bold">
                    {posicionReal === 0
                      ? '🥇 1º'
                      : posicionReal === 1
                      ? '🥈 2º'
                      : posicionReal === 2
                      ? '🥉 3º'
                      : `${posicionReal + 1}º`}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-white">{club.clubNombre}</td>
                  <td className="py-2.5 px-3 text-slate-400 text-xs">{club.municipioNombre}</td>
                  <td className="py-2.5 px-3 text-center font-mono font-bold text-amber-400">
                    {club.medallasOro}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-300">
                    {club.medallasPlata}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono font-bold text-amber-600">
                    {club.medallasBronce}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-black text-amber-400 text-base">
                    {club.puntosTotales} pts
                  </td>
                </tr>
              );
            })}
            {rankingFiltrado.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500 text-xs">
                  No se encontraron clubes que coincidan con &quot;{busqueda}&quot;.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export const RankingReportView: React.FC = () => {
  const {
    campeonato,
    rankingClubes,
    rankingClubesKyorugui,
    rankingClubesPoomsae,
    combates,
  } = useChampionship();
  const [busqueda, setBusqueda] = useState('');
  const [grupoVisible, setGrupoVisible] = useState<'AMBOS' | 'KYORUGUI' | 'POOMSAE'>('AMBOS');

  const combatesKyorugui = useMemo(
    () => combates.filter((c) => detectarModalidadCombate(c) === 'KYORUGUI'),
    [combates]
  );
  const combatesPoomsae = useMemo(
    () => combates.filter((c) => detectarModalidadCombate(c) === 'POOMSAE'),
    [combates]
  );

  const totalOro = rankingClubes.reduce((acc, c) => acc + c.medallasOro, 0);
  const totalPlata = rankingClubes.reduce((acc, c) => acc + c.medallasPlata, 0);
  const totalBronce = rankingClubes.reduce((acc, c) => acc + c.medallasBronce, 0);
  const combatesFinalizados = combates.filter((c) => c.estado === 'FINALIZADO').length;

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
      {/* Cabecera del Reporte */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Módulo de Reportes • Submódulo Ranking</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white mt-1">
            Ranking y Medallero Oficial de Clubes (Kyorugui y Poomsae)
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {campeonato.nombre} • Puntuación oficial ADTKDLP: Oro (15 pts), Plata (7 pts), Bronce (3 pts)
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 px-3.5 py-2 rounded-lg text-xs font-bold transition shadow-sm print:hidden"
        >
          <Printer className="w-4 h-4 text-amber-400" />
          <span>Imprimir Reporte</span>
        </button>
      </div>

      {/* KPIs Globales de Medallero */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <span className="text-[11px] uppercase font-bold text-slate-400 flex items-center space-x-1.5">
            <Building2 className="w-3.5 h-3.5 text-blue-400" />
            <span>Clubes en Ranking</span>
          </span>
          <p className="text-2xl font-black text-white mt-1">{rankingClubes.length}</p>
        </div>
        <div className="bg-slate-900 border border-amber-500/30 rounded-xl p-4">
          <span className="text-[11px] uppercase font-bold text-amber-400 flex items-center space-x-1.5">
            <Medal className="w-3.5 h-3.5 text-amber-400" />
            <span>Medallas de Oro</span>
          </span>
          <p className="text-2xl font-black text-amber-400 mt-1">{totalOro}</p>
        </div>
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-4">
          <span className="text-[11px] uppercase font-bold text-slate-300 flex items-center space-x-1.5">
            <Medal className="w-3.5 h-3.5 text-slate-300" />
            <span>Plata / Bronce</span>
          </span>
          <p className="text-2xl font-black text-slate-200 mt-1">
            {totalPlata} <span className="text-sm text-slate-500">/</span>{' '}
            <span className="text-amber-600">{totalBronce}</span>
          </p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <span className="text-[11px] uppercase font-bold text-slate-400 flex items-center space-x-1.5">
            <Trophy className="w-3.5 h-3.5 text-emerald-400" />
            <span>Encuentros Finalizados</span>
          </span>
          <p className="text-2xl font-black text-emerald-400 mt-1">
            {combatesFinalizados}{' '}
            <span className="text-xs font-normal text-slate-500">de {combates.length}</span>
          </p>
        </div>
      </div>

      {/* Selector de Grupo (Ambos / Kyorugui / Poomsae) y Buscador */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setGrupoVisible('AMBOS')}
            className={`px-3 py-1.5 rounded-lg font-bold border transition ${
              grupoVisible === 'AMBOS'
                ? 'bg-amber-600 text-white border-amber-500'
                : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            Ambos Grupos (Kyorugui y Poomsae)
          </button>
          <button
            type="button"
            onClick={() => setGrupoVisible('KYORUGUI')}
            className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-bold border transition ${
              grupoVisible === 'KYORUGUI'
                ? 'bg-sky-600 text-white border-sky-500'
                : 'bg-slate-950 text-sky-300 border-slate-800 hover:border-sky-700/60'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            <span>Solo Kyorugui</span>
          </button>
          <button
            type="button"
            onClick={() => setGrupoVisible('POOMSAE')}
            className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-bold border transition ${
              grupoVisible === 'POOMSAE'
                ? 'bg-fuchsia-600 text-white border-fuchsia-500'
                : 'bg-slate-950 text-fuchsia-300 border-slate-800 hover:border-fuchsia-700/60'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Solo Poomsae</span>
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar club o municipio..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Grupo 1: Ranking Kyorugui */}
      {(grupoVisible === 'AMBOS' || grupoVisible === 'KYORUGUI') && (
        <GrupoRankingModalidad
          modalidad="KYORUGUI"
          titulo="Grupo 1: Ranking Kyorugui (Combate)"
          subtitulo="Medallero y puntaje oficial por clubes exclusivamente en modalidad Kyorugui"
          ranking={rankingClubesKyorugui}
          busqueda={busqueda}
          totalLlavesCombates={combatesKyorugui.length}
          finalizados={combatesKyorugui.filter((c) => c.estado === 'FINALIZADO').length}
        />
      )}

      {/* Grupo 2: Ranking Poomsae */}
      {(grupoVisible === 'AMBOS' || grupoVisible === 'POOMSAE') && (
        <GrupoRankingModalidad
          modalidad="POOMSAE"
          titulo="Grupo 2: Ranking Poomsae (Formas)"
          subtitulo="Medallero y puntaje oficial por clubes exclusivamente en modalidad Poomsae"
          ranking={rankingClubesPoomsae}
          busqueda={busqueda}
          totalLlavesCombates={combatesPoomsae.length}
          finalizados={combatesPoomsae.filter((c) => c.estado === 'FINALIZADO').length}
        />
      )}
    </div>
  );
};
