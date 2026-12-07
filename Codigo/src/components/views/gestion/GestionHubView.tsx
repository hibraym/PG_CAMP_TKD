'use client';

import React from 'react';
import Link from 'next/link';
import { useChampionship } from '@/context/ChampionshipContext';
import { useTheme } from '@/context/ThemeContext';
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
  Sun,
  Moon,
  Palette,
} from 'lucide-react';

export const GestionHubView: React.FC = () => {
  const {
    campeonatos,
    competidores,
    inscripciones,
    municipios,
    clubes,
    usuarios,
    combates,
    sorteosFormas,
    puedeVerModulo,
  } = useChampionship();
  const { tema, setTema } = useTheme();

  const categoriasConLlaves = Array.from(new Set(combates.map((c) => c.categoriaId))).length;
  const inscripcionesPoomsaeCount = inscripciones.filter((i) =>
    i.categoriaId.toUpperCase().includes('POOMSAE')
  ).length;
  const formasSorteadasCount = Object.values(sorteosFormas).filter(
    (s) => s.modalidad === 'POOMSAE'
  ).length;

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
      titulo: 'Formas (Poomsae) y sorteo',
      descripcion:
        'Listado exclusivo de atletas de Poomsae agrupados por categorías, ajustes de datos por el Administrador y sorteo oficial de formas.',
      href: '/gestion/competidores',
      modulo: 'inscripciones',
      icono: Sparkles,
      colorIcono: 'bg-fuchsia-500/15 text-fuchsia-400 border-fuchsia-500/30',
      colorBorde: 'hover:border-fuchsia-500/60',
      dato: `${inscripcionesPoomsaeCount} atletas Poomsae • ${formasSorteadasCount} sorteo(s) de formas`,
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
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-700/60 rounded-2xl p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold mb-3">
            <Settings className="w-4 h-4 text-amber-400" />
            <span>Administración y Configuración Institucional ADTKDLP</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white">Módulo de Configuración</h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            Selecciona el submódulo que deseas administrar o ajusta la apariencia visual del sistema (Modo Claro / Modo Oscuro).
          </p>
        </div>

        {/* Selector global de Tema Claro / Oscuro dentro de Configuración */}
        <div className="bg-slate-950/80 border border-slate-700/80 rounded-2xl p-4 min-w-[270px] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center space-x-1.5 text-xs font-bold text-white">
              <Palette className="w-4 h-4 text-indigo-400" />
              <span>Apariencia del Sistema</span>
            </span>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-700/60">
              {tema === 'light' ? 'Claro' : 'Oscuro'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTema('light')}
              className={`flex items-center justify-center space-x-2 py-2 px-3 rounded-xl text-xs font-bold border transition ${
                tema === 'light'
                  ? 'bg-amber-500 text-white border-amber-400 shadow-md'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>Modo Claro</span>
            </button>
            <button
              type="button"
              onClick={() => setTema('dark')}
              className={`flex items-center justify-center space-x-2 py-2 px-3 rounded-xl text-xs font-bold border transition ${
                tema === 'dark'
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>Modo Oscuro</span>
            </button>
          </div>
          <p className="text-[10px] text-slate-400">
            El cambio se aplica en todo el sistema y se guarda automáticamente.
          </p>
        </div>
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
