'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { resolverActorPorEmail } from '@/lib/firebase/authService';
import { RolUsuario } from '@/types';
import { 
  Shield, 
  Trophy, 
  Users, 
  Scale, 
  Sparkles, 
  ArrowRight, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  AlertCircle, 
  CheckCircle2, 
  LogIn, 
  Flame,
  Info,
  ShieldCheck
} from 'lucide-react';

export const LoginScreen: React.FC = () => {
  const { 
    clubes, 
    competidores, 
    firebaseConfigurado,
    iniciarSesionEmailPassword,
    recuperarContrasena,
    iniciarSesionConGoogle, 
    iniciarSesionConEmail 
  } = useChampionship();

  // Estados de interfaz
  const [modoAcceso, setModoAcceso] = useState<'firebase' | 'rapido'>('firebase');
  const [vistaAuth, setVistaAuth] = useState<'login' | 'recuperar'>('login');
  
  // Campos del formulario
  const [email, setEmail] = useState('hibraym.udabol@gmail.com');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);

  // Estado de carga y mensajes
  const [cargando, setCargando] = useState(false);
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);

  // Detección en vivo del actor según el correo escrito
  const actorDetectado = resolverActorPorEmail(email, clubes, competidores);

  const limpiarMensajes = () => {
    setMensajeError(null);
    setMensajeExito(null);
  };

  // 1. Iniciar sesión con Correo y Contraseña en Firebase
  const handleLoginFirebase = async (e: React.FormEvent) => {
    e.preventDefault();
    limpiarMensajes();

    if (!email.trim()) {
      setMensajeError('Por favor ingresa tu correo electrónico.');
      return;
    }
    if (!password.trim()) {
      setMensajeError('Por favor ingresa tu contraseña.');
      return;
    }

    setCargando(true);
    try {
      const res = await iniciarSesionEmailPassword(email, password);
      if (!res.exito) {
        setMensajeError(res.mensaje || 'Error al iniciar sesión en Firebase.');
      }
    } finally {
      setCargando(false);
    }
  };

  // 2. Recuperar contraseña
  const handleRecuperarContrasena = async (e: React.FormEvent) => {
    e.preventDefault();
    limpiarMensajes();

    if (!email.trim()) {
      setMensajeError('Ingresa tu correo para enviarte el enlace de recuperación.');
      return;
    }

    setCargando(true);
    try {
      const res = await recuperarContrasena(email);
      if (res.exito) {
        setMensajeExito(res.mensaje || 'Enlace de restablecimiento enviado a tu correo.');
      } else {
        setMensajeError(res.mensaje || 'No se pudo enviar el correo de recuperación.');
      }
    } finally {
      setCargando(false);
    }
  };

  // 3. Iniciar sesión con Google Firebase (Entrenadores y Usuarios Autorizados)
  const handleLoginGoogle = async () => {
    limpiarMensajes();
    setCargando(true);
    try {
      const res = await iniciarSesionConGoogle();
      if (!res.exito && res.mensaje) {
        setMensajeError(res.mensaje);
      }
    } finally {
      setCargando(false);
    }
  };

  // 4. Ingreso rápido demo por rol/email (modo tribunal)
  const handleIngresoRapido = (correoRapido: string) => {
    limpiarMensajes();
    iniciarSesionConEmail(correoRapido);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-between text-slate-100 relative overflow-hidden">
      {/* Luces de fondo decorativas */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Cabecera Institucional */}
      <header className="border-b border-slate-900 bg-slate-950/70 backdrop-blur-md px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 via-blue-700 to-amber-500 flex items-center justify-center font-black text-xl shadow-lg">
              TKD
            </div>
            <div>
              <span className="font-extrabold text-sm sm:text-base tracking-wider text-white">ADTKDLP</span>
              <span className="text-xs text-slate-400 block">Asociación Departamental de Tae Kwon Do La Paz</span>
            </div>
          </div>

          <div className="text-right hidden sm:block">
            <span className="text-xs font-bold text-amber-400 block">UNIVERSIDAD DE AQUINO BOLIVIA</span>
            <span className="text-[11px] text-slate-400">Ingeniería de Sistemas • 2026</span>
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="max-w-6xl mx-auto px-4 py-8 sm:py-12 my-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Columna Izquierda: Arquitectura de Seguridad y Roles */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-950/80 border border-blue-600/40 text-blue-300 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            <span>Acceso Seguro Oficial & Roles Controlados</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-tight">
              Gestión Integral de Campeonatos de <span className="bg-gradient-to-r from-red-500 via-amber-400 to-blue-500 bg-clip-text text-transparent">Taekwondo</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
              Sistema web con control de acceso basado en roles (RBAC). El <strong>Administrador (Presidente)</strong> gestiona la nómina de clubes y usuarios, y los <strong>entrenadores</strong> ingresan con su cuenta de Google.
            </p>
          </div>

          {/* Tarjetas informativas de roles según documentación de grado */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
            <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl flex items-start space-x-2.5">
              <Shield className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
              <div>
                <strong className="text-white block font-bold">Administrador (Presidente ADTKDLP)</strong>
                <span className="text-slate-400 text-[11px]">Control total: registra clubes, usuarios, roles, llaves y pesajes.</span>
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl flex items-start space-x-2.5">
              <Users className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
              <div>
                <strong className="text-white block font-bold">Entrenadores de Club</strong>
                <span className="text-slate-400 text-[11px]">Ingreso con Google: inscribe atletas de su club y consulta horarios y llaves.</span>
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl flex items-start space-x-2.5">
              <Trophy className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
              <div>
                <strong className="text-white block font-bold">Asistente Técnico (Juez)</strong>
                <span className="text-slate-400 text-[11px]">Control del marcador digital del tatami y registro de resultados en vivo.</span>
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl flex items-start space-x-2.5">
              <Scale className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
              <div>
                <strong className="text-white block font-bold">Asistente Técnico (Inspección)</strong>
                <span className="text-slate-400 text-[11px]">Acreditación oficial de pesaje y control de equipos de protección.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Columna Derecha: Tarjeta de Acceso */}
        <div className="lg:col-span-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-7 shadow-2xl relative space-y-5">
            {/* Estado de conexión de Firebase */}
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center space-x-2">
                <Flame className={`w-4 h-4 ${firebaseConfigurado ? 'text-amber-500 animate-pulse' : 'text-slate-500'}`} />
                <span className="text-xs font-bold text-slate-300">Firebase Auth (camp-tkd)</span>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-1 ${
                firebaseConfigurado 
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' 
                  : 'bg-amber-950 text-amber-300 border border-amber-800'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${firebaseConfigurado ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                <span>{firebaseConfigurado ? 'Online (.env.local)' : 'Modo Demo / Local'}</span>
              </span>
            </div>

            {/* Selector de Modo: Firebase Auth vs Acceso Rápido Demo */}
            <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => { setModoAcceso('firebase'); limpiarMensajes(); }}
                className={`flex-1 py-1.5 rounded-lg font-bold transition flex items-center justify-center space-x-1.5 ${
                  modoAcceso === 'firebase'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Ingreso Oficial</span>
              </button>
              <button
                type="button"
                onClick={() => { setModoAcceso('rapido'); limpiarMensajes(); }}
                className={`flex-1 py-1.5 rounded-lg font-bold transition flex items-center justify-center space-x-1.5 ${
                  modoAcceso === 'rapido'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Acceso Rápido (Roles)</span>
              </button>
            </div>

            {/* Mensajes de Alerta */}
            {mensajeError && (
              <div className="p-3 bg-red-950/80 border border-red-700/60 rounded-xl text-red-200 text-xs flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <span>{mensajeError}</span>
              </div>
            )}
            {mensajeExito && (
              <div className="p-3 bg-emerald-950/80 border border-emerald-700/60 rounded-xl text-emerald-200 text-xs flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>{mensajeExito}</span>
              </div>
            )}

            {/* MODO 1: INGRESO OFICIAL FIREBASE */}
            {modoAcceso === 'firebase' && (
              <div className="space-y-4">
                {/* Botón Principal: Acceso con Google para Entrenadores y Usuarios */}
                <div className="space-y-2">
                  <button
                    onClick={handleLoginGoogle}
                    disabled={cargando}
                    className="w-full py-3 px-4 bg-white hover:bg-slate-100 text-slate-900 font-extrabold rounded-xl shadow-lg transition flex items-center justify-center space-x-3 text-xs border border-slate-200 active:scale-[0.99] disabled:opacity-70"
                  >
                    <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>{cargando ? 'Conectando con Google...' : 'Ingresar con Cuenta de Google'}</span>
                  </button>

                  <p className="text-[11px] text-slate-400 text-center leading-relaxed">
                    🥋 <strong>Entrenadores:</strong> Ingresen con el correo de Google registrado por la Asociación para acceder a la inscripción de atletas y módulos de consulta.
                  </p>
                </div>

                {/* Separador */}
                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-slate-800"></div>
                  <span className="flex-shrink mx-3 text-slate-500 text-[10px] uppercase tracking-wider">o con contraseña</span>
                  <div className="flex-grow border-t border-slate-800"></div>
                </div>

                {/* Formulario de Login Correo / Clave */}
                {vistaAuth === 'login' ? (
                  <form onSubmit={handleLoginFirebase} className="space-y-3.5 text-xs">
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">
                        Correo Electrónico Institucional:
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                          placeholder="presidente@tkdlapaz.bo"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2.5 text-white focus:outline-none focus:border-blue-500 text-xs font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-slate-300 font-semibold">Contraseña:</label>
                        <button
                          type="button"
                          onClick={() => { setVistaAuth('recuperar'); limpiarMensajes(); }}
                          className="text-[11px] text-blue-400 hover:text-blue-300"
                        >
                          ¿Olvidaste tu contraseña?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                        <input
                          type={mostrarPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-10 py-2.5 text-white focus:outline-none focus:border-blue-500 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setMostrarPassword(!mostrarPassword)}
                          className="absolute right-3 top-3 text-slate-500 hover:text-slate-300"
                        >
                          {mostrarPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={cargando}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition shadow-md flex items-center justify-center space-x-2 text-xs active:scale-[0.99] disabled:opacity-60"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{cargando ? 'Verificando...' : 'Iniciar Sesión'}</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRecuperarContrasena} className="space-y-3.5 text-xs">
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      Ingresa tu correo para recibir un enlace oficial de Firebase y restablecer tu clave.
                    </p>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">
                        Correo de tu cuenta:
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="tu-correo@tkdlapaz.bo"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-blue-500 text-xs font-mono"
                      />
                    </div>
                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={() => { setVistaAuth('login'); limpiarMensajes(); }}
                        className="w-1/3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition"
                      >
                        Volver
                      </button>
                      <button
                        type="submit"
                        disabled={cargando}
                        className="w-2/3 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs transition disabled:opacity-60"
                      >
                        {cargando ? 'Enviando...' : 'Enviar Enlace'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Nota de Seguridad Institucional */}
                <div className="p-2.5 bg-slate-950/80 border border-slate-800/80 rounded-xl text-[11px] text-slate-400 flex items-start space-x-2">
                  <ShieldCheck className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  <span>
                    El registro de usuarios, roles y dojangs es administrado exclusivamente por la Presidencia ADTKDLP.
                  </span>
                </div>
              </div>
            )}

            {/* MODO 2: ACCESO RÁPIDO POR ROLES (Para Defensa y Evaluación) */}
            {modoAcceso === 'rapido' && (
              <div className="space-y-4">
                <div className="p-2.5 bg-blue-950/40 border border-blue-800/40 rounded-xl text-blue-300 text-xs flex items-start space-x-2">
                  <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                  <span className="text-[11px] leading-relaxed">
                    Selecciona cualquier actor oficial para evaluar sus permisos y pantallas correspondientes sin necesidad de contraseña.
                  </span>
                </div>

                <div className="space-y-2">
                  {/* Administrador General (Hibraym Orellana) */}
                  <button
                    type="button"
                    onClick={() => handleIngresoRapido('hibraym.udabol@gmail.com')}
                    className="w-full p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 rounded-xl text-left transition flex items-center justify-between group"
                  >
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                        👑
                      </div>
                      <div>
                        <strong className="text-white text-xs block group-hover:text-amber-400 transition">
                          Hibraym Orellana (Administrador General)
                        </strong>
                        <span className="text-slate-400 text-[11px] block">hibraym.udabol@gmail.com • Control Total</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition" />
                  </button>

                  {/* Presidente Institucional */}
                  <button
                    type="button"
                    onClick={() => handleIngresoRapido('presidente@tkdlapaz.bo')}
                    className="w-full p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 rounded-xl text-left transition flex items-center justify-between group"
                  >
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                        👑
                      </div>
                      <div>
                        <strong className="text-white text-xs block group-hover:text-amber-400 transition">
                          Dra. Ana Evelin Hernández
                        </strong>
                        <span className="text-slate-400 text-[11px] block">Presidente ADTKDLP • Gestión y Llaves</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition" />
                  </button>

                  {/* Instructor */}
                  <button
                    type="button"
                    onClick={() => handleIngresoRapido('instructor.fortaleza@tkdlapaz.bo')}
                    className="w-full p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-blue-500/50 rounded-xl text-left transition flex items-center justify-between group"
                  >
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
                        🥋
                      </div>
                      <div>
                        <strong className="text-white text-xs block group-hover:text-blue-400 transition">
                          Sabonim Carlos Flores
                        </strong>
                        <span className="text-slate-400 text-[11px] block">Entrenador Fortaleza Kwan • Inscribir y Consultas</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition" />
                  </button>

                  {/* Juez Tatami */}
                  <button
                    type="button"
                    onClick={() => handleIngresoRapido('juez.tatami@tkdlapaz.bo')}
                    className="w-full p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-red-500/50 rounded-xl text-left transition flex items-center justify-between group"
                  >
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
                        ⏱️
                      </div>
                      <div>
                        <strong className="text-white text-xs block group-hover:text-red-400 transition">
                          Prof. Simón Onofre
                        </strong>
                        <span className="text-slate-400 text-[11px] block">Asistente Técnico • Marcador Tatami 1</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition" />
                  </button>

                  {/* Inspección y Pesaje */}
                  <button
                    type="button"
                    onClick={() => handleIngresoRapido('inspeccion.pesaje@tkdlapaz.bo')}
                    className="w-full p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 rounded-xl text-left transition flex items-center justify-between group"
                  >
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                        ⚖️
                      </div>
                      <div>
                        <strong className="text-white text-xs block group-hover:text-emerald-400 transition">
                          Asistente Marcelo Quispe
                        </strong>
                        <span className="text-slate-400 text-[11px] block">Asistente Técnico • Pesaje & Equipos</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition" />
                  </button>

                  {/* Competidor Atleta */}
                  <button
                    type="button"
                    onClick={() => handleIngresoRapido('hibraym.orellana@tkdlapaz.bo')}
                    className="w-full p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-purple-500/50 rounded-xl text-left transition flex items-center justify-between group"
                  >
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                        🏅
                      </div>
                      <div>
                        <strong className="text-white text-xs block group-hover:text-purple-400 transition">
                          Hibraym Orellana Bravo
                        </strong>
                        <span className="text-slate-400 text-[11px] block">Competidor Atleta • Horarios y Resultados</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Pie de Página */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 px-6 text-center text-xs text-slate-500">
        <p className="font-semibold text-slate-400">
          Universidad de Aquino Bolivia (UDABOL) • Facultad de Ciencia y Tecnología
        </p>
        <p className="mt-0.5">
          Proyecto de Grado: Sistema Web para la Gestión de Campeonatos de Tae Kwon Do (ADTKDLP) • Postulante: Hibraym Mauricio Orellana Bravo • Tutor: Ing. Simón Onofre López
        </p>
      </footer>
    </div>
  );
};
