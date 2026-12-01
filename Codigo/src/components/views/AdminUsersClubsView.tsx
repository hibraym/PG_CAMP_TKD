'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { RolUsuario } from '@/types';
import { 
  ShieldCheck, 
  Users, 
  Building2, 
  UserPlus, 
  CheckCircle2, 
  AlertCircle, 
  Mail, 
  Phone, 
  MapPin, 
  Flame, 
  Lock,
  Sparkles,
  Search
} from 'lucide-react';

export const AdminUsersClubsView: React.FC = () => {
  const { 
    usuarioActual, 
    clubes, 
    usuarios, 
    firebaseConfigurado,
    agregarClub, 
    registrarUsuarioDesdeAdmin, 
    actualizarRolUsuario 
  } = useChampionship();

  // Pestaña activa dentro del panel de administración
  const [tabAdmin, setTabAdmin] = useState<'clubes' | 'usuarios'>('clubes');

  // Estados Formulario Nuevo Club
  const [nombreClub, setNombreClub] = useState('');
  const [municipioClub, setMunicipioClub] = useState('La Paz (Centro)');
  const [entrenadorNombre, setEntrenadorNombre] = useState('');
  const [entrenadorEmail, setEntrenadorEmail] = useState('');
  const [telefonoClub, setTelefonoClub] = useState('');

  // Estados Formulario Nuevo Usuario
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [emailUsuario, setEmailUsuario] = useState('');
  const [rolUsuario, setRolUsuario] = useState<RolUsuario>('INSTRUCTOR');
  const [clubUsuarioId, setClubUsuarioId] = useState(clubes[0]?.id || '');
  const [passwordUsuario, setPasswordUsuario] = useState('');

  // Búsqueda y filtrado
  const [busqueda, setBusqueda] = useState('');

  // Feedback y mensajes
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [cargando, setCargando] = useState(false);

  // Verificación de permiso estricto
  if (usuarioActual.rol !== 'PRESIDENTE') {
    return (
      <div className="p-8 text-center text-slate-400">
        <ShieldCheck className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-white">Acceso Restringido</h2>
        <p className="text-sm mt-1">Este módulo es de uso exclusivo para la Presidencia y Administración Oficial de la ADTKDLP.</p>
      </div>
    );
  }

  // 1. Manejador de Registro de Club
  const handleRegistrarClub = (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);

    if (!nombreClub.trim() || !entrenadorNombre.trim() || !entrenadorEmail.trim()) {
      setMensaje({ tipo: 'error', texto: 'Por favor complete todos los datos obligatorios del club y su entrenador.' });
      return;
    }

    const res = agregarClub({
      nombre: nombreClub,
      municipioId: municipioClub,
      entrenadorNombre: entrenadorNombre,
      email: entrenadorEmail,
      telefonoContacto: telefonoClub || 'S/N'
    });

    if (res.exito) {
      setMensaje({ tipo: 'ok', texto: res.mensaje });
      setNombreClub('');
      setEntrenadorNombre('');
      setEntrenadorEmail('');
      setTelefonoClub('');
    } else {
      setMensaje({ tipo: 'error', texto: res.mensaje });
    }
  };

  // 2. Manejador de Registro de Usuario y Rol
  const handleRegistrarUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);

    if (!nombreUsuario.trim() || !emailUsuario.trim()) {
      setMensaje({ tipo: 'error', texto: 'El nombre y correo electrónico son obligatorios.' });
      return;
    }

    setCargando(true);
    try {
      const res = await registrarUsuarioDesdeAdmin({
        nombre: nombreUsuario,
        email: emailUsuario,
        rol: rolUsuario,
        clubId: rolUsuario === 'INSTRUCTOR' ? clubUsuarioId : undefined,
        password: passwordUsuario || undefined
      });

      if (res.exito) {
        setMensaje({ tipo: 'ok', texto: res.mensaje });
        setNombreUsuario('');
        setEmailUsuario('');
        setPasswordUsuario('');
      } else {
        setMensaje({ tipo: 'error', texto: res.mensaje });
      }
    } finally {
      setCargando(false);
    }
  };

  const getEtiquetaRol = (rol: RolUsuario) => {
    switch (rol) {
      case 'PRESIDENTE': return 'Presidente (ADTKDLP)';
      case 'INSTRUCTOR': return 'Instructor de Club';
      case 'ASISTENTE_TECNICO_JUEZ': return 'Asistente Juez (Marcador)';
      case 'ASISTENTE_TECNICO_INSPECCION': return 'Asistente Pesaje & Equipos';
      case 'PUBLICO_COMPETIDOR': return 'Competidor / Espectador';
      default: return rol;
    }
  };

  const getColorRol = (rol: RolUsuario) => {
    switch (rol) {
      case 'PRESIDENTE': return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'INSTRUCTOR': return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
      case 'ASISTENTE_TECNICO_JUEZ': return 'bg-red-500/20 text-red-300 border-red-500/40';
      case 'ASISTENTE_TECNICO_INSPECCION': return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      default: return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Cabecera del Módulo */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold mb-2">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>Módulo Exclusivo de Presidencia ADTKDLP</span>
          </div>
          <h2 className="text-2xl font-black text-white flex items-center space-x-2">
            <span>Administración de Clubes, Usuarios & Roles</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Registra los clubes afiliados a la Asociación Departamental y habilita el acceso oficial a los entrenadores con su cuenta de Google.
          </p>
        </div>

        {/* Resumen de estadísticas */}
        <div className="flex space-x-3 w-full md:w-auto">
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-center flex-1 md:flex-initial">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Clubes</span>
            <span className="text-xl font-black text-blue-400">{clubes.length}</span>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-center flex-1 md:flex-initial">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Usuarios</span>
            <span className="text-xl font-black text-amber-400">{usuarios.length}</span>
          </div>
        </div>
      </div>

      {/* Selector de Pestaña: Clubes vs Usuarios */}
      <div className="flex space-x-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => { setTabAdmin('clubes'); setMensaje(null); }}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            tabAdmin === 'clubes'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white bg-slate-900 border border-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Gestión de Clubes Afiliados ({clubes.length})</span>
        </button>

        <button
          onClick={() => { setTabAdmin('usuarios'); setMensaje(null); }}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            tabAdmin === 'usuarios'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white bg-slate-900 border border-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Gestión de Usuarios & Roles ({usuarios.length})</span>
        </button>
      </div>

      {/* Alertas y Mensajes de Estado */}
      {mensaje && (
        <div className={`p-4 rounded-xl text-xs flex items-start space-x-2.5 border ${
          mensaje.tipo === 'ok'
            ? 'bg-emerald-950/80 border-emerald-700/60 text-emerald-200'
            : 'bg-red-950/80 border-red-700/60 text-red-200'
        }`}>
          {mensaje.tipo === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          )}
          <span className="font-medium leading-relaxed">{mensaje.texto}</span>
        </div>
      )}

      {/* PESTAÑA 1: GESTIÓN DE CLUBES */}
      {tabAdmin === 'clubes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Formulario Registrar Club */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-blue-400" />
                <span>Registrar Nuevo Club Oficial</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Al registrar el club, su entrenador podrá ingresar inmediatamente con su cuenta de Google.
              </p>
            </div>

            <form onSubmit={handleRegistrarClub} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nombre del Club / Dojang:</label>
                <input
                  type="text"
                  required
                  value={nombreClub}
                  onChange={e => setNombreClub(e.target.value)}
                  placeholder="ej. Club Deportivo Leones del Illimani"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Municipio / Asociación Municipal:</label>
                <select
                  value={municipioClub}
                  onChange={e => setMunicipioClub(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 font-medium"
                >
                  <option value="La Paz (Centro/Sur)">La Paz (Centro / Sur)</option>
                  <option value="El Alto">El Alto</option>
                  <option value="Viacha">Viacha</option>
                  <option value="Caranavi">Caranavi</option>
                  <option value="Achocalla">Achocalla</option>
                  <option value="Patacamaya">Patacamaya</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nombre Completo del Entrenador / Sabonim:</label>
                <input
                  type="text"
                  required
                  value={entrenadorNombre}
                  onChange={e => setEntrenadorNombre(e.target.value)}
                  placeholder="ej. Sabonim Ramiro Mendoza"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Correo Electrónico del Entrenador (Para acceso con Google):
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={entrenadorEmail}
                    onChange={e => setEntrenadorEmail(e.target.value)}
                    placeholder="entrenador@gmail.com"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                <span className="text-[10px] text-amber-400/90 mt-1 block">
                  💡 Este es el mail con el que el entrenador iniciará sesión con Google en el sistema.
                </span>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Teléfono / WhatsApp de Contacto:</label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    value={telefonoClub}
                    onChange={e => setTelefonoClub(e.target.value)}
                    placeholder="ej. +591 71512345"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition shadow flex items-center justify-center space-x-2"
              >
                <Building2 className="w-4 h-4" />
                <span>Registrar Club & Habilitar Entrenador</span>
              </button>
            </form>
          </div>

          {/* Lista de Clubes Registrados */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Clubes Registrados Oficialmente ({clubes.length})</span>
              </h3>
              <span className="text-[11px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono">
                ADTKDLP 2026
              </span>
            </div>

            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {clubes.map((club) => (
                <div 
                  key={club.id}
                  className="bg-slate-950 border border-slate-800 hover:border-slate-700 p-3.5 rounded-xl transition space-y-2"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <strong className="text-sm font-black text-white block">{club.nombre}</strong>
                      <span className="text-xs text-slate-400 flex items-center space-x-1.5 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                        <span>Municipio: <strong className="text-slate-300">{club.municipioId}</strong></span>
                      </span>
                    </div>
                    <span className="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-full font-bold">
                      Afiliado Activo
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-900 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block font-semibold">Entrenador Titular:</span>
                      <strong className="text-slate-200">{club.entrenadorNombre}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block font-semibold">Email para acceso Google:</span>
                      <span className="text-amber-400 font-mono text-[11px] truncate block">{club.email}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 2: GESTIÓN DE USUARIOS Y ROLES */}
      {tabAdmin === 'usuarios' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Formulario Crear Usuario */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <UserPlus className="w-4 h-4 text-amber-400" />
                <span>Registrar Usuario y Asignar Rol</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Crea cuentas para jueces, asistentes técnicos, entrenadores o directivos.
              </p>
            </div>

            <form onSubmit={handleRegistrarUsuario} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nombre Completo y Título:</label>
                <input
                  type="text"
                  required
                  value={nombreUsuario}
                  onChange={e => setNombreUsuario(e.target.value)}
                  placeholder="ej. Prof. Simón Onofre"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Correo Electrónico (Google o Institucional):</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={emailUsuario}
                    onChange={e => setEmailUsuario(e.target.value)}
                    placeholder="usuario@tkdlapaz.bo o usuario@gmail.com"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Rol Oficial en el Sistema:</label>
                <select
                  value={rolUsuario}
                  onChange={e => setRolUsuario(e.target.value as RolUsuario)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 font-bold"
                >
                  <option value="INSTRUCTOR">Instructor / Entrenador (Inscripciones y consultas)</option>
                  <option value="ASISTENTE_TECNICO_JUEZ">Asistente Técnico - Juez de Tatami (Marcador)</option>
                  <option value="ASISTENTE_TECNICO_INSPECCION">Asistente Técnico - Pesaje & Equipos</option>
                  <option value="PUBLICO_COMPETIDOR">Competidor / Espectador (Solo consulta)</option>
                  <option value="PRESIDENTE">Presidente ADTKDLP (Acceso Total)</option>
                </select>
              </div>

              {rolUsuario === 'INSTRUCTOR' && (
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Club que Entrena:</label>
                  <select
                    value={clubUsuarioId}
                    onChange={e => setClubUsuarioId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  >
                    {clubes.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.nombre} ({c.municipioId})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Contraseña inicial (opcional si ingresará con Google):
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="password"
                    value={passwordUsuario}
                    onChange={e => setPasswordUsuario(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={cargando}
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl transition shadow flex items-center justify-center space-x-2 disabled:opacity-60"
              >
                <UserPlus className="w-4 h-4" />
                <span>{cargando ? 'Registrando...' : 'Registrar Usuario con este Rol'}</span>
              </button>
            </form>
          </div>

          {/* Lista de Usuarios Registrados y Cambio de Rol */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Users className="w-4 h-4 text-blue-400" />
                <span>Nómina de Usuarios y Permisos Asignados</span>
              </h3>

              <div className="relative w-full sm:w-48">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Buscar usuario..."
                  value={busqueda}
                  onChange={e => setBusqueda(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1 text-xs text-white focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {usuarios
                .filter(u => 
                  u.nombreVisible.toLowerCase().includes(busqueda.toLowerCase()) || 
                  u.correo.toLowerCase().includes(busqueda.toLowerCase()) ||
                  u.rol.toLowerCase().includes(busqueda.toLowerCase())
                )
                .map((usr) => (
                  <div
                    key={usr.id}
                    className="bg-slate-950 border border-slate-800 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <strong className="text-xs font-bold text-white">{usr.nombreVisible}</strong>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${getColorRol(usr.rol)}`}>
                          {getEtiquetaRol(usr.rol)}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono block truncate">{usr.correo}</span>
                      {usr.clubNombre && (
                        <span className="text-[10px] text-blue-400 block">
                          Club Vinculado: <strong>{usr.clubNombre}</strong>
                        </span>
                      )}
                    </div>

                    {/* Selector de Modificación Rápida de Rol */}
                    <div className="flex items-center space-x-2 flex-shrink-0">
                      <label className="text-[10px] text-slate-500 uppercase font-semibold">Cambiar Rol:</label>
                      <select
                        value={usr.rol}
                        onChange={(e) => actualizarRolUsuario(usr.id, e.target.value as RolUsuario)}
                        className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded px-2 py-1 focus:outline-none"
                      >
                        <option value="PRESIDENTE">Presidente</option>
                        <option value="INSTRUCTOR">Instructor</option>
                        <option value="ASISTENTE_TECNICO_JUEZ">Juez Tatami</option>
                        <option value="ASISTENTE_TECNICO_INSPECCION">Inspección/Pesaje</option>
                        <option value="PUBLICO_COMPETIDOR">Público/Competidor</option>
                      </select>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
