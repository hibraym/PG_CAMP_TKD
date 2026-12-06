'use client';

import React from 'react';
import Link from 'next/link';
import { useChampionship } from '@/context/ChampionshipContext';
import { ModuloSistema } from '@/lib/firebase/authService';
import {
  Settings,
  Trophy,
  UserPlus,
  MapPin,
  Building2,
  Users,
  GitBranch,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

export const GestionHubView: React.FC = () => {
  const {
    campeonatos,
    competidores,
    municipios,
    clubes,
    usuarios,
    combates,
    sorteosFormas,
    puedeVerModulo,
  } = useChampionship();

  const categoriasConLlaves = Array.from(new Set(combates.map((c) => c.categoriaId))).length;
  const formasSorteadasCount = Object.keys(sorteosFormas).length;

  const submodulos: {
    id: string;
    titulo: string;
    descripcion: string;
    href: string;
    modulo: ModuloSistema;
    icono: React.ComponentType<{ className?: string }>;
    colorIcono: string;
    colorBorde: string;
    dato: string;
  }[] = [
    {
      id: 'campeonato',
      titulo: 'Campeonato',
      descripcion:
        'Configura el evento activo, fechas de inscripción, sede oficial, estado del torneo y cantidad de tatamis.',
      href: '/gestion/campeonato',
      modulo: 'administracion',
      icono: Trophy,
      colorIcono: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
      colorBorde: 'hover:border-amber-500/60',
      dato: `${campeonatos.length} campeonato(s) registrado(s)`,
    },
    {
      id: 'inscripciones',
      titulo: 'Inscripción de atletas',
      descripcion:
        'Registra competidores por club con clasificación automática reglamentaria por edad, peso y cinturón.',
      href: '/gestion/inscripciones',
      modulo: 'inscripciones',
      icono: UserPlus,
      colorIcono: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
      colorBorde: 'hover:border-blue-500/60',
      dato: `${competidores.length} atletas inscritos`,
    },
    {
      id: 'competidores_categorias',
      titulo: 'Competidores y sorteo de formas',
      descripcion:
        'Listado de competidores agrupados por categorías, ajustes de datos por el Administrador y sorteo oficial de formas (Poomsae).',
      href: '/gestion/competidores',
      modulo: 'inscripciones',
      icono: Sparkles,
      colorIcono: 'bg-fuchsia-500/15 text-fuchsia-400 border-fuchsia-500/30',
      colorBorde: 'hover:border-fuchsia-500/60',
      dato: `${competidores.length} atletas • ${formasSorteadasCount} sorteo(s) de formas`,
    },
    {
      id: 'municipios',
      titulo: 'Administración de municipios',
      descripcion:
        'Gestiona las asociaciones municipales afiliadas al departamento de La Paz para vincular clubes.',
      href: '/gestion/municipios',
      modulo: 'administracion',
      icono: MapPin,
      colorIcono: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
      colorBorde: 'hover:border-rose-500/60',
      dato: `${municipios.length} asociaciones municipales`,
    },
    {
      id: 'clubs',
      titulo: 'Administración de clubs',
      descripcion:
        'Registra dojangs afiliados, asigna sus entrenadores y habilita sus correos de Google para ingreso.',
      href: '/gestion/clubs',
      modulo: 'administracion',
      icono: Building2,
      colorIcono: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
      colorBorde: 'hover:border-cyan-500/60',
      dato: `${clubes.length} clubes registrados`,
    },
    {
      id: 'usuarios',
      titulo: 'Administración de usuarios y roles',
      descripcion:
        'Crea cuentas, asigna y modifica permisos para administradores, entrenadores, jueces y pesaje.',
      href: '/gestion/usuarios',
      modulo: 'administracion',
      icono: Users,
      colorIcono: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
      colorBorde: 'hover:border-purple-500/60',
      dato: `${usuarios.length} usuarios en nómina`,
    },
    {
      id: 'llaves',
      titulo: 'Generación de llaves',
      descripcion:
        'Ejecuta el algoritmo oficial de sorteo WT con byes, protección de club y asignación de tatamis.',
      href: '/gestion/llaves',
      modulo: 'administracion',
      icono: GitBranch,
      colorIcono: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
      colorBorde: 'hover:border-orange-500/60',
      dato: `${categoriasConLlaves} llaves generadas (${combates.length} peleas)`,
    },
  ];

  const permitidos = submodulos.filter((s) => puedeVerModulo(s.modulo));

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-700/60 rounded-2xl p-6 shadow-xl">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold mb-3">
          <Settings className="w-4 h-4 text-amber-400" />
          <span>Administración y Operación Institucional ADTKDLP</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white">Módulo de Gestión</h2>
        <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
          Selecciona el submódulo que deseas administrar. Las opciones disponibles se ajustan automáticamente a los permisos de tu rol.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {permitidos.map((sub) => {
          const Icon = sub.icono;
          return (
            <Link
              key={sub.id}
              href={sub.href}
              className={`group bg-slate-900 border border-slate-800 ${sub.colorBorde} rounded-2xl p-5 shadow-lg transition flex flex-col justify-between space-y-4`}
            >
              <div className="space-y-3">
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center ${sub.colorIcono}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white group-hover:text-blue-300 transition">
                    {sub.titulo}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{sub.descripcion}</p>
                </div>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-slate-800/80">
                <div className="text-[11px] font-mono text-slate-300 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg truncate">
                  {sub.dato}
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-blue-400 group-hover:text-blue-300">
                  <span>Ingresar al submódulo</span>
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
