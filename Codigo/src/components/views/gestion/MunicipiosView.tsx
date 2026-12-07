'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import {
  MapPin,
  PlusCircle,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Building2,
  Pencil,
  Save,
  X,
  Cloud,
  CloudUpload,
  Mail,
  Phone,
} from 'lucide-react';

export const MunicipiosView: React.FC = () => {
  const {
    municipios,
    municipiosSincronizadosFirestore,
    firebaseAuthActivo,
    clubes,
    agregarMunicipio,
    editarMunicipio,
    eliminarMunicipio,
    migrarMunicipiosFirestore,
  } = useChampionship();

  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [municipio, setMunicipio] = useState('');
  const [nombreAsociacion, setNombreAsociacion] = useState('');
  const [siglas, setSiglas] = useState('');
  const [correo, setCorreo] = useState('');
  const [celular, setCelular] = useState('');
  const [subiendo, setSubiendo] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const handleSubirInicialesFirestore = async () => {
    setMensaje(null);
    setSubiendo(true);
    try {
      const res = await migrarMunicipiosFirestore();
      setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    } finally {
      setSubiendo(false);
    }
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setMunicipio('');
    setNombreAsociacion('');
    setSiglas('');
    setCorreo('');
    setCelular('');
  };

  const iniciarEdicion = (
    id: string,
    nombreMun: string,
    nombreAsoc: string,
    siglasMun?: string,
    correoMun?: string,
    celularMun?: string
  ) => {
    setMensaje(null);
    setEditandoId(id);
    setMunicipio(nombreMun);
    setNombreAsociacion(nombreAsoc);
    setSiglas(siglasMun || '');
    setCorreo(correoMun || '');
    setCelular(celularMun || '');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);

    if (editandoId) {
      const res = editarMunicipio(editandoId, {
        municipio,
        nombre: nombreAsociacion || `Asociación Municipal de Taekwondo ${municipio}`,
        siglas,
        correo,
        celular,
      });
      setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
      if (res.exito) {
        cancelarEdicion();
      }
      return;
    }

    const res = agregarMunicipio({
      municipio,
      nombre: nombreAsociacion || `Asociación Municipal de Taekwondo ${municipio}`,
      siglas,
      correo,
      celular,
    });
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (res.exito) {
      setMunicipio('');
      setNombreAsociacion('');
      setSiglas('');
      setCorreo('');
      setCelular('');
    }
  };

  const handleEliminar = (id: string, nombreMun: string, clubesVinculados: number) => {
    setMensaje(null);
    if (clubesVinculados > 0) {
      setMensaje({
        tipo: 'error',
        texto: `No se puede eliminar "${nombreMun}" porque tiene ${clubesVinculados} club(es) afiliado(s). Reasigna o elimina esos clubes primero.`,
      });
      return;
    }
    const confirmado = window.confirm(
      `¿Confirmas eliminar el municipio "${nombreMun}" y su asociación municipal?`
    );
    if (!confirmado) return;

    const res = eliminarMunicipio(id);
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (res.exito && editandoId === id) {
      cancelarEdicion();
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-rose-400 block mb-1">
            Módulo de Configuración • Submódulo Administración de Municipios
          </span>
          <h2 className="text-2xl font-black text-white flex items-center space-x-2">
            <MapPin className="w-6 h-6 text-rose-400" />
            <span>Administración de Municipios y Asociaciones Municipales</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Registra, edita y elimina las asociaciones municipales afiliadas a la ADTKDLP.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div
            className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center space-x-1.5 ${
              municipiosSincronizadosFirestore
                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                : 'bg-slate-950 border-slate-800 text-slate-400'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>
              {municipiosSincronizadosFirestore ? 'Sincronizado Firestore' : 'Modo Local'}
            </span>
          </div>
          {firebaseAuthActivo && municipios.length === 0 && (
            <button
              type="button"
              disabled={subiendo}
              onClick={handleSubirInicialesFirestore}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center space-x-1.5 transition"
            >
              <CloudUpload className="w-4 h-4" />
              <span>{subiendo ? 'Subiendo...' : 'Cargar municipios base a Firestore'}</span>
            </button>
          )}
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-5 py-2.5 text-center">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Municipios</span>
            <span className="text-xl font-black text-rose-400">{municipios.length}</span>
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
          <span className="font-medium">{mensaje.texto}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className={`lg:col-span-5 bg-slate-900 border rounded-2xl p-5 shadow-xl space-y-4 text-xs ${
            editandoId ? 'border-amber-500/70 ring-1 ring-amber-500/30' : 'border-slate-800'
          }`}
        >
          <div className="border-b border-slate-800 pb-3 flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                {editandoId ? (
                  <Pencil className="w-4 h-4 text-amber-400" />
                ) : (
                  <PlusCircle className="w-4 h-4 text-rose-400" />
                )}
                <span>{editandoId ? 'Editar Municipio' : 'Registrar Nuevo Municipio'}</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {editandoId
                  ? 'Si cambias el nombre del municipio, se actualizará automáticamente en sus clubes afiliados.'
                  : 'Los municipios registrados estarán disponibles al afiliar nuevos clubes.'}
              </p>
            </div>
            {editandoId && (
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

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Nombre del Municipio:</label>
            <input
              type="text"
              required
              value={municipio}
              onChange={(e) => setMunicipio(e.target.value)}
              placeholder="Ej. Achocalla, Caranavi, Patacamaya"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Nombre de la Asociación Municipal:</label>
            <input
              type="text"
              required
              value={nombreAsociacion}
              onChange={(e) => setNombreAsociacion(e.target.value)}
              placeholder="Ej. Asociación Municipal de Taekwondo Achocalla"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Siglas:</label>
            <input
              type="text"
              required
              maxLength={20}
              value={siglas}
              onChange={(e) => setSiglas(e.target.value.toUpperCase())}
              placeholder="Ej. AMTLP, AMTEA, AMTV"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono uppercase tracking-wider focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Correo Electrónico:</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="asociacion@correo.bo"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Celular / WhatsApp:</label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="tel"
                  maxLength={30}
                  value={celular}
                  onChange={(e) => setCelular(e.target.value)}
                  placeholder="Ej. +591 71500001"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {editandoId && (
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
                editandoId
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : 'bg-rose-600 hover:bg-rose-500'
              }`}
            >
              {editandoId ? <Save className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
              <span>{editandoId ? 'Guardar Cambios' : 'Registrar Municipio'}</span>
            </button>
          </div>
        </form>

        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Asociaciones Municipales Registradas</h3>
            <span className="text-[11px] font-mono text-slate-400">Departamento de La Paz</span>
          </div>

          <div className="space-y-2.5">
            {municipios.map((m) => {
              const clubesEnMunicipio = clubes.filter(
                (c) => c.municipioId.toLowerCase() === m.municipio.toLowerCase()
              ).length;
              const enEdicion = editandoId === m.id;

              return (
                <div
                  key={m.id}
                  className={`bg-slate-950 border rounded-xl p-4 flex items-center justify-between gap-4 transition ${
                    enEdicion ? 'border-amber-500/70 bg-amber-950/15' : 'border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      <MapPin className="w-4 h-4 text-rose-400 flex-shrink-0" />
                      <strong className="text-sm font-black text-white">{m.municipio}</strong>
                      {m.siglas && (
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-rose-950/70 border border-rose-700/60 text-rose-300">
                          {m.siglas}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{m.nombre}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-[11px]">
                      <span className="inline-flex items-center space-x-1 text-blue-400 font-semibold">
                        <Building2 className="w-3 h-3" />
                        <span>{clubesEnMunicipio} club(es) afiliado(s)</span>
                      </span>
                      {m.correo && (
                        <span className="inline-flex items-center space-x-1 text-amber-300 font-mono">
                          <Mail className="w-3 h-3 text-slate-500" />
                          <span>{m.correo}</span>
                        </span>
                      )}
                      {m.celular && (
                        <span className="inline-flex items-center space-x-1 text-emerald-300 font-mono">
                          <Phone className="w-3 h-3 text-slate-500" />
                          <span>{m.celular}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => iniciarEdicion(m.id, m.municipio, m.nombre, m.siglas, m.correo, m.celular)}
                      title="Editar municipio"
                      className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-400 hover:border-amber-700 transition"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEliminar(m.id, m.municipio, clubesEnMunicipio)}
                      title={
                        clubesEnMunicipio > 0
                          ? 'No se puede eliminar un municipio con clubes afiliados'
                          : 'Eliminar municipio'
                      }
                      className={`p-2 rounded-lg bg-slate-900 border border-slate-800 transition ${
                        clubesEnMunicipio > 0
                          ? 'text-slate-600 hover:text-red-400/80 opacity-60'
                          : 'text-slate-400 hover:text-red-400 hover:border-red-800'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
            {municipios.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-8">
                No hay municipios registrados.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
