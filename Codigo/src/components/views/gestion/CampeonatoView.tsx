'use client';

import React, { useState, useEffect } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { Campeonato } from '@/types';
import {
  Trophy,
  Calendar,
  MapPin,
  Save,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  Layers,
} from 'lucide-react';

export const CampeonatoView: React.FC = () => {
  const {
    campeonato,
    campeonatos,
    actualizarCampeonato,
    agregarCampeonato,
    seleccionarCampeonato,
  } = useChampionship();

  // Formulario edición del campeonato activo
  const [nombre, setNombre] = useState(campeonato.nombre);
  const [fecha, setFecha] = useState(campeonato.fecha);
  const [lugar, setLugar] = useState(campeonato.lugar);
  const [estado, setEstado] = useState<Campeonato['estado']>(campeonato.estado);
  const [fechaInicio, setFechaInicio] = useState(campeonato.fechaInicioInscripcion);
  const [fechaFin, setFechaFin] = useState(campeonato.fechaFinInscripcion);
  const [numeroTatamis, setNumeroTatamis] = useState(campeonato.numeroTatamis);

  // Formulario nuevo campeonato
  const [mostrarNuevo, setMostrarNuevo] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevaFecha, setNuevaFecha] = useState('2026-10-18');
  const [nuevoLugar, setNuevoLugar] = useState('Coliseo Cerrado "Julio Borelli Viterito"');
  const [nuevoTatamis, setNuevoTatamis] = useState(3);

  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  useEffect(() => {
    setNombre(campeonato.nombre);
    setFecha(campeonato.fecha);
    setLugar(campeonato.lugar);
    setEstado(campeonato.estado);
    setFechaInicio(campeonato.fechaInicioInscripcion);
    setFechaFin(campeonato.fechaFinInscripcion);
    setNumeroTatamis(campeonato.numeroTatamis);
  }, [campeonato]);

  const handleGuardarCambios = (e: React.FormEvent) => {
    e.preventDefault();
    const res = actualizarCampeonato({
      nombre: nombre.trim(),
      fecha,
      lugar: lugar.trim(),
      estado,
      fechaInicioInscripcion: fechaInicio,
      fechaFinInscripcion: fechaFin,
      numeroTatamis: Number(numeroTatamis),
    });
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
  };

  const handleCrearNuevo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoNombre.trim()) {
      setMensaje({ tipo: 'error', texto: 'Ingresa el nombre del nuevo campeonato.' });
      return;
    }
    const res = agregarCampeonato({
      nombre: nuevoNombre.trim(),
      fecha: nuevaFecha,
      lugar: nuevoLugar.trim(),
      estado: 'CONVOCATORIA',
      fechaInicioInscripcion: new Date().toISOString().split('T')[0],
      fechaFinInscripcion: nuevaFecha,
      numeroTatamis: Number(nuevoTatamis),
    });
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (res.exito) {
      setNuevoNombre('');
      setMostrarNuevo(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-400 block mb-1">
            Módulo de Gestión • Submódulo Campeonato
          </span>
          <h2 className="text-2xl font-black text-white flex items-center space-x-2">
            <Trophy className="w-6 h-6 text-amber-400" />
            <span>Administración de Campeonatos</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Configura los parámetros generales del evento departamental, fechas de convocatoria, sede y áreas de combate.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setMostrarNuevo((prev) => !prev);
            setMensaje(null);
          }}
          className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{mostrarNuevo ? 'Cancelar Nuevo' : 'Nuevo Campeonato'}</span>
        </button>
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

      {mostrarNuevo && (
        <form
          onSubmit={handleCrearNuevo}
          className="bg-slate-900 border border-blue-700/50 rounded-2xl p-5 shadow-xl space-y-4 text-xs"
        >
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <PlusCircle className="w-4 h-4 text-blue-400" />
            <span>Registrar Nuevo Campeonato Departamental</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1">Nombre del Campeonato:</label>
              <input
                type="text"
                required
                value={nuevoNombre}
                onChange={(e) => setNuevoNombre(e.target.value)}
                placeholder="Ej. Campeonato Departamental Clausura La Paz 2026"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Fecha del Evento:</label>
              <input
                type="date"
                required
                value={nuevaFecha}
                onChange={(e) => setNuevaFecha(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Número de Tatamis:</label>
              <input
                type="number"
                min={1}
                max={8}
                required
                value={nuevoTatamis}
                onChange={(e) => setNuevoTatamis(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-slate-300 font-semibold mb-1">Sede / Coliseo:</label>
              <input
                type="text"
                required
                value={nuevoLugar}
                onChange={(e) => setNuevoLugar(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition"
              >
                Crear y Activar
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Edición del Campeonato Activo */}
        <form
          onSubmit={handleGuardarCambios}
          className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4 text-xs"
        >
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Configuración del Campeonato Activo</h3>
            <span className="text-[10px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-full">
              {campeonato.id}
            </span>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Nombre Oficial:</label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Lugar / Sede Oficial:</label>
            <div className="relative">
              <MapPin className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                required
                value={lugar}
                onChange={(e) => setLugar(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2.5 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Fecha Competencia:</label>
              <input
                type="date"
                required
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Inicio Inscripciones:</label>
              <input
                type="date"
                required
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Cierre Inscripciones:</label>
              <input
                type="date"
                required
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Estado del Campeonato:</label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value as Campeonato['estado'])}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-semibold focus:outline-none focus:border-blue-500"
              >
                <option value="CONVOCATORIA">CONVOCATORIA</option>
                <option value="INSCRIPCIONES_ABIERTAS">INSCRIPCIONES ABIERTAS</option>
                <option value="CONGRESILLO">CONGRESILLO TÉCNICO</option>
                <option value="EN_CURSO">EN CURSO</option>
                <option value="FINALIZADO">FINALIZADO</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Áreas / Tatamis en Paralelo:</label>
              <div className="relative">
                <Layers className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="number"
                  min={1}
                  max={8}
                  required
                  value={numeroTatamis}
                  onChange={(e) => setNumeroTatamis(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl transition shadow flex items-center justify-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Configuración del Campeonato</span>
          </button>
        </form>

        {/* Listado de Campeonatos */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-blue-400" />
              <span>Campeonatos Registrados ({campeonatos.length})</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Selecciona un evento para establecerlo como campeonato activo en todo el sistema.
            </p>
          </div>

          <div className="space-y-3">
            {campeonatos.map((camp) => {
              const activo = camp.id === campeonato.id;
              return (
                <div
                  key={camp.id}
                  onClick={() => seleccionarCampeonato(camp.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition space-y-1.5 ${
                    activo
                      ? 'bg-blue-950/50 border-blue-500 ring-1 ring-blue-500/40'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <strong className="text-xs font-black text-white">{camp.nombre}</strong>
                    {activo && (
                      <span className="text-[10px] bg-blue-600 text-white px-2 py-0.5 rounded-full font-bold flex-shrink-0">
                        Activo
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">{camp.lugar}</p>
                  <div className="flex items-center justify-between pt-1 text-[11px] font-mono text-slate-300">
                    <span>📅 {camp.fecha}</span>
                    <span>🥋 {camp.numeroTatamis} Tatamis</span>
                    <span className="text-amber-400 font-bold">{camp.estado}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
