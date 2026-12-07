'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useChampionship } from '@/context/ChampionshipContext';
import { useTheme } from '@/context/ThemeContext';
import { obtenerPestanasPermitidas } from '@/lib/firebase/authService';
import { LoginModal } from '@/components/auth/LoginModal';
import {
  Menu,
  X,
  Shield,
  Trophy,
  Users,
  Scale,
  Activity,
  LogOut,
  Lock,
  FileBarChart2,
  Award,
  Clock,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Settings,
  UserPlus,
  MapPin,
  Building2,
  Layers,
  GitBranch,
  ClipboardCheck,
  ShieldCheck,
  Sparkles,
  Flag,
  Sun,
  Moon,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { campeonato, usuarioActual, cerrarSesion, vistaActiva, setVistaActiva } = useChampionship();
  const { tema, setTema } = useTheme();
  const [modalLoginAbierto, setModalLoginAbierto] = useState(false);
  const [menuDesktopAbiertoId, setMenuDesktopAbiertoId] = useState<string | null>(null);
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [acordeonMovilId, setAcordeonMovilId] = useState<string | null>(null);
  const navDesktopRef = useRef<HTMLDivElement>(null);

  const pathname = usePathname();
  const router = useRouter();

  const pestanasPermitidas = obtenerPestanasPermitidas(usuarioActual.rol);
  const tabReportes = pestanasPermitidas.find((p) => p.id === 'reportes');
  const tabGestion = pestanasPermitidas.find((p) => p.id === 'gestion');
  const tabControl = pestanasPermitidas.find((p) => p.id === 'control');

  const enReportes =
    pathname.startsWith('/reportes') || (pathname === '/' && vistaActiva === 'reportes');
  const enGestion = pathname.startsWith('/gestion');
  const enControl = pathname.startsWith('/control');

  // Auto-abrir el acordeón correspondiente a la ruta activa al abrir el menú hamburguesa
  const abrirDrawer = () => {
    if (enGestion) setAcordeonMovilId('gestion');
    else if (enControl) setAcordeonMovilId('control');
    else if (enReportes) setAcordeonMovilId('reportes');
    else setAcordeonMovilId(pestanasPermitidas[0]?.id || null);
    setDrawerAbierto(true);
  };

  // Cerrar menús al cambiar de ruta
  useEffect(() => {
    setDrawerAbierto(false);
    setMenuDesktopAbiertoId(null);
  }, [pathname]);

  // Cerrar con tecla Escape y bloquear scroll del fondo mientras el drawer móvil esté abierto
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerAbierto(false);
        setMenuDesktopAbiertoId(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    if (drawerAbierto) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [drawerAbierto]);

  // Cerrar dropdown de escritorio al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navDesktopRef.current && !navDesktopRef.current.contains(e.target as Node)) {
        setMenuDesktopAbiertoId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Asegurar que la vista en '/' sea permitida al cambiar de rol
  useEffect(() => {
    if (pathname === '/') {
      const permitida = pestanasPermitidas.some((p) => p.id === vistaActiva);
      if (!permitida && pestanasPermitidas.length > 0) {
        setVistaActiva(pestanasPermitidas[0].id);
      }
    }
  }, [usuarioActual.rol, pestanasPermitidas, vistaActiva, setVistaActiva, pathname]);

  const getIcono = (id: string) => {
    switch (id) {
      case 'fases':
        return Flag;
      case 'reportes':
        return FileBarChart2;
      case 'ranking':
        return Award;
      case 'horarios':
        return Clock;
      case 'llaves':
        return Trophy;
      case 'gestion':
        return Settings;
      case 'campeonato':
        return Trophy;
      case 'inscripciones':
        return UserPlus;
      case 'competidores_categorias':
        return Sparkles;
      case 'municipios':
        return MapPin;
      case 'clubs':
        return Building2;
      case 'usuarios':
        return Users;
      case 'generar_llaves':
        return GitBranch;
      case 'control':
        return ClipboardCheck;
      case 'pesaje':
        return Scale;
      case 'equipos':
        return ShieldCheck;
      case 'judge':
        return Shield;
      default:
        return Activity;
    }
  };

  const getDescripcionSubmodulo = (id: string) => {
    switch (id) {
      case 'ranking':
        return 'Medallero y posiciones por club';
      case 'horarios':
        return 'Tatamis en vivo y cronograma';
      case 'llaves':
        return 'Árbol gráfico de combates WT';
      case 'campeonato':
        return 'Sede, fechas y áreas del evento';
      case 'inscripciones':
        return 'Registro de atletas con clasificación';
      case 'competidores_categorias':
        return 'Listado de atletas Poomsae y sorteo de formas';
      case 'municipios':
        return 'Asociaciones municipales afiliadas';
      case 'clubs':
        return 'Dojangs y correos de entrenadores';
      case 'usuarios':
        return 'Cuentas y permisos del sistema';
      case 'generar_llaves':
        return 'Sorteo oficial y asignación de áreas';
      case 'pesaje':
        return 'Validación oficial en báscula';
      case 'equipos':
        return 'Checklist de protección obligatoria';
      default:
        return 'Acceder a esta sección';
    }
  };

  // Paleta agradable y armoniosa por módulo
  const getEstilosModulo = (id: string) => {
    switch (id) {
      case 'fases':
        return {
          activoDesktop: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25',
          badgeMovil: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
          iconoColor: 'text-amber-400',
          pillActiva: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
        };
      case 'reportes':
        return {
          activoDesktop: 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/25',
          badgeMovil: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
          iconoColor: 'text-sky-400',
          pillActiva: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
        };
      case 'gestion':
        return {
          activoDesktop: 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25',
          badgeMovil: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
          iconoColor: 'text-indigo-400',
          pillActiva: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/50',
        };
      case 'control':
        return {
          activoDesktop: 'bg-gradient-to-r from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-500/25',
          badgeMovil: 'bg-teal-500/15 text-teal-300 border-teal-400/30',
          iconoColor: 'text-teal-400',
          pillActiva: 'bg-teal-500/20 text-teal-200 border-teal-400/50',
        };
      default:
        return {
          activoDesktop: 'bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-md shadow-rose-500/25',
          badgeMovil: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
          iconoColor: 'text-rose-400',
          pillActiva: 'bg-rose-500/20 text-rose-200 border-rose-400/50',
        };
    }
  };

  const getEtiquetaRol = (rol: string) => {
    switch (rol) {
      case 'ADMINISTRADOR':
        return 'Administrador';
      case 'INSTRUCTOR':
        return 'Entrenador de Club';
      case 'ASISTENTE_TECNICO_JUEZ':
        return 'Juez de Tatami';
      case 'ASISTENTE_TECNICO_INSPECCION':
        return 'Control • Pesaje y Equipos';
      case 'PUBLICO_COMPETIDOR':
        return 'Competidor / Público';
      default:
        return rol;
    }
  };

  const getColorRol = (rol: string) => {
    switch (rol) {
      case 'ADMINISTRADOR':
        return 'bg-amber-400/15 text-amber-200 border-amber-400/35';
      case 'INSTRUCTOR':
        return 'bg-sky-400/15 text-sky-200 border-sky-400/35';
      case 'ASISTENTE_TECNICO_JUEZ':
        return 'bg-rose-400/15 text-rose-200 border-rose-400/35';
      case 'ASISTENTE_TECNICO_INSPECCION':
        return 'bg-teal-400/15 text-teal-200 border-teal-400/35';
      default:
        return 'bg-slate-700/50 text-slate-200 border-slate-600/50';
    }
  };

  const getIniciales = (nombre: string) => {
    const partes = nombre.replace(/\(.*?\)/g, '').trim().split(/\s+/);
    return ((partes[0]?.[0] || 'T') + (partes[1]?.[0] || '')).toUpperCase();
  };

  const getTituloSeccionActual = () => {
    if (pathname === '/fases') return `Fase ${campeonato.faseActual ?? 1}/9`;
    if (pathname === '/reportes/ranking') return 'Ranking';
    if (pathname === '/reportes/horarios') return 'Horarios';
    if (pathname === '/reportes/llaves') return 'Llaves';
    if (pathname === '/reportes') return 'Reportes';
    if (pathname === '/gestion/campeonato') return 'Campeonato';
    if (pathname === '/gestion/inscripciones') return 'Inscripciones';
    if (pathname === '/gestion/competidores') return 'Competidores y Formas';
    if (pathname === '/gestion/municipios') return 'Municipios';
    if (pathname === '/gestion/clubs') return 'Clubes';
    if (pathname === '/gestion/usuarios') return 'Usuarios y Roles';
    if (pathname === '/gestion/llaves') return 'Generar Llaves';
    if (pathname === '/gestion') return 'Configuración';
    if (pathname === '/control/pesaje') return 'Pesaje';
    if (pathname === '/control/equipos') return 'Equipos';
    if (pathname === '/control') return 'Control';
    if (vistaActiva === 'judge') return 'Mesa de Juez';
    return 'Reportes';
  };

  const handleSeleccionarModuloOperativo = (tabId: string) => {
    setMenuDesktopAbiertoId(null);
    setDrawerAbierto(false);
    setVistaActiva(tabId);
    if (pathname !== '/') {
      router.push('/');
    }
  };

  const handleCerrarSesion = async () => {
    setMenuDesktopAbiertoId(null);
    setDrawerAbierto(false);
    await cerrarSesion();
    if (pathname !== '/') {
      router.push('/');
    }
  };

  const subBarraActiva =
    enGestion && tabGestion
      ? { titulo: 'Configuración', baseHref: '/gestion', tab: tabGestion }
      : enControl && tabControl
      ? { titulo: 'Control', baseHref: '/control', tab: tabControl }
      : enReportes && tabReportes
      ? { titulo: 'Reportes', baseHref: '/reportes', tab: tabReportes }
      : null;

  return (
    <>
      <header className="bg-slate-900/90 backdrop-blur-xl border-b border-slate-800/90 text-white sticky top-0 z-40 shadow-lg shadow-slate-950/40 print:hidden">
        {/* Fila superior: Responsiva para Celular, Tableta y Escritorio */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-2">
            {/* Izquierda: Botón Hamburguesa (Celular/Tableta) + Marca */}
            <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
              <button
                type="button"
                onClick={abrirDrawer}
                aria-label="Abrir menú de navegación"
                aria-expanded={drawerAbierto}
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 active:scale-95 text-sky-300 border border-slate-700/80 transition shadow-sm flex-shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>

              <Link
                href="/reportes"
                onClick={() => setVistaActiva('reportes')}
                className="flex items-center space-x-2.5 sm:space-x-3 group min-w-0"
              >
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-slate-200/90 p-0.5 flex items-center justify-center shadow-md shadow-indigo-950/50 overflow-hidden flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/logos/adtkdlp-lapaz.jpg"
                    alt="Asociación Departamental de Tae Kwon Do La Paz"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5 sm:space-x-2">
                    <span className="font-extrabold text-sm sm:text-base tracking-wide text-white group-hover:text-sky-300 transition">
                      ADTKDLP
                    </span>
                    <span className="text-[10px] bg-sky-500/20 text-sky-300 border border-sky-400/30 px-1.5 py-0.5 rounded-md font-bold hidden xs:inline-block sm:inline-block">
                      LA PAZ
                    </span>
                    <span className="lg:hidden text-[10px] bg-slate-800 text-indigo-200 border border-slate-700 px-2 py-0.5 rounded-full font-semibold truncate max-w-[115px] sm:max-w-[180px]">
                      {getTituloSeccionActual()}
                    </span>
                  </div>
                  <h1 className="text-[11px] sm:text-xs text-slate-400 font-medium truncate max-w-[165px] sm:max-w-xs md:max-w-md">
                    {campeonato.nombre}
                  </h1>
                </div>
              </Link>
            </div>

            {/* Derecha: Perfil y Controles Rápidos */}
            <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
              <div className="text-right hidden md:block">
                <span className="text-xs font-bold text-slate-100 block truncate max-w-[200px]">
                  {usuarioActual.nombreVisible}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold inline-block mt-0.5 ${getColorRol(
                    usuarioActual.rol
                  )}`}
                >
                  {getEtiquetaRol(usuarioActual.rol)}
                </span>
              </div>

              {/* Avatar compacto en móvil/tableta que abre el menú lateral */}
              <button
                type="button"
                onClick={abrirDrawer}
                title={usuarioActual.nombreVisible}
                className="md:hidden w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500/30 to-sky-500/30 border border-sky-400/40 text-sky-200 text-xs font-black flex items-center justify-center active:scale-95 transition"
              >
                {getIniciales(usuarioActual.nombreVisible)}
              </button>

              <button
                type="button"
                onClick={() => setModalLoginAbierto(true)}
                className="hidden sm:flex items-center space-x-1.5 bg-slate-800/90 hover:bg-slate-700 text-amber-300 border border-slate-700/80 px-3 py-2 rounded-xl text-xs font-bold transition shadow-sm"
                title="Cambiar de cuenta o rol"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Cambiar Rol</span>
              </button>

              <button
                type="button"
                onClick={handleCerrarSesion}
                className="hidden sm:inline-flex items-center justify-center w-9 h-9 bg-slate-800/90 hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/40 text-slate-400 border border-slate-700/80 rounded-xl transition"
                title="Cerrar sesión"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Barra de Navegación Principal (Solo Escritorio >= 1024px) */}
        <div
          className="hidden lg:block bg-slate-950/70 border-t border-slate-800/80 px-6 lg:px-8"
          ref={navDesktopRef}
        >
          <div className="max-w-7xl mx-auto flex items-center gap-2 py-2.5">
            {pestanasPermitidas.map((tab) => {
              const Icon = getIcono(tab.id);
              const estilos = getEstilosModulo(tab.id);
              const tieneSubmodulos = Boolean(tab.submodulos && tab.submodulos.length > 0);

              if (tieneSubmodulos && tab.submodulos) {
                const estaAbierto = menuDesktopAbiertoId === tab.id;
                const estaActivo =
                  (tab.id === 'reportes' && enReportes) ||
                  (tab.id === 'gestion' && enGestion) ||
                  (tab.id === 'control' && enControl);
                const baseHref = tab.href || '/';

                return (
                  <div key={tab.id} className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setMenuDesktopAbiertoId((prev) => (prev === tab.id ? null : tab.id))
                      }
                      aria-expanded={estaAbierto}
                      className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                        estaActivo
                          ? estilos.activoDesktop
                          : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${estaActivo ? 'text-white' : estilos.iconoColor}`} />
                      <span>{tab.label}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          estaAbierto ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {estaAbierto && (
                      <div className="absolute left-0 mt-2.5 w-72 bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 rounded-2xl shadow-2xl shadow-slate-950/80 p-2 z-50">
                        <Link
                          href={baseHref}
                          onClick={() => {
                            setVistaActiva(tab.id);
                            setMenuDesktopAbiertoId(null);
                          }}
                          className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs transition ${
                            pathname === baseHref
                              ? 'bg-slate-800 text-white'
                              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${estilos.badgeMovil}`}>
                            <LayoutGrid className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="block font-bold">Resumen de {tab.label}</span>
                            <span className="text-[11px] text-slate-400">
                              Vista general de submódulos
                            </span>
                          </div>
                        </Link>

                        <div className="my-1.5 border-t border-slate-800/90" />

                        <div className="space-y-1 max-h-[65vh] overflow-y-auto">
                          {tab.submodulos.map((sub) => {
                            const SubIcon = getIcono(sub.id);
                            const subActivo = pathname === sub.href;
                            return (
                              <Link
                                key={sub.id}
                                href={sub.href}
                                onClick={() => {
                                  setVistaActiva(tab.id);
                                  setMenuDesktopAbiertoId(null);
                                }}
                                className={`flex items-center space-x-3 px-3 py-2 rounded-xl text-xs transition ${
                                  subActivo
                                    ? estilos.activoDesktop
                                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                                }`}
                              >
                                <SubIcon
                                  className={`w-4 h-4 flex-shrink-0 ${
                                    subActivo ? 'text-white' : estilos.iconoColor
                                  }`}
                                />
                                <div className="min-w-0">
                                  <span className="block font-bold truncate">{sub.label}</span>
                                  <span
                                    className={`text-[10px] block truncate ${
                                      subActivo ? 'text-white/80' : 'text-slate-400'
                                    }`}
                                  >
                                    {getDescripcionSubmodulo(sub.id)}
                                  </span>
                                </div>
                              </Link>
                            );
                          })}
                        </div>

                        {tab.id === 'gestion' && (
                          <>
                            <div className="my-1.5 border-t border-slate-800/90" />
                            <div className="px-2.5 py-2 space-y-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                Apariencia del sistema
                              </span>
                              <div className="grid grid-cols-2 gap-1.5 bg-slate-950 border border-slate-800 rounded-xl p-1">
                                <button
                                  type="button"
                                  onClick={() => setTema('light')}
                                  className={`flex items-center justify-center space-x-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold transition ${
                                    tema === 'light'
                                      ? 'bg-amber-500 text-white shadow-sm'
                                      : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                                  }`}
                                >
                                  <Sun className="w-3.5 h-3.5" />
                                  <span>Claro</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setTema('dark')}
                                  className={`flex items-center justify-center space-x-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold transition ${
                                    tema === 'dark'
                                      ? 'bg-indigo-600 text-white shadow-sm'
                                      : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                                  }`}
                                >
                                  <Moon className="w-3.5 h-3.5" />
                                  <span>Oscuro</span>
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              }

              // Página directa con ruta propia (ej. /fases)
              if (tab.href) {
                const activo = pathname === tab.href;
                return (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    onClick={() => {
                      setMenuDesktopAbiertoId(null);
                      setVistaActiva(tab.id);
                    }}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                      activo
                        ? estilos.activoDesktop
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${activo ? 'text-white' : estilos.iconoColor}`} />
                    <span>{tab.label}</span>
                    {tab.id === 'fases' && (
                      <span
                        className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                          activo
                            ? 'bg-white/20 text-white'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                        }`}
                      >
                        {campeonato.faseActual ?? 1}/9
                      </span>
                    )}
                  </Link>
                );
              }

              const activo = pathname === '/' && vistaActiva === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleSeleccionarModuloOperativo(tab.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                    activo
                      ? estilos.activoDesktop
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${activo ? 'text-white' : estilos.iconoColor}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sub-barra Contextual de Acceso Rápido (Scroll táctil suave en celulares y tabletas) */}
        {subBarraActiva &&
          subBarraActiva.tab.submodulos &&
          subBarraActiva.tab.submodulos.length > 0 && (() => {
            const estilos = getEstilosModulo(subBarraActiva.tab.id);
            return (
              <div className="bg-slate-900/75 border-t border-slate-800/80 px-3 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto flex items-center space-x-2 overflow-x-auto no-scrollbar py-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 whitespace-nowrap flex-shrink-0">
                    {subBarraActiva.titulo}:
                  </span>

                  <Link
                    href={subBarraActiva.baseHref}
                    onClick={() => setVistaActiva(subBarraActiva.tab.id)}
                    className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition whitespace-nowrap border flex-shrink-0 ${
                      pathname === subBarraActiva.baseHref ||
                      (pathname === '/' && vistaActiva === subBarraActiva.tab.id)
                        ? 'bg-slate-800 text-white border-slate-600'
                        : 'text-slate-400 border-transparent hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Resumen</span>
                  </Link>

                  {subBarraActiva.tab.submodulos.map((sub) => {
                    const SubIcon = getIcono(sub.id);
                    const subActivo = pathname === sub.href;
                    return (
                      <Link
                        key={sub.id}
                        href={sub.href}
                        onClick={() => setVistaActiva(subBarraActiva.tab.id)}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition whitespace-nowrap border flex-shrink-0 ${
                          subActivo
                            ? estilos.pillActiva
                            : 'text-slate-400 border-transparent hover:text-white hover:bg-slate-800/60'
                        }`}
                      >
                        <SubIcon className="w-3.5 h-3.5" />
                        <span>{sub.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })()}
      </header>

      {/* MENÚ HAMBURGUESA DESLIZABLE (Celulares y Tabletas < 1024px) */}
      <div
        className={`lg:hidden fixed inset-0 z-50 transition-opacity duration-300 ${
          drawerAbierto ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!drawerAbierto}
      >
        {/* Fondo oscuro difuminado */}
        <div
          onClick={() => setDrawerAbierto(false)}
          className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
        />

        {/* Panel Lateral Amigable */}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Menú principal"
          className={`absolute top-0 left-0 h-full w-[86vw] max-w-sm bg-slate-900 border-r border-slate-800 shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
            drawerAbierto ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Cabecera del Cajón Lateral */}
          <div className="px-4 py-4 border-b border-slate-800/90 flex items-center justify-between bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/40">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/90 p-0.5 flex items-center justify-center shadow overflow-hidden flex-shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logos/adtkdlp-lapaz.jpg"
                  alt="Asociación Departamental de Tae Kwon Do La Paz"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <span className="font-extrabold text-sm text-white block leading-tight">
                  ADTKDLP La Paz
                </span>
                <span className="text-[11px] text-sky-300/90 block">Menú de Navegación</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDrawerAbierto(false)}
              aria-label="Cerrar menú"
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 flex items-center justify-center active:scale-95 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tarjeta de Usuario dentro del Cajón */}
          <div className="p-4 border-b border-slate-800/80 bg-slate-950/40">
            <div className="flex items-center space-x-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500/25 to-indigo-500/25 border border-sky-400/40 text-sky-200 font-black text-sm flex items-center justify-center flex-shrink-0">
                {getIniciales(usuarioActual.nombreVisible)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">
                  {usuarioActual.nombreVisible}
                </p>
                <p className="text-[11px] text-slate-400 font-mono truncate">
                  {usuarioActual.correo}
                </p>
                <span
                  className={`mt-1 text-[10px] px-2 py-0.5 rounded-full border font-semibold inline-block ${getColorRol(
                    usuarioActual.rol
                  )}`}
                >
                  {getEtiquetaRol(usuarioActual.rol)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-3">
              <button
                type="button"
                onClick={() => {
                  setDrawerAbierto(false);
                  setModalLoginAbierto(true);
                }}
                className="flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-xs font-bold transition active:scale-[0.98]"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Cambiar Rol</span>
              </button>
              <button
                type="button"
                onClick={handleCerrarSesion}
                className="flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-500/40 text-xs font-bold transition active:scale-[0.98]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Salir</span>
              </button>
            </div>
          </div>

          {/* Lista de Módulos y Acordeones Táctiles */}
          <nav className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
            {pestanasPermitidas.map((tab) => {
              const Icon = getIcono(tab.id);
              const estilos = getEstilosModulo(tab.id);
              const tieneSubmodulos = Boolean(tab.submodulos && tab.submodulos.length > 0);

              if (tieneSubmodulos && tab.submodulos) {
                const abierto = acordeonMovilId === tab.id;
                const estaActivo =
                  (tab.id === 'reportes' && enReportes) ||
                  (tab.id === 'gestion' && enGestion) ||
                  (tab.id === 'control' && enControl);
                const baseHref = tab.href || '/';

                return (
                  <div
                    key={tab.id}
                    className={`rounded-2xl border transition overflow-hidden ${
                      estaActivo
                        ? 'bg-slate-800/60 border-slate-700'
                        : 'bg-slate-950/50 border-slate-800/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setAcordeonMovilId(abierto ? null : tab.id)}
                      aria-expanded={abierto}
                      className="w-full flex items-center justify-between px-3.5 py-3 text-left transition active:bg-slate-800/80"
                    >
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center ${estilos.badgeMovil}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-sm font-bold text-white block">{tab.label}</span>
                          <span className="text-[11px] text-slate-400">
                            {tab.submodulos.length} submódulo(s)
                          </span>
                        </div>
                      </div>

                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                          abierto ? 'rotate-180 text-white' : ''
                        }`}
                      />
                    </button>

                    {abierto && (
                      <div className="px-2.5 pb-2.5 pt-1 space-y-1 border-t border-slate-800/80 bg-slate-950/30">
                        <Link
                          href={baseHref}
                          onClick={() => {
                            setVistaActiva(tab.id);
                            setDrawerAbierto(false);
                          }}
                          className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                            pathname === baseHref
                              ? estilos.pillActiva + ' border'
                              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center space-x-2.5">
                            <LayoutGrid className="w-4 h-4 text-slate-400" />
                            <span>Resumen de {tab.label}</span>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                        </Link>

                        {tab.submodulos.map((sub) => {
                          const SubIcon = getIcono(sub.id);
                          const subActivo = pathname === sub.href;
                          return (
                            <Link
                              key={sub.id}
                              href={sub.href}
                              onClick={() => {
                                setVistaActiva(tab.id);
                                setDrawerAbierto(false);
                              }}
                              className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                                subActivo
                                  ? estilos.activoDesktop
                                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                              }`}
                            >
                              <div className="flex items-center space-x-2.5 min-w-0">
                                <SubIcon
                                  className={`w-4 h-4 flex-shrink-0 ${
                                    subActivo ? 'text-white' : estilos.iconoColor
                                  }`}
                                />
                                <span className="truncate">{sub.label}</span>
                              </div>
                              <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 opacity-70" />
                            </Link>
                          );
                        })}

                        {tab.id === 'gestion' && (
                          <div className="mt-2 pt-2 border-t border-slate-800/80 px-1 space-y-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block px-1">
                              Apariencia del sistema
                            </span>
                            <div className="grid grid-cols-2 gap-1.5 bg-slate-900 border border-slate-800 rounded-xl p-1">
                              <button
                                type="button"
                                onClick={() => setTema('light')}
                                className={`flex items-center justify-center space-x-1.5 py-2 px-2 rounded-lg text-xs font-bold transition ${
                                  tema === 'light'
                                    ? 'bg-amber-500 text-white shadow-sm'
                                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                                }`}
                              >
                                <Sun className="w-3.5 h-3.5" />
                                <span>Modo Claro</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setTema('dark')}
                                className={`flex items-center justify-center space-x-1.5 py-2 px-2 rounded-lg text-xs font-bold transition ${
                                  tema === 'dark'
                                    ? 'bg-indigo-600 text-white shadow-sm'
                                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                                }`}
                              >
                                <Moon className="w-3.5 h-3.5" />
                                <span>Modo Oscuro</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              }

              // Módulo directo (ej. Fases del Campeonato o Mesa de Juez)
              if (tab.href) {
                const activo = pathname === tab.href;
                return (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    onClick={() => {
                      setVistaActiva(tab.id);
                      setDrawerAbierto(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl border text-left transition ${
                      activo
                        ? estilos.activoDesktop + ' border-transparent'
                        : 'bg-slate-950/50 border-slate-800/80 text-slate-200 hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                          activo ? 'bg-white/15 border-white/25 text-white' : estilos.badgeMovil
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-sm font-bold block">{tab.label}</span>
                        {tab.id === 'fases' && (
                          <span
                            className={`text-[11px] ${
                              activo ? 'text-white/85' : 'text-amber-300'
                            }`}
                          >
                            Fase activa: {campeonato.faseActual ?? 1} de 9
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 opacity-70" />
                  </Link>
                );
              }

              const activo = pathname === '/' && vistaActiva === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSeleccionarModuloOperativo(tab.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl border text-left transition ${
                    activo
                      ? estilos.activoDesktop + ' border-transparent'
                      : 'bg-slate-950/50 border-slate-800/80 text-slate-200 hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                        activo ? 'bg-white/15 border-white/25 text-white' : estilos.badgeMovil
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-bold">{tab.label}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 opacity-70" />
                </button>
              );
            })}
          </nav>

          {/* Pie del Cajón Lateral */}
          <div className="p-3.5 border-t border-slate-800/90 bg-slate-950/70">
            <div className="flex items-center space-x-2 text-[11px] text-slate-300">
              <Sparkles className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
              <span className="font-semibold truncate">{campeonato.nombre}</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              UDABOL 2026 •{' '}
              {campeonato.fechaFinEvento && campeonato.fechaFinEvento !== campeonato.fecha
                ? `${campeonato.fecha} al ${campeonato.fechaFinEvento}`
                : campeonato.fecha}{' '}
              • {campeonato.numeroTatamis} Tatamis
            </p>
          </div>
        </aside>
      </div>

      {/* Modal de Cambio de Rol / Cuenta */}
      <LoginModal abierto={modalLoginAbierto} alCerrar={() => setModalLoginAbierto(false)} />
    </>
  );
};
