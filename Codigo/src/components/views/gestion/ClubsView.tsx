'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { Club } from '@/types';
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Search,
  Power,
  Pencil,
  Trash2,
  Save,
  X,
} from 'lucide-react';

export const ClubsView: React.FC = () => {
  const {
    clubes,
    municipios,
    competidores,
    agregarClub,
    editarClub,
    eliminarClub,
    toggleEstadoClub,
  } = useChampionship();

  const [editandoClubId, setEditandoClubId] = useState<string | null>(null);
  const [nombreClub, setNombreClub] = useState('');
  const [municipioClub, setMunicipioClub] = useState(
    municipios[0]?.municipio || 'Nuestra Señora de La Paz'
  );
  const [entrenadorNombre, setEntrenadorNombre] = useState('');
  const [entrenadorEmail, setEntrenadorEmail] = useState('');
  const [telefonoClub, setTelefonoClub] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const cancelarEdicion = () => {
    setEditandoClubId(null);
    setNombreClub('');
    setMunicipioClub(municipios[0]?.municipio || 'Nuestra Señora de La Paz');
    setEntrenadorNombre('');
    setEntrenadorEmail('');
    setTelefonoClub('');
  };

  const iniciarEdicion = (club: Club) => {
    setMensaje(null);
    setEditandoClubId(club.id);
    setNombreClub(club.nombre);
    setMunicipioClub(club.municipioId);
    setEntrenadorNombre(club.entrenadorNombre);
    setEntrenadorEmail(club.email);
    setTelefonoClub(club.telefonoContacto === 'S/N' ? '' : club.telefonoContacto);
  };

  const handleSubmitClub = (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);

    if (!nombreClub.trim() || !entrenadorNombre.trim() || !entrenadorEmail.trim()) {
      setMensaje({
        tipo: 'error',
        texto: 'Por favor complete todos los datos obligatorios del club y su entrenador.',
      });
      return;
    }

    if (editandoClubId) {
      const res = editarClub(editandoClubId, {
        nombre: nombreClub,
        municipioId: municipioClub,
        entrenadorNombre,
        email: entrenadorEmail,
        telefonoContacto: telefonoClub || 'S/N',
      });
      setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
      if (res.exito) {
        cancelarEdicion();
      }
      return;
    }

    const res = agregarClub({
      nombre: nombreClub,
      municipioId: municipioClub,
      entrenadorNombre,
      email: entrenadorEmail,
      telefonoContacto: telefonoClub || 'S/N',
    });

    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (res.exito) {
      setNombreClub('');
      setEntrenadorNombre('');
      setEntrenadorEmail('');
      setTelefonoClub('');
    }
  };

  const handleEliminarClub = (club: Club) => {
    setMensaje(null);
    const atletasEnClub = competidores.filter((c) => c.clubId === club.id).length;
    const avisoAtletas =
      atletasEnClub > 0
        ? ` Este club tiene ${atletasEnClub} atleta(s) registrado(s).`
        : '';
    const confirmado = window.confirm(
      `¿Confirmas eliminar el club "${club.nombre}"?${avisoAtletas}`
    );
    if (!confirmado) return;

    const res = eliminarClub(club.id);
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (res.exito && editandoClubId === club.id) {
      cancelarEdicion();
    }
  };

  const municipiosOpciones = municipios.some(
    (m) => m.municipio.toLowerCase() === municipioClub.toLowerCase()
  )
    ? municipios
    : [
        ...municipios,
        { id: 'TMP_MUN', nombre: municipioClub, municipio: municipioClub },
      ];

  const clubesFiltrados = clubes.filter(
    (c) =>
      c.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      c.entrenadorNombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      c.municipioId.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400 block mb-1">
            Módulo de Gestión • Submódulo Administración de Clubs
          </span>
          <h2 className="text-2xl font-black text-white flex items-center space-x-2">
            <Building2 className="w-6 h-6 text-cyan-400" />
            <span>Administración de Clubes / Dojangs Afiliados</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Afilia, edita y elimina clubes de sus municipios y vincula el correo de Google de su entrenador.
          </p>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-xl px-5 py-2.5 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Clubes Afiliados</span>
          <span className="text-xl font-black text-cyan-400">{clubes.length}</span>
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
            editandoClubId ? 'border-amber-500/70 ring-1 ring-amber-500/30' : 'border-slate-800'
          }`}
        >
          <div className="border-b border-slate-800 pb-3 flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                {editandoClubId ? (
                  <Pencil className="w-4 h-4 text-amber-400" />
                ) : (
                  <Building2 className="w-4 h-4 text-cyan-400" />
                )}
                <span>
                  {editandoClubId ? 'Editar Club Oficial' : 'Registrar Nuevo Club Oficial'}
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {editandoClubId
                  ? 'Al guardar, también se sincroniza el nombre y correo del entrenador vinculado.'
                  : 'El entrenador podrá ingresar inmediatamente con su cuenta de Google.'}
              </p>
            </div>
            {editandoClubId && (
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

          <form onSubmit={handleSubmitClub} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Nombre del Club / Dojang:</label>
              <input
                type="text"
                required
                value={nombreClub}
                onChange={(e) => setNombreClub(e.target.value)}
                placeholder="Ej. Club Deportivo Leones del Illimani"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Municipio / Asociación Municipal:
              </label>
              <select
                value={municipioClub}
                onChange={(e) => setMunicipioClub(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 font-medium"
              >
                {municipiosOpciones.map((m) => (
                  <option key={m.id} value={m.municipio}>
                    {m.municipio}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Nombre Completo del Entrenador / Sabonim:
              </label>
              <input
                type="text"
                required
                value={entrenadorNombre}
                onChange={(e) => setEntrenadorNombre(e.target.value)}
                placeholder="Ej. Sabonim Ramiro Mendoza"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Correo Electrónico del Entrenador (Google):
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="email"
                  required
                  value={entrenadorEmail}
                  onChange={(e) => setEntrenadorEmail(e.target.value)}
                  placeholder="entrenador@gmail.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Teléfono / WhatsApp de Contacto:
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  value={telefonoClub}
                  onChange={(e) => setTelefonoClub(e.target.value)}
                  placeholder="Ej. +591 71512345"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {editandoClubId && (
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
                className={`flex-1 py-2.5 text-white font-bold rounded-xl transition shadow flex items-center justify-center space-x-2 ${
                  editandoClubId
                    ? 'bg-amber-600 hover:bg-amber-500'
                    : 'bg-blue-600 hover:bg-blue-500'
                }`}
              >
                {editandoClubId ? <Save className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
                <span>
                  {editandoClubId
                    ? 'Guardar Cambios del Club'
                    : 'Registrar Club & Habilitar Entrenador'}
                </span>
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white">
              Clubes Registrados Oficialmente ({clubesFiltrados.length})
            </h3>
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Buscar club o municipio..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {clubesFiltrados.map((club) => {
              const enEdicion = editandoClubId === club.id;
              return (
                <div
                  key={club.id}
                  className={`bg-slate-950 border p-3.5 rounded-xl transition space-y-2 ${
                    enEdicion
                      ? 'border-amber-500/70 bg-amber-950/15'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <strong className="text-sm font-black text-white block">{club.nombre}</strong>
                      <span className="text-xs text-slate-400 flex items-center space-x-1.5 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                        <span>
                          Municipio: <strong className="text-slate-300">{club.municipioId}</strong>
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center space-x-1.5 flex-shrink-0">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                          club.activo
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {club.activo ? 'Activo' : 'Inactivo'}
                      </span>
                      <button
                        type="button"
                        onClick={() => iniciarEdicion(club)}
                        title="Editar club"
                        className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-400 hover:border-amber-700 transition"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = toggleEstadoClub(club.id);
                          setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
                        }}
                        title={club.activo ? 'Desactivar club' : 'Activar club'}
                        className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-cyan-400 transition"
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEliminarClub(club)}
                        title="Eliminar club"
                        className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-800 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-900 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-300">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block font-semibold">
                        Entrenador Titular:
                      </span>
                      <strong className="text-slate-200">{club.entrenadorNombre}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block font-semibold">
                        Email Google:
                      </span>
                      <span className="text-amber-400 font-mono text-[11px] truncate block">
                        {club.email}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block font-semibold">
                        Teléfono:
                      </span>
                      <span className="text-slate-300 font-mono text-[11px]">
                        {club.telefonoContacto}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
            {clubesFiltrados.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-8">
                No se encontraron clubes registrados.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
