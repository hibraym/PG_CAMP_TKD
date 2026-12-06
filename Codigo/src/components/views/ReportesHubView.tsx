'use client';

import React from 'react';
import Link from 'next/link';
import { useChampionship } from '@/context/ChampionshipContext';
import { Award, Clock, Trophy, FileBarChart2, ArrowRight } from 'lucide-react';
import CronogramaTimeline from '@/components/ui/CronogramaTimeline';

export const ReportesHubView: React.FC = () => {
  const {
    campeonato,
    campeonatosSincronizadosFirestore,
    cantidadCampeonatosEnFirestore,
    rankingClubes,
    combates,
  } = useChampionship();

  const categoriasConLlaves = Array.from(new Set(combates.map((c) => c.categoriaId))).length;
  const combatesEnCurso = combates.filter((c) => c.estado === 'EN_CURSO').length;
  const lider = rankingClubes[0];

  const submodulos = [
    {
      id: 'ranking',
      titulo: 'Ranking y Medallero',
      descripcion:
        'Tabla oficial de posiciones por club, medallero de oro, plata y bronce, y podio actualizado en tiempo real.',
      href: '/reportes/ranking',
      icono: Award,
      colorBorde: 'hover:border-amber-500/60',
      colorIcono: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
      datoDestacado: lider
        ? `Líder actual: ${lider.clubNombre} (${lider.puntosTotales} pts)`
        : `${rankingClubes.length} clubes registrados`,
      etiquetaBoton: 'Abrir Reporte de Ranking',
    },
    {
      id: 'horarios',
      titulo: 'Horarios y Tatamis en Vivo',
      descripcion:
        'Visualización de combates activos por área, pantalla de próximos llamados y cronograma filtrable por tatami.',
      href: '/reportes/horarios',
      icono: Clock,
      colorBorde: 'hover:border-blue-500/60',
      colorIcono: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
      datoDestacado: `${combates.length} combates programados • ${combatesEnCurso} en curso`,
      etiquetaBoton: 'Abrir Reporte de Horarios',
    },
    {
      id: 'llaves',
      titulo: 'Llaves (Brackets WT)',
      descripcion:
        'Árbol de eliminación directa por categoría con distribución oficial de byes, rondas y resultados.',
      href: '/reportes/llaves',
      icono: Trophy,
      colorBorde: 'hover:border-emerald-500/60',
      colorIcono: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      datoDestacado: `${categoriasConLlaves} categorías con llaves generadas`,
      etiquetaBoton: 'Abrir Reporte de Llaves',
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Encabezado del Módulo Reportes */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-700/60 rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-950/80 border border-blue-600/40 text-blue-300 text-xs font-semibold mb-3">
            <FileBarChart2 className="w-4 h-4 text-blue-400" />
            <span>Centro de Consultas y Reportes Oficiales</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white">Módulo de Reportes</h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            Accede en páginas independientes al <strong>Ranking de Clubes</strong>, los{' '}
            <strong>Horarios de Competencia</strong> y las <strong>Llaves de Eliminación Directa</strong> de{' '}
            {campeonato.nombre}.
          </p>
        </div>

        <div className="flex-shrink-0">
          <div className="w-20 h-20 rounded-2xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shadow-lg overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logos/adtkdlp-lapaz.jpg"
              alt="Asociación Departamental de Tae Kwon Do La Paz"
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      </div>

      {/* Línea de tiempo del cronograma oficial del campeonato */}
      <CronogramaTimeline
        compact
        titulo={`Línea de Tiempo del Cronograma • ${campeonato.nombre}`}
        subtitulo="Fechas, horarios y estado actual del campeonato ordenados cronológicamente en tiempo real."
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

      {/* Tarjetas de los 3 Submódulos */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {submodulos.map((sub) => {
          const Icon = sub.icono;
          return (
            <Link
              key={sub.id}
              href={sub.href}
              className={`group bg-slate-900 border border-slate-800 ${sub.colorBorde} rounded-2xl p-6 shadow-lg transition flex flex-col justify-between space-y-5`}
            >
              <div className="space-y-4">
                <div
                  className={`w-12 h-12 rounded-xl border flex items-center justify-center ${sub.colorIcono}`}
                >
                  <Icon className="w-6 h-6" />
                </div>

                <div>
                  <h3 className="text-lg font-black text-white group-hover:text-blue-300 transition">
                    {sub.titulo}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    {sub.descripcion}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-800/80">
                <div className="text-[11px] font-mono text-slate-300 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg truncate">
                  {sub.datoDestacado}
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-blue-400 group-hover:text-blue-300">
                  <span>{sub.etiquetaBoton}</span>
                  <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
