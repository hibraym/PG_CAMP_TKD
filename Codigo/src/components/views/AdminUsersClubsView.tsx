'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { Club, RolUsuario, Usuario } from '@/types';
import { componerNombreUsuario, separarNombreUsuario } from '@/lib/usuarioNombre';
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
  Lock,
  Search,
  Pencil,
  Trash2,
  Save,
  X
} from 'lucide-react';

export const AdminUsersClubsView: React.FC = () => {
  const { 
    usuarioActual, 
    clubes, 
    municipios,
    usuarios, 
    agregarClub, 
    editarClub,
    eliminarClub,
    registrarUsuarioDesdeAdmin, 
    editarUsuario,
    eliminarUsuario,
    actualizarRolUsuario 
  } = useChampionship();

  // Pestaña activa dentro del panel de administración
  const [tabAdmin, setTabAdmin] = useState<'clubes' | 'usuarios'>('clubes');

  // Estados Formulario Nuevo/Editar Club
  const [editandoClubId, setEditandoClubId] = useState<string | null>(null);
  const [nombreClub, setNombreClub] = useState('');
  const [municipioClub, setMunicipioClub] = useState(
    municipios[0]?.municipio || 'Nuestra Señora de La Paz'
  );
  const [entrenadorUsuarioId, setEntrenadorUsuarioId] = useState<string>('');

  // Estados Formulario Nuevo/Editar Usuario
  const [editandoUsuarioId, setEditandoUsuarioId] = useState<string | null>(null);
  const [primerNombreUsuario, setPrimerNombreUsuario] = useState('');
  const [segundoNombreUsuario, setSegundoNombreUsuario] = useState('');
  const [apellidoPaternoUsuario, setApellidoPaternoUsuario] = useState('');
  const [apellidoMaternoUsuario, setApellidoMaternoUsuario] = useState('');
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
  if (usuarioActual.rol !== 'ADMINISTRADOR') {
    return (
      <div className="p-8 text-center text-slate-400">
        <ShieldCheck className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-white">Acceso Restringido</h2>
        <p className="text-sm mt-1">Este módulo es de uso exclusivo para el Administrador.</p>
      </div>
    );
  }

  const entrenadoresRegistrados = usuarios
    .filter((u) => u.rol === 'INSTRUCTOR')
    .map((u) => {
      const compuesto = componerNombreUsuario(separarNombreUsuario(u));
      const nombreLimpio =
        compuesto || u.nombreVisible.replace(/\s*\([^)]*\)\s*/g, '').trim() || u.nombreVisible;
      const clubAsignado = clubes.find(
        (c) =>
          c.id !== editandoClubId &&
          (c.id === u.clubId || c.email.toLowerCase() === u.correo.toLowerCase())
      );
      return {
        usuario: u,
        nombreLimpio,
        clubAsignado,
        disponible: !clubAsignado && u.activo,
      };
    })
    .sort((a, b) => Number(b.disponible) - Number(a.disponible));

  const entrenadorSeleccionado = entrenadoresRegistrados.find(
    (e) => e.usuario.id === entrenadorUsuarioId
  );

  const cancelarEdicionClub = () => {
    setEditandoClubId(null);
    setNombreClub('');
    setMunicipioClub(municipios[0]?.municipio || 'Nuestra Señora de La Paz');
    setEntrenadorUsuarioId('');
  };

  const iniciarEdicionClub = (club: Club) => {
    setMensaje(null);
    setEditandoClubId(club.id);
    setNombreClub(club.nombre);
    setMunicipioClub(club.municipioId);
    const usuarioVinculado = usuarios.find(
      (u) =>
        u.rol === 'INSTRUCTOR' &&
        (u.clubId === club.id || (club.email !== '' && u.correo.toLowerCase() === club.email.toLowerCase()))
    );
    setEntrenadorUsuarioId(usuarioVinculado?.id || '');
  };

  // 1. Manejador de Registro / Edición de Club
  const handleRegistrarClub = (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);

    if (!nombreClub.trim()) {
      setMensaje({ tipo: 'error', texto: 'Por favor ingrese el nombre del club.' });
      return;
    }

    const nombreEntrenadorFinal = entrenadorSeleccionado?.nombreLimpio || '';
    const emailEntrenadorFinal = entrenadorSeleccionado?.usuario.correo || '';

    if (editandoClubId) {
      const res = editarClub(editandoClubId, {
        nombre: nombreClub,
        municipioId: municipioClub,
        entrenadorNombre: nombreEntrenadorFinal,
        email: emailEntrenadorFinal,
        telefonoContacto: 'S/N',
        entrenadorUsuarioId: entrenadorUsuarioId || undefined,
      });
      setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
      if (res.exito) cancelarEdicionClub();
      return;
    }

    const res = agregarClub({
      nombre: nombreClub,
      municipioId: municipioClub,
      entrenadorNombre: nombreEntrenadorFinal,
      email: emailEntrenadorFinal,
      telefonoContacto: 'S/N',
      entrenadorUsuarioId: entrenadorUsuarioId || undefined,
    });

    if (res.exito) {
      setMensaje({ tipo: 'ok', texto: res.mensaje });
      setNombreClub('');
      setEntrenadorUsuarioId('');
    } else {
      setMensaje({ tipo: 'error', texto: res.mensaje });
    }
  };

  const handleEliminarClub = (club: Club) => {
    setMensaje(null);
    if (!window.confirm(`¿Confirmas eliminar el club "${club.nombre}"?`)) return;
    const res = eliminarClub(club.id);
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (res.exito && editandoClubId === club.id) cancelarEdicionClub();
  };

  const cancelarEdicionUsuario = () => {
    setEditandoUsuarioId(null);
    setPrimerNombreUsuario('');
    setSegundoNombreUsuario('');
    setApellidoPaternoUsuario('');
    setApellidoMaternoUsuario('');
    setEmailUsuario('');
    setRolUsuario('INSTRUCTOR');
    setClubUsuarioId(clubes[0]?.id || '');
    setPasswordUsuario('');
  };

  const iniciarEdicionUsuario = (usr: Usuario) => {
    const partes = separarNombreUsuario(usr);
    setMensaje(null);
    setEditandoUsuarioId(usr.id);
    setPrimerNombreUsuario(partes.primerNombre);
    setSegundoNombreUsuario(partes.segundoNombre);
    setApellidoPaternoUsuario(partes.apellidoPaterno);
    setApellidoMaternoUsuario(partes.apellidoMaterno);
    setEmailUsuario(usr.correo);
    setRolUsuario(usr.rol);
    setClubUsuarioId(usr.clubId || clubes[0]?.id || '');
    setPasswordUsuario('');
  };

  // 2. Manejador de Registro / Edición de Usuario y Rol
  const handleRegistrarUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);

    if (!primerNombreUsuario.trim() || !apellidoPaternoUsuario.trim() || !emailUsuario.trim()) {
      setMensaje({
        tipo: 'error',
        texto: 'Nombre 1, Apellido Paterno y correo electrónico son obligatorios.',
      });
      return;
    }

    const nombreCompleto = componerNombreUsuario({
      primerNombre: primerNombreUsuario,
      segundoNombre: segundoNombreUsuario,
      apellidoPaterno: apellidoPaternoUsuario,
      apellidoMaterno: apellidoMaternoUsuario,
    });

    if (editandoUsuarioId) {
      const res = editarUsuario(editandoUsuarioId, {
        nombreVisible: nombreCompleto,
        primerNombre: primerNombreUsuario.trim(),
        segundoNombre: segundoNombreUsuario.trim() || undefined,
        apellidoPaterno: apellidoPaternoUsuario.trim(),
        apellidoMaterno: apellidoMaternoUsuario.trim() || undefined,
        correo: emailUsuario,
        rol: rolUsuario,
        clubId: rolUsuario === 'INSTRUCTOR' ? clubUsuarioId : undefined,
      });
      setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
      if (res.exito) cancelarEdicionUsuario();
      return;
    }

    setCargando(true);
    try {
      const res = await registrarUsuarioDesdeAdmin({
        nombre: nombreCompleto,
        primerNombre: primerNombreUsuario.trim(),
        segundoNombre: segundoNombreUsuario.trim() || undefined,
        apellidoPaterno: apellidoPaternoUsuario.trim(),
        apellidoMaterno: apellidoMaternoUsuario.trim() || undefined,
        email: emailUsuario,
        rol: rolUsuario,
        clubId: rolUsuario === 'INSTRUCTOR' ? clubUsuarioId : undefined,
        password: passwordUsuario || undefined
      });

      if (res.exito) {
        setMensaje({ tipo: 'ok', texto: res.mensaje });
        setPrimerNombreUsuario('');
        setSegundoNombreUsuario('');
        setApellidoPaternoUsuario('');
        setApellidoMaternoUsuario('');
        setEmailUsuario('');
        setPasswordUsuario('');
      } else {
        setMensaje({ tipo: 'error', texto: res.mensaje });
      }
    } finally {
      setCargando(false);
    }
  };

  const handleEliminarUsuario = (usr: Usuario) => {
    setMensaje(null);
    if (!window.confirm(`¿Confirmas eliminar al usuario "${usr.nombreVisible}"?`)) return;
    const res = eliminarUsuario(usr.id);
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (res.exito && editandoUsuarioId === usr.id) cancelarEdicionUsuario();
  };

  const getEtiquetaRol = (rol: RolUsuario) => {
    switch (rol) {
      case 'ADMINISTRADOR': return 'Administrador';
      case 'INSTRUCTOR': return 'Instructor de Club';
      case 'ASISTENTE_TECNICO_JUEZ': return 'Asistente Juez (Marcador)';
      case 'ASISTENTE_TECNICO_INSPECCION': return 'Asistente Pesaje & Equipos';
      case 'PUBLICO_COMPETIDOR': return 'Competidor / Espectador';
      default: return rol;
    }
  };

  const getColorRol = (rol: RolUsuario) => {
    switch (rol) {
      case 'ADMINISTRADOR': return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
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
            <span>Módulo Exclusivo de Administrador</span>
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
          {/* Formulario Registrar / Editar Club */}
          <div className={`lg:col-span-5 bg-slate-900 border rounded-2xl p-5 shadow-xl space-y-4 ${editandoClubId ? 'border-amber-500/70' : 'border-slate-800'}`}>
            <div className="border-b border-slate-800 pb-3 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  {editandoClubId ? <Pencil className="w-4 h-4 text-amber-400" /> : <Building2 className="w-4 h-4 text-blue-400" />}
                  <span>{editandoClubId ? 'Editar Club Oficial' : 'Registrar Nuevo Club Oficial'}</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {editandoClubId
                    ? 'Modifica los datos del club o de su entrenador titular.'
                    : 'Al registrar el club, su entrenador podrá ingresar inmediatamente con su cuenta de Google.'}
                </p>
              </div>
              {editandoClubId && (
                <button type="button" onClick={cancelarEdicionClub} className="p-1.5 rounded-lg bg-slate-800 text-slate-300">
                  <X className="w-4 h-4" />
                </button>
              )}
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
                  {municipios.map((m) => (
                    <option key={m.id} value={m.municipio}>
                      {m.siglas ? `${m.municipio} (${m.siglas})` : m.municipio}
                    </option>
                  ))}
                  {!municipios.some(m => m.municipio === municipioClub) && municipioClub && (
                    <option value={municipioClub}>{municipioClub}</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Entrenador del Club (Usuarios tipo Entrenador):
                </label>
                <select
                  value={entrenadorUsuarioId}
                  onChange={(e) => setEntrenadorUsuarioId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 font-medium"
                >
                  <option value="">
                    — Seleccionar usuario tipo Entrenador (opcional) —
                  </option>
                  {entrenadoresRegistrados.map(({ usuario, nombreLimpio, clubAsignado }) => (
                    <option
                      key={usuario.id}
                      value={usuario.id}
                      disabled={Boolean(clubAsignado) || !usuario.activo}
                    >
                      {nombreLimpio} — {usuario.correo}
                      {clubAsignado
                        ? ` (Asignado a: ${clubAsignado.nombre})`
                        : !usuario.activo
                          ? ' (Inactivo)'
                          : ' (Disponible)'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                {editandoClubId && (
                  <button
                    type="button"
                    onClick={cancelarEdicionClub}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl transition"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="submit"
                  className={`flex-1 py-2.5 text-white font-bold rounded-xl transition shadow flex items-center justify-center space-x-2 ${editandoClubId ? 'bg-amber-600 hover:bg-amber-500' : 'bg-blue-600 hover:bg-blue-500'}`}
                >
                  {editandoClubId ? <Save className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
                  <span>{editandoClubId ? 'Guardar Cambios del Club' : 'Registrar Club'}</span>
                </button>
              </div>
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
                    <div className="flex items-center space-x-1.5">
                      <span className="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-full font-bold">
                        Afiliado Activo
                      </span>
                      <button
                        type="button"
                        onClick={() => iniciarEdicionClub(club)}
                        title="Editar club"
                        className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-400 transition"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEliminarClub(club)}
                        title="Eliminar club"
                        className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-400 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
          {/* Formulario Crear / Editar Usuario */}
          <div className={`lg:col-span-5 bg-slate-900 border rounded-2xl p-5 shadow-xl space-y-4 ${editandoUsuarioId ? 'border-amber-500/70' : 'border-slate-800'}`}>
            <div className="border-b border-slate-800 pb-3 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  {editandoUsuarioId ? <Pencil className="w-4 h-4 text-amber-400" /> : <UserPlus className="w-4 h-4 text-amber-400" />}
                  <span>{editandoUsuarioId ? 'Editar Usuario / Entrenador / Asistente' : 'Registrar Usuario y Asignar Rol'}</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {editandoUsuarioId
                    ? 'Actualiza los datos y el rol asignado del usuario.'
                    : 'Crea cuentas para jueces, asistentes técnicos, entrenadores o directivos.'}
                </p>
              </div>
              {editandoUsuarioId && (
                <button type="button" onClick={cancelarEdicionUsuario} className="p-1.5 rounded-lg bg-slate-800 text-slate-300">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <form onSubmit={handleRegistrarUsuario} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Nombre 1 *</label>
                  <input
                    type="text"
                    required
                    value={primerNombreUsuario}
                    onChange={e => setPrimerNombreUsuario(e.target.value)}
                    placeholder="Ej. Simón"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Nombre 2</label>
                  <input
                    type="text"
                    value={segundoNombreUsuario}
                    onChange={e => setSegundoNombreUsuario(e.target.value)}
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
                    value={apellidoPaternoUsuario}
                    onChange={e => setApellidoPaternoUsuario(e.target.value)}
                    placeholder="Ej. Onofre"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Apellido Materno</label>
                  <input
                    type="text"
                    value={apellidoMaternoUsuario}
                    onChange={e => setApellidoMaternoUsuario(e.target.value)}
                    placeholder="Opcional"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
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
                  <option value="ADMINISTRADOR">Administrador (Acceso Total)</option>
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
                      onChange={e => setPasswordUsuario(e.target.value)}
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
                    onClick={cancelarEdicionUsuario}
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
                      ? 'Guardar Cambios'
                      : cargando
                        ? 'Registrando...'
                        : 'Registrar Usuario con este Rol'}
                  </span>
                </button>
              </div>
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

                    {/* Selector de Modificación Rápida de Rol y Acciones */}
                    <div className="flex items-center space-x-1.5 flex-shrink-0">
                      <select
                        value={usr.rol}
                        onChange={(e) => actualizarRolUsuario(usr.id, e.target.value as RolUsuario)}
                        className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded px-2 py-1 focus:outline-none"
                      >
                        <option value="ADMINISTRADOR">Administrador</option>
                        <option value="INSTRUCTOR">Instructor</option>
                        <option value="ASISTENTE_TECNICO_JUEZ">Juez Tatami</option>
                        <option value="ASISTENTE_TECNICO_INSPECCION">Inspección/Pesaje</option>
                        <option value="PUBLICO_COMPETIDOR">Público/Competidor</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => iniciarEdicionUsuario(usr)}
                        title="Editar usuario"
                        className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-400 transition"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={usr.id === usuarioActual.id || usr.correo.toLowerCase() === usuarioActual.correo.toLowerCase()}
                        onClick={() => handleEliminarUsuario(usr)}
                        title="Eliminar usuario"
                        className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-400 transition disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
