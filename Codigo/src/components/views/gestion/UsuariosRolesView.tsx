'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { RolUsuario, Usuario } from '@/types';
import { componerNombreUsuario, separarNombreUsuario } from '@/lib/usuarioNombre';
import {
  Users,
  UserPlus,
  Mail,
  Lock,
  CheckCircle2,
  AlertCircle,
  Search,
  Power,
  Pencil,
  Trash2,
  Save,
  X,
} from 'lucide-react';

type FiltroRolVista = 'TODOS' | 'ENTRENADORES' | 'ASISTENTES' | 'ADMINISTRADORES' | 'COMPETIDORES';

export const UsuariosRolesView: React.FC = () => {
  const {
    clubes,
    usuarios,
    usuarioActual,
    registrarUsuarioDesdeAdmin,
    editarUsuario,
    eliminarUsuario,
    actualizarRolUsuario,
    toggleEstadoUsuario,
  } = useChampionship();

  const [editandoUsuarioId, setEditandoUsuarioId] = useState<string | null>(null);
  const [primerNombre, setPrimerNombre] = useState('');
  const [segundoNombre, setSegundoNombre] = useState('');
  const [apellidoPaterno, setApellidoPaterno] = useState('');
  const [apellidoMaterno, setApellidoMaterno] = useState('');
  const [emailUsuario, setEmailUsuario] = useState('');
  const [rolUsuario, setRolUsuario] = useState<RolUsuario>('INSTRUCTOR');
  const [clubUsuarioId, setClubUsuarioId] = useState(clubes[0]?.id || '');
  const [passwordUsuario, setPasswordUsuario] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState<FiltroRolVista>('TODOS');
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const cancelarEdicion = () => {
    setEditandoUsuarioId(null);
    setPrimerNombre('');
    setSegundoNombre('');
    setApellidoPaterno('');
    setApellidoMaterno('');
    setEmailUsuario('');
    setRolUsuario('INSTRUCTOR');
    setClubUsuarioId(clubes[0]?.id || '');
    setPasswordUsuario('');
  };

  const iniciarEdicion = (usr: Usuario) => {
    const partes = separarNombreUsuario(usr);
    setMensaje(null);
    setEditandoUsuarioId(usr.id);
    setPrimerNombre(partes.primerNombre);
    setSegundoNombre(partes.segundoNombre);
    setApellidoPaterno(partes.apellidoPaterno);
    setApellidoMaterno(partes.apellidoMaterno);
    setEmailUsuario(usr.correo);
    setRolUsuario(usr.rol);
    setClubUsuarioId(usr.clubId || clubes[0]?.id || '');
    setPasswordUsuario('');
  };

  const handleSubmitUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);

    if (!primerNombre.trim() || !apellidoPaterno.trim() || !emailUsuario.trim()) {
      setMensaje({
        tipo: 'error',
        texto: 'Nombre 1, Apellido Paterno y correo electrónico son obligatorios.',
      });
      return;
    }

    const nombreCompleto = componerNombreUsuario({
      primerNombre,
      segundoNombre,
      apellidoPaterno,
      apellidoMaterno,
    });

    if (editandoUsuarioId) {
      const res = editarUsuario(editandoUsuarioId, {
        nombreVisible: nombreCompleto,
        primerNombre: primerNombre.trim(),
        segundoNombre: segundoNombre.trim() || undefined,
        apellidoPaterno: apellidoPaterno.trim(),
        apellidoMaterno: apellidoMaterno.trim() || undefined,
        correo: emailUsuario,
        rol: rolUsuario,
        clubId: rolUsuario === 'INSTRUCTOR' ? clubUsuarioId : undefined,
      });
      setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
      if (res.exito) {
        cancelarEdicion();
      }
      return;
    }

    setCargando(true);
    try {
      const res = await registrarUsuarioDesdeAdmin({
        nombre: nombreCompleto,
        primerNombre: primerNombre.trim(),
        segundoNombre: segundoNombre.trim() || undefined,
        apellidoPaterno: apellidoPaterno.trim(),
        apellidoMaterno: apellidoMaterno.trim() || undefined,
        email: emailUsuario,
        rol: rolUsuario,
        clubId: rolUsuario === 'INSTRUCTOR' ? clubUsuarioId : undefined,
        password: passwordUsuario || undefined,
      });

      setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
      if (res.exito) {
        setPrimerNombre('');
        setSegundoNombre('');
        setApellidoPaterno('');
        setApellidoMaterno('');
        setEmailUsuario('');
        setPasswordUsuario('');
      }
    } finally {
      setCargando(false);
    }
  };

  const handleEliminarUsuario = (usr: Usuario) => {
    setMensaje(null);
    const confirmado = window.confirm(
      `¿Confirmas eliminar al usuario "${usr.nombreVisible}" (${getEtiquetaRol(usr.rol)})?`
    );
    if (!confirmado) return;

    const res = eliminarUsuario(usr.id);
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (res.exito && editandoUsuarioId === usr.id) {
      cancelarEdicion();
    }
  };

  const getEtiquetaRol = (rol: RolUsuario) => {
    switch (rol) {
      case 'ADMINISTRADOR':
        return 'Administrador';
      case 'INSTRUCTOR':
        return 'Entrenador / Club';
      case 'ASISTENTE_TECNICO_JUEZ':
        return 'Asistente Juez de Tatami';
      case 'ASISTENTE_TECNICO_INSPECCION':
        return 'Asistente Pesaje & Equipos';
      case 'PUBLICO_COMPETIDOR':
        return 'Competidor / Público';
      default:
        return rol;
    }
  };

  const getColorRol = (rol: RolUsuario) => {
    switch (rol) {
      case 'ADMINISTRADOR':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'INSTRUCTOR':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
      case 'ASISTENTE_TECNICO_JUEZ':
        return 'bg-red-500/20 text-red-300 border-red-500/40';
      case 'ASISTENTE_TECNICO_INSPECCION':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      default:
        return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
    }
  };

  const usuariosFiltrados = usuarios.filter((u) => {
    if (filtroRol === 'ENTRENADORES' && u.rol !== 'INSTRUCTOR') return false;
    if (
      filtroRol === 'ASISTENTES' &&
      u.rol !== 'ASISTENTE_TECNICO_JUEZ' &&
      u.rol !== 'ASISTENTE_TECNICO_INSPECCION'
    )
      return false;
    if (filtroRol === 'ADMINISTRADORES' && u.rol !== 'ADMINISTRADOR') return false;
    if (filtroRol === 'COMPETIDORES' && u.rol !== 'PUBLICO_COMPETIDOR') return false;

    const q = busqueda.toLowerCase();
    return (
      u.nombreVisible.toLowerCase().includes(q) ||
      u.correo.toLowerCase().includes(q) ||
      u.rol.toLowerCase().includes(q) ||
      (u.clubNombre?.toLowerCase().includes(q) ?? false)
    );
  });

  const totalEntrenadores = usuarios.filter((u) => u.rol === 'INSTRUCTOR').length;
  const totalAsistentes = usuarios.filter(
    (u) => u.rol === 'ASISTENTE_TECNICO_JUEZ' || u.rol === 'ASISTENTE_TECNICO_INSPECCION'
  ).length;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-purple-400 block mb-1">
            Módulo de Configuración • Submódulo Administración de Usuarios y Roles
          </span>
          <h2 className="text-2xl font-black text-white flex items-center space-x-2">
            <Users className="w-6 h-6 text-purple-400" />
            <span>Administración de Entrenadores, Asistentes y Roles</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Registra, edita y elimina entrenadores, asistentes técnicos (jueces y pesaje/equipos) y demás usuarios del sistema.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-center">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Entrenadores</span>
            <span className="text-lg font-black text-blue-400">{totalEntrenadores}</span>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-center">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Asistentes</span>
            <span className="text-lg font-black text-emerald-400">{totalAsistentes}</span>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-center">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Activos</span>
            <span className="text-lg font-black text-purple-400">
              {usuarios.filter((u) => u.activo).length}
            </span>
          </div>
        </div>
      </div>

      {mensaje && (
        <div
          className={`p-4 rounded-xl text-xs flex items-start space-x-2.5 border ${
            mensaje.tipo === 'ok'
              ? 'bg-emerald-950/80 border-emerald-700/60 text-emerald-200'
              : 'bg-red-950/80 border-red-700/60 text-red-200'
          }`}
        >
          {mensaje.tipo === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          )}
          <span className="font-medium leading-relaxed">{mensaje.texto}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={`lg:col-span-5 bg-slate-900 border rounded-2xl p-5 shadow-xl space-y-4 ${
            editandoUsuarioId ? 'border-amber-500/70 ring-1 ring-amber-500/30' : 'border-slate-800'
          }`}
        >
          <div className="border-b border-slate-800 pb-3 flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                {editandoUsuarioId ? (
                  <Pencil className="w-4 h-4 text-amber-400" />
                ) : (
                  <UserPlus className="w-4 h-4 text-amber-400" />
                )}
                <span>
                  {editandoUsuarioId
                    ? 'Editar Entrenador / Asistente / Usuario'
                    : 'Registrar Usuario y Asignar Rol'}
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {editandoUsuarioId
                  ? 'Modifica nombres, apellidos, correo, rol o club vinculado del usuario seleccionado.'
                  : 'Habilita acceso con Google o mediante correo y contraseña en Firebase.'}
              </p>
            </div>
            {editandoUsuarioId && (
              <button
                type="button"
                onClick={cancelarEdicion}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                title="Cancelar edición"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmitUsuario} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nombre 1 *</label>
                <input
                  type="text"
                  required
                  value={primerNombre}
                  onChange={(e) => setPrimerNombre(e.target.value)}
                  placeholder="Ej. Simón"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nombre 2</label>
                <input
                  type="text"
                  value={segundoNombre}
                  onChange={(e) => setSegundoNombre(e.target.value)}
                  placeholder="Opcional"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Apellido Paterno *</label>
                <input
                  type="text"
                  required
                  value={apellidoPaterno}
                  onChange={(e) => setApellidoPaterno(e.target.value)}
                  placeholder="Ej. Onofre"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Apellido Materno</label>
                <input
                  type="text"
                  value={apellidoMaterno}
                  onChange={(e) => setApellidoMaterno(e.target.value)}
                  placeholder="Opcional"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Correo Electrónico (Google o Institucional):
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="email"
                  required
                  value={emailUsuario}
                  onChange={(e) => setEmailUsuario(e.target.value)}
                  placeholder="usuario@gmail.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Rol Oficial en el Sistema:</label>
              <select
                value={rolUsuario}
                onChange={(e) => setRolUsuario(e.target.value as RolUsuario)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 font-bold"
              >
                <option value="INSTRUCTOR">Instructor / Entrenador (Inscripciones y Reportes)</option>
                <option value="ASISTENTE_TECNICO_JUEZ">Asistente Técnico - Juez de Tatami (Marcador)</option>
                <option value="ASISTENTE_TECNICO_INSPECCION">Asistente Técnico - Pesaje &amp; Equipos</option>
                <option value="PUBLICO_COMPETIDOR">Competidor / Espectador (Solo Reportes)</option>
                <option value="ADMINISTRADOR">Administrador (Acceso Total)</option>
              </select>
            </div>

            {rolUsuario === 'INSTRUCTOR' && (
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Club que Entrena:</label>
                <select
                  value={clubUsuarioId}
                  onChange={(e) => setClubUsuarioId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                >
                  {clubes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} ({c.municipioId})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {!editandoUsuarioId && (
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Contraseña inicial (opcional si ingresará con Google):
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="password"
                    value={passwordUsuario}
                    onChange={(e) => setPasswordUsuario(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              {editandoUsuarioId && (
                <button
                  type="button"
                  onClick={cancelarEdicion}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl transition"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={cargando}
                className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl transition shadow flex items-center justify-center space-x-2 disabled:opacity-60"
              >
                {editandoUsuarioId ? <Save className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                <span>
                  {editandoUsuarioId
                    ? 'Guardar Cambios del Usuario'
                    : cargando
                      ? 'Registrando...'
                      : 'Registrar Usuario con este Rol'}
                </span>
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Users className="w-4 h-4 text-purple-400" />
              <span>Nómina de Usuarios y Permisos ({usuariosFiltrados.length})</span>
            </h3>

            <div className="relative w-full sm:w-52">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Buscar usuario o rol..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>
          </div>

          {/* Filtros rápidos por tipo: Entrenadores, Asistentes, etc. */}
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {(
              [
                { id: 'TODOS', label: 'Todos' },
                { id: 'ENTRENADORES', label: 'Entrenadores' },
                { id: 'ASISTENTES', label: 'Asistentes Técnicos' },
                { id: 'ADMINISTRADORES', label: 'Administradores' },
                { id: 'COMPETIDORES', label: 'Competidores' },
              ] as { id: FiltroRolVista; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroRol(f.id)}
                className={`px-2.5 py-1 rounded-lg font-bold border transition ${
                  filtroRol === f.id
                    ? 'bg-purple-600 text-white border-purple-500'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {usuariosFiltrados.map((usr) => {
              const enEdicion = editandoUsuarioId === usr.id;
              const esUsuarioActivo =
                usr.id === usuarioActual.id ||
                usr.correo.toLowerCase() === usuarioActual.correo.toLowerCase();

              return (
                <div
                  key={usr.id}
                  className={`bg-slate-950 border p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                    enEdicion ? 'border-amber-500/70 bg-amber-950/15' : 'border-slate-800'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-xs font-bold text-white">{usr.nombreVisible}</strong>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${getColorRol(
                          usr.rol
                        )}`}
                      >
                        {getEtiquetaRol(usr.rol)}
                      </span>
                      {!usr.activo && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-950 text-red-300 border border-red-800 font-bold">
                          Suspendido
                        </span>
                      )}
                      {esUsuarioActivo && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-950 text-sky-300 border border-sky-800 font-bold">
                          Sesión actual
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono block truncate">
                      {usr.correo}
                    </span>
                    {usr.clubNombre && (
                      <span className="text-[10px] text-blue-400 block">
                        Club Vinculado: <strong>{usr.clubNombre}</strong>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-1.5 flex-shrink-0">
                    <select
                      value={usr.rol}
                      onChange={async (e) => {
                        const res = await actualizarRolUsuario(usr.id, e.target.value as RolUsuario);
                        setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
                      }}
                      className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded px-2 py-1 focus:outline-none"
                    >
                      <option value="ADMINISTRADOR">Administrador</option>
                      <option value="INSTRUCTOR">Entrenador</option>
                      <option value="ASISTENTE_TECNICO_JUEZ">Juez Tatami</option>
                      <option value="ASISTENTE_TECNICO_INSPECCION">Inspección/Pesaje</option>
                      <option value="PUBLICO_COMPETIDOR">Público/Competidor</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => iniciarEdicion(usr)}
                      title="Editar usuario"
                      className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-400 hover:border-amber-700 transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = toggleEstadoUsuario(usr.id);
                        setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
                      }}
                      title={usr.activo ? 'Suspender usuario' : 'Reactivar usuario'}
                      className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-cyan-400 transition"
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={esUsuarioActivo}
                      onClick={() => handleEliminarUsuario(usr)}
                      title={
                        esUsuarioActivo
                          ? 'No puedes eliminar tu propia cuenta activa'
                          : 'Eliminar usuario'
                      }
                      className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-800 transition disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            {usuariosFiltrados.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-8">
                No se encontraron usuarios con ese criterio.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
