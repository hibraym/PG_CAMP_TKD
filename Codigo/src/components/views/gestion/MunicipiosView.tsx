'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { MapPin, PlusCircle, Trash2, CheckCircle2, AlertCircle, Building2 } from 'lucide-react';

export const MunicipiosView: React.FC = () => {
  const { municipios, clubes, agregarMunicipio, eliminarMunicipio } = useChampionship();

  const [municipio, setMunicipio] = useState('');
  const [nombreAsociacion, setNombreAsociacion] = useState('');
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    const res = agregarMunicipio({
      municipio,
      nombre: nombreAsociacion || `Asociación Municipal de Taekwondo ${municipio}`,
    });
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (res.exito) {
      setMunicipio('');
      setNombreAsociacion('');
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-rose-400 block mb-1">
            Módulo de Gestión • Submódulo Administración de Municipios
          </span>
          <h2 className="text-2xl font-black text-white flex items-center space-x-2">
            <MapPin className="w-6 h-6 text-rose-400" />
            <span>Administración de Municipios y Asociaciones Municipales</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Registra y administra las asociaciones municipales afiliadas a la ADTKDLP.
          </p>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-xl px-5 py-2.5 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Municipios</span>
          <span className="text-xl font-black text-rose-400">{municipios.length}</span>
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
          className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4 text-xs"
        >
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <PlusCircle className="w-4 h-4 text-rose-400" />
              <span>Registrar Nuevo Municipio</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Los municipios registrados estarán disponibles al afiliar nuevos clubes.
            </p>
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

          <button
            type="submit"
            className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl transition shadow flex items-center justify-center space-x-2"
          >
            <MapPin className="w-4 h-4" />
            <span>Registrar Municipio</span>
          </button>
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

              return (
                <div
                  key={m.id}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-4 h-4 text-rose-400 flex-shrink-0" />
                      <strong className="text-sm font-black text-white">{m.municipio}</strong>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{m.nombre}</p>
                    <span className="inline-flex items-center space-x-1 text-[11px] text-blue-400 mt-1.5 font-semibold">
                      <Building2 className="w-3 h-3" />
                      <span>{clubesEnMunicipio} club(es) afiliado(s)</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const res = eliminarMunicipio(m.id);
                      setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
                    }}
                    disabled={clubesEnMunicipio > 0}
                    title={
                      clubesEnMunicipio > 0
                        ? 'No se puede eliminar un municipio con clubes afiliados'
                        : 'Eliminar municipio'
                    }
                    className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-800 transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
