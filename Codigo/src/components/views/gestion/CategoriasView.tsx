'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import {
  Modalidad,
  Genero,
  RangoEdad,
  CategoriaGrado,
  DivisionPesoNombre,
} from '@/types';
import { Layers, PlusCircle, Trash2, CheckCircle2, AlertCircle, Filter } from 'lucide-react';

export const CategoriasView: React.FC = () => {
  const { categorias, agregarCategoria, eliminarCategoria } = useChampionship();

  const [modalidad, setModalidad] = useState<Modalidad>('KYORUGUI');
  const [genero, setGenero] = useState<Genero>('MASCULINO');
  const [rangoEdad, setRangoEdad] = useState<RangoEdad>('CADETE');
  const [categoriaGrado, setCategoriaGrado] = useState<CategoriaGrado>('INTERMEDIO');
  const [divisionPeso, setDivisionPeso] = useState<DivisionPesoNombre>('WELTER');
  const [pesoMin, setPesoMin] = useState<string>('49.01');
  const [pesoMax, setPesoMax] = useState<string>('53');
  const [descripcion, setDescripcion] = useState('');

  const [filtroModalidad, setFiltroModalidad] = useState<string>('TODAS');
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);

    const descFinal =
      descripcion.trim() ||
      `${rangoEdad.replace('_', ' ')} ${genero} ${
        modalidad === 'KYORUGUI' ? `${divisionPeso} (-${pesoMax || '∞'} kg)` : 'Poomsae'
      } • ${categoriaGrado}`;

    const res = agregarCategoria({
      modalidad,
      genero,
      rangoEdad,
      categoriaGrado,
      nombreDivisionPeso: modalidad === 'KYORUGUI' ? divisionPeso : 'LIBRE',
      pesoMinKg: modalidad === 'KYORUGUI' && pesoMin ? Number(pesoMin) : undefined,
      pesoMaxKg: modalidad === 'KYORUGUI' && pesoMax ? Number(pesoMax) : undefined,
      descripcion: descFinal,
    });

    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (res.exito) {
      setDescripcion('');
    }
  };

  const categoriasFiltradas = categorias.filter((c) =>
    filtroModalidad === 'TODAS' ? true : c.modalidad === filtroModalidad
  );

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 block mb-1">
            Módulo de Gestión • Submódulo Administración de Categorías
          </span>
          <h2 className="text-2xl font-black text-white flex items-center space-x-2">
            <Layers className="w-6 h-6 text-emerald-400" />
            <span>Administración de Categorías Reglamentarias WT</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Configura las divisiones oficiales por modalidad, edad, género, grado de cinturón y rango de peso.
          </p>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-xl px-5 py-2.5 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Categorías</span>
          <span className="text-xl font-black text-emerald-400">{categorias.length}</span>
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
          className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3 text-xs"
        >
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <PlusCircle className="w-4 h-4 text-emerald-400" />
              <span>Crear Nueva Categoría</span>
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Modalidad:</label>
              <select
                value={modalidad}
                onChange={(e) => setModalidad(e.target.value as Modalidad)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white"
              >
                <option value="KYORUGUI">KYORUGUI (Combate)</option>
                <option value="POOMSAE">POOMSAE (Formas)</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Género:</label>
              <select
                value={genero}
                onChange={(e) => setGenero(e.target.value as Genero)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white"
              >
                <option value="MASCULINO">Masculino</option>
                <option value="FEMENINO">Femenino</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Rango de Edad:</label>
              <select
                value={rangoEdad}
                onChange={(e) => setRangoEdad(e.target.value as RangoEdad)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white"
              >
                <option value="PRE_INFANTIL_A">Pre-Infantil A (6-7)</option>
                <option value="PRE_INFANTIL_B">Pre-Infantil B (8-9)</option>
                <option value="INFANTIL">Infantil (10-11)</option>
                <option value="CADETE">Cadete (12-14)</option>
                <option value="JUVENIL">Juvenil (15-17)</option>
                <option value="MAYOR">Mayor (18+)</option>
                <option value="MASTER_U45">Master U45</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Nivel / Grado:</label>
              <select
                value={categoriaGrado}
                onChange={(e) => setCategoriaGrado(e.target.value as CategoriaGrado)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white"
              >
                <option value="FOMENTO">Fomento</option>
                <option value="INICIAL">Inicial</option>
                <option value="INTERMEDIO">Intermedio</option>
                <option value="AVANZADO">Avanzado (Dan)</option>
              </select>
            </div>
          </div>

          {modalidad === 'KYORUGUI' && (
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">División Peso:</label>
                <select
                  value={divisionPeso}
                  onChange={(e) => setDivisionPeso(e.target.value as DivisionPesoNombre)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-2 text-white"
                >
                  <option value="FIN">FIN</option>
                  <option value="FLY">FLY</option>
                  <option value="BANTAM">BANTAM</option>
                  <option value="FEATHER">FEATHER</option>
                  <option value="LIGHT">LIGHT</option>
                  <option value="WELTER">WELTER</option>
                  <option value="MIDDLE">MIDDLE</option>
                  <option value="HEAVY">HEAVY</option>
                  <option value="LIBRE">LIBRE</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Peso Mín (kg):</label>
                <input
                  type="number"
                  step="0.01"
                  value={pesoMin}
                  onChange={(e) => setPesoMin(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Peso Máx (kg):</label>
                <input
                  type="number"
                  step="0.01"
                  value={pesoMax}
                  onChange={(e) => setPesoMax(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white font-mono"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Descripción personalizada (opcional):
            </label>
            <input
              type="text"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Se generará automáticamente si se deja vacío"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition shadow flex items-center justify-center space-x-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Agregar Categoría</span>
          </button>
        </form>

        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 gap-2">
            <h3 className="text-base font-bold text-white">
              Categorías Configuradas ({categoriasFiltradas.length})
            </h3>
            <div className="flex items-center space-x-2 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={filtroModalidad}
                onChange={(e) => setFiltroModalidad(e.target.value)}
                className="bg-slate-950 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-xs"
              >
                <option value="TODAS">Todas las Modalidades</option>
                <option value="KYORUGUI">Kyorugui</option>
                <option value="POOMSAE">Poomsae</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {categoriasFiltradas.map((cat) => (
              <div
                key={cat.id}
                className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                        cat.modalidad === 'KYORUGUI'
                          ? 'bg-red-950 text-red-300 border-red-800'
                          : 'bg-blue-950 text-blue-300 border-blue-800'
                      }`}
                    >
                      {cat.modalidad}
                    </span>
                    <strong className="text-xs font-bold text-white">{cat.descripcion}</strong>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-mono">
                    <span>ID: {cat.id}</span>
                    <span>• {cat.genero}</span>
                    <span>• Grado: {cat.categoriaGrado}</span>
                    {cat.pesoMaxKg !== undefined && (
                      <span className="text-amber-400">
                        • {cat.pesoMinKg ?? 0} - {cat.pesoMaxKg} kg
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const res = eliminarCategoria(cat.id);
                    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
                  }}
                  className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-800 transition"
                  title="Eliminar categoría"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
