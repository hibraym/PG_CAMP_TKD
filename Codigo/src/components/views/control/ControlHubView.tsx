'use client';

import React from 'react';
import Link from 'next/link';
import { useChampionship } from '@/context/ChampionshipContext';
import { detectarModalidadInscripcion } from '@/lib/agruparPorCategoria';
import { ClipboardCheck, Scale, ShieldCheck, ArrowRight } from 'lucide-react';

export const ControlHubView: React.FC = () => {
  const { inscripciones, pesajes, inspecciones } = useChampionship();

  const inscripcionesKyorugui = inscripciones.filter(
    (i) => detectarModalidadInscripcion(i.categoriaId) === 'KYORUGUI'
  );
  const pesadosAprobados = inscripcionesKyorugui.filter((i) => pesajes[i.id]?.pesajeAprobado).length;
  const pendientesPesaje = inscripcionesKyorugui.length - pesadosAprobados;

  const listaInspecciones = Object.values(inspecciones);
  const inspeccionesConformes = listaInspecciones.filter((ins) => ins.conforme).length;

  const submodulos = [
    {
      id: 'pesaje',
      titulo: 'Pesaje Oficial',
      descripcion:
        'Acreditación en báscula oficial, validación de tolerancia reglamentaria de peso y habilitación de competidores.',
      href: '/control/pesaje',
      icono: Scale,
      colorIcono: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
      colorBorde: 'hover:border-amber-500/60',
      dato: `${pesadosAprobados} aprobados • ${pendientesPesaje} pendiente(s) de ${inscripcionesKyorugui.length} (Kyorugui)`,
      boton: 'Ingresar a Mesa de Pesaje',
    },
    {
      id: 'equipos',
      titulo: 'Equipos de Protección',
      descripcion:
        'Chequeo obligatorio previo al combate de casco WT, peto protector, bucal, guantes, espinilleras y empeineras.',
      href: '/control/equipos',
      icono: ShieldCheck,
      colorIcono: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      colorBorde: 'hover:border-emerald-500/60',
      dato: `${inspeccionesConformes} inspecciones conformes registradas (${listaInspecciones.length} total)`,
      boton: 'Ingresar a Inspección de Equipos',
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-700/60 rounded-2xl p-6 shadow-xl">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-600/40 text-emerald-300 text-xs font-semibold mb-3">
          <ClipboardCheck className="w-4 h-4 text-emerald-400" />
          <span>Control Técnico y Acreditación ADTKDLP</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white">Módulo de Control</h2>
        <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
          Gestiona de manera independiente el <strong>Pesaje Oficial en Báscula</strong> y la{' '}
          <strong>Inspección de Equipos de Protección</strong> obligatorios antes de ingresar al tatami.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{sub.descripcion}</p>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-800/80">
                <div className="text-[11px] font-mono text-slate-300 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg truncate">
                  {sub.dato}
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-blue-400 group-hover:text-blue-300">
                  <span>{sub.boton}</span>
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
